"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {planTextEdit} = require("../../app/big5/text-edit");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {editingFixture} = require("./edit-helpers");
const {validateState} = require("../../app/big5/model");

for (const originalText of [undefined, "A😀"]) for (const path of ["row", "bottom", "bottom-one-past"]) {
    test(`clipped_fallback_retains_annotation_${path}_${originalText === undefined ? "without_text" : "with_text"}`, () => {
        const {state, profile} = editingFixture();
        const initial = createEditorSnapshot(state, {x: 5, y: 1}, profile);
        const fallback = {bytes: [63], original: "😀", index: 9};
        const tokens = path === "row" ? [{bytes: [65]}, fallback] : path === "bottom" ? [{break: true}, fallback] : [{bytes: [65]}, {break: true}, fallback];
        const result = planTextEdit(initial, {type: "paste", tokens, fg: 7, bg: 0, ...(originalText === undefined ? {} : {originalText})}, profile);
        const substitution = {code: "SUBSTITUTED_INPUT", tokenIndex: 9, original: "😀", x: 5, y: 1};
        assert.deepEqual(result.diagnostics, path === "row" ? [substitution, {code: "ROW_END", tokenIndex: 1, x: 5, y: 1}] : [
            {code: "BOTTOM_TRUNCATION", tokenIndex: path === "bottom" ? 0 : 1, x: path === "bottom" ? 5 : 6, y: 1},
            substitution,
            {code: "BOTTOM_TRUNCATION", tokenIndex: path === "bottom" ? 1 : 2, x: path === "bottom" ? 5 : 6, y: 1}
        ]);
        assert.equal(result.originalText, originalText);
        assert.deepEqual(fallback, {bytes: [63], original: "😀", index: 9});
        assert.equal(Object.isFrozen(fallback), false);
        assert.equal(Object.isFrozen(result.diagnostics), true);
    });
}

test("typing_at_one_remaining_cell_is_nonmutating", () => {
    const {state, profile} = editingFixture();
    const snapshot = createEditorSnapshot(state, {x: 5, y: 0}, profile);
    const result = planTextEdit(snapshot, {type: "type", bytes: [0xa2, 0x69], fg: 6, bg: 3}, profile);
    assert.equal(result.transaction, null);
    assert.deepEqual(result.diagnostics, [{code: "CHARACTER_WONT_FIT", x: 5, y: 0}]);
    assert.deepEqual(result.snapshot, snapshot);
});

test("paste_has_one_transaction_and_explicit_row_breaks", () => {
    const {state, profile} = editingFixture();
    const snapshot = createEditorSnapshot(state, {x: 4, y: 0}, profile);
    const result = planTextEdit(snapshot, {type: "paste", tokens: [{bytes: [65]}, {break: true}, {bytes: [66]}], fg: 6, bg: 3}, profile);
    assert.deepEqual(result.snapshot.state.cells.slice(4, 6).map(c => c.bytes), [[65], [32]]);
    assert.equal(result.snapshot.state.cells[6].bytes[0], 66);
    assert.deepEqual(result.transaction.before, snapshot);
    assert.deepEqual(result.transaction.after, result.snapshot);
    validateState(result.snapshot.state, profile);
});

test("bottom_loss_and_substitution_are_reported", () => {
    const {state, profile} = editingFixture();
    const snapshot = createEditorSnapshot(state, {x: 5, y: 1}, profile);
    const result = planTextEdit(snapshot, {type: "paste", tokens: [{bytes: [63], original: "😀", index: 0}, {break: true}], fg: 6, bg: 3}, profile);
    assert.deepEqual(result.diagnostics, [
        {code: "SUBSTITUTED_INPUT", tokenIndex: 0, original: "😀", x: 5, y: 1},
        {code: "BOTTOM_TRUNCATION", tokenIndex: 1, x: 6, y: 1}
    ]);
    assert.equal(result.originalText, undefined);
    assert.equal(result.snapshot.state.cells[11].bytes[0], 63);
});

