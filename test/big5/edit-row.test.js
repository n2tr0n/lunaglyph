"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {editRow} = require("../../app/big5/row-edit");
const {validateState, unitAt} = require("../../app/big5/model");
const {editingFixture} = require("./edit-helpers");
const {createBlank} = require("../../app/big5/model");
const {profile: makeProfile, rendering} = require("./helpers");

function row(state, y = 0) { return state.cells.slice(y * state.columns, (y + 1) * state.columns); }

test("insert clips whole units, fills the vacated cell, and preserves split colours and source bytes", () => {
    const profile = makeProfile();
    const state = structuredClone(createBlank({columns: 6, rows: 2, profile, rendering: rendering()}));
    for (let i = 0; i < 4; i++) state.cells[i] = {owner: i, bytes: [65 + i], fg: i, bg: 0, blink: false};
    state.cells[4] = {owner: 4, bytes: [0xa2, 0x69], fg: 3, bg: 0, blink: false};
    state.cells[5] = {owner: 4, bytes: null, fg: 4, bg: 1, blink: false};
    const source = structuredClone(state);
    const result = editRow(state, {type: "insert", x: 0, y: 0, bytes: [65], fg: 6, bg: 3}, profile);
    assert.deepEqual(row(result.state).map(c => c.bytes), [[65], [65], [66], [67], [68], [32]]);
    assert.deepEqual(row(result.state), [
        {owner: 0, bytes: [65], fg: 6, bg: 3, blink: false},
        {owner: 1, bytes: [65], fg: 0, bg: 0, blink: false},
        {owner: 2, bytes: [66], fg: 1, bg: 0, blink: false},
        {owner: 3, bytes: [67], fg: 2, bg: 0, blink: false},
        {owner: 4, bytes: [68], fg: 3, bg: 0, blink: false},
        {owner: 5, bytes: [32], fg: 6, bg: 3, blink: false}
    ]);
    assert.deepEqual(result.removed, [{x: 4, y: 0, bytes: [0xa2, 0x69], attrs: [{fg: 3, bg: 0, blink: false}, {fg: 4, bg: 1, blink: false}], reason: "edge"}]);
    assert.deepEqual(row(result.state, 1), row(state, 1));
    assert.deepEqual(state, source);
    validateState(result.state, profile);
});

test("overwrite clears whole overlaps and preserves uncovered cell attributes", () => {
    const {state, profile} = editingFixture();
    const result = editRow(state, {type: "overwrite", x: 1, y: 0, bytes: [65], fg: 6, bg: 3}, profile);
    assert.deepEqual(row(result.state).map(c => c.bytes), [[32], [65], [32], [32], [32], [32]]);
    assert.deepEqual(result.state.cells[0], {owner: 0, bytes: [32], fg: 7, bg: 0, blink: false});
    assert.deepEqual(result.state.cells[2], {owner: 2, bytes: [32], fg: 4, bg: 1, blink: false});
    assert.deepEqual(result.removed, [{x: 1, y: 0, bytes: [0xa2, 0x69], attrs: [{fg: 3, bg: 0, blink: false}, {fg: 4, bg: 1, blink: false}], reason: "overlap"}]);
    validateState(result.state, profile);
});

test("overwrite ASCII at pair owner zero preserves the uncovered half's attributes", () => {
    const {state, profile} = editingFixture();
    state.cells[0] = {owner: 0, bytes: [0xa2, 0x69], fg: 3, bg: 0, blink: false};
    state.cells[1] = {owner: 0, bytes: null, fg: 4, bg: 1, blink: false};
    state.cells[2] = {owner: 2, bytes: [32], fg: 7, bg: 0, blink: false};
    const result = editRow(state, {type: "overwrite", x: 0, y: 0, bytes: [65], fg: 6, bg: 3}, profile);
    assert.deepEqual(row(result.state).slice(0, 2), [
        {owner: 0, bytes: [65], fg: 6, bg: 3, blink: false}, {owner: 1, bytes: [32], fg: 4, bg: 1, blink: false}
    ]);
    assert.deepEqual(result.removed, [{x: 0, y: 0, bytes: [0xa2, 0x69], attrs: [{fg: 3, bg: 0, blink: false}, {fg: 4, bg: 1, blink: false}], reason: "overlap"}]);
    assert.deepEqual(row(result.state, 1), row(state, 1));
    validateState(result.state, profile);
});

