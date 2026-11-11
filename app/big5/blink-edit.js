"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail, freeze} = require("./util");
const {validateEditorSnapshot} = require("./edit-cursor");
const {captureBlinkPlan} = require("./blink-command");
function planBlinkBatch(before, plan, profile) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before painting Blink");
    const {blink, targets} = captureBlinkPlan(plan), snapshot = structuredClone(before);
    for (const {x, y} of targets) {
        if (x >= before.state.columns || y >= before.state.rows) fail("INVALID_COMMAND", "Blink target outside artwork");
        snapshot.state.cells[y * before.state.columns + x].blink = blink;
    }
    return freeze({snapshot, transaction: isDeepStrictEqual(before, snapshot) ? null : {before: structuredClone(before), after: snapshot}, diagnostics: [], skipped: []});
}
module.exports = {planBlinkBatch};
