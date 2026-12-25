"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {moveCursor} = require("../../app/big5/edit-cursor");
const {planTextEdit} = require("../../app/big5/text-edit");
const {createEditHistory} = require("../../app/big5/edit-history");
const {editingFixture} = require("./edit-helpers");
const {createRectangle} = require("../../app/big5/selection");
const {extractBlock, planBlockEdit, getBlockEditMetadata} = require("../../app/big5/block-edit");

test("task2_fix1_block_noops_preserve_populated_redo_and_saved_identity_with_literal_contexts", () => {
    const {state, profile} = editingFixture();
    const rectangle = createRectangle(state, {x: 0, y: 0}, {x: 0, y: 0}, profile);
    const initial = structuredClone(createEditorSnapshot(state, {x: 2, y: 0}, profile, rectangle));
    initial.selection.half = 1;
    const history = createEditHistory(initial, profile);
    history.markSaved(initial);
    const pair = extractBlock(state, {x: 1, y: 0, columns: 2, rows: 1}, profile);
    const space = extractBlock(state, rectangle, profile);
    const changed = planBlockEdit(initial, {type: "placeBlock", block: pair, x: 3, y: 0}, profile);
    history.commit(changed);
    assert.equal(history.isDirty(), true);
    assert.deepEqual(history.undo(), initial);
    const pairFootprint = {x: 1, y: 0, columns: 2, rows: 1, mask: [true, true]};
    const cases = [
        {command: {type: "placeBlock", block: pair, x: 20, y: 20}, cursor: {x: 1, y: 0, preferredX: 1}, selection: {x: 1, y: 0, half: 0}, rectangle: null, metadata: {spill: [], placed: null, omittedUnits: 1, clipped: true}},
        {command: {type: "moveRectangle", source: rectangle, block: space, x: -20, y: -20}, cursor: {x: 1, y: 0, preferredX: 1}, selection: {x: 1, y: 0, half: 0}, rectangle: null, metadata: {spill: [], placed: null, omittedUnits: 1, clipped: true}},
        {command: {type: "placeBlock", block: pair, x: 1, y: 0}, cursor: {x: 1, y: 0, preferredX: 1}, selection: {x: 1, y: 0, half: 0}, rectangle: {anchor: {x: 1, y: 0}, focus: {x: 1, y: 0}, bounds: {x: 1, y: 0, columns: 2, rows: 1}, footprint: pairFootprint}, metadata: {spill: [], placed: pairFootprint, omittedUnits: 0, clipped: false}},
        {command: {type: "clearRectangle"}, cursor: {x: 0, y: 0, preferredX: 0}, selection: {x: 0, y: 0, half: 0}, rectangle, metadata: {spill: [], placed: null, omittedUnits: 0, clipped: false}}
    ];
    for (const c of cases) {
        // Restore only navigation context; no-op commits must not erase redo.
        history.move(initial);
        const result = planBlockEdit(history.snapshot(), c.command, profile);
        const expected = {state, cursor: c.cursor, selection: c.selection, rectangle: c.rectangle};
        assert.equal(result.transaction, null);
        assert.deepEqual(result.snapshot, expected);
        assert.deepEqual(getBlockEditMetadata(result), c.metadata);
        assert.deepEqual(history.commit(result), expected);
        assert.notStrictEqual(result.snapshot.state.cells, initial.state.cells);
        assert.equal(history.canUndo(), false);
        assert.equal(history.canRedo(), true);
        assert.equal(history.isDirty(), false);
        assert.deepEqual(history.peekRedo(), changed.snapshot);
    }
    assert.deepEqual(history.redo(), changed.snapshot);
    assert.equal(history.isDirty(), true);
});

