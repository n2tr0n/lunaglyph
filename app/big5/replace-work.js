"use strict";
const {isDeepStrictEqual, types:{isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {validateEditorSnapshot, copyEditorContext} = require("./edit-cursor");
const {unitAt, captureState, sealState} = require("./model");
const {locateHalfBlockPair} = require("./half-block-pair");
const {captureReplacePlan} = require("./replace-command");
const {solveReplacePair} = require("./replace-pair");
const works = new WeakMap();
function handle(data) { const value = Object.freeze({}); works.set(value, data); return value; }
function createReplaceWork(before, colors, profile) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before replacing colours");
    if (!colors || isProxy(colors) || ![Object.prototype,null].includes(Object.getPrototypeOf(colors))) fail("INVALID_COMMAND", "Invalid Replace colours");
    const fields = Object.getOwnPropertyDescriptors(colors);
    if (Reflect.ownKeys(fields).length !== 2 || ["from","to"].some(k => !fields[k]?.enumerable || !Object.hasOwn(fields[k],"value"))) fail("INVALID_COMMAND", "Invalid Replace colour fields");
    const {from,to} = captureReplacePlan({from:fields.from.value, to:fields.to.value, targets:[{x:0,y:0}]});
    const source = freeze(copyEditorContext(before, captureState(before.state, profile)));
    return handle({source, snapshot:source, from, to, profile, groups:new Map()});
}
function planReplaceWorkBatch(work, input) {
    const old = works.get(work);
    if (!old) fail("INVALID_COMMAND", "Invalid Replace work handle");
    const {source, from, to, profile} = old, {columns, rows} = source.state;
    const {targets} = captureReplacePlan({from,to,targets:input});
    for (const {x,y} of targets) if (x >= columns || y >= rows) fail("INVALID_COMMAND", "Replace target outside artwork");
    const groups = new Map(old.groups), affected = new Set();
    for (const {x,y} of targets) {
        const index = y * columns + x, pair = locateHalfBlockPair(source.state, {x,hy:y*2}, profile), key = pair.reason ? `cell:${index}` : `pair:${pair.owner}`;
        const prior = groups.get(key), offsets = new Set(prior?.offsets), owner = pair.reason ? index : pair.owner;
        offsets.add(index - owner); groups.set(key, {...prior, owner, pair:!pair.reason, offsets}); affected.add(key);
    }
    const base = old.snapshot.state;
    const snapshot = copyEditorContext(old.snapshot, {...base, cells: [...base.cells]});
    for (const key of affected) {
        const group = groups.get(key), {owner} = group;
        let cells, darkenedCells, converted;
        if (group.pair) {
            const result = solveReplacePair({sourceCells:source.state.cells.slice(owner, owner+2), owner, targets:[...group.offsets], from,to,profile});
            cells = result.cells;darkenedCells = result.darkenedOffsets.length;converted = result.converted;
        } else {
            const cell = source.state.cells[owner];
            cells = [{...cell, bytes:cell.bytes && [...cell.bytes], fg:cell.fg === from ? to : cell.fg, bg:cell.bg === from ? to % 8 : cell.bg}];
            darkenedCells = Number(to >= 8 && from !== to && cell.bg === from); converted = false;
        }
        snapshot.state.cells.splice(owner,cells.length,...cells);
        groups.set(key,{...group,darkenedCells,converted});
    }
    const cursor = unitAt(snapshot.state, source.cursor.x, source.cursor.y), focusX = source.selection.x + source.selection.half;
    const selection = unitAt(snapshot.state, focusX, source.selection.y);
    snapshot.cursor = {...source.cursor,x:cursor.x};snapshot.selection = {...source.selection,x:selection.x,half:focusX-selection.x};
    sealState(snapshot.state, profile, base);
    validateEditorSnapshot(snapshot, profile);
    const summary = freeze({darkenedCells:[...groups.values()].reduce((sum,g)=>sum+g.darkenedCells,0), convertedPairs:[...groups.values()].filter(g=>g.converted).length});
    freeze(snapshot);
    return freeze({work:handle({...old,snapshot,groups}),snapshot,summary,
        transaction:isDeepStrictEqual(old.snapshot,snapshot)?null:{before:old.snapshot,after:snapshot},diagnostics:[],skipped:[]});
}
module.exports = {createReplaceWork,planReplaceWorkBatch};
