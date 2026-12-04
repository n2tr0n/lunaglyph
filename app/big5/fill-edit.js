"use strict";
const {types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {validateEditorSnapshot, copyEditorContext} = require("./edit-cursor");
const {findFillRegion} = require("./fill-surface");
const {planSpaceFillConversions} = require("./fill-conversion");
const {unitAt, gridContains, captureState, sealState} = require("./model");
const {geometricMask} = require("./geometry");

function captureFillInput(command) {
    const keys = ["type", "x", "y", "pixelX", "pixelY", "color", "documentEpoch", "profileHash"];
    if (!command || typeof command !== "object" || isProxy(command) || ![Object.prototype, null].includes(Object.getPrototypeOf(command))) fail("INVALID_COMMAND", "Fill requires an own-data click");
    const fields = Object.getOwnPropertyDescriptors(command);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_COMMAND", "Fill fields must be own data without extras");
    const value = Object.fromEntries(keys.map(key => [key, fields[key].value]));
    if (value.type !== "fillColor" || !gridContains(value.x, value.y) || !Number.isInteger(value.color) || value.color < 0 || value.color > 15 ||
        !Number.isInteger(value.pixelX) || value.pixelX < 0 || value.pixelX > 9 || !Number.isInteger(value.pixelY) || value.pixelY < 0 || value.pixelY > 19 ||
        !Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[a-f0-9]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid Fill click");
    return freeze(value);
}

function planFill(before, request, profile) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before filling");
    const click = captureFillInput(request), state = captureState(before.state, profile), {columns, rows} = state;
    if (click.profileHash !== state.profileHash) fail("STALE_INPUT", "Fill belongs to other resources");
    if (click.x >= columns || click.y >= rows) fail("OUT_OF_BOUNDS", "Fill seed outside artwork");
    const region = findFillRegion(state, click, profile);
    const unchanged = (code = null) => freeze({snapshot: copyEditorContext(before, state), transaction: null,
        diagnostics: code ? [{code, x: click.x, y: click.y}] : [], refused: code !== null});
    if (!region) return unchanged("FILL_BARRIER");
    if (click.color === region.color) return unchanged();
    // Discover connectivity only in the original artwork. Preserve the other
    // colours of partials, or skip the whole unit if its selected edits cannot fit.
    const partialOwners = new Set();
    for (const {index} of region.writes) {
        const owner = state.cells[index].owner, cell = state.cells[owner];
        const unicode = profile.lookup(cell.bytes).unicode;
        if (cell.bytes.length === 2 && "▁▂▃▄▅▆▇▏▎▍▌▋▊▉".includes(unicode)) partialOwners.add(owner);
    }
    const writes = new Map(region.writes.map(({index,channels}) => [index,channels]));
    const skippedOwners = new Set(), replacedOwners = new Set(), solidOwners = new Set(), exactPairs = [], templates = new Map();
    for (const owner of partialOwners) {
        if (click.color < 8 || ![owner,owner+1].some(index => writes.get(index)?.includes("bg"))) continue;
        const unicode = profile.lookup(state.cells[owner].bytes).unicode;
        if (!templates.has(unicode)) {
            const mask = geometricMask(unicode,20,20);
            templates.set(unicode,[0,1].map(half => {
                let fg=false,bg=false;
                for(let y=0;y<20;y++)for(let x=0;x<10;x++)if(mask[y*20+half*10+x]===255)fg=true;else bg=true;
                return {fg,bg};
            }));
        }
        const attrs = templates.get(unicode).map((visible,half) => {
            const index=owner+half,cell=state.cells[index],channels=writes.get(index)||[];
            const fg=channels.includes("fg")?click.color:cell.fg,bg=channels.includes("bg")?click.color:cell.bg;
            if(visible.fg&&visible.bg&&fg!==bg)return null;
            // Exact visible flattening above plus retained own BG/blink also
            // preserves every unselected pixel in the hidden phase.
            return {fg:visible.fg?fg:bg,bg:cell.bg,blink:cell.blink};
        });
        const bytes=attrs.every(Boolean)&&profile.encodeExact("█"),entry=bytes&&profile.lookup(bytes);
        if(!entry||entry.width!==2||entry.unicode!=="█"){skippedOwners.add(owner);continue;}
        replacedOwners.add(owner);
        if(attrs.every(a=>a.fg===click.color))solidOwners.add(owner);
        else exactPairs.push({owner,bytes:[...bytes],attrs});
    }
    const remaining = {...region, writes: region.writes.filter(({index}) => !skippedOwners.has(state.cells[index].owner)&&!replacedOwners.has(state.cells[index].owner))};
    const conversion = click.color > 7 ? planSpaceFillConversions(state, remaining, click.color, profile, solidOwners) : {pairs: [], refused: null};
    if (conversion.refused) return unchanged(conversion.refused);
    const skipped = new Set(conversion.skipped || []);
    for(const {index} of region.writes)if(skippedOwners.has(state.cells[index].owner))skipped.add(index);
    const diagnostics = skipped.size ? [{code:"FILL_SKIPPED",x:click.x,y:click.y,count:skipped.size}] : [];
    const changed = conversion.pairs.length || exactPairs.length ||
        region.writes.some(({index,channels}) => !skipped.has(index) && channels.some(channel =>
            (click.color < 8 || channel === "fg") && state.cells[index][channel] !== click.color));
    if (!changed) return freeze({...unchanged(),diagnostics});
    const after = copyEditorContext(before, {...state, cells: [...state.cells]});
    for (const {index, channels} of remaining.writes) {
        if (skipped.has(index)) continue;
        const changedChannels = channels.filter(channel => (click.color < 8 || channel === "fg") && state.cells[index][channel] !== click.color);
        if (!changedChannels.length) continue;
        const cell = {...state.cells[index]};
        for (const channel of changedChannels) cell[channel] = click.color;
        after.state.cells[index] = cell;
    }
    for (const {owner, bytes, attrs} of [...conversion.pairs,...exactPairs]) {
        after.state.cells[owner] = {owner, bytes: [...bytes], ...attrs[0]};
        after.state.cells[owner + 1] = {owner, bytes: null, ...attrs[1]};
    }
    if (conversion.pairs.length || exactPairs.length) {
        after.cursor.x = unitAt(after.state, before.cursor.x, before.cursor.y).x;
        const physicalX = before.selection.x + before.selection.half;
        const unit = unitAt(after.state, physicalX, before.selection.y);
        after.selection.x = unit.x; after.selection.half = physicalX - unit.x;
    }
    sealState(after.state, profile, state);
    validateEditorSnapshot(after, profile);
    return freeze({snapshot: after, transaction: {before: copyEditorContext(before, state), after}, diagnostics, refused: false});
}
module.exports = {captureFillInput, planFill};