test("task2_fix1_empty_move_clears_source_restores_full_half_preferred_context_through_history", () => {
    const {state, profile} = editingFixture();
    const source = createRectangle(state, {x: 1, y: 0}, {x: 2, y: 0}, profile);
    const initial = structuredClone(createEditorSnapshot(state, {x: 1, y: 1}, profile, source));
    initial.selection.half = 1;
    const block = extractBlock(state, source, profile);
    const result = planBlockEdit(initial, {type: "moveRectangle", source, block, x: 0, y: 20}, profile);
    const expectedState = structuredClone(state);
    expectedState.cells[1] = {owner: 1, bytes: [32], fg: 7, bg: 0, blink: false};
    expectedState.cells[2] = {owner: 2, bytes: [32], fg: 7, bg: 0, blink: false};
    const expected = {state: expectedState, cursor: {x: 0, y: 1, preferredX: 0}, selection: {x: 0, y: 1, half: 0}, rectangle: null};
    assert.deepEqual(initial.cursor, {x: 0, y: 1, preferredX: 1});
    assert.deepEqual(initial.selection, {x: 0, y: 1, half: 1});
    assert.deepEqual(result.snapshot, expected);
    assert.deepEqual(result.transaction, {before: initial, after: expected});
    assert.deepEqual(getBlockEditMetadata(result), {spill: [], placed: null, omittedUnits: 1, clipped: true});
    const history = createEditHistory(initial, profile);
    assert.deepEqual(history.commit(result), expected);
    assert.deepEqual(history.undo(), initial);
    assert.deepEqual(history.redo(), expected);
});

for (const entry of ["initial", "move", "markSaved", "snapshot", "before", "after"]) test(`shaped_history_${entry}_rejects_inconsistent_geometry_atomically`, () => {
    const {state, profile} = editingFixture();
    const rectangle = createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
    const initial = createEditorSnapshot(state, {x: 1, y: 0}, profile, rectangle);
    const history = createEditHistory(initial, profile);
    const result = structuredClone(planTextEdit(initial, {type: "type", bytes: [65], fg: 7, bg: 0}, profile));
    const bad = structuredClone(initial);
    bad.rectangle.bounds = {x: 5, y: 1, columns: 1, rows: 1};
    if (entry === "snapshot") { result.snapshot = bad; result.transaction = null; }
    if (entry === "before" || entry === "after") result.transaction[entry] = bad;
    assert.throws(() => entry === "initial" ? createEditHistory(bad, profile) : entry === "move" ? history.move(bad) : entry === "markSaved" ? history.markSaved(bad) : history.commit(result), {code: "INVALID_CONTEXT"});
    assert.deepEqual(history.snapshot(), initial);
    assert.equal(history.canUndo(), false);
    assert.equal(history.canRedo(), false);
    assert.equal(history.isDirty(), false);
    assert.equal(Object.isFrozen(bad.rectangle), false);
});

test("shaped_history_restores_exact_cleared_and_postplacement_masks_half_and_preferred_column", () => {
    const {state, profile} = editingFixture();
    const rectangle = createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
    const before = structuredClone(createEditorSnapshot(state, {x: 2, y: 0}, profile, rectangle));
    before.selection.half = 1;
    const cleared = structuredClone(before);
    for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) if (rectangle.footprint.mask[row * 3 + col]) {
        const i = row * 6 + col;
        cleared.state.cells[i] = {owner: i, bytes: [32], fg: 7, bg: 0, blink: false};
    }
    cleared.selection.half = 0;
    const history = createEditHistory(before, profile);
    const expectedBefore = structuredClone(before), expectedCleared = structuredClone(cleared);
    history.commit({snapshot: cleared, transaction: {before, after: cleared}, diagnostics: []});
    before.rectangle.footprint.mask[0] = true;
    cleared.rectangle.footprint.mask[0] = true;
    assert.deepEqual(history.snapshot(), expectedCleared);
    assert.deepEqual(history.undo(), expectedBefore);
    assert.deepEqual(history.redo(), expectedCleared);
    assert.deepEqual(history.snapshot().rectangle.footprint.mask, [false, true, true, true, true, false]);
    const placed = structuredClone(history.snapshot());
    placed.state.cells[3].bytes = [65];
    placed.rectangle = {anchor: {x: 0, y: 0}, focus: {x: 2, y: 1}, bounds: {x: 0, y: 0, columns: 3, rows: 2}, footprint: structuredClone(rectangle.footprint)};
    const expectedPlaced = structuredClone(placed);
    history.commit({snapshot: placed, transaction: {before: history.snapshot(), after: placed}, diagnostics: []});
    placed.rectangle.footprint.mask[0] = true;
    assert.deepEqual(history.undo(), expectedCleared);
    assert.deepEqual(history.redo(), expectedPlaced);
    assert.equal(Object.isFrozen(placed.rectangle), false);
});