test("backspace_never_joins_rows", () => {
    const {state, profile} = editingFixture();
    const atStart = createEditorSnapshot(state, {x: 0, y: 1}, profile);
    const noOp = planTextEdit(atStart, {type: "backspace", fg: 6, bg: 3}, profile);
    assert.equal(noOp.transaction, null);
    assert.deepEqual(noOp.snapshot, atStart);
    const afterPair = createEditorSnapshot(state, {x: 3, y: 0}, profile);
    const result = planTextEdit(afterPair, {type: "backspace", fg: 6, bg: 3}, profile);
    assert.equal(result.snapshot.cursor.x, 1);
    assert.deepEqual(result.snapshot.state.cells.slice(1, 3).map(c => c.bytes), [[32], [32]]);
});

test("no_op_and_invalid_batches_are_atomic", () => {
    const {state, profile} = editingFixture();
    const snapshot = createEditorSnapshot(state, {x: 0, y: 0}, profile);
    const invalid = {bytes: [65]}; invalid.extra = true;
    assert.throws(() => planTextEdit(snapshot, {type: "paste", tokens: [{bytes: [66]}, invalid], fg: 6, bg: 3}, profile), {code: "INVALID_EDIT"});
    const unchanged = planTextEdit(snapshot, {type: "paste", tokens: [{bytes: [32]}], fg: 7, bg: 0}, profile);
    assert.equal(unchanged.transaction, null);
    assert.deepEqual(unchanged.snapshot.state, state);
});

test("batch_validation_rejects_sparse_unknown_and_bad_diagnostic_tokens_before_editing", () => {
    const {state, profile} = editingFixture();
    const snapshot = createEditorSnapshot(state, {x: 0, y: 0}, profile);
    const sparse = Array(1);
    const unknown = {bytes: [66], unexpected: true};
    const badDiagnostic = {bytes: [65], original: "😀", index: 0};
    for (const token of [sparse, unknown, badDiagnostic]) {
        assert.throws(() => planTextEdit(snapshot, {type: "paste", tokens: [{bytes: [65]}, token], fg: 6, bg: 3}, profile), {code: "INVALID_EDIT"});
    }
    assert.equal(Object.isFrozen(sparse), false);
    assert.equal(Object.isFrozen(unknown), false);
    assert.equal(Object.isFrozen(snapshot.state), true);
    assert.deepEqual(snapshot.state, state);
});

test("paste_reports_row_end_and_clamps_cursor_to_final_cell_owner", () => {
    const {state, profile} = editingFixture();
    const snapshot = createEditorSnapshot(state, {x: 4, y: 0}, profile);
    const result = planTextEdit(snapshot, {type: "paste", tokens: [{bytes: [65]}, {bytes: [66]}, {bytes: [67]}], fg: 6, bg: 3}, profile);
    assert.deepEqual(result.diagnostics, [{code: "ROW_END", tokenIndex: 2, x: 5, y: 0}]);
    assert.deepEqual(result.snapshot.cursor, {x: 5, y: 0, preferredX: 5});
    assert.deepEqual(result.snapshot.selection, {x: 5, y: 0, half: 0});
});

test("delete_resolves_cursor_against_shifted_pair_and_overwrite_preserves_exposed_cell_attrs", () => {
    const {state, profile} = editingFixture();
    const del = planTextEdit(createEditorSnapshot(state, {x: 0, y: 0}, profile), {type: "delete", fg: 6, bg: 3}, profile);
    assert.deepEqual(del.snapshot.cursor, {x: 0, y: 0, preferredX: 0});
    const overwrite = planTextEdit(createEditorSnapshot(state, {x: 1, y: 0}, profile), {type: "type", bytes: [65], fg: 6, bg: 3}, profile);
    assert.deepEqual(overwrite.snapshot.state.cells.slice(1, 3), [
        {owner: 1, bytes: [65], fg: 6, bg: 3, blink: false}, {owner: 2, bytes: [32], fg: 4, bg: 1, blink: false}
    ]);
});

