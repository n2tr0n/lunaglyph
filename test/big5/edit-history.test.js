"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {moveCursor} = require("../../app/big5/edit-cursor");
const {planTextEdit} = require("../../app/big5/text-edit");
const {createEditHistory} = require("../../app/big5/edit-history");
const {editingFixture} = require("./edit-helpers");

function setup() {
    const {state, profile} = editingFixture();
    return {profile, initial: createEditorSnapshot(state, {x: 1, y: 0}, profile)};
}
function edit(initial, profile, command) { return planTextEdit(initial, command, profile); }

for (const operation of ["move", "snapshot", "before", "after", "markSaved"]) test(`history_${operation}_rejects_clone_unstable_context_before_mutation`, () => {
    const {profile, initial} = setup();
    const history = createEditHistory(initial, profile);
    const result = structuredClone(edit(initial, profile, {type: "type", bytes: [65], fg: 7, bg: 0}));
    const bad = structuredClone(operation === "after" ? result.snapshot : initial);
    Object.defineProperty(bad.cursor, "x", {enumerable: false});
    if (operation === "snapshot") { result.snapshot = bad; result.transaction = null; }
    if (operation === "after") result.snapshot = bad;
    if (operation === "before" || operation === "after") result.transaction[operation] = bad;
    assert.throws(() => operation === "move" ? history.move(bad) : operation === "markSaved" ? history.markSaved(bad) : history.commit(result), {code: "INVALID_CONTEXT"});
    assert.deepEqual(history.snapshot(), initial);
    assert.equal(history.isDirty(), false);
    assert.equal(history.canUndo(), false);
    assert.equal(history.canRedo(), false);
    assert.equal(Object.isFrozen(bad.cursor), false);
});

for (const record of ["cursor", "selection"]) {
    const fields = record === "cursor" ? ["x", "y", "preferredX"] : ["x", "y", "half"];
    for (const field of fields) for (const shape of ["hidden", "inherited", "accessor", "hidden-extra", "symbol"]) {
        test(`history_rejects_${record}_${field}_${shape}_atomically`, () => {
            const {profile, initial} = setup();
            const malformed = structuredClone(initial);
            const point = malformed[record];
            if (shape === "hidden") Object.defineProperty(point, field, {enumerable: false});
            if (shape === "inherited") { const value = point[field]; delete point[field]; Object.setPrototypeOf(point, {[field]: value}); }
            if (shape === "accessor") { const value = point[field]; Object.defineProperty(point, field, {get: () => value, enumerable: true}); }
            if (shape === "hidden-extra") Object.defineProperty(point, "extra", {value: 1});
            if (shape === "symbol") point[Symbol("extra")] = 1;
            assert.throws(() => createEditHistory(malformed, profile), {code: "INVALID_CONTEXT"});
            const history = createEditHistory(initial, profile);
            const first = edit(initial, profile, {type: "type", bytes: [65], fg: 7, bg: 0});
            history.commit(first);
            history.commit(edit(history.snapshot(), profile, {type: "type", bytes: [66], fg: 7, bg: 0}));
            history.undo(); // Both undo and redo stacks are populated.
            for (const operation of ["move", "snapshot", "before", "after", "markSaved"]) {
                const current = history.snapshot();
                const bad = {...malformed, state: structuredClone(current.state)};
                const valid = structuredClone(edit(current, profile, {type: "type", bytes: [67], fg: 7, bg: 0}));
                if (operation === "snapshot") valid.snapshot = bad;
                if (operation === "before" || operation === "after") valid.transaction[operation] = bad;
                assert.throws(() => operation === "move" ? history.move(bad) : operation === "markSaved" ? history.markSaved(bad) : history.commit(valid), {code: "INVALID_CONTEXT"});
                assert.strictEqual(history.snapshot(), current);
                assert.equal(history.isDirty(), true);
                assert.equal(history.canUndo(), true);
                assert.equal(history.canRedo(), true);
                assert.equal(Object.isFrozen(bad), false);
                assert.equal(Object.isFrozen(point), false);
            }
            assert.deepEqual(history.redo().state.cells[2].bytes, [66]);
        });
    }
}

