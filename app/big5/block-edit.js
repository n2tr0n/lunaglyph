"use strict";
const {isDeepStrictEqual} = require("node:util");
const {validateState, unitAt, captureState, sealState, sameCellContent} = require("./model");
const {validateEditorSnapshot, copyEditorContext} = require("./edit-cursor");
const {validateRectangle, normalizeRectangle} = require("./selection");
const {fail, freeze} = require("./util");
const {copyBlock: validateBlock} = require("./block");
const {isTransformedFrom} = require("./block-transform");

const metadata = new WeakMap();
const placementModes = Object.freeze(["over", "underneath", "transparent"]);
const blackSpace = cell => cell.bytes?.length === 1 && cell.bytes[0] === 32 && cell.bg === 0;
function keys(value, expected, code = "INVALID_BLOCK") {
    if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail(code, "Malformed block operation data");
    for (const key of Reflect.ownKeys(value)) {
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (typeof key !== "string" || !expected.includes(key) || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) fail(code, "Block fields must be enumerable data properties");
    }
    if (expected.some(key => !Object.hasOwn(value, key))) fail(code, "Missing block field");
}
function detached(value, code) { try { return structuredClone(value); } catch { fail(code, "Block data cannot be cloned"); } }
function sameCells(a,b) { return a.every((c,i) => sameCellContent(c, b[i]) && c.explicitSpace === b[i].explicitSpace); }

function contextFor(state, selection, profile) {
    // Classify by own field presence only. The shared authority must validate
    // descriptors and endpoint geometry before any source property is read.
    if (selection && (Object.hasOwn(selection, "footprint") || Object.hasOwn(selection, "bounds"))) {
        const context = normalizeRectangle(state, selection, profile);
        if (!Object.hasOwn(context, "footprint")) {
            const bounds = context.bounds;
            context.footprint = {...bounds, mask: Array(bounds.columns * bounds.rows).fill(true)};
        }
        return context;
    }
    validateRectangle(state, selection, profile);
    const {x, y, columns, rows} = selection;
    return {
        anchor: {x, y}, focus: {x: x + columns - 1, y: y + rows - 1},
        bounds: {x, y, columns, rows},
        footprint: {x, y, columns, rows, mask: Array(columns * rows).fill(true)}
    };
}
function extractBlock(state, selection, profile) {
    validateState(state, profile);
    const ctx=contextFor(state,selection,profile), f=ctx.footprint;
    const cells=[];
    for(let y=0;y<f.rows;y++) for(let x=0;x<f.columns;x++) {
        if(!f.mask[y*f.columns+x]) { cells.push(null); continue; }
        const absolute=(f.y+y)*state.columns+f.x+x, source=state.cells[absolute];
        const ownerY=Math.floor(source.owner/state.columns), ownerX=source.owner%state.columns;
        const owner=(ownerY-f.y)*f.columns+ownerX-f.x;
        cells.push({...source, owner, bytes:source.bytes===null?null:[...source.bytes]});
    }
    const shaped=Object.hasOwn(selection,"footprint");
    const data={columns:f.columns,rows:f.rows,profileId:profile.id,profileHash:profile.fingerprint,cells};
    if(shaped) data.reference={x:ctx.bounds.x-f.x,y:ctx.bounds.y-f.y};
    return freeze(validateBlock(data,profile));
}
function clearCells(columns, footprint, write) {
    for(let y=0;y<footprint.rows;y++) for(let x=0;x<footprint.columns;x++) if(footprint.mask[y*footprint.columns+x]) {
        const i=(footprint.y+y)*columns+footprint.x+x;
        write(i,{owner:i,bytes:[32],fg:7,bg:0,blink:false});
    }
}
function ownerUnits(block) {
    const units=[];
    for(let y=0;y<block.rows;y++) for(let x=0;x<block.columns;x++) {
        const index=y*block.columns+x, cell=block.cells[index];
        if(cell && cell.owner===index) units.push({x,y,width:cell.bytes.length});
    }
    return units;
}
function planBlockEdit(snapshot, command, profile) {
    validateEditorSnapshot(snapshot,profile);
    if(!command||typeof command!=="object"||Array.isArray(command)) fail("INVALID_OPERATION","Malformed block command");
    const type=Object.getOwnPropertyDescriptor(command,"type");
    if(!type||!type.enumerable||!Object.hasOwn(type,"value")) fail("INVALID_OPERATION","Block command type must be an own data field");
    const atCursor = type.value === "placeBlockAtCursor";
    const modeField = Object.hasOwn(command, "mode") ? ["mode"] : [];
    if (atCursor) keys(command, ["type", "block"], "INVALID_OPERATION");
    else keys(command,type.value==="clearRectangle"?["type"]:type.value==="placeBlock"?["type","block","x","y",...modeField]:type.value==="moveRectangle"?["type","source","block","x","y",...modeField]:[],"INVALID_OPERATION");
    const base = captureState(snapshot.state, profile);
    const before = copyEditorContext(snapshot, base);
    if(!Object.hasOwn(before,"rectangle")) before.rectangle=null;
    if(type.value==="clearRectangle") {
        if(!snapshot.rectangle) fail("INVALID_OPERATION","Clear requires a selection");
        const ctx=contextFor(base,snapshot.rectangle,profile), state={...base,cells:[...base.cells]};
        clearCells(state.columns, ctx.footprint, (i, cell) => { state.cells[i] = cell; });
        return result(before,state,ctx,profile,[],null,0,false);
    }
    const block=validateBlock(command.block,profile);
    const mode = modeField.length ? command.mode : "over";
    if (!placementModes.includes(mode)) fail("INVALID_OPERATION", "Unknown placement mode");
    const point = atCursor ? before.cursor : command;
    if(!Number.isInteger(point.x)||!Number.isInteger(point.y)) fail("INVALID_OPERATION","Placement coordinates must be integers");
    let source=null, sourceContext=null;
    if(type.value==="moveRectangle") {
        sourceContext=contextFor(snapshot.state,command.source,profile); source=detached(sourceContext,"INVALID_RECTANGLE");
        const captured=extractBlock(snapshot.state,command.source,profile);
        if(!isDeepStrictEqual(captured,block) && !isTransformedFrom(command.block,captured)) fail("INVALID_BLOCK","Move block must be the captured source artwork or its transform");
    }
    const placement = placeBlockCells(base, source?.footprint, block, ownerUnits(block), point, mode, atCursor);
    if (placement.rejected) {
        const {spill, placed, omittedUnits, clipped, filteredUnits} = placement;
        const edit = freeze({snapshot: before, transaction: null, diagnostics: []});
        metadata.set(edit, freeze({spill, placed, omittedUnits, clipped, filteredUnits}));
        return edit;
    }
    const state = { ...base, cells: [...base.cells] };
    for (const [index, cell] of placement.changes) state.cells[index] = cell;
    return result(before, state, placement.rectangle, profile, placement.spill, placement.placed, placement.omittedUnits, placement.clipped, placement.filteredUnits);
}

