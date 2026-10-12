const test = require("node:test");
const assert = require("node:assert/strict");
const {profile, rendering} = require("./helpers");
const {createBlank} = require("../../app/big5/model");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {planColorizeBatch} = require("../../app/big5/colorize-edit");
const p = profile();

function fixture() {
    const state = structuredClone(createBlank({columns: 6, rows: 2, profile: p, rendering: rendering()}));
    state.cells[2] = {owner: 2, bytes: [162, 98], fg: 9, bg: 4};
    state.cells[3] = {owner: 2, bytes: null, fg: 14, bg: 2};
    state.cells[4] = {owner: 4, bytes: [162, 204], fg: 5, bg: 1}; // exact-byte alias
    state.cells[5] = {owner: 4, bytes: null, fg: 5, bg: 1};
    return createEditorSnapshot(state, {x: 3, y: 0}, p);
}
const brush = (overrides = {}) => ({paintFg: true, paintBg: false, fg: 6, bg: 3, ...overrides});

test("paints continuation foreground physically without changing its owner or other half", () => {
    const before = fixture(), result = planColorizeBatch(before, {brush: brush(), targets: [{x: 3, y: 0}]}, p);
    const want = structuredClone(before);
    want.state.cells[3].fg = 6;
    assert.deepEqual(result.snapshot, want);
    assert.deepEqual(result.transaction, {before, after: want});
    assert.deepEqual(result.snapshot.state.cells[2], {owner: 2, bytes: [162, 98], fg: 9, bg: 4});
    assert.deepEqual(result.snapshot.state.cells[3], {owner: 2, bytes: null, fg: 6, bg: 2});
    assert.deepEqual(result.diagnostics, []);
    assert.deepEqual(result.skipped, []);
    assert.equal(Object.isFrozen(result.snapshot.state.cells[3]), true);
    assert.equal(before.state.cells[3].fg, 14);
});

test("paints only background or both channels, including spaces and ASCII", () => {
    const before = fixture();
    const bg = planColorizeBatch(before, {brush: brush({paintFg: false, paintBg: true}), targets: [{x: 3, y: 0}, {x: 0, y: 0}]}, p);
    assert.deepEqual(bg.snapshot.state.cells[3], {owner: 2, bytes: null, fg: 14, bg: 3});
    assert.deepEqual(bg.snapshot.state.cells[0], {owner: 0, bytes: [32], fg: 7, bg: 3});
    const both = planColorizeBatch(before, {brush: brush({paintBg: true}), targets: [{x: 1, y: 0}]}, p);
    assert.deepEqual(both.snapshot.state.cells[1], {owner: 1, bytes: [32], fg: 6, bg: 3});
    assert.deepEqual(both.snapshot.cursor, before.cursor);
    assert.deepEqual(both.snapshot.selection, before.selection);
    assert.deepEqual(both.snapshot.state.cells[4].bytes, [162, 204]);
});

test("both-off, equal colours, and duplicate targets preserve no-op identity", () => {
    const before = fixture();
    for (const b of [brush({paintFg: false, paintBg: false}), brush({fg: 14})]) {
        const result = planColorizeBatch(before, {brush: b, targets: [{x: 3, y: 0}, {x: 3, y: 0}]}, p);
        assert.equal(result.transaction, null);
        assert.deepEqual(result.snapshot, before);
        assert.deepEqual(result.diagnostics, []);
        assert.deepEqual(result.skipped, []);
    }
});

test("validates every strict field and target even when both channels are off", () => {
    const before = fixture(), good = brush({paintFg: false, paintBg: false});
    const named = [{x: 0, y: 0}]; named.extra = 1;
    const sparse = new Array(1);
    const getter = {y: 0}; Object.defineProperty(getter, "x", {enumerable: true, get() { throw Error("getter ran"); }});
    const badBrush = {...good, fg: 16};
    const plans = [
        {brush: badBrush, targets: [{x: 0, y: 0}]},
        {brush: {...good, bg: 8}, targets: [{x: 0, y: 0}]},
        {brush: {...good, paintFg: 1}, targets: [{x: 0, y: 0}]},
        {brush: {...good, extra: true}, targets: [{x: 0, y: 0}]},
        {brush: good, targets: [{x: -1, y: 0}]},
        {brush: good, targets: [{x: 6, y: 0}]},
        {brush: good, targets: [{x: 0, y: 2}]},
        {brush: good, targets: sparse}, {brush: good, targets: named}, {brush: good, targets: [getter]},
        {brush: good, targets: [{x: 0, y: 0, z: 1}]},
        {brush: good, targets: Array.from({length: 129}, () => ({x: 0, y: 0}))}
    ];
    for (const plan of plans) assert.throws(() => planColorizeBatch(before, plan, p), error => error.code === "INVALID_COMMAND");
});

test("last physical cell paints without wrapping and keeps complete editor context", () => {
    const before = fixture(), result = planColorizeBatch(before, {brush: brush({paintBg: true}), targets: [{x: 5, y: 1}]}, p);
    assert.deepEqual(result.snapshot.state.cells[11], {owner: 11, bytes: [32], fg: 6, bg: 3});
    assert.deepEqual(result.snapshot.cursor, before.cursor);
    assert.deepEqual(result.snapshot.selection, before.selection);
    assert.deepEqual(result.snapshot.state.rendering, before.state.rendering);
    assert.deepEqual(result.snapshot.state.source, before.state.source);
});
