"use strict";
const {isDeepStrictEqual, types:{isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {captureState, sealState} = require("./model");
const {validateEditorSnapshot, copyEditorContext} = require("./edit-cursor");
const {captureColourSelection, colorizeAttrs} = require("./colour-selection");

function dataRecord(value, keys) {
    if (!value || isProxy(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected a data record");
    const fields = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_COMMAND", "Unexpected or accessor fields");
    return Object.fromEntries(keys.map(key => [key, fields[key].value]));
}
function captureTargets(targets) {
    if (isProxy(targets) || !Array.isArray(targets) || Object.getPrototypeOf(targets) !== Array.prototype) fail("INVALID_COMMAND", "Expected target array");
    const fields = Object.getOwnPropertyDescriptors(targets), length = fields.length.value;
    if (length < 1 || length > 128 || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Expected bounded dense targets");
    return Array.from({length}, (_, index) => {
        const field = fields[index];
        if (!field?.enumerable || !Object.hasOwn(field, "value")) fail("INVALID_COMMAND", "Invalid target entry");
        const point = dataRecord(field.value, ["x", "y"]);
        if (!Number.isSafeInteger(point.x) || !Number.isSafeInteger(point.y)) fail("INVALID_COMMAND", "Invalid target coordinates");
        return point;
    });
}
function captureBrush(brush) {
    // Right is opt-in owner-aware targeting. Absence retains physical-cell semantics.
    const split = brush && Object.hasOwn(brush, "right");
    const value = dataRecord(brush, ["paintFg", "paintBg", "fg", "bg", ...(split ? ["right"] : [])]);
    if (typeof value.paintFg !== "boolean" || typeof value.paintBg !== "boolean") fail("INVALID_COMMAND", "Invalid colour brush");
    captureColourSelection({fg:value.fg,bg:value.bg});
    if (split) {
        value.right = captureColourSelection(dataRecord(value.right, ["fg", "bg"]));
    }
    return value;
}
function planColorizeBatch(before, plan, profile, {wholeCharacter = false} = {}) {
    validateEditorSnapshot(before, profile);
    const value = dataRecord(plan, ["brush", "targets"]);
    const brush = captureBrush(value.brush), targets = captureTargets(value.targets);
    const targetOwner = wholeCharacter || !!brush.right;
    const base = captureState(before.state, profile), state = {...base, cells: [...base.cells]};
    for (const {x, y} of targets) {
        if (x < 0 || x >= state.columns || y < 0 || y >= state.rows) fail("INVALID_COMMAND", "Target outside drawing grid");
    }
    if (brush.paintFg || brush.paintBg) for (const {x, y} of targets) {
        const index = y * state.columns + x;
        const owner = targetOwner ? state.cells[index].owner : index;
        const width = targetOwner ? state.cells[owner].bytes.length : 1;
        for (let half = 0; half < width; half++) {
            const cell = {...state.cells[owner + half]}, colors = half && brush.right ? brush.right : brush;
            if (brush.paintFg) cell.fg = colors.fg;
            if (brush.paintBg && brush.right) {
                cell.bg = colors.bg % 8;
            } else if (brush.paintBg) {
                const attrs = colorizeAttrs({fg:colors.fg,bg:colors.bg}, cell.blink);
                cell.bg = attrs.bg; cell.blink = attrs.blink;
            }
            state.cells[owner + half] = cell;
        }
    }
    sealState(state, profile, base);
    const snapshot = freeze(copyEditorContext(before, state));
    validateEditorSnapshot(snapshot, profile);
    const transaction = isDeepStrictEqual(base, state) ? null : {before: copyEditorContext(before, base), after: snapshot};
    return freeze({snapshot, transaction, diagnostics: [], skipped: []});
}
module.exports = {planColorizeBatch};