test("shaped_noop_and_rejected_edits_detach_full_context_and_preserve_redo", () => {
    const {state, profile} = editingFixture();
    const rectangle = createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
    const initial = structuredClone(createEditorSnapshot(state, {x: 5, y: 0}, profile, rectangle));
    initial.selection = {x: 1, y: 0, half: 1};
    const expected = structuredClone(initial);
    const history = createEditHistory(initial, profile);
    const changed = planTextEdit(initial, {type: "type", bytes: [65], fg: 7, bg: 0}, profile);
    history.commit(changed); history.undo();
    for (const command of [{type: "paste", tokens: [], fg: 7, bg: 0}, {type: "type", bytes: [0xa2, 0x69], fg: 7, bg: 0}]) {
        const result = planTextEdit(initial, command, profile);
        // Ordinary P2b empty paste resets the half target to the cursor; rejected
        // typing preserves it. Task 1 adds shape detachment, not text-edit changes.
        const expectedResult = command.type === "paste" ? {...expected, selection: {x: 5, y: 0, half: 0}} : expected;
        assert.equal(result.transaction, null);
        assert.deepEqual(result.snapshot, expectedResult);
        assert.notStrictEqual(result.snapshot.rectangle.footprint.mask, initial.rectangle.footprint.mask);
        assert.notStrictEqual(result.snapshot.state.cells, initial.state.cells);
        assert.deepEqual(history.commit(result), expectedResult);
        assert.equal(history.canRedo(), true);
        assert.equal(history.canUndo(), false);
        assert.equal(history.isDirty(), false);
    }
    initial.rectangle.footprint.mask[0] = true;
    initial.state.cells[0].fg = 0;
    assert.deepEqual(history.snapshot(), expected);
    assert.deepEqual(history.redo(), changed.snapshot);
    assert.equal(Object.isFrozen(initial.rectangle.footprint.mask), false);
});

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
    state.cells[4] = {owner: 4, bytes: [0xa2, 0x69], fg: 2, bg: 5, blink: false};
    state.cells[5] = {owner: 4, bytes: null, fg: 6, bg: 1, blink: false};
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

test("history_restores_rectangle_and_half_target", () => {
    const {state, profile} = editingFixture();
    const base = createEditorSnapshot(state, {x: 1, y: 0}, profile);
    const before = Object.freeze({...base, selection: Object.freeze({x: 1, y: 0, half: 1}), rectangle: Object.freeze({anchor: Object.freeze({x: 1, y: 0}), focus: Object.freeze({x: 1, y: 1}), bounds: Object.freeze({x: 0, y: 0, columns: 3, rows: 2})})});
    const changedState = structuredClone(state);
    changedState.cells[0].fg = 6;
    const after = Object.freeze({...before, state: changedState, rectangle: Object.freeze({anchor: Object.freeze({x: 3, y: 0}), focus: Object.freeze({x: 4, y: 1}), bounds: Object.freeze({x: 3, y: 0, columns: 3, rows: 2})})});
    const history = createEditHistory(before, profile);
    history.commit({snapshot: after, transaction: {before, after}, diagnostics: []});
    assert.deepEqual(history.undo(), before);
    assert.deepEqual(history.redo(), after);
});

