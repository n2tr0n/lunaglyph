"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {editingFixture} = require("./edit-helpers");
const {createEditorSnapshot, validateEditorSnapshot, moveCursor} = require("../../app/big5/edit-cursor");
const {createRectangle} = require("../../app/big5/selection");

for (const entry of ["constructor", "validator"]) test(`shaped_${entry}_rejects_inconsistent_bounds`, () => {
    const {state, profile} = editingFixture();
    const rectangle = createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
    rectangle.bounds = {x: 5, y: 1, columns: 1, rows: 1};
    const snapshot = structuredClone(createEditorSnapshot(state, {}, profile));
    snapshot.rectangle = rectangle;
    assert.throws(() => entry === "constructor" ? createEditorSnapshot(state, {}, profile, rectangle) : validateEditorSnapshot(snapshot, profile), {code: "INVALID_CONTEXT"});
    assert.equal(Object.isFrozen(rectangle), false);
});

test("shaped_snapshot_detaches_and_navigation_keeps_cached_shape_and_owner_context", () => {
    const {state, profile} = editingFixture();
    const rectangle = createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
    const expected = structuredClone(rectangle);
    const snapshot = createEditorSnapshot(state, {x: 2, y: 0}, profile, rectangle);
    assert.deepEqual(snapshot.cursor, {x: 1, y: 0, preferredX: 2});
    const half = {...snapshot, selection: {x: 1, y: 0, half: 1}};
    assert.strictEqual(validateEditorSnapshot(half, profile), half);
    const moved = moveCursor(half, {type: "down"}, profile);
    assert.deepEqual(moved.cursor, {x: 2, y: 1, preferredX: 2});
    assert.deepEqual(moved.selection, {x: 2, y: 1, half: 0});
    rectangle.footprint.mask[0] = true;
    rectangle.anchor.x = 0;
    assert.deepEqual(snapshot.rectangle, expected);
    assert.deepEqual(moved.rectangle, expected);
    assert.notStrictEqual(moved.rectangle.footprint.mask, snapshot.rectangle.footprint.mask);
    assert(Object.isFrozen(snapshot.rectangle.footprint.mask));
    assert.equal(Object.isFrozen(rectangle.footprint.mask), false);
});

for (const kind of ["cursor-continuation", "selection-continuation", "space-half", "preferred-outside"]) test(`shaped_context_rejects_${kind}`, () => {
    const {state, profile} = editingFixture();
    const rectangle = createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
    const snapshot = structuredClone(createEditorSnapshot(state, {x: 1, y: 0}, profile, rectangle));
    if (kind === "cursor-continuation") snapshot.cursor.x = 2;
    if (kind === "selection-continuation") snapshot.selection.x = 2;
    if (kind === "space-half") snapshot.selection = {x: 3, y: 0, half: 1};
    if (kind === "preferred-outside") snapshot.cursor.preferredX = 6;
    assert.throws(() => validateEditorSnapshot(snapshot, profile), {code: "INVALID_CONTEXT"});
});

for (const entry of ["constructor", "validator"]) test(`shaped_${entry}_rejects_mask_accessor_without_reads`, () => {
    const {state, profile} = editingFixture();
    const rectangle = createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
    let reads = 0;
    Object.defineProperty(rectangle.footprint.mask, "0", {enumerable: true, get() { reads++; return false; }});
    const snapshot = structuredClone(createEditorSnapshot(state, {}, profile));
    snapshot.rectangle = rectangle;
    assert.throws(() => entry === "constructor" ? createEditorSnapshot(state, {}, profile, rectangle) : validateEditorSnapshot(snapshot, profile), {code: "INVALID_CONTEXT"});
    assert.equal(reads, 0);
});

