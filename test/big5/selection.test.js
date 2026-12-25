"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {expandRectangle, validateRectangle, createRectangle, normalizeRectangle, validateFootprint} = require("../../app/big5/selection");
const {editingFixture} = require("./edit-helpers");

test("expands_staggered_edges_to_fixed_point", () => {
    const {state, profile} = editingFixture();
    assert.deepEqual(expandRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile), {x: 0, y: 0, columns: 3, rows: 2});
});

test("canonical_drag_shrinks_from_raw_endpoints_without_cascading_staggered_rows", () => {
    const {state, profile} = editingFixture();
    state.cells[8] = {owner: 8, bytes: [0xa2, 0x69], fg: 1, bg: 0, blink: false};
    state.cells[9] = {owner: 8, bytes: null, fg: 4, bg: 1, blink: false};
    const wide = createRectangle(state, {x: 0, y: 0}, {x: 4, y: 1}, profile);
    assert.deepEqual(wide.bounds, {x: 0, y: 0, columns: 5, rows: 2});
    const narrow = createRectangle(state, {x: 2, y: 0}, {x: 2, y: 1}, profile);
    assert.deepEqual(narrow, {
        anchor: {x: 2, y: 0}, focus: {x: 2, y: 1}, bounds: {x: 2, y: 0, columns: 1, rows: 2},
        footprint: {x: 1, y: 0, columns: 3, rows: 2, mask: [true, true, false, false, true, true]}
    });
    assert.deepEqual(createRectangle(state, narrow.focus, narrow.anchor, profile).footprint, narrow.footprint);
    assert.deepEqual(createRectangle(state, {x: 3, y: 0}, {x: 3, y: 0}, profile).footprint,
        {x: 3, y: 0, columns: 1, rows: 1, mask: [true]});
});

test("canonical_select_all_and_last_column_units_have_literal_masks", () => {
    const {state, profile} = editingFixture();
    state.cells[4] = {owner: 4, bytes: [0xa2, 0x69], fg: 6, bg: 1, blink: false};
    state.cells[5] = {owner: 4, bytes: null, fg: 2, bg: 5, blink: false};
    assert.deepEqual(createRectangle(state, {x: 5, y: 0}, {x: 5, y: 0}, profile).footprint,
        {x: 4, y: 0, columns: 2, rows: 1, mask: [true, true]});
    assert.deepEqual(createRectangle(state, {x: 0, y: 0}, {x: 5, y: 1}, profile).footprint,
        {x: 0, y: 0, columns: 6, rows: 2, mask: Array(12).fill(true)});
});

for (const kind of ["empty", "short", "long", "number", "sparse", "prototype", "accessor", "hidden", "extra", "symbol"]) {
    test(`footprint_rejects_${kind}_mask_without_accessor_reads_or_freezing`, () => {
        const {state, profile} = editingFixture();
        const footprint = {x: 3, y: 0, columns: 2, rows: 1, mask: [true, true]};
        let reads = 0;
        if (kind === "empty") footprint.mask.fill(false);
        if (kind === "short") footprint.mask.pop();
        if (kind === "long") footprint.mask.push(true);
        if (kind === "number") footprint.mask[0] = 1;
        if (kind === "sparse") delete footprint.mask[0];
        if (kind === "prototype") Object.setPrototypeOf(footprint.mask, {});
        if (kind === "accessor") Object.defineProperty(footprint.mask, "0", {enumerable: true, get() { reads++; return true; }});
        if (kind === "hidden") Object.defineProperty(footprint.mask, "0", {enumerable: false});
        if (kind === "extra") footprint.mask.extra = true;
        if (kind === "symbol") footprint.mask[Symbol("extra")] = true;
        assert.throws(() => validateFootprint(state, footprint, profile), {code: "INVALID_RECTANGLE"});
        assert.equal(reads, 0);
        assert.equal(Object.isFrozen(footprint), false);
        assert.equal(Object.isFrozen(footprint.mask), false);
    });
}

