const test = require("node:test");
const assert = require("node:assert/strict");
const {applyOperation} = require("../../app/big5/operations");
const {createBlank, unitAt, validateState} = require("../../app/big5/model");
const {profile, rendering} = require("./helpers");
const p = profile();
const blank = () => createBlank({columns: 4, rows: 2, profile: p, rendering: rendering()});
const split = state => applyOperation(state, {type: "place", x: 0, y: 0, bytes: [0xa2, 0x69], attrs: [{fg: 7, bg: 0, blink: false}, {fg: 15, bg: 7, blink: false}]}, p).state;

test("placement consumes only consecutive spaces and applies independent brush colours", () => {
    const before = blank();
    const after = split(before);
    assert.deepEqual(unitAt(after, 0, 0), {x: 0, y: 0, width: 2, bytes: [0xa2, 0x69], attrs: [{fg: 7, bg: 0, blink: false}, {fg: 15, bg: 7, blink: false}]});
    assert.deepEqual(after.cells.slice(2), before.cells.slice(2));
    assert.deepEqual(before.cells[0].bytes, [32]);
    validateState(after, p);
});

test("replacement through either half preserves split colours and neighbouring bytes", () => {
    const before = split(blank());
    const result = applyOperation(before, {type: "replace", x: 1, y: 0, bytes: [0xa2, 0xa8]}, p);
    assert.deepEqual(unitAt(result.state, 0, 0).bytes, [0xa2, 0xa8]);
    assert.deepEqual(unitAt(result.state, 0, 0).attrs, [{fg: 7, bg: 0, blink: false}, {fg: 15, bg: 7, blink: false}]);
    assert.deepEqual(result.transaction.affectedOwners, [0]);
    assert.deepEqual(result.transaction.before, before);
    assert.deepEqual(result.transaction.after, result.state);
    assert.deepEqual(result.state.cells.slice(2), before.cells.slice(2));
});

test("whole and half colour operations change only the requested attributes", () => {
    const before = split(blank());
    const right = applyOperation(before, {type: "colors", x: 1, y: 0, target: "right", fg: 1, bg: 4}, p).state;
    assert.deepEqual(unitAt(right, 0, 0).attrs, [{fg: 7, bg: 0, blink: false}, {fg: 1, bg: 4, blink: false}]);
    const left = applyOperation(right, {type: "colors", x: 0, y: 0, target: "left", bg: 2}, p).state;
    assert.deepEqual(unitAt(left, 0, 0).attrs, [{fg: 7, bg: 2, blink: false}, {fg: 1, bg: 4, blink: false}]);
    const whole = applyOperation(left, {type: "colors", x: 1, y: 0, target: "whole", fg: 3}, p).state;
    assert.deepEqual(unitAt(whole, 0, 0).attrs, [{fg: 3, bg: 2, blink: false}, {fg: 3, bg: 4, blink: false}]);
    assert.deepEqual(unitAt(whole, 0, 0).bytes, [0xa2, 0x69]);
});

test("invalid edits reject atomically instead of damaging neighbours or normalizing widths", () => {
    const state = split(blank());
    const snapshot = structuredClone(state);
    for (const op of [
        {type: "place", x: 3, y: 1, bytes: [0xa2, 0x69]},
        {type: "place", x: 1, y: 0, bytes: [0xa2, 0x69]},
        {type: "place", x: 0, y: 0, bytes: [65]},
        {type: "replace", x: 1, y: 0, bytes: [65]},
        {type: "replace", x: 2, y: 0, bytes: [0xa2, 0x69]},
        {type: "replace", x: -1, y: 0, bytes: [65]},
        {type: "replace", x: 0, y: 0, bytes: [0x81, 0x40]},
        {type: "colors", x: 0, y: 0, target: "whole", fg: 16},
        {type: "colors", x: 0, y: 0, target: "whole", bg: 8},
        {type: "colors", x: 0, y: 0, target: "whole"},
        {type: "colors", x: 2, y: 0, target: "right", bg: 1},
        {type: "colors", x: 0, y: 0, target: "unknown", bg: 1},
        {type: "place", x: 2, y: 1, bytes: [0xa2, 0x69], attrs: [{fg: 7, bg: 0, blink: false}]},
        {type: "delete", x: 0, y: 0}
    ]) {
        assert.throws(() => applyOperation(state, op, p), e => typeof e.code === "string");
        assert.deepEqual(state, snapshot);
    }
});

test("no-op replacement/colour edits return no transaction; ASCII remains one cell", () => {
    const state = split(blank());
    const same = applyOperation(state, {type: "replace", x: 0, y: 0, bytes: [0xa2, 0x69]}, p);
    assert.equal(same.state, state);
    assert.equal(same.transaction, null);
    assert.equal(applyOperation(state, {type: "colors", x: 0, y: 0, target: "left", fg: 7}, p).transaction, null);
    const ascii = applyOperation(state, {type: "place", x: 2, y: 1, bytes: [65]}, p).state;
    assert.deepEqual(unitAt(ascii, 2, 1), {x: 2, y: 1, width: 1, bytes: [65], attrs: [{fg: 7, bg: 0, blink: false}]});
    assert.deepEqual(unitAt(ascii, 3, 1).bytes, [32]);
});

test("mutable and shallow-frozen inputs cannot mutate transaction snapshots or be frozen by edits", () => {
    for (const shallow of [false, true]) {
        const input = structuredClone(blank());
        if (shallow) Object.freeze(input);
        const result = applyOperation(input, {type: "place", x: 0, y: 0, bytes: [65]}, p);
        assert.equal(Object.isFrozen(input.cells[0]), false);
        input.cells[0].bytes[0] = 66;
        assert.deepEqual(result.transaction.before.cells[0].bytes, [32]);
        assert.equal(Object.isFrozen(result.transaction.before.cells[0].bytes), true);
        assert.equal(Object.isFrozen(result.state.cells[0]), true);
    }
    const input = structuredClone(blank());
    const result = applyOperation(input, {type: "colors", x: 0, y: 0, target: "whole", fg: 7}, p);
    assert.equal(result.transaction, null);
    assert.equal(Object.isFrozen(result.state.cells[0]), true);
    input.cells[0].fg = 1;
    assert.equal(result.state.cells[0].fg, 7);
});

test("equivalent reordered cells do not turn identical space placement into a transaction", () => {
    const state = structuredClone(blank());
    state.cells[0] = {bytes: [32], bg: 0, fg: 7, owner: 0, blink: false};
    const result = applyOperation(state, {type: "place", x: 0, y: 0, bytes: [32]}, p);
    assert.equal(result.transaction, null);
});

test("sparse placement attributes reject with a structured error and no mutation", () => {
    const state = blank();
    assert.throws(() => applyOperation(state, {type: "place", x: 0, y: 0, bytes: [0xa2, 0x69], attrs: new Array(2)}, p), {code: "INVALID_OPERATION"});
    assert.deepEqual(state.cells[0].bytes, [32]);
});