test("overwriting_ascii_and_pair_left_half_preserves_uncovered_right_cell_attrs", () => {
    const {state, profile} = editingFixture();
    state.cells[0] = {owner: 0, bytes: [67], fg: 1, bg: 2, blink: false};
    const snapshot = createEditorSnapshot(state, {x: 0, y: 0}, profile);
    const result = planTextEdit(snapshot, {type: "type", bytes: [0xa2, 0x69], fg: 6, bg: 3}, profile);
    assert.deepEqual(result.snapshot.state.cells.slice(0, 3), [
        {owner: 0, bytes: [0xa2, 0x69], fg: 6, bg: 3, blink: false},
        {owner: 0, bytes: null, fg: 6, bg: 3, blink: false},
        {owner: 2, bytes: [32], fg: 4, bg: 1, blink: false}
    ]);
});

test("explicit_nullish_modes_are_rejected_even_for_empty_paste", () => {
    const {state, profile} = editingFixture();
    const snapshot = createEditorSnapshot(state, {}, profile);
    for (const mode of [null, undefined]) {
        assert.throws(() => planTextEdit(snapshot, {type: "paste", mode, tokens: [], fg: 6, bg: 3}, profile), {code: "INVALID_EDIT"});
    }
    assert.deepEqual(snapshot.state, state);
});

test("changed_transaction_freezes_clones_not_mutable_caller_snapshot", () => {
    const {state, profile} = editingFixture();
    const snapshot = structuredClone(createEditorSnapshot(state, {}, profile));
    const result = planTextEdit(snapshot, {type: "type", bytes: [65], fg: 6, bg: 3}, profile);
    assert.equal(Object.isFrozen(snapshot), false);
    assert.equal(Object.isFrozen(snapshot.state), false);
    assert.equal(Object.isFrozen(snapshot.cursor), false);
    assert.equal(Object.isFrozen(snapshot.selection), false);
    assert.notStrictEqual(result.transaction.before, snapshot);
    assert.equal(Object.isFrozen(result.transaction), true);
    assert.equal(Object.isFrozen(result.transaction.before), true);
    assert.equal(Object.isFrozen(result.transaction.before.state.cells[0].bytes), true);
    assert.equal(Object.isFrozen(result.transaction.after.cursor), true);
});

test("blocked_pair_typing_preserves_nondefault_cursor_and_split_selection_context", () => {
    const {state, profile} = editingFixture();
    const mutable = structuredClone(createEditorSnapshot(state, {x: 5, y: 0}, profile));
    mutable.cursor.preferredX = 2;
    mutable.selection = {x: 1, y: 0, half: 1};
    const snapshot = createEditorSnapshot(mutable.state, {}, profile);
    // Retain the deliberately valid context while obtaining a separately owned state.
    const input = structuredClone(snapshot);
    input.cursor = {...mutable.cursor};
    input.selection = {...mutable.selection};
    const result = planTextEdit(input, {type: "type", bytes: [0xa2, 0x69], fg: 6, bg: 3}, profile);
    assert.equal(result.transaction, null);
    assert.deepEqual(result.snapshot.cursor, {x: 5, y: 0, preferredX: 2});
    assert.deepEqual(result.snapshot.selection, {x: 1, y: 0, half: 1});
    assert.deepEqual(result.snapshot.state, input.state);
});

