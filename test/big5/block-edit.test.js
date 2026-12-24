"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {createEditHistory} = require("../../app/big5/edit-history");
const {extractBlock, planBlockEdit, createBlockPreview, getBlockEditMetadata} = require("../../app/big5/block-edit");
const {editingFixture} = require("./edit-helpers");
const {copyBlock} = require("../../app/big5/block");
const {parseEnvelope} = require("../../app/big5/clipboard-envelope");
const {createRectangle} = require("../../app/big5/selection");

test("Move preview clears a legacy rectangular source", () => {
    const {state, profile} = editingFixture();
    const snapshot = createEditorSnapshot(state, {}, profile);
    const {footprint, ...source} = createRectangle(snapshot.state, {x: 1, y: 0}, {x: 2, y: 0}, profile);
    const block = extractBlock(snapshot.state, source, profile);
    const placement = createBlockPreview(snapshot.state, source, block, profile)({x: 4, y: 0}, "over");
    assert.deepEqual(placement.changes.get(1).bytes, [32]);
    assert.deepEqual(placement.changes.get(2).bytes, [32]);
    assert.deepEqual(placement.changes.get(4).bytes, [0xa2, 0x69]);
});

for (const type of ["placeBlock", "moveRectangle"]) test(`${type} does not revalidate glyphs outside the edit`, () => {
    const {state, profile} = editingFixture();
    const untouched = state.cells[11] = {...state.cells[11], bytes: [90]};
    let untouchedLookups = 0;
    const trackedProfile = {...profile, lookup(bytes) {
        if (bytes[0] === 90) untouchedLookups++;
        return profile.lookup(bytes);
    }};
    const snapshot = createEditorSnapshot(state, {}, trackedProfile);
    const source = createRectangle(snapshot.state, {x: 1, y: 0}, {x: 2, y: 0}, trackedProfile);
    const block = extractBlock(snapshot.state, source, trackedProfile);
    untouchedLookups = 0;

    const edit = planBlockEdit(snapshot, {type, ...(type === "moveRectangle" ? {source} : {}), block, x: 3, y: 0}, trackedProfile);
    assert.deepEqual(edit.snapshot.state.cells[3].bytes, [0xa2, 0x69]);
    assert.deepEqual(edit.snapshot.state.cells[11], untouched);
    assert.equal(untouchedLookups, 0, "A captured glyph outside the source and destination needs no revalidation");
});

function shapedBlock(profile) {
    return {columns: 3, rows: 1, profileId: profile.id, profileHash: profile.fingerprint, reference: {x: 1, y: 0}, cells: [
        null, {owner: 1, bytes: [0xa2, 0x69], fg: 3, bg: 0, blink: false}, {owner: 1, bytes: null, fg: 4, bg: 1, blink: false}
    ]};
}

for (const coordinate of ["x", "y"]) test(`copyBlock_rejects_reference_${coordinate}_getter_without_reads`, () => {
    const {profile} = editingFixture();
    const block = shapedBlock(profile);
    let reads = 0;
    Object.defineProperty(block.reference, coordinate, {enumerable: true, get() { reads++; return 0; }});
    assert.throws(() => copyBlock(block, profile), {code: "INVALID_BLOCK"});
    assert.equal(reads, 0);
    assert.equal(Object.isFrozen(block.reference), false);
});

for (const kind of ["negative", "right", "bottom", "fraction", "missing", "extra", "hidden", "prototype", "null"]) test(`copyBlock_rejects_${kind}_reference`, () => {
    const {profile} = editingFixture();
    const block = shapedBlock(profile);
    if (kind === "negative") block.reference.x = -1;
    if (kind === "right") block.reference.x = 3;
    if (kind === "bottom") block.reference.y = 1;
    if (kind === "fraction") block.reference.x = 0.5;
    if (kind === "missing") delete block.reference.x;
    if (kind === "extra") block.reference.z = 0;
    if (kind === "hidden") Object.defineProperty(block.reference, "x", {enumerable: false});
    if (kind === "prototype") Object.setPrototypeOf(block.reference, {x: 1});
    if (kind === "null") block.reference = null;
    assert.throws(() => copyBlock(block, profile), {code: "INVALID_BLOCK"});
    assert.equal(Object.isFrozen(block), false);
});

for (const field of ["cells", "bytes"]) for (const kind of ["sparse", "prototype", "accessor", "extra", "hidden"]) test(`copyBlock_rejects_${field}_${kind}_array_without_reads`, () => {
    const {profile} = editingFixture();
    const block = shapedBlock(profile);
    const array = field === "cells" ? block.cells : block.cells[1].bytes;
    let reads = 0;
    if (kind === "sparse") delete array[0];
    if (kind === "prototype") Object.setPrototypeOf(array, {});
    if (kind === "accessor") Object.defineProperty(array, "0", {enumerable: true, get() { reads++; return null; }});
    if (kind === "extra") array.extra = 0;
    if (kind === "hidden") Object.defineProperty(array, "0", {enumerable: false});
    assert.throws(() => copyBlock(block, profile), {code: "INVALID_BLOCK"});
    assert.equal(reads, 0);
    assert.equal(Object.isFrozen(array), false);
});

