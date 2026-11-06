"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail, freeze} = require("./util");
const {validateState} = require("./model");
const {validateEditorSnapshot} = require("./edit-cursor");

function dataRecord(value, keys) {
    if (!value || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected a data record");
    const fields = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_COMMAND", "Unexpected or accessor fields");
    return Object.fromEntries(keys.map(key => [key, fields[key].value]));
}
function captureTargets(targets) {
    if (!Array.isArray(targets) || Object.getPrototypeOf(targets) !== Array.prototype) fail("INVALID_COMMAND", "Expected target array");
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
    if (typeof value.paintFg !== "boolean" || typeof value.paintBg !== "boolean" ||
        !Number.isInteger(value.fg) || value.fg < 0 || value.fg > 15 ||
        !Number.isInteger(value.bg) || value.bg < 0 || value.bg > 7) fail("INVALID_COMMAND", "Invalid colour brush");
    if (split) {
        value.right = dataRecord(value.right, ["fg", "bg"]);
        if (!Number.isInteger(value.right.fg) || value.right.fg < 0 || value.right.fg > 15 || !Number.isInteger(value.right.bg) || value.right.bg < 0 || value.right.bg > 7) fail("INVALID_COMMAND", "Invalid Right colours");
    }
    return value;
}
function planColorizeBatch(before, plan, profile) {
    validateEditorSnapshot(before, profile);
    const value = dataRecord(plan, ["brush", "targets"]);
    const brush = captureBrush(value.brush), targets = captureTargets(value.targets);
    const state = structuredClone(before.state);
    for (const {x, y} of targets) {
        if (x < 0 || x >= state.columns || y < 0 || y >= state.rows) fail("INVALID_COMMAND", "Target outside drawing grid");
    }
    if (brush.paintFg || brush.paintBg) for (const {x, y} of targets) {
        const index = y * state.columns + x;
        const owner = brush.right ? state.cells[index].owner : index;
        const width = brush.right ? state.cells[owner].bytes.length : 1;
        for (let half = 0; half < width; half++) {
            const cell = state.cells[owner + half], colors = half ? brush.right : brush;
            if (brush.paintFg) cell.fg = colors.fg;
            if (brush.paintBg) cell.bg = colors.bg;
        }
    }
    validateState(state, profile);
    const snapshot = freeze({...structuredClone(before), state});
    validateEditorSnapshot(snapshot, profile);
    const transaction = isDeepStrictEqual(before, snapshot) ? null : {before: structuredClone(before), after: snapshot};
    return freeze({snapshot, transaction, diagnostics: [], skipped: []});
}
module.exports = {planColorizeBatch};