test("rejected_plan_does_not_freeze_or_alias_mutable_rectangle_context", () => {
    const {state, profile} = editingFixture();
    const rectangle = {anchor: {x: 5, y: 0}, focus: {x: 5, y: 1}, bounds: {x: 3, y: 0, columns: 3, rows: 2}};
    const rejectedInput = structuredClone(createEditorSnapshot(state, {x: 5, y: 0}, profile, rectangle));
    rejectedInput.cursor.preferredX = 4;
    rejectedInput.selection = {x: 1, y: 0, half: 1};
    const rejected = planTextEdit(rejectedInput, {type: "type", bytes: [0xa2, 0x69], fg: 6, bg: 3}, profile);
    assert.equal(rejected.transaction, null);
    assert.equal(Object.isFrozen(rejectedInput.rectangle), false);
    assert.equal(Object.isFrozen(rejectedInput.rectangle.anchor), false);
    assert.equal(Object.isFrozen(rejectedInput.rectangle.bounds), false);
    assert.notStrictEqual(rejected.snapshot.rectangle, rejectedInput.rectangle);
    assert.notStrictEqual(rejected.snapshot.rectangle.anchor, rejectedInput.rectangle.anchor);
    assert.notStrictEqual(rejected.snapshot.rectangle.bounds, rejectedInput.rectangle.bounds);
    rejectedInput.rectangle.anchor.x = 4;
    assert.equal(rejected.snapshot.rectangle.anchor.x, 5);
    assert.equal(rejectedInput.cursor.preferredX, 4);
    assert.deepEqual(rejected.snapshot.selection, {x: 1, y: 0, half: 1});
});

test("noop_plan_does_not_freeze_or_alias_mutable_rectangle_context", () => {
    const {state, profile} = editingFixture();
    const rectangle = {anchor: {x: 5, y: 0}, focus: {x: 5, y: 1}, bounds: {x: 3, y: 0, columns: 3, rows: 2}};
    const noopInput = structuredClone(createEditorSnapshot(state, {x: 0, y: 0}, profile, rectangle));
    const noop = planTextEdit(noopInput, {type: "backspace", fg: 6, bg: 3}, profile);
    assert.equal(noop.transaction, null);
    assert.equal(Object.isFrozen(noopInput.rectangle), false);
    assert.equal(Object.isFrozen(noopInput.rectangle.anchor), false);
    assert.equal(Object.isFrozen(noopInput.rectangle.bounds), false);
    assert.notStrictEqual(noop.snapshot.rectangle, noopInput.rectangle);
    assert.notStrictEqual(noop.snapshot.rectangle.focus, noopInput.rectangle.focus);
    noopInput.rectangle.focus.y = 0;
    assert.equal(noop.snapshot.rectangle.focus.y, 1);
});

test("enter_advances_to_next_row_and_final_row_enter_is_a_noop", () => {
    const {state, profile} = editingFixture();
    const start = createEditorSnapshot(state, {x: 3, y: 0}, profile);
    const next = planTextEdit(start, {type: "enter", fg: 6, bg: 3}, profile);
    assert.deepEqual(next.snapshot.cursor, {x: 0, y: 1, preferredX: 0});
    assert.equal(next.transaction, null);
    const last = createEditorSnapshot(state, {x: 3, y: 1}, profile);
    const truncated = planTextEdit(last, {type: "enter", fg: 6, bg: 3}, profile);
    assert.deepEqual(truncated.diagnostics, [{code: "BOTTOM_TRUNCATION", x: 3, y: 1}]);
    assert.equal(truncated.transaction, null);
    assert.deepEqual(truncated.snapshot.cursor, last.cursor);
});

test("successful_prepared_token_is_not_frozen_or_modified_by_planning", () => {
    const {state, profile} = editingFixture();
    const snapshot = createEditorSnapshot(state, {}, profile);
    const token = {bytes: [65]};
    const bytes = token.bytes;
    const tokens = [token];
    planTextEdit(snapshot, {type: "paste", tokens, fg: 6, bg: 3}, profile);
    assert.strictEqual(token.bytes, bytes);
    assert.deepEqual(bytes, [65]);
    assert.equal(Object.isFrozen(token), false);
    assert.equal(Object.isFrozen(bytes), false);
    assert.equal(Object.isFrozen(tokens), false);
});