for (const kind of ["owner-half", "orphan", "row-crossing", "unsupported", "deep", "oversized", "shared", "cycle"]) test(`copyBlock_rejects_${kind}_shaped_input`, () => {
    const {profile} = editingFixture();
    const block = shapedBlock(profile);
    if (kind === "owner-half") block.cells[2] = null;
    if (kind === "orphan") block.cells[1] = null;
    if (kind === "row-crossing") { block.columns = 1; block.rows = 3; block.reference.x = 0; }
    if (kind === "unsupported") block.cells[1].bytes = [0xff, 0xff];
    if (kind === "deep") {
        let deep = {};
        for (let i = 0; i < 10000; i++) deep = {nested: deep};
        block.cells[1].bytes = deep;
    }
    if (kind === "oversized") { block.columns = 201; block.cells = new Array(201); }
    if (kind === "shared") block.cells[2] = block.cells[1];
    if (kind === "cycle") block.reference = block;
    assert.throws(() => copyBlock(block, profile), {code: "INVALID_BLOCK"});
    assert.equal(Object.isFrozen(block), false);
});

test("copyBlock_requires_explicit_reference_for_holes_and_preserves_legacy_dense_shape", () => {
    const {profile} = editingFixture();
    const hole = shapedBlock(profile);
    delete hole.reference;
    assert.throws(() => copyBlock(hole, profile), {code: "INVALID_BLOCK"});
    const dense = {...hole, columns: 2, cells: [
        {owner: 0, bytes: [0xa2, 0x69], fg: 3, bg: 0, blink: false}, {owner: 0, bytes: null, fg: 4, bg: 1, blink: false}
    ]};
    assert.deepEqual(copyBlock(dense, profile), dense);
    assert.equal(Object.hasOwn(copyBlock(dense, profile), "reference"), false);
});

for (const kind of ["hole", "explicit-reference", "shaped-reference"]) test(`v1_parser_rejects_${kind}_at_actual_transport_boundary`, () => {
    const {profile} = editingFixture();
    const block = shapedBlock(profile);
    for (const cell of block.cells) if (cell !== null) delete cell.blink;
    if (kind === "hole") delete block.reference;
    if (kind === "explicit-reference") block.cells[0] = {owner: 0, bytes: [32], fg: 7, bg: 0};
    const encoded = Buffer.from(JSON.stringify({format: "moeb5ius-clipboard", version: 1, block})).toString("base64");
    assert.throws(() => parseEnvelope(`<div data-moeb5-clipboard="${encoded}"></div>`, profile), {code: "INVALID_CLIPBOARD"});
});

test("copyBlock_detaches_shape_and_preserves_distinct_aliases_and_half_colours", () => {
    const {profile} = editingFixture();
    const first = shapedBlock(profile), second = shapedBlock(profile);
    first.cells[1].bytes = [0xa4, 0x51];
    second.cells[1].bytes = [0xa2, 0xcc];
    second.cells[1].fg = 6; second.cells[1].bg = 2;
    second.cells[2].fg = 1; second.cells[2].bg = 5;
    assert.equal(profile.lookup(first.cells[1].bytes).unicode, profile.lookup(second.cells[1].bytes).unicode);
    const copied = copyBlock(first, profile), alias = copyBlock(second, profile);
    assert.deepEqual(copied.cells, [null, {owner: 1, bytes: [0xa4, 0x51], fg: 3, bg: 0, blink: false}, {owner: 1, bytes: null, fg: 4, bg: 1, blink: false}]);
    assert.deepEqual(alias.cells, [null, {owner: 1, bytes: [0xa2, 0xcc], fg: 6, bg: 2, blink: false}, {owner: 1, bytes: null, fg: 1, bg: 5, blink: false}]);
    first.reference.x = 0; first.cells[1].bytes[1] = 0xcc; first.cells[2].fg = 0;
    assert.deepEqual(copied.reference, {x: 1, y: 0});
    assert.deepEqual(copied.cells[1].bytes, [0xa4, 0x51]);
    assert.equal(copied.cells[2].fg, 4);
    assert.equal(Object.isFrozen(first.cells[1].bytes), false);
});

function setup() {
    const {state, profile} = editingFixture();
    return {profile, state, snapshot: createEditorSnapshot(state, {x: 1, y: 0}, profile)};
}
function rect(x, y, columns, rows) { return {x, y, columns, rows}; }
const attrs = cell => ({fg: cell.fg, bg: cell.bg});

test("transparent skips black ASCII spaces but writes coloured spaces", () => {
    const {profile, snapshot, state} = setup();
    const block = extractBlock(state, rect(3, 0, 2, 1), profile);
    const input = structuredClone(block);
    input.cells[1].bg = 2;
    const result = planBlockEdit(snapshot, {type: "placeBlock", block: input, x: 2, y: 0, mode: "transparent"}, profile);
    assert.deepEqual(result.snapshot.state.cells.slice(1, 3), state.cells.slice(1, 3));
    assert.equal(result.snapshot.state.cells[3].bg, 2);
});

