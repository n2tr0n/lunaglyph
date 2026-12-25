"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createEditHistory} = require("../../app/big5/edit-history");
const {createEditorSnapshot, moveCursor} = require("../../app/big5/edit-cursor");
const {planTextEdit} = require("../../app/big5/text-edit");
const {createRectangle} = require("../../app/big5/selection");
const {editingFixture} = require("./edit-helpers");

function setup() {
    const {state, profile} = editingFixture();
    const initial = structuredClone(createEditorSnapshot(state, {}, profile));
    return {initial, profile, history: createEditHistory(initial, profile)};
}
const plan = (h, p, bytes = [65]) => planTextEdit(h.snapshot(), {type: "type", bytes, fg: 7, bg: 0}, p);
function frozen(value) {
    if (value && typeof value === "object") {
        assert.equal(Object.isFrozen(value), true);
        for (const child of Object.values(value)) frozen(child);
    }
}

// Break caught: duplicate history snapshots/peek copies reintroduce full-document work.
test("current, entries and peeks reuse the same detached immutable snapshots", () => {
    const {initial, profile, history: h} = setup(), captured = structuredClone(initial);
    const start = h.snapshot(), result = structuredClone(plan(h, profile));
    const expected = structuredClone(result.snapshot), end = h.commit(result);
    assert.strictEqual(h.peekUndo(), start);
    assert.strictEqual(h.peekUndo(), start);
    assert.strictEqual(h.undo(), start);
    assert.strictEqual(h.peekRedo(), end);
    assert.strictEqual(h.peekRedo(), end);
    assert.strictEqual(h.redo(), end);
    frozen(start); frozen(end);
    assert.deepEqual(initial, captured);
    assert.equal(Object.isFrozen(initial.state.cells), false);
    assert.equal(Object.isFrozen(result.snapshot.cursor), false);
    result.snapshot.state.cells[0].bytes[0] = 66;
    result.snapshot.cursor.x = 5;
    assert.deepEqual(h.snapshot(), expected);
    assert.throws(() => { h.peekUndo().state.cells[1].fg = 8; }, TypeError);
});

