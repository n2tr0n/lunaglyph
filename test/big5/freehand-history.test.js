const test = require("node:test");
const assert = require("node:assert/strict");
const {profile, rendering} = require("./helpers");
const {createBlank} = require("../../app/big5/model");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {createEditHistory} = require("../../app/big5/edit-history");
const {createHistory} = require("../../app/big5/history");
test("effective dirty queries compare candidate artwork against the existing checkpoint without moving history", () => {
    const p = profile(), state = createBlank({columns: 8, rows: 1, profile: p, rendering: rendering()});
    const before = createEditorSnapshot(state, {}, p), candidate = structuredClone(before);
    candidate.state.cells[3] = {owner: 3, bytes: [65], fg: 6, bg: 3, blink: false};
    const history = createHistory(state), edits = createEditHistory(before, p);
    assert.equal(history.isDirty(candidate.state), true); assert.equal(edits.isDirty(candidate), true);
    assert.deepEqual(edits.snapshot(), before); assert.equal(edits.canUndo(), false);
    assert.equal(edits.isDirty(), false); assert.equal(history.isDirty(), false);
    assert.throws(() => edits.isDirty({...candidate, cursor: {x: -1, y: 0, preferredX: 0}}));
});