test("underneath skips an entire pair if either destination cell is occupied", () => {
    const {profile, snapshot, state} = setup();
    const block = extractBlock(state, rect(1, 0, 2, 1), profile);
    const skipped = planBlockEdit(snapshot, {type: "placeBlock", block, x: 2, y: 0, mode: "underneath"}, profile);
    assert.deepEqual(skipped.snapshot, snapshot);
    assert.equal(getBlockEditMetadata(skipped).filteredUnits, 1);
    assert.equal(getBlockEditMetadata(skipped).omittedUnits, 0);
    const fitted = planBlockEdit(snapshot, {type: "placeBlock", block, x: 3, y: 0, mode: "underneath"}, profile);
    assert.deepEqual(fitted.snapshot.state.cells[3].bytes, [0xa2, 0x69]);
});

test("underneath evaluates the pending source clear and accepts a derived move payload", () => {
    const {profile, snapshot, state} = setup();
    const source = rect(1, 0, 2, 1);
    const original = extractBlock(state, source, profile);
    const block = require("../../app/big5/block-transform").transformBlock(original, "x", profile);
    const result = planBlockEdit(snapshot, {type: "moveRectangle", source, block, x: 2, y: 0, mode: "underneath"}, profile);
    assert.deepEqual(result.snapshot.state.cells[1].bytes, [32]);
    assert.deepEqual(result.snapshot.state.cells[2].bytes, [0xa2, 0x69]);
    assert.throws(() => planBlockEdit(snapshot, {type: "moveRectangle", source, block: structuredClone(block), x: 2, y: 0}, profile), {code: "INVALID_BLOCK"});
});

for (const api of ["extract", "move"]) for (const kind of ["anchor-getter", "bounds-getter", "focus-coordinate-getter", "endpoints", "extra", "hidden", "inherited", "hidden-extra", "symbol"]) test(`task2_fix1_legacy_source_${api}_rejects_${kind}_without_getter_reads`, () => {
    const {state, profile, snapshot} = setup();
    const block = extractBlock(state, rect(1, 0, 2, 1), profile);
    const source = {anchor: {x: 1, y: 0}, focus: {x: 2, y: 0}, bounds: rect(1, 0, 2, 1)};
    let reads = 0;
    if (kind === "anchor-getter" || kind === "bounds-getter") {
        const field = kind === "anchor-getter" ? "anchor" : "bounds", value = source[field];
        Object.defineProperty(source, field, {enumerable: true, get() { reads++; return value; }});
    }
    if (kind === "focus-coordinate-getter") Object.defineProperty(source.focus, "x", {enumerable: true, get() { reads++; return 2; }});
    if (kind === "endpoints") source.focus = {x: 5, y: 1};
    if (kind === "extra") source.extra = 1;
    if (kind === "hidden") Object.defineProperty(source, "anchor", {enumerable: false});
    if (kind === "inherited") { delete source.anchor; Object.setPrototypeOf(source, {anchor: {x: 1, y: 0}}); }
    if (kind === "hidden-extra") Object.defineProperty(source, "extra", {value: 1});
    if (kind === "symbol") source[Symbol("extra")] = 1;
    assert.throws(() => api === "extract" ? extractBlock(state, source, profile) : planBlockEdit(snapshot, {type: "moveRectangle", source, block, x: 3, y: 0}, profile), {code: "INVALID_RECTANGLE"});
    assert.equal(reads, 0);
    assert.equal(Object.isFrozen(source), false);
    assert.deepEqual(snapshot.state, state);
});

test("task2_fix1_valid_legacy_context_retains_dense_block_and_move_compatibility", () => {
    const {state, profile, snapshot} = setup();
    const source = {anchor: {x: 2, y: 0}, focus: {x: 1, y: 0}, bounds: rect(1, 0, 2, 1)};
    const block = extractBlock(state, source, profile);
    assert.deepEqual(block, {columns: 2, rows: 1, profileId: profile.id, profileHash: profile.fingerprint, cells: [cell(0, [0xa2, 0x69], 3, 0), cell(0, null, 4, 1)]});
    assert.equal(Object.hasOwn(block, "reference"), false);
    const result = planBlockEdit(snapshot, {type: "moveRectangle", source, block, x: 3, y: 0}, profile);
    const expected = structuredClone(state);
    expected.cells[1] = black(1); expected.cells[2] = black(2);
    expected.cells[3] = cell(3, [0xa2, 0x69], 3, 0); expected.cells[4] = cell(3, null, 4, 1);
    assert.deepEqual(result.snapshot.state, expected);
    assert.deepEqual(source, {anchor: {x: 2, y: 0}, focus: {x: 1, y: 0}, bounds: rect(1, 0, 2, 1)});
    assert.equal(Object.isFrozen(source), false);
});

test("task2_dense_pair_clear_writes_literal_black_spaces", () => {
    const {profile, state} = setup();
    const selected = createEditorSnapshot(state, {x:1,y:0}, profile, require("../../app/big5/selection").createRectangle(state,{x:1,y:0},{x:2,y:0},profile));
    const result = planBlockEdit(selected,{type:"clearRectangle"},profile);
    assert.deepEqual(result.snapshot.state.cells.slice(1,3), [
        {owner:1,bytes:[32],fg:7,bg:0, blink: false},{owner:2,bytes:[32],fg:7,bg:0, blink: false}
    ]);
    assert.deepEqual(result.snapshot.state.cells.slice(3),state.cells.slice(3));
});

