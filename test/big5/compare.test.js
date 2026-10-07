const test = require("node:test");
const assert = require("node:assert/strict");
const {comparePixels} = require("../../scripts/big5-compare");
const p = require("./helpers").profile();
test("comparison reports structural, split and glyph differences separately without tolerance", () => {
    const state = {columns: 2, rows: 1, cells: [{owner: 0, bytes: [0xa2, 0x69]}, {owner: 0, bytes: null}]};
    const image = new Uint8Array(20 * 20 * 4).fill(255), other = Uint8Array.from(image);
    other[9 * 4] = 0; other[10 * 4] = 0;
    const result = comparePixels(image, other, state, p);
    assert.equal(result.differentPixels, 2); assert.equal(result.geometricPixelsDifferent, 2);
    assert.equal(result.splitBoundaryPixelsDifferent, 2); assert.equal(result.glyphRegionPixelsDifferent, 0);
    assert.deepEqual(result.geometricMismatchRowsWithinCell, {0: 2});
    state.cells[0].bytes = [0xa4, 0x40];
    assert.equal(comparePixels(image, other, state, p).glyphRegionPixelsDifferent, 2);
    assert.throws(() => comparePixels(image, new Uint8Array(4), state, p), {code: "DIMENSION_MISMATCH"});
});
