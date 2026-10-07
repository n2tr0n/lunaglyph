const test = require("node:test");
const assert = require("node:assert/strict");
const {comparePixels} = require("../../scripts/big5-compare");
const p = require("./helpers").profile();
const crypto = require("node:crypto");
const {verifySnapshot} = require("../../scripts/big5-compare");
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

test("approved snapshot rejects a single changed pixel anywhere and changed rendering identity", () => {
    const pixels = new Uint8Array(10 * 20 * 4).fill(255);
    const context = {width: 10, height: 20, rawHash: "1".repeat(64), referenceHash: "2".repeat(64), profileHash: "3".repeat(64),
        fontHash: "4".repeat(64), derivedFontHash: "5".repeat(64), faceIndex: 0, baselinePx: 17,
        geometryVersion: "converter-shapes-v1", runtimeFingerprint: "electron-28-chrome-120-software"};
    const snapshot = {...context, rgbaHash: crypto.createHash("sha256").update(pixels).digest("hex")};
    assert.equal(verifySnapshot(pixels, context, snapshot), true);
    for (const index of [0, 40, pixels.length - 1]) {
        const changed = Uint8Array.from(pixels); changed[index]--;
        assert.throws(() => verifySnapshot(changed, context, snapshot), {code: "BASELINE_MISMATCH"});
    }
    for (const field of ["rawHash", "referenceHash", "profileHash", "fontHash", "derivedFontHash", "runtimeFingerprint", "geometryVersion", "faceIndex", "baselinePx", "width"]) {
        assert.throws(() => verifySnapshot(pixels, {...context, [field]: "changed"}, snapshot), {code: "RESOURCE_MISMATCH"});
    }
});