// Supplemental planner coverage added after Task 2 implementation, not RED-first
// evidence. Expected cells/contexts below are literal or independently assembled.
function black(owner) { return {owner, bytes: [32], fg: 7, bg: 0, blink: false}; }
function cell(owner, bytes, fg, bg) { return {owner, bytes, fg, bg, blink: false}; }
function blankSetup() {
    const {state, profile} = setup();
    state.cells = state.cells.map((_, i) => black(i));
    return {state, profile, snapshot: createEditorSnapshot(state, {x: 0, y: 0}, profile)};
}
function placedContext(footprint, anchor) {
    const {x, y, columns, rows} = footprint;
    return {anchor, focus: {...anchor}, bounds: {x, y, columns, rows}, footprint};
}

test("task2_fix1_real_mask_holes_survive_extraction_clear_and_offgrid_move", () => {
    const {state, profile} = setup();
    state.cells[0] = cell(0, [72], 6, 5);
    state.cells[8] = cell(8, [90], 1, 4);
    const source = createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
    assert.deepEqual(source.footprint, {x: 0, y: 0, columns: 3, rows: 2, mask: [false, true, true, true, true, false]});
    const initial = createEditorSnapshot(state, {x: 2, y: 0}, profile, source);
    const block = extractBlock(state, source, profile);
    assert.deepEqual(block.cells, [null, cell(1, [0xa2, 0x69], 3, 0), cell(1, null, 4, 1), cell(3, [0xa2, 0x69], 2, 0), cell(3, null, 5, 2), null]);
    const expected = structuredClone(state);
    for (const i of [1, 2, 6, 7]) expected.cells[i] = black(i);
    for (const command of [{type: "clearRectangle"}, {type: "moveRectangle", source, block, x: -20, y: -20}]) {
        const result = planBlockEdit(initial, command, profile);
        assert.deepEqual(result.snapshot.state, expected);
        assert.deepEqual(result.snapshot.state.cells[0], cell(0, [72], 6, 5));
        assert.deepEqual(result.snapshot.state.cells[8], cell(8, [90], 1, 4));
        assert.ok(result.transaction);
    }
});

test("task2_fix1_last_column_copy_keeps_three_cell_source_and_selects_only_A", () => {
    const {state, profile} = setup();
    state.cells[0] = cell(0, [65], 2, 3);
    const source = createRectangle(state, {x: 0, y: 0}, {x: 2, y: 0}, profile);
    const initial = createEditorSnapshot(state, {x: 2, y: 0}, profile, source);
    const result = planBlockEdit(initial, {type: "placeBlock", block: extractBlock(state, source, profile), x: 5, y: 0}, profile);
    const expected = structuredClone(state);
    expected.cells[5] = cell(5, [65], 2, 3);
    const placed = {x: 5, y: 0, columns: 1, rows: 1, mask: [true]};
    assert.deepEqual(result.snapshot, {state: expected, cursor: {x: 5, y: 0, preferredX: 5}, selection: {x: 5, y: 0, half: 0}, rectangle: placedContext(placed, {x: 5, y: 0})});
    assert.deepEqual(result.snapshot.state.cells.slice(0, 3), [cell(0, [65], 2, 3), cell(1, [0xa2, 0x69], 3, 0), cell(1, null, 4, 1)]);
    assert.deepEqual(getBlockEditMetadata(result), {spill: [], placed, omittedUnits: 1, clipped: true});
    assert.deepEqual(initial.state, state);
});

for (const edge of ["left", "right", "top", "bottom"]) test(`task2_fix1_literal_${edge}_partial_clipping`, () => {
    const {state, profile, snapshot} = blankSetup();
    const block = {columns: 3, rows: 2, profileId: profile.id, profileHash: profile.fingerprint, cells: [
        cell(0, [65], 2, 3), cell(1, [0xa4, 0x51], 3, 0), cell(1, null, 4, 1),
        cell(3, [66], 6, 4), cell(4, [0xa2, 0xcc], 6, 2), cell(4, null, 1, 5)
    ]};
    const cases = {
        left: {x: -1, y: 0, writes: [[0, cell(0, [0xa4, 0x51], 3, 0)], [1, cell(0, null, 4, 1)], [6, cell(6, [0xa2, 0xcc], 6, 2)], [7, cell(6, null, 1, 5)]], placed: {x: 0, y: 0, columns: 2, rows: 2, mask: [true, true, true, true]}, anchor: {x: 0, y: 0}},
        right: {x: 5, y: 0, writes: [[5, cell(5, [65], 2, 3)], [11, cell(11, [66], 6, 4)]], placed: {x: 5, y: 0, columns: 1, rows: 2, mask: [true, true]}, anchor: {x: 5, y: 0}},
        top: {x: 0, y: -1, writes: [[0, cell(0, [66], 6, 4)], [1, cell(1, [0xa2, 0xcc], 6, 2)], [2, cell(1, null, 1, 5)]], placed: {x: 0, y: 0, columns: 3, rows: 1, mask: [true, true, true]}, anchor: {x: 0, y: 0}},
        bottom: {x: 0, y: 1, writes: [[6, cell(6, [65], 2, 3)], [7, cell(7, [0xa4, 0x51], 3, 0)], [8, cell(7, null, 4, 1)]], placed: {x: 0, y: 1, columns: 3, rows: 1, mask: [true, true, true]}, anchor: {x: 0, y: 1}}
    };
    const c = cases[edge], expected = structuredClone(state);
    for (const [i, value] of c.writes) expected.cells[i] = value;
    const result = planBlockEdit(snapshot, {type: "placeBlock", block, x: c.x, y: c.y}, profile);
    assert.deepEqual(result.snapshot, {state: expected, cursor: {...c.anchor, preferredX: c.anchor.x}, selection: {...c.anchor, half: 0}, rectangle: placedContext(c.placed, c.anchor)});
    assert.deepEqual(getBlockEditMetadata(result), {spill: [], placed: c.placed, omittedUnits: 2, clipped: true});
});

