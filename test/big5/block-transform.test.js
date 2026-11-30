"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createProfile} = require("../../app/big5/profile");
const profile = createProfile(require("../../app/big5/data/ruby-uao-v1.json"));

const cell = (owner, bytes, fg = 7, bg = 0, blink = false) => ({owner, bytes, fg, bg, blink});
const block = (columns, rows, cells, reference = {x: 0, y: 0}) =>
    ({columns, rows, cells, reference, profileId: profile.id, profileHash: profile.fingerprint});

const flip = (input, direction) => require("../../app/big5/block-transform").transformBlock(input, direction, profile);

test("horizontal flip moves holes and a directional pair, swapping half attributes", () => {
    const original = block(4, 1, [
        cell(0, [0xa2, 0xa8], 2), cell(0, null, 3),
        null, cell(3, [40])
    ], {x: 1, y: 0});
    const result = flip(original, "x");
    assert.deepEqual(result.reference, {x: 1, y: 0});
    assert.deepEqual(result.cells, [
        cell(0, [41]), null, cell(2, [0xa2, 0xa9], 3), cell(2, null, 2)
    ]);
    assert.deepEqual(original.cells[0].bytes, [0xa2, 0xa8]);
});

test("mirroring an ordinary Big5 glyph preserves byte alias and split attributes", () => {
    const original = block(3, 1, [cell(0, [0xa2, 0xcc], 10, 2, true), cell(0, null, 12, 4), null]);
    assert.deepEqual(flip(original, "x").cells, [
        null, cell(1, [0xa2, 0xcc], 10, 2, true), cell(1, null, 12, 4)
    ]);
});

test("a font missing a mapped counterpart keeps the original pair and attributes", () => {
    const original = block(2, 1, [cell(0, [0xa2, 0xa8], 11), cell(0, null, 9)]);
    const renderer = {glyphStatus: ([lead, trail]) => ({available: lead !== 0xa2 || trail !== 0xa9})};
    const {transformBlock} = require("../../app/big5/block-transform");
    assert.deepEqual(transformBlock(original, "x", profile, renderer).cells, original.cells);
});

test("an inverse block darkens only the bright color moved to the background", () => {
    const original = block(2, 1, [cell(0, [0xa2, 0x65], 12, 1), cell(0, null, 6, 3)]);
    assert.deepEqual(flip(original, "y").cells, [cell(0, [0xa2, 0x65], 1, 4), cell(0, null, 3, 6)]);
    original.cells[0].blink = true;
    assert.deepEqual(flip(original, "y").cells, original.cells);
});

test("the reviewed horizontal near-match uses the least disruptive available complement", () => {
    const original = block(2, 1, [cell(0, [0xa2, 0x6d], 12, 1), cell(0, null, 14, 3, true)]);
    // The complementary glyph's left cell is solid foreground. Its unused
    // background can stay 3, so the clear Blink phase remains exactly green.
    assert.deepEqual(flip(original, "x").cells, [cell(0, [0xa2, 0x6e], 3, 3, true), cell(0, null, 1, 4)]);
});

test("clockwise rotation swaps dimensions and moves holes with directional content", () => {
    const original = block(3, 2, [
        cell(0, [47]), null, cell(2, [65]),
        cell(3, [66]), cell(4, [67]), null
    ]);
    assert.deepEqual(flip(original, "r"), block(2, 3, [
        cell(0, [66]), cell(1, [92]), cell(2, [67]), null, null, cell(5, [65])
    ]));
});

test("rotation leaves a pair or an oversized output unchanged", () => {
    const pair = block(2, 1, [cell(0, [0xa2, 0x65]), cell(0, null)]);
    const tall = block(1, 81, Array.from({length: 81}, (_, i) => cell(i, [65])));
    assert.deepEqual(flip(pair, "r"), pair);
    assert.deepEqual(flip(tall, "r"), tall);
});