// Preview inputs have already been captured by the selection coordinator.
// Share the placement rules, but keep the result as display-only cell changes.
function createBlockPreview(base, source, block, profile) {
    const footprint = source ? contextFor(base, source, profile).footprint : null;
    const units = ownerUnits(block);
    return (point, mode) => placeBlockCells(base, footprint, block, units, point, mode, false);
}

function placeBlockCells(base, footprint, block, units, point, mode, atCursor) {
    const {columns, rows} = base;
    const ref = block.reference || {x: 0, y: 0};
    const ox = point.x - ref.x, oy = point.y - ref.y;
    const changes = new Map();
    const read = index => changes.get(index) ?? base.cells[index];
    if (footprint) clearCells(columns, footprint, (index, cell) => changes.set(index, cell));
    const fitting=[]; let omitted=0, filtered=0;
    for(const unit of units) {
        const x=ox+unit.x,y=oy+unit.y;
        if(x<0||y<0||y>=rows||x+unit.width>columns) { omitted++; continue; }
        const target = y * columns + x;
        if ((mode === "transparent" && blackSpace(block.cells[unit.y * block.columns + unit.x])) ||
            (mode === "underneath" && (!blackSpace(read(target)) ||
                (unit.width === 2 && !blackSpace(read(target + 1)))))) { filtered++; continue; }
        fitting.push({...unit,bx:unit.x,by:unit.y,x,y});
    }
    if (atCursor && (!fitting.length || omitted)) fail("NO_FITTING_CONTENT", "The copied cell does not fit at the cursor");
    if (!fitting.length && mode !== "over") {
        changes.clear();
        return {changes, rectangle: null, spill: [], placed: null, omittedUnits: omitted, clipped: omitted > 0, filteredUnits: filtered, rejected: true};
    }
    const touched=new Set(), spill=new Map();
    for(const unit of fitting) for(let dx=0;dx<unit.width;dx++) touched.add((unit.y*columns+unit.x+dx));
    const owners=new Set([...touched].map(i=>read(i).owner));
    for(const owner of owners) {
        const width=read(owner).bytes.length, y=Math.floor(owner/columns);
        for(let dx=0;dx<width;dx++) {
            const i=owner+dx,x=i%columns;
            if(!touched.has(i)) spill.set(`${x},${y}`,{x,y});
            const {fg, bg} = read(i);
            changes.set(i, {owner:i,bytes:[32],fg,bg,blink:false});
        }
    }
    const unchangedSpaces = [];
    for(const unit of fitting) {
        const bi=unit.by*block.columns+unit.bx, target=unit.y*columns+unit.x;
        for(let dx=0;dx<unit.width;dx++) {
            const src=block.cells[bi+dx];
            const cell = {...src, owner:target, bytes:src.bytes===null?null:[...src.bytes]};
            const previous = base.cells[target+dx];
            if (!atCursor && !footprint && unit.y < rows - 1 && sameCellContent(cell, previous)) {
                changes.set(target+dx, previous);
                if (cell.explicitSpace && !previous.explicitSpace) unchangedSpaces.push(target+dx);
            } else {
                changes.set(target+dx, cell);
            }
        }
    }
    for (const [index, cell] of changes) {
        const original = base.cells[index];
        if (sameCellContent(cell, original) && cell.explicitSpace === original.explicitSpace) changes.delete(index);
    }
    if (changes.size) {
        for (const index of unchangedSpaces) changes.set(index, {...base.cells[index], explicitSpace: true});
    }
    let placed=null, rect=null;
    if(fitting.length && !atCursor) {
        let left=columns,top=rows,right=0,bottom=0;
        for(const u of fitting){left=Math.min(left,u.x);top=Math.min(top,u.y);right=Math.max(right,u.x+u.width);bottom=Math.max(bottom,u.y+1);}
        const mask=Array((right-left)*(bottom-top)).fill(false);
        for(const u of fitting) for(let dx=0;dx<u.width;dx++) mask[(u.y-top)*(right-left)+u.x+dx-left]=true;
        placed={x:left,y:top,columns:right-left,rows:bottom-top,mask};
        const ax=Math.min(Math.max(point.x,left),right-1), ay=Math.min(Math.max(point.y,top),bottom-1);
        rect={anchor:{x:ax,y:ay},focus:{x:ax,y:ay},bounds:{x:left,y:top,columns:right-left,rows:bottom-top},footprint:placed};
    }
    return {changes, rectangle: rect, spill: [...spill.values()], placed, omittedUnits: omitted, clipped: omitted > 0, filteredUnits: filtered};
}
function result(before,state,rectangle,profile,spill,placed,omittedUnits,clipped,filteredUnits = 0) {
    sealState(state, profile, before.state);
    const rectCopy=rectangle===null?null:detached(rectangle,"INVALID_CONTEXT");
    const point=rectCopy?rectCopy.anchor:before.cursor, unit=unitAt(state,point.x,point.y);
    const after={state,cursor:{x:unit.x,y:unit.y,preferredX:point.x},selection:{x:unit.x,y:unit.y,half:0},rectangle:rectCopy};
    validateEditorSnapshot(after,profile);
    const transaction=sameCells(state.cells,before.state.cells)?null:{before,after};
    const edit=freeze({snapshot:after,transaction,diagnostics:[]});
    metadata.set(edit,freeze({spill:spill.map(p=>({...p})),placed:placed?detached(placed,"INVALID_CONTEXT"):null,omittedUnits,clipped,
        ...(filteredUnits ? {filteredUnits} : {})}));
    return edit;
}
function getBlockEditMetadata(result) { return metadata.get(result)||freeze({spill:[],placed:null,omittedUnits:0,clipped:false}); }
module.exports={extractBlock,planBlockEdit,createBlockPreview,getBlockEditMetadata,placementModes};