test("text_edit_clears_rectangle_without_changing_existing_owner_rules", () => {
    const {state, profile} = editingFixture();
    const base = createEditorSnapshot(state, {x: 2, y: 0}, profile, {anchor: {x: 1, y: 0}, focus: {x: 1, y: 1}, bounds: {x: 0, y: 0, columns: 3, rows: 2}});
    const snapshot = Object.freeze({...base, selection: Object.freeze({x: 1, y: 0, half: 1})});
    const result = edit(snapshot, profile, {type: "type", bytes: [65], fg: 7, bg: 0});
    assert.equal(result.snapshot.rectangle, null);
    assert.deepEqual(result.snapshot.cursor, {x: 2, y: 0, preferredX: 2});
    assert.deepEqual(result.snapshot.selection, {x: 2, y: 0, half: 0});
});

test("no_fit_type_preserves_full_editor_context_and_redo_state", () => {
    const {state, profile} = editingFixture();
    const rectangle = {anchor: {x: 5, y: 0}, focus: {x: 5, y: 1}, bounds: {x: 3, y: 0, columns: 3, rows: 2}};
    const base = createEditorSnapshot(state, {x: 5, y: 0}, profile, rectangle);
    const initial = Object.freeze({...base, selection: Object.freeze({x: 1, y: 0, half: 1})});
    const history = createEditHistory(initial, profile);
    history.commit(edit(initial, profile, {type: "type", bytes: [65], fg: 7, bg: 0}));
    assert.deepEqual(history.undo(), initial);
    assert.equal(history.canRedo(), true);
    assert.equal(history.isDirty(), false);
    const rejected = edit(initial, profile, {type: "type", bytes: [0xa2, 0x69], fg: 7, bg: 0});
    assert.equal(rejected.transaction, null);
    assert.deepEqual(rejected.diagnostics, [{code: "CHARACTER_WONT_FIT", x: 5, y: 0}]);
    assert.deepEqual(rejected.snapshot, initial);
    assert.deepEqual(history.commit(rejected), initial);
    assert.equal(history.canRedo(), true);
    assert.equal(history.canUndo(), false);
    assert.equal(history.isDirty(), false);
    const noop = edit(initial, profile, {type: "delete", fg: 7, bg: 0});
    assert.equal(noop.transaction, null);
    assert.deepEqual(noop.snapshot.rectangle, rectangle);
});

test("history_rejects_accessor_rectangle_atomically_without_executing_it", () => {
    const {profile, initial} = setup();
    const history = createEditHistory(initial, profile);
    const committed = edit(initial, profile, {type: "type", bytes: [65], fg: 7, bg: 0});
    history.commit(committed);
    history.undo();
    const before = history.snapshot();
    let reads = 0;
    const bad = structuredClone(before);
    bad.rectangle = {anchor: {x: 1, y: 0}, focus: {x: 1, y: 1}, bounds: {x: 0, y: 0, columns: 3, rows: 2}};
    Object.defineProperty(bad.rectangle.anchor, "x", {enumerable: true, get() { reads++; return 1; }});
    assert.throws(() => history.move(bad), {code: "INVALID_CONTEXT"});
    assert.equal(reads, 0);
    assert.strictEqual(history.snapshot(), before);
    assert.equal(history.isDirty(), false);
    assert.equal(history.canUndo(), false);
    assert.equal(history.canRedo(), true);
});

test("legacy_history_context_is_normalized_to_explicit_null_rectangle", () => {
    const {profile, initial} = setup();
    const legacy = structuredClone(initial);
    delete legacy.rectangle;
    assert.equal(Object.hasOwn(legacy, "rectangle"), false);
    assert.equal(createEditHistory(legacy, profile).snapshot().rectangle, null);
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
