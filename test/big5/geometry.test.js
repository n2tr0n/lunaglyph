const test = require("node:test");
const assert = require("node:assert/strict");
const {geometricMask, PTT_DRAWING_GEOMETRY} = require("../../app/big5/geometry");

test("converter-profile blocks pin inclusive integer edge coverage rather than Unicode fractions", () => {
    const cases = [
        ["▁", 60, 0, 17, 19, 19], ["▂", 100, 0, 15, 19, 19], ["▃", 160, 0, 12, 19, 19],
        ["▄", 200, 0, 10, 19, 19], ["▅", 260, 0, 7, 19, 19], ["▆", 300, 0, 5, 19, 19],
        ["▇", 360, 0, 2, 19, 19], ["█", 400, 0, 0, 19, 19],
        ["▉", 320, 0, 0, 15, 19], ["▊", 260, 0, 0, 12, 19], ["▋", 220, 0, 0, 10, 19],
        ["▌", 160, 0, 0, 7, 19], ["▍", 120, 0, 0, 5, 19], ["▎", 60, 0, 0, 2, 19], ["▏", 20, 0, 0, 0, 19],
        ["￣", 60, 0, 0, 19, 2]
    ];
    for (const [unicode, count, minX, minY, maxX, maxY] of cases) {
        const mask = geometricMask(unicode);
        assert.ok(mask instanceof Uint8Array);
        assert.equal(mask.length, 400);
        assert.equal(Array.from(mask).filter(b => b === 255).length, count, unicode);
        const points = Array.from(mask.entries()).filter(([, b]) => b).map(([i]) => [i % 20, Math.floor(i / 20)]);
        assert.deepEqual([Math.min(...points.map(p => p[0])), Math.min(...points.map(p => p[1])), Math.max(...points.map(p => p[0])), Math.max(...points.map(p => p[1]))], [minX, minY, maxX, maxY], unicode);
        assert.ok(Array.from(mask).every(b => b === 0 || b === 255));
    }
    for (const [glyph, pixels] of [["▔", 60], ["▕", 40]]) {
        assert.equal(geometricMask(glyph), null, "Converter geometry keeps the font raster");
        assert.equal(geometricMask(glyph, 20, 20, PTT_DRAWING_GEOMETRY).filter(Boolean).length, pixels,
            "PTT geometry retains its pixel-aligned edge");
    }
});

test("triangles retain inclusive diagonal and full block halves join without a gap", () => {
    for (const [unicode, corners] of [["◢", [0, 255, 255, 255]], ["◣", [255, 0, 255, 255]], ["◤", [255, 255, 255, 0]], ["◥", [255, 255, 0, 255]]]) {
        const mask = geometricMask(unicode);
        assert.equal(Array.from(mask).filter(b => b).length, 210, unicode);
        assert.deepEqual([mask[0], mask[19], mask[380], mask[399]], corners, unicode);
    }
    const full = geometricMask("█");
    for (let y = 0; y < 20; y++) assert.deepEqual([full[y * 20 + 9], full[y * 20 + 10]], [255, 255]);
    assert.equal(geometricMask("一"), null);
    assert.throws(() => geometricMask("█", 0, 20), {code: "INVALID_GEOMETRY"});
});