test("overwrite pair over ASCII and old pair's left half clears the whole old pair", () => {
    const {state, profile} = editingFixture();
    state.cells[0] = {owner: 0, bytes: [66], fg: 1, bg: 2, blink: false};
    const before = structuredClone(state);
    const result = editRow(state, {type: "overwrite", x: 0, y: 0, bytes: [0xa4, 0x51], fg: 6, bg: 3}, profile);
    assert.deepEqual(row(result.state).slice(0, 3), [
        {owner: 0, bytes: [0xa4, 0x51], fg: 6, bg: 3, blink: false},
        {owner: 0, bytes: null, fg: 6, bg: 3, blink: false},
        {owner: 2, bytes: [32], fg: 4, bg: 1, blink: false}
    ]);
    // Removal order is unspecified; coordinates and complete original units are not.
    assert.deepEqual([...result.removed].sort((a, b) => a.x - b.x), [
        {x: 0, y: 0, bytes: [66], attrs: [{fg: 1, bg: 2, blink: false}], reason: "overlap"},
        {x: 1, y: 0, bytes: [0xa2, 0x69], attrs: [{fg: 3, bg: 0, blink: false}, {fg: 4, bg: 1, blink: false}], reason: "overlap"}
    ]);
    assert.deepEqual(row(result.state, 1), row(state, 1));
    assert.deepEqual(state, before);
    validateState(result.state, profile);
});

test("retained alias and split attributes survive insert and delete on the second row", () => {
    for (const type of ["insert", "delete"]) {
        const {state, profile} = editingFixture();
        state.cells[6] = {owner: 6, bytes: [65], fg: 7, bg: 0, blink: false};
        state.cells[7] = {owner: 7, bytes: [0xa4, 0x51], fg: 2, bg: 3, blink: false};
        state.cells[8] = {owner: 7, bytes: null, fg: 5, bg: 1, blink: false};
        const result = editRow(state, {type, x: 0, y: 1, ...(type === "insert" ? {bytes: [66]} : {}), fg: 9, bg: 5}, profile);
        const x = type === "insert" ? 2 : 0;
        assert.deepEqual(unitAt(result.state, x, 1), {x, y: 1, width: 2, bytes: [0xa4, 0x51], attrs: [{fg: 2, bg: 3, blink: false}, {fg: 5, bg: 1, blink: false}]});
        assert.equal(result.state.cells[6 + x].owner, 6 + x);
        assert.equal(result.state.cells[7 + x].owner, 6 + x);
        assert.deepEqual(row(result.state), row(state));
        validateState(result.state, profile);
    }
});

test("all row operations reject continuation coordinates instead of snapping or splitting", () => {
    const {state, profile} = editingFixture();
    const before = structuredClone(state);
    for (const type of ["insert", "overwrite", "delete"]) {
        assert.throws(() => editRow(state, {type, x: 2, y: 0, ...(type !== "delete" ? {bytes: [65]} : {}), fg: 6, bg: 3}, profile), {code: "INVALID_EDIT"});
    }
    assert.deepEqual(state, before);
});

test("malformed bytes are rejected with coded errors even before the final-column no-fit return", async t => {
    const {state, profile} = editingFixture();
    const extra = [65]; extra.extra = true;
    const symbol = [65]; symbol[Symbol("extra")] = true;
    const cases = [[31], [127], [-1], [256], [65.5], [], [65, 66, 67], Array(1), [0xa2, ,], [0x81, 0x40], extra, symbol];
    for (const [index, bytes] of cases.entries()) {
        for (const type of ["insert", "overwrite"]) {
            await t.test(`${type} rejects malformed bytes case ${index}`, () => {
                const plan = {type, x: 5, y: 0, bytes, fg: 6, bg: 3};
                assert.throws(() => editRow(state, plan, profile), {code: "INVALID_EDIT"});
                assert.equal(Object.isFrozen(bytes), false);
            });
        }
    }
});

test("row plans require own fields and validate optional bytes on delete", async t => {
    const {state, profile} = editingFixture();
    const base = {type: "overwrite", x: 0, y: 0, bytes: [65], fg: 6, bg: 3};
    for (const key of Object.keys(base)) {
        await t.test(`rejects inherited ${key}`, () => {
            const plan = Object.assign(Object.create({[key]: base[key]}), base);
            delete plan[key];
            assert.throws(() => editRow(state, plan, profile), {code: "INVALID_EDIT"});
        });
    }
    await t.test("rejects malformed optional bytes", () => {
        assert.throws(() => editRow(state, {type: "delete", x: 0, y: 0, bytes: Array(1), fg: 6, bg: 3}, profile), {code: "INVALID_EDIT"});
    });
});