// Break caught: context-only operations duplicate document state or retain caller context.
for (const operation of ["move", "no-op"]) test(`${operation} shares only owned document state after equality checks`, () => {
    const {profile, history: h} = setup(), before = h.snapshot();
    const rect = createRectangle(before.state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
    const candidate = structuredClone(moveCursor(before, {type: "point", x: 2, y: 0}, profile));
    candidate.rectangle = structuredClone(rect); candidate.selection.half = 1;
    const expected = structuredClone(candidate);
    const next = operation === "move" ? h.move(candidate) : h.commit({snapshot: candidate, transaction: null, diagnostics: []});
    assert.strictEqual(next.state, before.state);
    assert.deepEqual(next, expected);
    assert.notStrictEqual(next.cursor, candidate.cursor);
    assert.notStrictEqual(next.rectangle.footprint.mask, candidate.rectangle.footprint.mask);
    candidate.cursor.preferredX = 5; candidate.rectangle.footprint.mask[0] = true;
    assert.deepEqual(next, expected); frozen(next);
});

// Break caught: repeated snapshot aliases within a single commit repeat full admission.
test("aliased result and after snapshots are admitted once per call, not once per field", () => {
    const {state, profile: actual} = editingFixture(); let lookups = 0;
    const profile = Object.freeze({...actual, lookup(bytes) { lookups++; return actual.lookup(bytes); }});
    function commit(distinct) {
        const h = createEditHistory(createEditorSnapshot(state, {}, profile), profile);
        const result = structuredClone(plan(h, profile));
        if (distinct) result.transaction.after = structuredClone(result.snapshot);
        const before = lookups, end = h.commit(result);
        return {calls: lookups - before, end};
    }
    const alias = commit(false), distinct = commit(true);
    assert.deepEqual(alias.end, distinct.end);
    assert(alias.calls < distinct.calls, "shared input reference must avoid duplicate mapping validation");
});

// Break caught: using last artwork context instead of context at the actual edit start.
test("navigation after Undo and a new branch restores exact shaped edit-start context", () => {
    const {profile, history: h} = setup();
    h.commit(plan(h, profile)); h.commit(plan(h, profile, [66])); h.undo();
    const navigation = structuredClone(moveCursor(h.snapshot(), {type: "point", x: 1, y: 1}, profile));
    navigation.selection.half = 1;
    navigation.rectangle = structuredClone(createRectangle(navigation.state, {x: 0, y: 0}, {x: 2, y: 1}, profile));
    const before = h.move(navigation), expected = structuredClone(before);
    const after = h.commit(plan(h, profile, [67]));
    assert.equal(h.canRedo(), false);
    assert.deepEqual(h.undo(), expected);
    assert.deepEqual(h.snapshot().cursor, {x: 0, y: 1, preferredX: 1});
    assert.deepEqual(h.snapshot().selection, {x: 0, y: 1, half: 1});
    assert.deepEqual(h.redo(), after);
});

// Break caught: ref-only consistency checks reject valid independently cloned data.
test("distinct equal after values with reordered metadata remain admissible", () => {
    const {profile, history: h} = setup(), result = structuredClone(plan(h, profile));
    result.transaction.after = structuredClone(result.snapshot);
    result.transaction.after.state.rendering = Object.fromEntries(Object.entries(result.snapshot.state.rendering).reverse());
    assert.deepEqual(h.commit(result), result.snapshot);
    h.markSaved(result.transaction.after);
    assert.equal(h.isDirty(), false);
    const bad = structuredClone(plan(h, profile, [66]));
    bad.transaction.after = structuredClone(bad.transaction.after);
    bad.transaction.after.cursor.preferredX = 5;
    assert.throws(() => h.commit(bad), {code: "INVALID_TRANSACTION"});
});

// Break caught: a persistent external admission cache trusts objects mutated later.
test("external snapshots reused across calls are revalidated despite alias reuse", () => {
    const {profile, history: h} = setup(), result = structuredClone(plan(h, profile));
    h.commit(result); h.undo();
    result.snapshot.cursor.x = -1;
    assert.throws(() => h.commit(result), {code: "INVALID_CONTEXT"});
    assert.equal(h.canRedo(), true); assert.equal(h.isDirty(), false);
    result.snapshot.cursor.x = 1;
    result.snapshot.state.cells[0].bytes[0] = 66;
    assert.deepEqual(h.commit(result).state.cells[0].bytes, [66]);
});

// Break caught: saved identity tracks revisions, references or current instead of content.
test("a new edit recreating an old saved document is clean after delayed save completion", () => {
    const {profile, history: h} = setup();
    const saved = h.commit(plan(h, profile));
    const next = structuredClone(h.snapshot()); next.state.cells[0].bytes = [66];
    h.commit({snapshot: next, transaction: {before: h.snapshot(), after: next}, diagnostics: []});
    h.markSaved(saved); assert.equal(h.isDirty(), true);
    const reverted = structuredClone(h.snapshot()); reverted.state.cells[0].bytes = [65];
    h.commit({snapshot: reverted, transaction: {before: h.snapshot(), after: reverted}, diagnostics: []});
    assert.equal(h.isDirty(), false); h.undo(); assert.equal(h.isDirty(), true);
    h.redo(); assert.equal(h.isDirty(), false);
});

// Break caught: rejection mutates history/checkpoint before all admission completes.
for (const kind of ["after", "diagnostics", "stale-context", "null-changed", "unchanged-transaction"]) test(`${kind} failure preserves both stacks, current and saved identity`, () => {
    const {profile, history: h} = setup();
    h.commit(plan(h, profile)); h.markSaved(h.snapshot());
    h.commit(plan(h, profile, [66])); h.undo();
    const current = h.snapshot(), previous = h.peekUndo(), following = h.peekRedo();
    assert.equal(h.isDirty(), false);
    const result = structuredClone(plan(h, profile, [67]));
    if (kind === "after") result.transaction.after = {...result.transaction.after, cursor: {...result.transaction.after.cursor, x: -1}};
    if (kind === "diagnostics") result.diagnostics = [{code: "UNKNOWN", x: 0, y: 0}];
    if (kind === "stale-context") result.transaction.before.cursor.preferredX = 5;
    if (kind === "null-changed") result.transaction = null;
    if (kind === "unchanged-transaction") { result.snapshot = current; result.transaction = {before: current, after: current}; }
    assert.throws(() => h.commit(result), {code: kind === "after" ? "INVALID_CONTEXT" : "INVALID_TRANSACTION"});
    assert.strictEqual(h.snapshot(), current);
    assert.strictEqual(h.peekUndo(), previous); assert.strictEqual(h.peekRedo(), following);
    assert.equal(h.canUndo(), true); assert.equal(h.canRedo(), true); assert.equal(h.isDirty(), false);
    assert.deepEqual(h.redo().state.cells[1].bytes, [66]);
});
