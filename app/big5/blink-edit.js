"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail, freeze} = require("./util");
const {validateEditorSnapshot, copyEditorContext} = require("./edit-cursor");
const {captureState, sealState} = require("./model");
const {captureBlinkPlan} = require("./blink-command");
function planBlinkBatch(before, plan, profile) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before painting Blink");
    const {blink, targets} = captureBlinkPlan(plan), base = captureState(before.state, profile);
    const state = {...base, cells: [...base.cells]};
    for (const {x, y} of targets) {
        if (x >= before.state.columns || y >= before.state.rows) fail("INVALID_COMMAND", "Blink target outside artwork");
        const index = y * state.columns + x;
        if (state.cells[index].blink !== blink) state.cells[index] = {...state.cells[index], blink};
    }
    const snapshot = copyEditorContext(before, sealState(state, profile, base));
    return freeze({snapshot, transaction: isDeepStrictEqual(base, state) ? null : {before: copyEditorContext(before, base), after: snapshot}, diagnostics: [], skipped: []});
}
module.exports = {planBlinkBatch};