test("context_and_pointer_records_require_clone_stable_data_fields", () => {
    const {state, profile} = editingFixture();
    const initial = createEditorSnapshot(state, {}, profile);
    for (const field of ["state", "cursor", "selection"]) {
        const input = structuredClone(initial);
        Object.defineProperty(input, field, {enumerable: false});
        assert.throws(() => validateEditorSnapshot(input, profile), {code: "INVALID_CONTEXT"});
        assert.equal(Object.isFrozen(input), false);
    }
    for (const field of ["x", "y"]) {
        const point = {x: 0, y: 0};
        Object.defineProperty(point, field, {enumerable: false});
        assert.throws(() => createEditorSnapshot(state, point, profile), {code: "INVALID_CONTEXT"});
    }
    for (const input of [Object.create({x: 0}), Object.defineProperty({}, "extra", {value: 1}), {[Symbol("extra")]: 1}]) {
        assert.throws(() => createEditorSnapshot(state, input, profile), {code: "INVALID_CONTEXT"});
    }
    for (const action of [Object.create({type: "right"}), Object.defineProperty({type: "right"}, "extra", {value: 1}), {type: "right", [Symbol("extra")]: 1}, Object.defineProperty({}, "type", {get: () => "right", enumerable: true})]) {
        assert.throws(() => moveCursor(initial, action, profile), {code: "INVALID_ACTION"});
        assert.equal(Object.isFrozen(action), false);
    }
});

test("horizontal_steps_whole_units_without_wrap", () => {
    const {state, profile} = editingFixture();
    const atPair = createEditorSnapshot(state, {x: 1, y: 0}, profile);
    assert.equal(moveCursor(atPair, {type: "right"}, profile).cursor.x, 3);
    const atThree = createEditorSnapshot(state, {x: 3, y: 0}, profile);
    assert.equal(moveCursor(atThree, {type: "left"}, profile).cursor.x, 1);
    assert.equal(moveCursor(createEditorSnapshot(state, {x: 0, y: 0}, profile), {type: "left"}, profile).cursor.x, 0);
    assert.equal(moveCursor(createEditorSnapshot(state, {x: 5, y: 0}, profile), {type: "right"}, profile).cursor.x, 5);
});

test("vertical_keeps_preferred_column", () => {
    const {state, profile} = editingFixture();
    const start = createEditorSnapshot(state, {x: 1, y: 0}, profile);
    const down = moveCursor(start, {type: "down"}, profile);
    assert.deepEqual(down.cursor, {x: 0, y: 1, preferredX: 1});
    assert.deepEqual(moveCursor(down, {type: "up"}, profile).cursor, {x: 1, y: 0, preferredX: 1});
});

test("pointer_home_end_resolve_owners", () => {
    const {state, profile} = editingFixture();
    const point = moveCursor(createEditorSnapshot(state, {x: 0, y: 0}, profile), {type: "point", x: 2, y: 0}, profile);
    assert.deepEqual(point.cursor, {x: 1, y: 0, preferredX: 2});
    assert.deepEqual(point.selection, {x: 1, y: 0, half: 0});
    assert.equal(moveCursor(point, {type: "home"}, profile).cursor.x, 0);
    state.cells[10] = {owner: 10, bytes: [0xa2, 0x69], fg: 2, bg: 0, blink: false};
    state.cells[11] = {owner: 10, bytes: null, fg: 5, bg: 2, blink: false};
    const end = moveCursor(createEditorSnapshot(state, {x: 0, y: 1}, profile), {type: "end"}, profile);
    assert.equal(end.cursor.x, 4);
});

test("invalid_or_mutable_context_is_safe", () => {
    const {state, profile} = editingFixture();
    const snapshot = createEditorSnapshot(state, {x: 2, y: 0}, profile);
    state.cells[0].fg = 1;
    assert.equal(snapshot.state.cells[0].fg, 7);
    assert.throws(() => { snapshot.cursor.x = 3; }, TypeError);
    assert.throws(() => createEditorSnapshot({columns: 0, rows: 1}, {}, profile), {code: "INVALID_STATE"});
    assert.throws(() => moveCursor(snapshot, {type: "sideways"}, profile), {code: "INVALID_ACTION"});
    assert.throws(() => moveCursor(snapshot, {type: "point", x: 6, y: 0}, profile), {code: "OUT_OF_BOUNDS"});
    const malformed = structuredClone(snapshot);
    malformed.cursor.x = 2;
    assert.throws(() => moveCursor(malformed, {type: "right"}, profile), {code: "INVALID_CONTEXT"});
});