test("task2_fix1_left_bisected_pair_is_omitted_not_pasted_as_a_half", () => {
    const {state, profile, snapshot} = blankSetup();
    const block = {columns: 3, rows: 1, profileId: profile.id, profileHash: profile.fingerprint, cells: [cell(0, [0xa2, 0xcc], 6, 2), cell(0, null, 1, 5), cell(2, [65], 2, 3)]};
    const result = planBlockEdit(snapshot, {type: "placeBlock", block, x: -1, y: 0}, profile);
    const expected = structuredClone(state);
    expected.cells[1] = cell(1, [65], 2, 3);
    assert.deepEqual(result.snapshot.state, expected);
    assert.deepEqual(getBlockEditMetadata(result), {spill: [], placed: {x: 1, y: 0, columns: 1, rows: 1, mask: [true]}, omittedUnits: 1, clipped: true});
});

test("task2_fix1_selected_space_overwrites_but_hole_does_not_except_required_pair_spill", () => {
    const {state, profile} = blankSetup();
    const footprint = {x: 0, y: 0, columns: 3, rows: 1, mask: [true, false, true]};
    state.cells[0] = cell(0, [32], 2, 3);
    state.cells[1] = cell(1, [72], 6, 5);
    state.cells[2] = cell(2, [65], 4, 2);
    const source = placedContext(footprint, {x: 0, y: 0});
    const block = extractBlock(state, source, profile);
    assert.deepEqual(block.cells, [cell(0, [32], 2, 3), null, cell(2, [65], 4, 2)]);
    for (const pair of [false, true]) {
        const target = structuredClone(state);
        target.cells[3] = pair ? cell(3, [0xa2, 0x69], 3, 1) : cell(3, [88], 3, 1);
        target.cells[4] = pair ? cell(3, null, 6, 5) : cell(4, [89], 6, 5);
        target.cells[5] = cell(5, [90], 1, 4);
        const result = planBlockEdit(createEditorSnapshot(target, {x: 0, y: 0}, profile), {type: "placeBlock", block, x: 3, y: 0}, profile);
        const expected = structuredClone(target);
        expected.cells[3] = cell(3, [32], 2, 3);
        expected.cells[5] = cell(5, [65], 4, 2);
        if (pair) expected.cells[4] = cell(4, [32], 6, 5);
        assert.deepEqual(result.snapshot.state, expected);
        assert.deepEqual(getBlockEditMetadata(result), {spill: pair ? [{x: 4, y: 0}] : [], placed: {x: 3, y: 0, columns: 3, rows: 1, mask: [true, false, true]}, omittedUnits: 0, clipped: false});
    }
});

for (const x of [0, 2]) test(`task2_fix1_overlap_move_${x === 0 ? "left" : "right"}_uses_captured_pair_and_postclear_black`, () => {
    const {state, profile, snapshot} = setup();
    const source = rect(1, 0, 2, 1), block = extractBlock(state, source, profile);
    const result = planBlockEdit(snapshot, {type: "moveRectangle", source, block, x, y: 0}, profile);
    const expected = structuredClone(state);
    expected.cells[1] = black(1); expected.cells[2] = black(2);
    expected.cells[x] = cell(x, [0xa2, 0x69], 3, 0);
    expected.cells[x + 1] = cell(x, null, 4, 1);
    assert.deepEqual(result.snapshot.state, expected);
    assert.deepEqual(getBlockEditMetadata(result), {spill: [], placed: {x, y: 0, columns: 2, rows: 1, mask: [true, true]}, omittedUnits: 0, clipped: false});
});

test("task2_fix1_move_spill_keeps_destination_colours_after_source_clear", () => {
    const {state, profile} = setup();
    state.cells[0] = cell(0, [65], 2, 3);
    state.cells[4] = cell(4, [0xa2, 0xcc], 6, 2);
    state.cells[5] = cell(4, null, 1, 5);
    const source = rect(0, 0, 3, 1), block = extractBlock(state, source, profile);
    const result = planBlockEdit(createEditorSnapshot(state, {x: 0, y: 0}, profile), {type: "moveRectangle", source, block, x: 5, y: 0}, profile);
    const expected = structuredClone(state);
    for (const i of [0, 1, 2]) expected.cells[i] = black(i);
    expected.cells[4] = cell(4, [32], 6, 2);
    expected.cells[5] = cell(5, [65], 2, 3);
    assert.deepEqual(result.snapshot.state, expected);
    assert.deepEqual(getBlockEditMetadata(result), {spill: [{x: 4, y: 0}], placed: {x: 5, y: 0, columns: 1, rows: 1, mask: [true]}, omittedUnits: 1, clipped: true});
});