test("row plans reject unknown keys and invalid attributes without caller mutation", () => {
    const {state, profile} = editingFixture();
    const base = {type: "overwrite", x: 0, y: 0, bytes: [65], fg: 6, bg: 3};
    const symbolPlan = {...base, [Symbol("extra")]: true};
    const hiddenPlan = {...base}; Object.defineProperty(hiddenPlan, "extra", {value: true});
    for (const plan of [null, [], {...base, extra: true}, symbolPlan, hiddenPlan,
        {...base, x: -1}, {...base, y: 2}, {...base, fg: -1}, {...base, fg: 16}, {...base, bg: 8}, {...base, bg: 1.5}]) {
        assert.throws(() => editRow(state, plan, profile), {code: "INVALID_EDIT"});
    }
    assert.equal(Object.isFrozen(state), false);
    assert.equal(Object.isFrozen(base.bytes), false);
});

test("successful and no-fit results are isolated and deeply frozen without freezing caller data", () => {
    for (const type of ["insert", "overwrite"]) {
        for (const x of [0, 5]) {
            const {state, profile} = editingFixture();
            const plan = {type, x, y: 0, bytes: [0xa4, 0x51], fg: 6, bg: 3};
            const before = structuredClone(state);
            const result = editRow(state, plan, profile);
            assert.equal(Object.isFrozen(result), true);
            assert.equal(Object.isFrozen(result.state.cells[0].bytes), true);
            assert.equal(Object.isFrozen(result.removed), true);
            if (x === 5) {
                assert.deepEqual(result.state, before);
                assert.deepEqual(result.removed, []);
            }
            assert.equal(Object.isFrozen(state), false);
            assert.equal(Object.isFrozen(plan.bytes), false);
            state.cells[0].fg = 1;
            plan.bytes[0] = 0xa2;
            assert.equal(result.state.cells[0].fg, x === 5 ? 7 : 6);
            if (x === 0) assert.deepEqual(result.state.cells[0].bytes, [0xa4, 0x51]);
            validateState(result.state, profile);
        }
    }
});

test("delete shifts whole units and fills tail with brush-coloured spaces without alias normalization", () => {
    const {state, profile} = editingFixture();
    state.cells[0] = {owner: 0, bytes: [0xa4, 0x51], fg: 1, bg: 2, blink: false};
    state.cells[1] = {owner: 0, bytes: null, fg: 2, bg: 3, blink: false};
    state.cells[2] = {owner: 2, bytes: [0xa2, 0x69], fg: 3, bg: 0, blink: false};
    state.cells[3] = {owner: 2, bytes: null, fg: 4, bg: 1, blink: false};
    const result = editRow(state, {type: "delete", x: 0, y: 0, fg: 9, bg: 5}, profile);
    assert.deepEqual(unitAt(result.state, 0, 0).bytes, [0xa2, 0x69]);
    assert.deepEqual(row(result.state).slice(-2), [
        {owner: 4, bytes: [32], fg: 9, bg: 5, blink: false}, {owner: 5, bytes: [32], fg: 9, bg: 5, blink: false}
    ]);
    assert.deepEqual(result.removed[0], {x: 0, y: 0, bytes: [0xa4, 0x51], attrs: [{fg: 1, bg: 2, blink: false}, {fg: 2, bg: 3, blink: false}], reason: "delete"});
    validateState(result.state, profile);
});

test("invalid plans preserve caller data and pair at final column is unchanged", () => {
    const {state, profile} = editingFixture();
    const before = structuredClone(state);
    assert.throws(() => editRow(state, {type: "overwrite", x: 0, y: 0, bytes: [65], fg: 16, bg: 0}, profile), {code: "INVALID_EDIT"});
    const noFit = editRow(state, {type: "insert", x: 5, y: 0, bytes: [0xa2, 0x69], fg: 3, bg: 0}, profile);
    assert.deepEqual(noFit.state, state);
    assert.deepEqual(state, before);
    validateState(noFit.state, profile);
});