for (const bottom of [false, true]) test(`dropped_fallback_${bottom ? "bottom" : "row_end"}_commits_one_entry_and_noop_keeps_redo`, () => {
    const {state, profile} = editingFixture();
    const initial = createEditorSnapshot(state, {x: 5, y: 1}, profile);
    const history = createEditHistory(initial, profile);
    const fallback = {bytes: [63], original: "😀", index: 9};
    const result = edit(initial, profile, {type: "paste", tokens: [{bytes: [65]}, ...(bottom ? [{break: true}] : []), fallback], fg: 7, bg: 0});
    assert.deepEqual(result.diagnostics.find(d => d.code === "SUBSTITUTED_INPUT"), {code: "SUBSTITUTED_INPUT", tokenIndex: 9, original: "😀", x: 5, y: 1});
    assert.deepEqual(history.commit(result), result.snapshot);
    assert.deepEqual(history.undo(), initial);
    assert.equal(history.canUndo(), false);
    assert.equal(history.canRedo(), true);
    const noop = edit(initial, profile, {type: "paste", tokens: [{break: true}, fallback], fg: 7, bg: 0});
    assert.equal(noop.transaction, null);
    assert.deepEqual(noop.diagnostics.find(d => d.code === "SUBSTITUTED_INPUT"), {code: "SUBSTITUTED_INPUT", tokenIndex: 9, original: "😀", x: 5, y: 1});
    history.commit(noop);
    assert.equal(history.isDirty(), false);
    assert.equal(history.canUndo(), false);
    assert.equal(history.canRedo(), true);
    assert.deepEqual(history.redo(), result.snapshot);
});

test("undo_restores_edge_loss_bytes_attrs_and_context", () => {
    const {profile, initial} = setup();
    const state = structuredClone(initial.state);
    state.cells[4] = {owner: 4, bytes: [0xa2, 0x69], fg: 2, bg: 5};
    state.cells[5] = {owner: 4, bytes: null, fg: 6, bg: 1};
    const before = createEditorSnapshot(state, {x: 1, y: 0}, profile);
    const history = createEditHistory(before, profile);
    const result = edit(before, profile, {type: "type", mode: "insert", bytes: [0xa2, 0x69], fg: 7, bg: 3});
    history.commit(result);
    const committed = history.snapshot();
    assert.equal(history.isDirty(), true);
    assert.notDeepEqual(committed.state.cells.slice(4, 6).map(cell => cell.bytes), [[0xa2, 0x69], null]);
    history.move(moveCursor(committed, {type: "right"}, profile));
    assert.deepEqual(history.undo(), before);
    assert.deepEqual(history.redo(), committed);
});

test("paste_undo_is_one_entry", () => {
    const {profile, initial} = setup();
    const history = createEditHistory(initial, profile);
    history.commit(edit(initial, profile, {type: "paste", tokens: [{bytes: [65]}, {bytes: [66]}], fg: 7, bg: 0}));
    assert.equal(history.canUndo(), true);
    history.undo();
    assert.equal(history.canUndo(), false);
    assert.equal(history.canRedo(), true);
});

test("navigation_and_noop_keep_redo_and_saved_identity", () => {
    const {profile, initial} = setup();
    const history = createEditHistory(initial, profile);
    const changed = edit(initial, profile, {type: "type", bytes: [65], fg: 7, bg: 0});
    history.markSaved(initial);
    history.commit(changed);
    assert.equal(history.isDirty(), true);
    history.undo();
    assert.equal(history.isDirty(), false);
    const moved = moveCursor(initial, {type: "right"}, profile);
    history.move(moved);
    assert.equal(history.isDirty(), false);
    history.commit(edit(moved, profile, {type: "paste", tokens: [], fg: 7, bg: 0}));
    assert.deepEqual(history.snapshot(), moved);
    assert.equal(history.canRedo(), true);
    history.commit(edit(moved, profile, {type: "enter", fg: 7, bg: 0}));
    assert.equal(history.canRedo(), true);
    assert.equal(history.canRedo(), true);
    assert.deepEqual(history.redo(), changed.snapshot);
    assert.equal(history.isDirty(), true);
    history.undo();
    assert.equal(history.canRedo(), true);
    history.commit(edit(history.snapshot(), profile, {type: "type", bytes: [66], fg: 7, bg: 0}));
    assert.equal(history.canRedo(), false);
});