for (const move of [false, true]) for (const clipped of [false, true]) test(`task2_fix1_multirow_nonzero_reference_${move ? "move" : "copy"}_${clipped ? "clipped" : "whole"}_aliases_half_colours_and_context`, () => {
    const {state, profile} = setup();
    state.cells[1].bytes = [0xa4, 0x51];
    state.cells[6].bytes = [0xa2, 0xcc];
    assert.equal(profile.lookup([0xa4, 0x51]).unicode, profile.lookup([0xa2, 0xcc]).unicode);
    const source = createRectangle(state, {x: 1, y: 0}, {x: 1, y: 1}, profile);
    const initial = structuredClone(createEditorSnapshot(state, {x: 2, y: 0}, profile, source));
    initial.selection.half = 1;
    const block = extractBlock(state, source, profile);
    assert.deepEqual(block, {columns: 3, rows: 2, profileId: profile.id, profileHash: profile.fingerprint, reference: {x: 1, y: 0}, cells: [null, cell(1, [0xa4, 0x51], 3, 0), cell(1, null, 4, 1), cell(3, [0xa2, 0xcc], 2, 0), cell(3, null, 5, 2), null]});
    const command = {type: move ? "moveRectangle" : "placeBlock", block, x: clipped ? 5 : 4, y: 0};
    if (move) command.source = source;
    const result = planBlockEdit(initial, command, profile), expected = structuredClone(state);
    if (move) for (const i of [1, 2, 6, 7]) expected.cells[i] = black(i);
    if (clipped) {
        expected.cells[10] = cell(10, [0xa2, 0xcc], 2, 0); expected.cells[11] = cell(10, null, 5, 2);
    } else {
        expected.cells[4] = cell(4, [0xa4, 0x51], 3, 0); expected.cells[5] = cell(4, null, 4, 1);
        expected.cells[9] = cell(9, [0xa2, 0xcc], 2, 0); expected.cells[10] = cell(9, null, 5, 2);
    }
    const placed = clipped ? {x: 4, y: 1, columns: 2, rows: 1, mask: [true, true]} : {x: 3, y: 0, columns: 3, rows: 2, mask: [false, true, true, true, true, false]};
    const anchor = clipped ? {x: 5, y: 1} : {x: 4, y: 0};
    assert.deepEqual(result.snapshot, {state: expected, cursor: {x: 4, y: clipped ? 1 : 0, preferredX: clipped ? 5 : 4}, selection: {x: 4, y: clipped ? 1 : 0, half: 0}, rectangle: placedContext(placed, anchor)});
    assert.deepEqual(result.transaction.before, initial);
    assert.deepEqual(result.transaction.after, result.snapshot);
    assert.deepEqual(Object.keys(result), ["snapshot", "transaction", "diagnostics"]);
    assert.deepEqual(getBlockEditMetadata(result), {spill: [], placed, omittedUnits: clipped ? 1 : 0, clipped});
    const history = createEditHistory(initial, profile);
    history.commit(result);
    assert.deepEqual(history.undo(), initial);
    assert.deepEqual(history.redo(), result.snapshot);
});

test("task2_clipped_move_clears_omitted_source_and_undo_redo_restore_literal_cells", () => {
    const {profile,state}=setup();
    state.cells[0]={owner:0,bytes:[65],fg:2,bg:3, blink: false};
    const {createRectangle}=require("../../app/big5/selection");
    const context=createRectangle(state,{x:0,y:0},{x:2,y:0},profile);
    const initial=createEditorSnapshot(state,{x:0,y:0},profile,context);
    const block=extractBlock(state,context,profile);
    const result=planBlockEdit(initial,{type:"moveRectangle",source:context,block,x:5,y:0},profile);
    assert.deepEqual(result.snapshot.state.cells.slice(0,3),[
        {owner:0,bytes:[32],fg:7,bg:0, blink: false},{owner:1,bytes:[32],fg:7,bg:0, blink: false},{owner:2,bytes:[32],fg:7,bg:0, blink: false}
    ]);
    assert.deepEqual(result.snapshot.state.cells[5],{owner:5,bytes:[65],fg:2,bg:3, blink: false});
    const history=createEditHistory(initial,profile); history.commit(result);
    assert.deepEqual(history.undo(),initial); assert.deepEqual(history.redo(),result.snapshot);
});

test("task2_reference_anchor_and_clip_metadata_are_canonical", () => {
    const {profile,state,snapshot}=setup();
    const block=extractBlock(state,rect(1,0,2,1),profile);
    const result=planBlockEdit(snapshot,{type:"placeBlock",block,x:5,y:0},profile);
    assert.equal(result.snapshot.rectangle,null);
    assert.deepEqual(getBlockEditMetadata(result),{spill:[],placed:null,omittedUnits:1,clipped:true});
});

test("task2_fully_off_grid_copy_is_noop_but_move_clears_all_source_to_black", () => {
    const {profile,state,snapshot}=setup();
    const {createRectangle}=require("../../app/big5/selection");
    const source=createRectangle(state,{x:1,y:0},{x:2,y:0},profile);
    const initial=createEditorSnapshot(state,{x:1,y:0},profile,source);
    const block=extractBlock(state,source,profile);
    const copy=planBlockEdit(snapshot,{type:"placeBlock",block,x:20,y:20},profile);
    assert.equal(copy.transaction,null);
    const moved=planBlockEdit(initial,{type:"moveRectangle",source,block,x:20,y:20},profile);
    assert.deepEqual(moved.snapshot.state.cells.slice(1,3),[
        {owner:1,bytes:[32],fg:7,bg:0, blink: false},{owner:2,bytes:[32],fg:7,bg:0, blink: false}
    ]);
    assert.ok(moved.transaction);
    assert.deepEqual(getBlockEditMetadata(moved),{spill:[],placed:null,omittedUnits:1,clipped:true});
});

