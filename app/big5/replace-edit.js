"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail, freeze} = require("./util");
const {validateEditorSnapshot} = require("./edit-cursor");
const {captureReplacePlan} = require("./replace-command");

function planReplaceBatch(before, plan, profile) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before replacing colours");
    const {from, to, targets} = captureReplacePlan(plan), snapshot = structuredClone(before), seen = new Set();
    for (const {x, y} of targets) {
        if (x >= before.state.columns || y >= before.state.rows) fail("INVALID_COMMAND", "Replace target outside artwork");
        const index = y * before.state.columns + x;
        if (seen.has(index)) continue;
        seen.add(index);
        const cell = snapshot.state.cells[index];
        if (cell.fg === from) cell.fg = to;
        if (cell.bg === from) cell.bg = to % 8;
    }
    validateEditorSnapshot(snapshot, profile);
    return freeze({snapshot, transaction: isDeepStrictEqual(before, snapshot) ? null : {before: structuredClone(before), after: snapshot}, diagnostics: [], skipped: []});
}
module.exports = {planReplaceBatch};