test("malformed_api_inputs_are_rejected_with_coded_errors", () => {
    const {state, profile} = editingFixture();
    assert.throws(() => createEditorSnapshot(state, {x: null, y: 0}, profile), {code: "INVALID_CONTEXT"});
    assert.throws(() => moveCursor(createEditorSnapshot(state, {}, profile), {type: "right", x: "bad"}, profile), {code: "INVALID_ACTION"});
    assert.throws(() => createEditorSnapshot(() => {}, {}, profile), error => typeof error.code === "string");
});

test("navigation_preserves_complete_document_source_and_selection_half", () => {
    const {state, profile} = editingFixture();
    state.source = {bytes: [0x41, 0x42], diagnostics: [{code: "RETAINED", offset: 1}]};
    state.rendering.identity = {id: "test-rendering", hash: "a".repeat(64)};
    const before = structuredClone(state);
    const snapshot = createEditorSnapshot(state, {x: 1, y: 0}, profile);
    const moved = moveCursor(snapshot, {type: "right"}, profile);
    assert.deepEqual(state, before);
    assert.deepEqual(snapshot.state, before);
    assert.deepEqual(moved.state, before);
    assert.deepEqual(moved.state.source, {bytes: [0x41, 0x42], diagnostics: [{code: "RETAINED", offset: 1}]});
    assert.deepEqual(moved.state.rendering.identity, {id: "test-rendering", hash: "a".repeat(64)});
    assert.equal(moved.selection.half, 0);
});

test("rectangle_context_is_explicit_clone_stable_and_keeps_physical_endpoints", () => {
    const {state, profile} = editingFixture();
    const base = createEditorSnapshot(state, {x: 2, y: 0}, profile);
    assert.equal(base.rectangle, null);
    const rectangle = {anchor: {x: 1, y: 0}, focus: {x: 1, y: 1}, bounds: {x: 0, y: 0, columns: 3, rows: 2}};
    const snapshot = createEditorSnapshot(state, {x: 2, y: 0}, profile, rectangle);
    assert.deepEqual(snapshot.rectangle, rectangle);
    assert.deepEqual(moveCursor(snapshot, {type: "down"}, profile).rectangle, rectangle);
    assert.deepEqual(snapshot.cursor, {x: 1, y: 0, preferredX: 2});
    assert.equal(Object.isFrozen(snapshot.rectangle.bounds), true);
    assert.throws(() => { snapshot.rectangle.focus.x = 4; }, TypeError);
});

test("rectangle_constructor_rejects_original_accessor_and_hidden_fields_without_reading_them", () => {
    const {state, profile} = editingFixture();
    let reads = 0;
    const rectangle = {anchor: {x: 1, y: 0}, focus: {x: 1, y: 1}, bounds: {x: 0, y: 0, columns: 3, rows: 2}};
    Object.defineProperty(rectangle.anchor, "x", {enumerable: true, get() { reads++; return 1; }});
    assert.throws(() => createEditorSnapshot(state, {}, profile, rectangle), {code: "INVALID_CONTEXT"});
    assert.equal(reads, 0);

    const hidden = {anchor: {x: 1, y: 0}, focus: {x: 1, y: 1}, bounds: {x: 0, y: 0, columns: 3, rows: 2}};
    Object.defineProperty(hidden, "extra", {value: true});
    assert.throws(() => createEditorSnapshot(state, {}, profile, hidden), {code: "INVALID_CONTEXT"});
    const symbol = {anchor: {x: 1, y: 0}, focus: {x: 1, y: 1}, bounds: {x: 0, y: 0, columns: 3, rows: 2}, [Symbol("extra")]: true};
    assert.throws(() => createEditorSnapshot(state, {}, profile, symbol), {code: "INVALID_CONTEXT"});
    assert.throws(() => createEditorSnapshot(state, {}, profile, {anchor: Object.create({x: 1, y: 0}), focus: {x: 1, y: 1}, bounds: {x: 0, y: 0, columns: 3, rows: 2}}), {code: "INVALID_CONTEXT"});
    assert.throws(() => createEditorSnapshot(state, {}, profile, {anchor: {x: 1, y: 0}, focus: {x: 4, y: 1}, bounds: {x: 0, y: 0, columns: 3, rows: 2}}), {code: "INVALID_CONTEXT"});
    assert.equal(reads, 0);
});