test("block_extract_place_preserves_literal_alias_bytes_and_independent_half_attributes", () => {
    const {profile, state, snapshot} = setup();
    const block = extractBlock(state, rect(1, 0, 2, 1), profile);
    assert.deepEqual(block, {columns: 2, rows: 1, profileId: profile.id, profileHash: profile.fingerprint, cells: [
        {owner: 0, bytes: [0xa2, 0x69], fg: 3, bg: 0, blink: false},
        {owner: 0, bytes: null, fg: 4, bg: 1, blink: false}
    ]});
    const alias = {...block, cells: [
        {owner: 0, bytes: [0xa2, 0xcc], fg: 6, bg: 2, blink: false},
        {owner: 0, bytes: null, fg: 1, bg: 5, blink: false}
    ]};
    const placed = planBlockEdit(snapshot, {type: "placeBlock", block: alias, x: 3, y: 0}, profile);
    assert.deepEqual(placed.snapshot.state.cells.slice(3, 5), [
        {owner:3, bytes:[0xa2,0xcc], fg:6,bg:2, blink: false}, {owner:3,bytes:null,fg:1,bg:5, blink: false}
    ]);
    assert.equal(placed.snapshot.rectangle.bounds.x, 3);
    assert.deepEqual(placed.snapshot.rectangle.bounds, rect(3,0,2,1));
});

test("copyBlock_preserves_explicit_reference_and_distinguishes_holes_from_continuations", () => {
    const {profile}=editingFixture();
    const b={columns:3,rows:1,profileId:profile.id,profileHash:profile.fingerprint,reference:{x:1,y:0},cells:[null,{owner:1,bytes:[0xa2,0x69],fg:3,bg:0, blink: false},{owner:1,bytes:null,fg:4,bg:1, blink: false}]};
    assert.deepEqual(copyBlock(b,profile),b);
    assert.throws(()=>copyBlock({...b,cells:[null,b.cells[1],null]},profile),{code:"INVALID_BLOCK"});
});

test("narrow_multiline_block_rebases_owners_for_extract_place_move_and_history", () => {
    const {profile, state, snapshot} = setup();
    const source = rect(0,0,3,2);
    const block = extractBlock(state, source, profile);
    assert.deepEqual(block, {columns:3,rows:2,profileId:profile.id,profileHash:profile.fingerprint,cells:[
        {owner:0,bytes:[32],fg:7,bg:0, blink: false},
        {owner:1,bytes:[0xa2,0x69],fg:3,bg:0, blink: false},
        {owner:1,bytes:null,fg:4,bg:1, blink: false},
        {owner:3,bytes:[0xa2,0x69],fg:2,bg:0, blink: false},
        {owner:3,bytes:null,fg:5,bg:2, blink: false},
        {owner:5,bytes:[32],fg:7,bg:0, blink: false}
    ]});
    const placement = planBlockEdit(snapshot,{type:"placeBlock",block,x:3,y:0},profile);
    assert.deepEqual(placement.snapshot.state.cells.slice(3,6).map(c => [c.owner,c.bytes,c.fg,c.bg]),[
        [3,[32],7,0],[4,[0xa2,0x69],3,0],[4,null,4,1]
    ]);
    assert.deepEqual(placement.snapshot.state.cells.slice(9,12).map(c => [c.owner,c.bytes,c.fg,c.bg]),[
        [9,[0xa2,0x69],2,0],[9,null,5,2],[11,[32],7,0]
    ]);

    const initial = createEditorSnapshot(state,{x:0,y:0},profile,{
        anchor:{x:0,y:0},focus:{x:2,y:1},bounds:source
    });
    const moved = planBlockEdit(initial,{type:"moveRectangle",source,block,x:3,y:0},profile);
    assert.deepEqual(moved.snapshot.state.cells.slice(0,3).map(c => [c.owner,c.bytes,c.fg,c.bg]),[
        [0,[32],7,0],[1,[32],7,0],[2,[32],7,0]
    ]);
    assert.deepEqual(moved.snapshot.state.cells.slice(6,9).map(c => [c.owner,c.bytes,c.fg,c.bg]),[
        [6,[32],7,0],[7,[32],7,0],[8,[32],7,0]
    ]);
    const history = createEditHistory(initial,profile);
    history.commit(moved);
    assert.deepEqual(history.undo(),initial);
    assert.deepEqual(history.redo(),moved.snapshot);
});

