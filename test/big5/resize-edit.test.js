const test = require("node:test");
const assert = require("node:assert/strict");
const {createBlank} = require("../../app/big5/model");
const {applyOperation} = require("../../app/big5/operations");
const {profile, rendering} = require("./helpers");
const {resizeState} = require("../../app/big5/resize-edit");

const p = profile();
const blank = owner => ({owner, bytes: [32], fg: 7, bg: 0, blink: false});
function fixture() {
    let state = createBlank({columns: 5, rows: 3, profile: p, rendering: rendering()});
    for (const [x, y, bytes, attrs] of [
        [2, 0, [0xa4, 0x40], [{fg: 9, bg: 4, blink: true}, {fg: 2, bg: 5}]],
        [1, 1, [0xa4, 0x51], [{fg: 3, bg: 1}, {fg: 14, bg: 6, blink: true}]],
        [0, 2, [65], [{fg: 4, bg: 2}]]
    ]) state = applyOperation(state, {type: "place", x, y, bytes, attrs}, p).state;
    return state;
}

test("resize trims a bisected pair whole, remaps retained owners, and trims the bottom", () => {
    const state = fixture();
    const resized = resizeState(state, 3, 2, p);
    assert.deepEqual(resized, {...state, columns: 3, rows: 2, cells: [
        blank(0), blank(1), blank(2), blank(3),
        {owner: 4, bytes: [0xa4, 0x51], fg: 3, bg: 1, blink: false},
        {owner: 4, bytes: null, fg: 14, bg: 6, blink: true}
    ]});
    assert.deepEqual(state.cells[2].bytes, [0xa4, 0x40]);
});

test("resize can grow width while trimming height, using ordinary blanks", () => {
    const state = fixture();
    const resized = resizeState(state, 6, 2, p);
    assert.deepEqual(resized.cells.slice(5), [
        blank(5), blank(6),
        {owner: 7, bytes: [0xa4, 0x51], fg: 3, bg: 1, blink: false},
        {owner: 7, bytes: null, fg: 14, bg: 6, blink: true},
        blank(9), blank(10), blank(11)
    ]);
});

test("resize supports 300,000 physical cells and treats equal size as a no-op", () => {
    const state = fixture();
    assert.equal(resizeState(state, 5, 3, p), state);
    const smallest = resizeState(state, 1, 1, p);
    assert.deepEqual(smallest.cells, [blank(0)]);
    const largest = resizeState(smallest, 300, 1000, p);
    assert.equal(largest.cells.length, 300_000);
    assert.deepEqual(largest.cells.at(-1), blank(299_999));
    for (const [columns, rows] of [[0, 1], [301, 1], [1, 0], [1, 1001], [1.5, 2], ["1", 2]]) {
        assert.throws(() => resizeState(state, columns, rows, p), {code: "INVALID_STATE"});
    }
});