test("footprint_rejects_half_units_and_accepts_empty_intervening_rows", () => {
    const {state, profile} = editingFixture();
    for (const mask of [[false, true, false], [false, false, true]])
        assert.throws(() => validateFootprint(state, {x: 0, y: 0, columns: 3, rows: 1, mask}, profile), {code: "INVALID_RECTANGLE"});
    const {createBlank} = require("../../app/big5/model");
    const {rendering} = require("./helpers");
    const blank = createBlank({columns: 3, rows: 3, profile, rendering: rendering()});
    const footprint = {x: 0, y: 0, columns: 3, rows: 3, mask: [true, false, false, false, false, false, false, false, true]};
    assert.equal(validateFootprint(blank, footprint, profile), undefined);
    const context = {anchor: {x: 0, y: 0}, focus: {x: 2, y: 2}, bounds: {x: 0, y: 0, columns: 3, rows: 3}, footprint};
    assert.deepEqual(normalizeRectangle(blank, context, profile), context);
});

for (const kind of ["endpoints", "missing-requested-cell", "unrelated-envelope", "vertical-extension", "excess-extension", "legacy-endpoints"]) {
    test(`normalize_rejects_inconsistent_${kind}_geometry`, () => {
        const {state, profile} = editingFixture();
        const context = createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
        if (kind === "endpoints") context.bounds = {x: 5, y: 1, columns: 1, rows: 1};
        if (kind === "missing-requested-cell") {
            context.footprint = {x: 0, y: 0, columns: 3, rows: 2, mask: [true, false, false, true, true, false]};
        }
        if (kind === "unrelated-envelope") context.footprint = {x: 3, y: 0, columns: 1, rows: 2, mask: [true, true]};
        if (kind === "vertical-extension") {
            context.anchor = context.focus = {x: 1, y: 0};
            context.bounds.rows = 1;
        }
        if (kind === "excess-extension") context.footprint = {x: 0, y: 0, columns: 6, rows: 2, mask: Array(12).fill(true)};
        if (kind === "legacy-endpoints") {
            delete context.footprint;
            context.bounds = {x: 3, y: 0, columns: 3, rows: 2};
        }
        assert.throws(() => normalizeRectangle(state, context, profile), {code: "INVALID_RECTANGLE"});
        assert.equal(Object.isFrozen(context), false);
    });
}

test("canonical_geometry_copies_callers_and_retains_cleared_and_postplacement_shapes", () => {
    const {state, profile} = editingFixture();
    const anchor = {x: 1, y: 0}, focus = {x: 1, y: 1};
    const context = createRectangle(state, anchor, focus, profile);
    assert.notStrictEqual(context.anchor, anchor);
    assert.equal(Object.isFrozen(anchor), false);
    const expected = structuredClone(context);
    const normalized = normalizeRectangle(state, context, profile);
    context.footprint.mask[0] = true;
    context.anchor.x = 0;
    assert.deepEqual(normalized, expected);
    assert.equal(Object.isFrozen(context.footprint.mask), false);
    const cleared = structuredClone(state);
    for (let i = 0; i < cleared.cells.length; i++) cleared.cells[i] = {owner: i, bytes: [32], fg: 7, bg: 0, blink: false};
    assert.deepEqual(normalizeRectangle(cleared, expected, profile), expected);
    const placed = {...expected, bounds: {x: 0, y: 0, columns: 3, rows: 2}};
    assert.deepEqual(normalizeRectangle(cleared, placed, profile), placed);
    assert.notDeepEqual(createRectangle(cleared, expected.anchor, expected.focus, profile).footprint, expected.footprint);
    assert.equal(normalizeRectangle(state, null, profile), null);
});

for (const field of ["anchor", "focus", "bounds", "footprint"]) test(`canonical_context_rejects_${field}_accessor_without_reading`, () => {
    const {state, profile} = editingFixture();
    const context = createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
    let reads = 0;
    Object.defineProperty(context, field, {enumerable: true, get() { reads++; return {}; }});
    assert.throws(() => normalizeRectangle(state, context, profile), {code: "INVALID_RECTANGLE"});
    assert.equal(reads, 0);
});