test("clear_retains_selection_and_clears_each_selected_cell_to_black", () => {
    const {profile, snapshot} = setup();
    const selected = createEditorSnapshot(snapshot.state, {x: 1, y: 0}, profile, {
        anchor:{x:1,y:0}, focus:{x:2,y:0}, bounds:rect(1,0,2,1)
    });
    const result = planBlockEdit(selected, {type:"clearRectangle"}, profile);
    assert.deepEqual(result.snapshot.state.cells.slice(1,3).map(c => [c.owner,c.bytes,c.fg,c.bg]), [
        [1,[32],7,0], [2,[32],7,0]
    ]);
    assert.deepEqual(result.snapshot.rectangle.footprint, {x:1,y:0,columns:2,rows:1,mask:[true,true]});
});

test("partial_overlap_spills_whole_destination_units_and_keeps_residual_colours", () => {
    const {profile, state, snapshot} = setup();
    // Place the two-cell block over only the continuation of the pair at 1..2.
    const block = extractBlock(state, rect(0,0,1,1), profile);
    const result = planBlockEdit(snapshot, {type:"placeBlock", block, x:2, y:0}, profile);
    assert.deepEqual(result.snapshot.state.cells.slice(1,4).map(c => [c.owner,c.bytes,c.fg,c.bg]), [
        [1,[32],3,0], [2,[32],7,0], [3,[32],7,0]
    ]);
    const metadata = getBlockEditMetadata(result);
    assert.deepEqual(metadata.spill, [{x:1,y:0}]);
    assert(Object.isFrozen(metadata.spill));
});

test("both_overlap_directions_same_source_and_untouched_cells_are_deterministic", () => {
    const {profile, state, snapshot} = setup();
    const block = extractBlock(state, rect(1,0,2,1), profile);
    const left = planBlockEdit(snapshot, {type:"placeBlock", block, x:0, y:0}, profile);
    assert.deepEqual(left.snapshot.state.cells.slice(0,4).map(c => [c.owner,c.bytes,c.fg,c.bg]), [
        [0,[0xa2,0x69],3,0],[0,null,4,1],[2,[32],4,1],[3,[32],7,0]
    ]);
    assert.deepEqual(left.snapshot.state.cells.slice(4), state.cells.slice(4));
    const same = planBlockEdit(snapshot, {type:"placeBlock", block, x:1, y:0}, profile);
    assert.equal(same.transaction, null);
    const moved = planBlockEdit(snapshot, {type:"moveRectangle", source:rect(1,0,2,1), block, x:2, y:0}, profile);
    assert.deepEqual(moved.snapshot.state.cells.slice(1,5).map(c => [c.owner,c.bytes,c.fg,c.bg]), [
        [1,[32],7,0],[2,[0xa2,0x69],3,0],[2,null,4,1],[4,[32],7,0]
    ]);
    assert.deepEqual(moved.snapshot.state.cells.slice(5), state.cells.slice(5));
});

test("placement_clips_right_and_bottom_and_history_undo_redo_is_complete", () => {
    const {profile, state, snapshot} = setup();
    const block = extractBlock(state, rect(1,0,2,1), profile);
    for (const command of [{type:"placeBlock",block,x:5,y:0},{type:"placeBlock",block,x:0,y:2}])
        assert.doesNotThrow(() => planBlockEdit(snapshot, command, profile));
    const initial = createEditorSnapshot(state, {x:1,y:0}, profile, {
        anchor:{x:1,y:0},focus:{x:2,y:0},bounds:rect(1,0,2,1)
    });
    const history = createEditHistory(initial, profile);
    const result = planBlockEdit(initial, {type:"clearRectangle"}, profile);
    history.commit(result);
    assert.deepEqual(history.undo(), initial);
    assert.deepEqual(history.redo(), result.snapshot);
    const noop = planBlockEdit(result.snapshot, {type:"clearRectangle"}, profile);
    assert.equal(noop.transaction, null);
});

test("block_inputs_are_detached_and_validation_does_not_freeze_callers", () => {
    const {profile, state, snapshot} = setup();
    const mutable = structuredClone(extractBlock(state, rect(1,0,2,1), profile));
    const result = planBlockEdit(snapshot, {type:"placeBlock", block:mutable,x:3,y:0}, profile);
    assert.equal(Object.isFrozen(mutable), false);
    mutable.cells[0].bytes[0] = 0xa2;
    assert.notStrictEqual(result.snapshot.state.cells[3].bytes, mutable.cells[0].bytes);
    assert.throws(() => extractBlock(state, rect(2,0,1,1), profile), {code:"INVALID_RECTANGLE"});
    const invalid = structuredClone(extractBlock(state, rect(1,0,2,1), profile));
    invalid.cells[1].bytes = [65];
    assert.throws(() => planBlockEdit(snapshot, {type:"placeBlock",block:invalid,x:3,y:0}, profile));
    let reads = 0;
    const accessor = structuredClone(extractBlock(state, rect(1,0,2,1), profile));
    Object.defineProperty(accessor.cells[0], "fg", {enumerable:true, get() { reads++; return 3; }});
    assert.throws(() => planBlockEdit(snapshot, {type:"placeBlock",block:accessor,x:3,y:0}, profile), {code:"INVALID_BLOCK"});
    assert.equal(reads, 0);
    const forged = structuredClone(extractBlock(state, rect(1,0,2,1), profile));
    forged.cells[0].bytes = [0xa2,0xcc];
    assert.throws(() => planBlockEdit(snapshot, {type:"moveRectangle",source:rect(1,0,2,1),block:forged,x:3,y:0}, profile), {code:"INVALID_BLOCK"});
});
