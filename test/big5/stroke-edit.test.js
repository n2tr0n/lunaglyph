const test = require("node:test");
const assert = require("node:assert/strict");
const {profile, rendering} = require("./helpers");
const {createBlank} = require("../../app/big5/model");
const {createEditorSnapshot, validateEditorSnapshot} = require("../../app/big5/edit-cursor");
const {planFreehandBatch} = require("../../app/big5/stroke-edit");
const p = profile();
function fixture() {
    const state = structuredClone(createBlank({columns: 8, rows: 2, profile: p, rendering: rendering()}));
    for (const i of [2, 4]) {
        state.cells[i] = {owner: i, bytes: [164, 64], fg: 9, bg: 4, blink: false};
        state.cells[i + 1] = {owner: i, bytes: null, fg: 14, bg: 2, blink: false};
    }
    return createEditorSnapshot(state, {x: 4, y: 0}, p);
}
// Catches continuation snapping and loss of collateral half attributes.
test("ASCII at a physical right half clears only its owner half with the old colours", () => {
    const before = fixture();
    const result = planFreehandBatch(before, {brush: {bytes: [65], fg: 6, bg: 3}, targets: [{x: 3, y: 0}]}, p);
    const want = structuredClone(before);
    want.state.cells[2] = {owner: 2, bytes: [32], fg: 9, bg: 4, blink: false};
    want.state.cells[3] = {owner: 3, bytes: [65], fg: 6, bg: 3, blink: false};
    assert.deepEqual(result.snapshot, want);
    assert.deepEqual(result.transaction, {before, after: want});
    assert.deepEqual(fixture(), before);
    assert.equal(Object.isFrozen(result.snapshot.state.cells[3]), true);
});
// Catches two-neighbor partial overwrite, row shifts and invalid retained context.
test("a pair spanning two old pairs clears both outer halves and repairs context only to its new owner", () => {
    const before = fixture();
    const result = planFreehandBatch(before, {brush: {bytes: [162, 98], fg: 6, bg: 3}, targets: [{x: 3, y: 0}]}, p);
    const want = structuredClone(before);
    want.state.cells.splice(2, 4,
        {owner: 2, bytes: [32], fg: 9, bg: 4, blink: false}, {owner: 3, bytes: [162, 98], fg: 6, bg: 3, blink: false},
        {owner: 3, bytes: null, fg: 6, bg: 3, blink: false}, {owner: 5, bytes: [32], fg: 14, bg: 2, blink: false});
    want.cursor.x = 3; want.selection.x = 3; want.selection.half = 0;
    assert.deepEqual(result.snapshot, want);
    validateEditorSnapshot(result.snapshot, p);
});
test("exact bytes distinguish aliases while identical repeated anchors have no transaction", () => {
    const before = fixture();
    const first = planFreehandBatch(before, {brush: {bytes: [164, 81], fg: 6, bg: 3}, targets: [{x: 0, y: 0}]}, p);
    const same = planFreehandBatch(first.snapshot, {brush: {bytes: [164, 81], fg: 6, bg: 3}, targets: [{x: 0, y: 0}, {x: 0, y: 0}]}, p);
    assert.equal(same.transaction, null);
    assert.deepEqual(same.snapshot, first.snapshot);
    const alias = planFreehandBatch(first.snapshot, {brush: {bytes: [162, 204], fg: 6, bg: 3}, targets: [{x: 0, y: 0}]}, p);
    assert.deepEqual(alias.snapshot.state.cells[0].bytes, [162, 204]);
    assert.notEqual(alias.transaction, null);
});
test("nonfitting anchors are skipped without clamping or wrapping, fitting occupied anchors still overwrite", () => {
    const before = fixture(), targets = [{x: -1, y: 0}, {x: 7, y: 0}, {x: 3, y: 0}];
    const result = planFreehandBatch(before, {brush: {bytes: [162, 98], fg: 6, bg: 3}, targets}, p);
    assert.deepEqual(result.skipped, [{x: -1, y: 0}, {x: 7, y: 0}]);
    assert.deepEqual(result.snapshot.state.cells[3].bytes, [162, 98]);
    assert.deepEqual(result.snapshot.state.cells.slice(6), before.state.cells.slice(6));
    assert.deepEqual(result.diagnostics, []);
});
test("planner refuses malformed brush, bounds, sparse/accessor/named arrays and oversized batches", () => {
    const before = fixture(), brush = {bytes: [65], fg: 6, bg: 3};
    const named = [{x: 0, y: 0}]; named.extra = true;
    const getter = {y: 0}; Object.defineProperty(getter, "x", {enumerable: true, get() { throw Error("getter ran"); }});
    for (const plan of [
        {brush: {...brush, fg: 16}, targets: [{x: 0, y: 0}]},
        {brush: {...brush, bg: 8}, targets: [{x: 0, y: 0}]},
        {brush: {...brush, bytes: [0]}, targets: [{x: 0, y: 0}]},
        {brush, targets: [{x: -2, y: 0}]}, {brush, targets: [{x: 8, y: 0}]},
        {brush, targets: [{x: 0, y: 2}]}, {brush, targets: new Array(1)},
        {brush, targets: named}, {brush, targets: [getter]},
        {brush, targets: Array.from({length: 129}, () => ({x: 0, y: 0}))}
    ]) assert.throws(() => planFreehandBatch(before, plan, p), error => error.code === "INVALID_COMMAND");
});
