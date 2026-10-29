"use strict";
const {types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {validateEditorSnapshot} = require("./edit-cursor");
const {findFillRegion} = require("./fill-surface");
const {planSpaceFillConversions} = require("./fill-conversion");
const {unitAt} = require("./model");

function captureFillInput(command) {
    const keys = ["type", "x", "y", "pixelX", "pixelY", "color", "documentEpoch", "profileHash"];
    if (!command || typeof command !== "object" || isProxy(command) || ![Object.prototype, null].includes(Object.getPrototypeOf(command))) fail("INVALID_COMMAND", "Fill requires an own-data click");
    const fields = Object.getOwnPropertyDescriptors(command);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_COMMAND", "Fill fields must be own data without extras");
    const value = Object.fromEntries(keys.map(key => [key, fields[key].value]));
    if (value.type !== "fillColor" || !Number.isSafeInteger(value.x) || value.x < 0 || value.x >= 80 ||
        !Number.isSafeInteger(value.y) || value.y < 0 || value.y >= 300 || !Number.isInteger(value.color) || value.color < 0 || value.color > 15 ||
        !Number.isInteger(value.pixelX) || value.pixelX < 0 || value.pixelX > 9 || !Number.isInteger(value.pixelY) || value.pixelY < 0 || value.pixelY > 19 ||
        !Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[a-f0-9]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid Fill click");
    return freeze(value);
}

function planFill(before, request, profile) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before filling");
    const click = captureFillInput(request), {state} = before, {columns, rows} = state;
    if (click.profileHash !== state.profileHash) fail("STALE_INPUT", "Fill belongs to other resources");
    if (click.x >= columns || click.y >= rows) fail("OUT_OF_BOUNDS", "Fill seed outside artwork");
    const region = findFillRegion(state, click, profile);
    const unchanged = (code = null) => freeze({snapshot: structuredClone(before), transaction: null,
        diagnostics: code ? [{code, x: click.x, y: click.y}] : [], refused: code !== null});
    if (!region) return unchanged("FILL_BARRIER");
    if (click.color === region.color) return unchanged();
    // Discover connectivity only in the original artwork. A touched approved
    // partial block is deliberately flattened as a whole, not traversed again.
    const partialOwners = new Set();
    for (const {index} of region.writes) {
        const owner = state.cells[index].owner, cell = state.cells[owner];
        const unicode = profile.lookup(cell.bytes).unicode;
        if (cell.bytes.length === 2 && "▁▂▃▄▅▆▇▏▎▍▌▋▊▉".includes(unicode)) partialOwners.add(owner);
    }
    let fullBytes;
    if (partialOwners.size) {
        fullBytes = profile.encodeExact("█");
        const entry = fullBytes && profile.lookup(fullBytes);
        if (!entry || entry.width !== 2 || entry.unicode !== "█") return unchanged("FILL_BLOCK_UNAVAILABLE");
    }
    const remaining = {...region, writes: region.writes.filter(({index}) => !partialOwners.has(state.cells[index].owner))};
    const conversion = click.color > 7 ? planSpaceFillConversions(state, remaining, click.color, profile, partialOwners) : {pairs: [], refused: null};
    if (conversion.refused) return unchanged(conversion.refused);
    const skipped = new Set(conversion.skipped || []);
    const diagnostics = skipped.size ? [{code:"FILL_SKIPPED",x:click.x,y:click.y,count:skipped.size}] : [];
    const changed = conversion.pairs.length || (click.color < 8 && partialOwners.size) ||
        region.writes.some(({index,channels}) => !skipped.has(index) && channels.some(channel =>
            (click.color < 8 || channel === "fg") && state.cells[index][channel] !== click.color));
    if (!changed) return freeze({...unchanged(),diagnostics});
    const after = structuredClone(before);
    for (const {index, channels} of region.writes) for (const channel of channels) {
        if (!skipped.has(index) && (click.color < 8 || channel === "fg")) after.state.cells[index][channel] = click.color;
    }
    for (const {owner, bytes, attrs} of conversion.pairs) {
        after.state.cells[owner] = {owner, bytes: [...bytes], ...attrs[0]};
        after.state.cells[owner + 1] = {owner, bytes: null, ...attrs[1]};
    }
    for (const owner of partialOwners) {
        if (click.color > 7) continue; // Already wholly covered by the re-paired spans.
        after.state.cells[owner].bytes = [...fullBytes];
        after.state.cells[owner].fg = after.state.cells[owner + 1].fg = click.color;
        // Both backgrounds are now invisible, but remain exact history data.
        after.state.cells[owner].bg = state.cells[owner].bg;
        after.state.cells[owner + 1].bg = state.cells[owner + 1].bg;
    }
    if (conversion.pairs.length) {
        after.cursor.x = unitAt(after.state, before.cursor.x, before.cursor.y).x;
        const physicalX = before.selection.x + before.selection.half;
        const unit = unitAt(after.state, physicalX, before.selection.y);
        after.selection.x = unit.x; after.selection.half = physicalX - unit.x;
    }
    validateEditorSnapshot(after, profile);
    return freeze({snapshot: after, transaction: {before: structuredClone(before), after}, diagnostics, refused: false});
}
module.exports = {captureFillInput, planFill};
