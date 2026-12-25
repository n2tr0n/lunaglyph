"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail, freeze} = require("./util");
const {captureEncodedInput} = require("./encoded-input");
const {unitAt, captureState, sealState, writtenSpace, sameCellContent} = require("./model");
const {validateEditorSnapshot, copyEditorContext} = require("./edit-cursor");
const {isProxy} = require("node:util").types;
const {captureDrawingAttrs, uniformDrawingAttrs} = require("./drawing-attributes");

function dataRecord(value, keys) {
    if (!value || isProxy(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected a data record");
    const fields = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(k => !fields[k]?.enumerable || !Object.hasOwn(fields[k], "value"))) fail("INVALID_COMMAND", "Unexpected or accessor fields");
    return Object.fromEntries(keys.map(k => [k, fields[k].value]));
}
function captureTargets(targets) {
    if (!Array.isArray(targets) || Object.getPrototypeOf(targets) !== Array.prototype) fail("INVALID_COMMAND", "Expected target array");
    const fields = Object.getOwnPropertyDescriptors(targets), length = fields.length.value;
    if (length < 1 || length > 128 || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Expected bounded dense targets");
    return Array.from({length}, (_, i) => {
        if (!fields[i]?.enumerable || !Object.hasOwn(fields[i], "value")) fail("INVALID_COMMAND", "Invalid target field");
        const point = dataRecord(fields[i].value, ["x", "y"]);
        if (!Number.isSafeInteger(point.x) || !Number.isSafeInteger(point.y)) fail("INVALID_COMMAND", "Invalid target coordinates");
        return point;
    });
}
function captureBrush(brush) {
    if (isProxy(brush)) fail("INVALID_COMMAND", "Brush must not be a proxy");
    const split = brush && !!Object.getOwnPropertyDescriptor(brush, "attrs");
    const value = dataRecord(brush, ["bytes", ...(split ? ["attrs"] : ["fg", "bg"])]);
    const {bytes} = captureEncodedInput({type: "typeEncoded", bytes: value.bytes, profileHash: "0".repeat(64), documentEpoch: 0});
    const attrs = split ? captureDrawingAttrs(value.attrs, bytes.length) : uniformDrawingAttrs(value.fg, value.bg, bytes.length);
    return freeze({bytes, attrs});
}
function planFreehandBatch(before, plan, profile) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before drawing");
    const value = dataRecord(plan, ["brush", "targets"]), brush = captureBrush(value.brush), targets = captureTargets(value.targets);
    const entry = profile.lookup(brush.bytes);
    if (!entry) fail("INVALID_COMMAND", "Unsupported brush character");
    const base = captureState(before.state, profile), width = entry.width, skipped = [];
    const state = {...base, cells: [...base.cells]};
    for (const {x, y} of targets) {
        if (x < -1 || x >= state.columns || y < 0 || y >= state.rows) fail("INVALID_COMMAND", "Target outside drawing grid");
        if (x < 0 || x + width > state.columns) { skipped.push({x, y}); continue; }
        const start = y * state.columns + x;
        const previous = state.cells[start];
        const owners = new Set(Array.from({length: width}, (_, i) => state.cells[start + i].owner));
        for (const owner of owners) {
            const oldWidth = state.cells[owner].bytes.length;
            for (let i = owner; i < owner + oldWidth; i++) {
                const {fg, bg} = state.cells[i];
                state.cells[i] = {owner: i, bytes: [32], fg, bg, blink: false};
            }
        }
        const next = {owner: start, bytes: [...brush.bytes], ...brush.attrs[0]};
        state.cells[start] = {...next, ...writtenSpace(next.bytes,
            y === state.rows - 1 || previous.explicitSpace === true || !sameCellContent(next, previous))};
        if (width === 2) state.cells[start + 1] = {owner: start, bytes: null, ...brush.attrs[1]};
    }
    sealState(state, profile, base);
    const cursorUnit = unitAt(state, before.cursor.x, before.cursor.y), selectionUnit = unitAt(state, before.selection.x, before.selection.y);
    const snapshot = freeze({state, cursor: {...before.cursor, x: cursorUnit.x},
        selection: {...before.selection, x: selectionUnit.x,
            half: selectionUnit.x === before.selection.x && selectionUnit.width === 2 ? before.selection.half : 0}, rectangle: null});
    validateEditorSnapshot(snapshot, profile);
    return freeze({snapshot, transaction: isDeepStrictEqual(base, state) ? null : {before: copyEditorContext(before, base), after: snapshot}, diagnostics: [], skipped});
}
module.exports = {planFreehandBatch};
