const assert = require("node:assert/strict");
const UPNG = require("upng-js");
const {loadResourceBundle} = require("../../app/big5/resource-bundle");
const {createRenderer} = require("../../app/big5/renderer");
const {createBlank} = require("../../app/big5/model");
const {applyOperation} = require("../../app/big5/operations");
const {createCharacterCatalog} = require("../../app/big5/character-banks");
const {profile} = require("../big5/helpers");
function pixels(canvas) { return canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data; }
async function run({configPath}) {
    const bundle = await loadResourceBundle(configPath);
    const renderer = bundle.renderer, p = bundle.profile, r = bundle.rendering;
    assert.equal(typeof renderer.renderGlyph, "function", "glyph preview must share painting without superseding artwork");
    assert.equal(typeof renderer.glyphStatus, "function");
    const catalog = createCharacterCatalog({profile: p, glyphStatus: renderer.glyphStatus});
    if (p.id === "converter-ruby-uao-v1") {
        assert.equal(catalog.all.length, 19877);
        assert.equal(catalog.all.filter(e => e.available).length, 19136);
        assert.equal(catalog.all.filter(e => !e.available).length, 741);
    }
    for (const bytes of [[65], [162, 105], [162, 171], [164, 64]]) {
        const entry = p.lookup(bytes), attrs = Array.from({length: entry.width}, (_, i) => ({fg: i ? 14 : 1, bg: i ? 2 : 4}));
        const state = applyOperation(createBlank({columns: entry.width, rows: 1, profile: p, rendering: r}), {type: "place", x: 0, y: 0, bytes, attrs}, p).state;
        const pending = renderer.render(state);
        const preview = await renderer.renderGlyph({bytes, rendering: r, attrs});
        const artwork = await pending;
        assert.equal(preview.width, entry.width * 10); assert.equal(preview.height, 20);
        assert.deepEqual(pixels(preview.canvas), pixels(artwork.canvases[0]), `preview pixels ${bytes}`);
        const exportPending = renderer.exportPng(state);
        await Promise.all(Array.from({length: 12}, () => renderer.renderGlyph({bytes, rendering: r, attrs})));
        const encoded = await exportPending;
        const decoded = UPNG.decode(encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength));
        assert.deepEqual(new Uint8Array(UPNG.toRGBA8(decoded)[0]), Uint8Array.from(pixels(preview.canvas)));
    }
    const missing = createRenderer({profile: profile(), font: {...bundle.font, hasGlyph: () => false}});
    assert.deepEqual(missing.glyphStatus([65]), {available: false, reason: "MISSING_GLYPH"});
    assert.deepEqual(missing.glyphStatus([162, 105]), {available: true, reason: null});
    assert.throws(() => missing.glyphStatus([0]), {code: "INVALID_INPUT"});
    await assert.rejects(missing.renderGlyph({bytes: [65], rendering: r, attrs: [{fg: 7, bg: 0}]}), {code: "MISSING_GLYPH"});
    for (const attrs of [[], [{fg: -1, bg: 0}], [{fg: 16, bg: 0}], [{fg: 7, bg: NaN}], [{fg: 7, bg: 0, extra: true}], [{fg: 7, bg: 0}, {fg: 7, bg: 0}]]) {
        await assert.rejects(renderer.renderGlyph({bytes: [65], rendering: r, attrs}), {code: "INVALID_INPUT"});
    }
    await assert.rejects(renderer.renderGlyph({bytes: [65], rendering: {...r, faceIndex: 1}, attrs: [{fg: 7, bg: 0}]}), {code: "RESOURCE_MISMATCH"});
    const attrs = [{fg: 1, bg: 4}], bytes = [65];
    const captured = renderer.renderGlyph({bytes, rendering: r, attrs}); attrs[0].fg = 15; bytes[0] = 66;
    assert.deepEqual(pixels((await captured).canvas), pixels((await renderer.renderGlyph({bytes: [65], rendering: r, attrs: [{fg: 1, bg: 4}]})).canvas));
    return "PASS: bank renderer exact artwork/preview/PNG pixels, isolation, availability and captured requests";
}
module.exports = {run};