test("stale_or_fabricated_transactions_reject_atomically", () => {
    const {profile, initial} = setup();
    const history = createEditHistory(initial, profile);
    const valid = edit(initial, profile, {type: "type", bytes: [65], fg: 7, bg: 0});
    history.commit(valid);
    history.undo();
    const alteredBefore = moveCursor(initial, {type: "right"}, profile);
    const alteredAfter = moveCursor(valid.snapshot, {type: "right"}, profile);
    const cases = [
        {...valid, transaction: {...valid.transaction, before: alteredBefore}},
        {...valid, transaction: {...valid.transaction, after: alteredAfter}},
        {...valid, transaction: {...valid.transaction, after: initial}}
    ];
    for (const forged of cases) {
        const before = history.snapshot(), dirty = history.isDirty();
        const undo = history.canUndo(), redo = history.canRedo();
        assert.throws(() => history.commit(forged), {code: "INVALID_TRANSACTION"});
        assert.deepEqual(history.snapshot(), before);
        assert.equal(history.isDirty(), dirty);
        assert.equal(history.canUndo(), undo);
        assert.equal(history.canRedo(), redo);
    }
});

test("malformed_diagnostics_reject_without_changing_any_history_state", () => {
    const {profile, initial} = setup();
    const history = createEditHistory(initial, profile);
    const valid = edit(initial, profile, {type: "enter", fg: 7, bg: 0});
    const moved = moveCursor(initial, {type: "right"}, profile);
    const malformed = [
        [{code: "NOT_A_DIAGNOSTIC", x: 0, y: 0}],
        [{code: "ROW_END", x: 0, y: 0, extra: true}],
        [null],
        Object.assign([], {1: {code: "ROW_END", x: 0, y: 0}, length: 2}),
        undefined
    ];
    for (const diagnostics of malformed) {
        const result = {...valid, snapshot: moved, transaction: null, diagnostics};
        const before = history.snapshot(), dirty = history.isDirty();
        const undo = history.canUndo(), redo = history.canRedo();
        assert.throws(() => history.commit(result), {code: "INVALID_TRANSACTION"});
        assert.deepEqual(history.snapshot(), before);
        assert.equal(history.isDirty(), dirty);
        assert.equal(history.canUndo(), undo);
        assert.equal(history.canRedo(), redo);
    }
});

test("commit_accepts_planner_bottom_truncation_at_one_past_last_column", () => {
    const {state, profile} = editingFixture();
    const initial = createEditorSnapshot(state, {x: 5, y: 1}, profile);
    const result = edit(initial, profile, {type: "paste", tokens: [{bytes: [65]}, {break: true}, {bytes: [66]}], fg: 7, bg: 0});
    assert.equal(result.transaction !== null, true);
    assert.deepEqual(result.diagnostics.map(d => [d.code, d.x, d.y]), [["BOTTOM_TRUNCATION", 6, 1], ["BOTTOM_TRUNCATION", 6, 1]]);
    const history = createEditHistory(initial, profile);
    assert.deepEqual(history.commit(result), result.snapshot);
    assert.equal(history.canUndo(), true);
});

test("marking_older_snapshot_saved_while_newer_document_is_current_preserves_context_and_stacks", () => {
    const {profile, initial} = setup();
    const history = createEditHistory(initial, profile);
    const result = edit(initial, profile, {type: "type", bytes: [65], fg: 7, bg: 0});
    history.commit(result);
    const snapshot = history.snapshot();
    const canUndo = history.canUndo(), canRedo = history.canRedo();
    assert.equal(history.isDirty(), true);
    history.markSaved(initial);
    assert.deepEqual(history.snapshot(), snapshot);
    assert.equal(history.canUndo(), canUndo);
    assert.equal(history.canRedo(), canRedo);
    assert.equal(history.isDirty(), true);
});

test("peek_undo_and_redo_return_immutable_full_targets_without_changing_history", () => {
    const {profile, initial} = setup();
    const history = createEditHistory(initial, profile);
    const first = edit(initial, profile, {type: "type", bytes: [65], fg: 7, bg: 0});
    history.commit(first);
    history.commit(edit(history.snapshot(), profile, {type: "type", bytes: [66], fg: 6, bg: 1}));
    history.undo();
    history.move(moveCursor(history.snapshot(), {type: "right"}, profile));
    const snapshot = history.snapshot();
    const flags = [history.canUndo(), history.canRedo(), history.isDirty()];
    const undo = history.peekUndo(), redo = history.peekRedo();
    assert.deepEqual(undo, initial);
    assert.deepEqual(redo.state.cells[2].bytes, [66]);
    assert(Object.isFrozen(undo) && Object.isFrozen(undo.state) && Object.isFrozen(undo.cursor));
    assert.deepEqual(history.peekRedo(), redo);
    assert.deepEqual([history.canUndo(), history.canRedo(), history.isDirty()], flags);
    assert.deepEqual(history.snapshot(), snapshot);
    assert.deepEqual(history.redo(), redo);
});
