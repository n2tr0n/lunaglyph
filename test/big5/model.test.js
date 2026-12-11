"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createBlank, validateState, unitAt} = require("../../app/big5/model");
const {profile, rendering} = require("./helpers");

test("blank grid owns every cell independently and copies rendering metadata", () => {
    const r = rendering();
    const state = createBlank({columns: 80, rows: 23, profile: profile(), rendering: r});
    assert.equal(state.cells.length, 1840);
    assert.deepEqual(state.cells[0], {owner: 0, bytes: [32], fg: 7, bg: 0, blink: false});
    assert.deepEqual(state.cells[1839], {owner: 1839, bytes: [32], fg: 7, bg: 0, blink: false});
    assert.notEqual(state.cells[0], state.cells[1]);
    r.palette[0] = "ffffff";
    assert.equal(state.rendering.palette[0], "000000");
    assert.throws(() => { state.cells[0].fg = 1; }, TypeError);
    assert.throws(() => { state.cells[0].bytes[0] = 65; }, TypeError);
});

test("unit lookup resolves continuation ownership with independent immutable attributes", () => {
    const p = profile();
    const state = structuredClone(createBlank({columns: 3, rows: 1, profile: p, rendering: rendering()}));
    state.cells[0] = {owner: 0, bytes: [0xa2, 0x69], fg: 7, bg: 0, blink: false};
    state.cells[1] = {owner: 0, bytes: null, fg: 1, bg: 4, blink: false};
    validateState(state, p);
    const unit = unitAt(state, 1, 0);
    assert.deepEqual(unit, {x: 0, y: 0, width: 2, bytes: [0xa2, 0x69], attrs: [{fg: 7, bg: 0, blink: false}, {fg: 1, bg: 4, blink: false}]});
    assert.throws(() => { unit.attrs[1].bg = 0; }, TypeError);
    assert.throws(() => unitAt(state, -1, 0), {code: "OUT_OF_BOUNDS"});
    assert.throws(() => unitAt(state, 0.5, 0), {code: "OUT_OF_BOUNDS"});
});

test("invalid occupancy, colours and mapping identities cannot enter the grid", () => {
    const p = profile();
    const blank = createBlank({columns: 2, rows: 2, profile: p, rendering: rendering()});
    for (const corrupt of [
        s => { s.cells[0].bytes = [0xa2, 0x69]; },
        s => { s.cells[1] = {owner: 0, bytes: null, fg: 7, bg: 0, blink: false}; },
        s => { s.cells[1].bytes = [0xa2, 0x69]; s.cells[2] = {owner: 1, bytes: null, fg: 7, bg: 0, blink: false}; },
        s => { s.cells[0].fg = 16; }, s => { s.cells[0].bg = 8; },
        s => { s.cells[0].bytes = [0x81, 0x40]; },
        s => { s.cells[0].bytes = [31]; },
        s => { s.cells.pop(); }, s => { s.cells[0].owner = 0.5; },
        s => { s.profileHash = "f".repeat(64); }
    ]) {
        const state = structuredClone(blank);
        corrupt(state);
        assert.throws(() => validateState(state, p), e => ["INVALID_STATE", "RESOURCE_MISMATCH"].includes(e.code));
    }
    for (const [columns, rows] of [[0, 1], [301, 1], [1, 1001], [1.5, 1]]) {
        assert.throws(() => createBlank({columns, rows, profile: p, rendering: rendering()}), {code: "INVALID_STATE"});
    }
});
test("sealing an editor draft cannot cache mutable descendants of frozen records", () => {
    const {sealState, validateState} = require("../../app/big5/model");
    const {profile, rendering} = require("./helpers");
    const mapping = profile();
    const blank = createBlank({columns: 1, rows: 1, profile: mapping, rendering: rendering()});
    for (const base of [undefined, blank]) {
        const bytes = [32], cell = Object.freeze({...blank.cells[0], bytes});
        const state = sealState(Object.freeze({...blank, cells: Object.freeze([cell])}), mapping, base);
        if (!Object.isFrozen(bytes)) bytes[0] = 0;
        assert.deepEqual(state.cells[0].bytes, [32]);
        assert.doesNotThrow(() => validateState(state, mapping));
    }
});
