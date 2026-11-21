const test = require("node:test");
const assert = require("node:assert/strict");
const {createHistory} = require("../../app/big5/history");
const {createBlank, unitAt} = require("../../app/big5/model");
const {applyOperation} = require("../../app/big5/operations");
const {profile, rendering} = require("./helpers");
const p = profile();
const blank = () => createBlank({columns: 4, rows: 1, profile: p, rendering: rendering()});
const edit = (h, op) => h.commit(applyOperation(h.snapshot(), op, p));

test("complete undo/redo restores aliases, ownership and both half colours", () => {
    const before = blank();
    const h = createHistory(before);
    edit(h, {type: "place", x: 0, y: 0, bytes: [0xa2, 0xcc], attrs: [{fg: 15, bg: 1, blink: false}, {fg: 8, bg: 7, blink: false}]});
    assert.deepEqual(unitAt(h.snapshot(), 0, 0).bytes, [0xa2, 0xcc]);
    edit(h, {type: "colors", x: 1, y: 0, target: "right", fg: 2, bg: 3});
    edit(h, {type: "replace", x: 1, y: 0, bytes: [0xa4, 0x51]});
    const after = h.snapshot();
    assert.deepEqual(unitAt(after, 1, 0).attrs, [{fg: 15, bg: 1, blink: false}, {fg: 2, bg: 3, blink: false}]);
    h.undo();
    assert.deepEqual(unitAt(h.snapshot(), 0, 0).bytes, [0xa2, 0xcc]);
    h.undo(); h.undo();
    assert.deepEqual(h.snapshot(), before);
    assert.equal(h.canUndo(), false);
    assert.equal(h.isDirty(), false);
    h.redo(); h.redo(); h.redo();
    assert.deepEqual(h.snapshot(), after);
    assert.equal(h.canRedo(), false);
});

test("no-op edits keep redo; a real new branch clears redo", () => {
    const h = createHistory(blank());
    edit(h, {type: "place", x: 0, y: 0, bytes: [65]});
    h.undo();
    edit(h, {type: "colors", x: 0, y: 0, target: "whole", fg: 7});
    assert.equal(h.canRedo(), true);
    assert.equal(h.canUndo(), false);
    assert.equal(h.isDirty(), false);
    edit(h, {type: "place", x: 1, y: 0, bytes: [66]});
    assert.equal(h.canRedo(), false);
    assert.deepEqual(unitAt(h.snapshot(), 0, 0).bytes, [32]);
});

test("saved checkpoint refers to the saved snapshot, not a newer edit", () => {
    const h = createHistory(blank());
    edit(h, {type: "place", x: 0, y: 0, bytes: [65]});
    const saved = h.snapshot();
    edit(h, {type: "place", x: 1, y: 0, bytes: [66]});
    h.markSaved(saved);
    assert.equal(h.isDirty(), true);
    h.undo();
    assert.equal(h.isDirty(), false);
    h.redo();
    assert.equal(h.isDirty(), true);
    const reopened = createHistory(saved);
    assert.equal(reopened.canUndo(), false);
    assert.equal(reopened.canRedo(), false);
    assert.equal(reopened.isDirty(), false);
    edit(reopened, {type: "colors", x: 0, y: 0, target: "whole", bg: 2});
    reopened.undo();
    assert.deepEqual(reopened.snapshot(), saved);
});

test("reordered JSON metadata has the same saved identity", () => {
    const state = blank();
    const h = createHistory(state);
    const reordered = Object.fromEntries(Object.entries(structuredClone(state)).reverse());
    reordered.rendering = Object.fromEntries(Object.entries(reordered.rendering).reverse());
    h.markSaved(reordered);
    assert.equal(h.isDirty(), false);
});

test("stale or fabricated transactions cannot overwrite current history", () => {
    const h = createHistory(blank());
    const stale = applyOperation(h.snapshot(), {type: "place", x: 0, y: 0, bytes: [65]}, p);
    edit(h, {type: "place", x: 1, y: 0, bytes: [66]});
    const current = h.snapshot();
    assert.throws(() => h.commit(stale), {code: "INVALID_TRANSACTION"});
    assert.throws(() => h.commit({state: stale.state, transaction: null}), {code: "INVALID_TRANSACTION"});
    assert.equal(h.snapshot(), current);
});