test("row_shaped_rectangle_keeps_requested_bounds_and_literal_non_cascading_mask", () => {
    const {state, profile} = editingFixture();
    const wanted = {anchor: {x: 1, y: 0}, focus: {x: 1, y: 1}, bounds: {x: 1, y: 0, columns: 1, rows: 2}, footprint: {x: 0, y: 0, columns: 3, rows: 2, mask: [false, true, true, true, true, false]}};
    assert.deepEqual(createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile), wanted);
    assert.deepEqual(createRectangle(state, {x: 1, y: 1}, {x: 1, y: 0}, profile), {...wanted, anchor: {x: 1, y: 1}, focus: {x: 1, y: 0}});
    assert.deepEqual(normalizeRectangle(state, wanted, profile), wanted);
});

test("shrinks_from_requested_endpoints_and_reverse_drag_matches_forward_bounds", () => {
    const {state, profile} = editingFixture();
    const expected = {x: 0, y: 0, columns: 3, rows: 2};
    assert.deepEqual(expandRectangle(state, {x: 0, y: 0}, {x: 1, y: 1}, profile), expected);
    assert.deepEqual(expandRectangle(state, {x: 1, y: 1}, {x: 0, y: 0}, profile), expected);
    assert.deepEqual(expandRectangle(state, {x: 3, y: 0}, {x: 4, y: 0}, profile), {x: 3, y: 0, columns: 2, rows: 1});
});

test("validates_physical_endpoints_and_whole_character_safe_bounds", () => {
    const {state, profile} = editingFixture();
    for (const point of [{x: -1, y: 0}, {x: 6, y: 0}, {x: 0, y: 2}, {x: 0.5, y: 0}])
        assert.throws(() => expandRectangle(state, point, {x: 0, y: 0}, profile), {code: "OUT_OF_BOUNDS"});
    for (const rectangle of [{x: 1, y: 0, columns: 1, rows: 2}, {x: 0, y: 0, columns: 2, rows: 1}, {x: -1, y: 0, columns: 2, rows: 1}])
        assert.throws(() => validateRectangle(state, rectangle, profile), {code: "INVALID_RECTANGLE"});
    assert.equal(validateRectangle(state, {x: 0, y: 0, columns: 6, rows: 2}, profile), undefined);
});

test("select_all_covers_grid_and_expansion_handles_rows_with_staggered_pairs", () => {
    const {state, profile} = editingFixture();
    assert.deepEqual(expandRectangle(state, {x: 0, y: 0}, {x: 5, y: 1}, profile), {x: 0, y: 0, columns: 6, rows: 2});
    const cascade = structuredClone(state);
    cascade.cells[8] = {owner: 8, bytes: [0xa2, 0x69], fg: 1, bg: 0, blink: false};
    cascade.cells[9] = {owner: 8, bytes: null, fg: 4, bg: 1, blink: false};
    assert.deepEqual(expandRectangle(cascade, {x: 2, y: 0}, {x: 2, y: 1}, profile), {x: 0, y: 0, columns: 4, rows: 2});
});

test("rightmost_two_cell_unit_expands_and_rejects_a_cut_right_edge", () => {
    const {state, profile} = editingFixture();
    state.cells[4] = {owner: 4, bytes: [0xa2, 0x69], fg: 6, bg: 1, blink: false};
    state.cells[5] = {owner: 4, bytes: null, fg: 2, bg: 5, blink: false};
    assert.deepEqual(expandRectangle(state, {x: 5, y: 0}, {x: 5, y: 0}, profile), {x: 4, y: 0, columns: 2, rows: 1});
    assert.equal(validateRectangle(state, {x: 4, y: 0, columns: 2, rows: 1}, profile), undefined);
    assert.throws(() => validateRectangle(state, {x: 4, y: 0, columns: 1, rows: 1}, profile), {code: "INVALID_RECTANGLE"});
});
