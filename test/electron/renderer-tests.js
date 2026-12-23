const assert = require("node:assert/strict");
const path = require("node:path");
const UPNG = require("upng-js");
const {createRenderer} = require("../../app/big5/renderer");
const {loadFontResource} = require("../../app/big5/font-resource");
const {loadLocalConfig} = require("../../app/big5/profile-config");
const {loadResourceBundle} = require("../../app/big5/resource-bundle");
const {createBlank} = require("../../app/big5/model");
const {applyOperation} = require("../../app/big5/operations");
const {profile, rendering} = require("../big5/helpers");

function pixels(canvas) { return canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data; }
const at = (bytes, x, y, width) => Array.from(bytes.slice((y * width + x) * 4, (y * width + x) * 4 + 4));

async function verifySharpDrawing() {
    const {profile, rendering, renderer} = await loadResourceBundle(path.resolve("app/big5/data/private-slots-default-config.json"));
    const attrs = [{fg: 15, bg: 0}, {fg: 10, bg: 4}];
    const splitAt = (ink, x) => x < 10 ? (ink ? [255, 255, 255, 255] : [0, 0, 0, 255]) :
        (ink ? [0, 255, 0, 255] : [0, 0, 128, 255]);
    const shapes = [
        ["─", (x, y) => y === 9], ["│", x => x === 10],
        ["┌", (x, y) => y === 9 && x >= 10 || x === 10 && y >= 9],
        ["┐", (x, y) => y === 9 && x <= 10 || x === 10 && y >= 9],
        ["└", (x, y) => y === 9 && x >= 10 || x === 10 && y <= 9],
        ["┘", (x, y) => y === 9 && x <= 10 || x === 10 && y <= 9],
        ["├", (x, y) => x === 10 || y === 9 && x >= 10],
        ["┤", (x, y) => x === 10 || y === 9 && x <= 10],
        ["┬", (x, y) => y === 9 || x === 10 && y >= 9],
        ["┴", (x, y) => y === 9 || x === 10 && y <= 9],
        ["┼", (x, y) => x === 10 || y === 9],
        ["╱", (x, y) => x + y === 19], ["╲", (x, y) => x === y],
        ["╳", (x, y) => x === y || x + y === 19]
    ];
    for (const [glyph, covers] of shapes) {
        const {bytes} = profile.entries().find(entry => entry.unicode === glyph);
        const preview = pixels((await renderer.renderGlyph({bytes, rendering, attrs})).canvas);
        for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
            assert.deepEqual(at(preview, x, y, 20), splitAt(covers(x, y), x), `${glyph} at ${x},${y}`);
        }
        const state = applyOperation(createBlank({columns: 2, rows: 1, profile, rendering}),
            {type: "place", x: 0, y: 0, bytes, attrs}, profile).state;
        assert.deepEqual(pixels((await renderer.render(state)).canvases[0]), preview);
        const png = UPNG.decode(Uint8Array.from(await renderer.exportPng(state)).buffer);
        assert.deepEqual(new Uint8Array(UPNG.toRGBA8(png)[0]), Uint8Array.from(preview));
    }
    for (const glyph of ["═", "╔", "╭", "中"]) {
        const {bytes} = profile.entries().find(entry => entry.unicode === glyph);
        const white = [{fg: 15, bg: 0}, {fg: 15, bg: 0}];
        const preview = pixels((await renderer.renderGlyph({bytes, rendering, attrs: white})).canvas);
        assert.ok(preview.some((value, i) => i % 4 === 0 && value > 0 && value < 255), `${glyph} retains blended edges`);
    }
}

async function run() {
    await verifySharpDrawing();
    const config = await loadLocalConfig(process.env.MOEB5_LOCAL_CONFIG || path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json"));
    const font = await loadFontResource(config);
    assert.equal(font.faceName, "AR PL UMing CN");
    assert.equal(font.faceIndex, 0);
    for (const char of ["A", "一", "龜", "─", "│"]) assert.equal(font.hasGlyph(char), true, char);
    assert.equal(font.hasGlyph("\u{10ffff}"), false);
    assert.equal(font.hasGlyph("AB"), false);
    await assert.rejects(loadFontResource({...config, fontHash: "f".repeat(64)}), {code: "RESOURCE_MISMATCH"});
    await assert.rejects(loadFontResource({...config, faceIndex: 100}), {code: "INVALID_FONT"});
    await assert.rejects(loadFontResource({...config, fontPath: "/tmp/opencode/nonexistent-moeb5-font.ttf"}), {code: "ENOENT"});
    await assert.rejects(loadFontResource(config, {FontFace: class { async load() { throw Error("Load rejected"); } }, fonts: document.fonts}), {code: "FONT_LOAD_FAILED"});

    const p = profile(), r = {...rendering(), fontHash: config.fontHash, faceIndex: config.faceIndex};
    const renderer = createRenderer({profile: p, font});
    let state = createBlank({columns: 4, rows: 101, profile: p, rendering: r});
    state = applyOperation(state, {type: "place", x: 2, y: 99, bytes: [0xa2, 0xab], attrs: [{fg: 1, bg: 4}, {fg: 14, bg: 2}]}, p).state;
    state = applyOperation(state, {type: "place", x: 0, y: 100, bytes: [0xa2, 0x69]}, p).state;
    state = applyOperation(state, {type: "place", x: 2, y: 100, bytes: [65]}, p).state;
    const result = await renderer.render(state);
    assert.equal(result.width, 40); assert.equal(result.height, 2020);
    assert.deepEqual(result.canvases.map(c => [c.width, c.height]), [[40, 2000], [40, 20]]);
    const top = pixels(result.canvases[0]), bottom = pixels(result.canvases[1]);
    assert.deepEqual(at(top, 20, 1980, 40), [128, 0, 0, 255]);
    assert.deepEqual(at(top, 29, 1999, 40), [0, 0, 128, 255]);
    assert.deepEqual(at(top, 30, 1980, 40), [0, 255, 255, 255]);
    assert.deepEqual(at(top, 39, 1999, 40), [0, 128, 0, 255]);
    assert.deepEqual(at(bottom, 0, 0, 40), [192, 192, 192, 255]);
    assert.ok(Array.from({length: 200}, (_, i) => at(bottom, 20 + i % 10, Math.floor(i / 10), 40)).some(pixel => pixel[0] > 0), "ASCII glyph is actually painted");
    for (let y = 0; y < 20; y++) for (let x = 30; x < 40; x++) assert.deepEqual(at(bottom, x, y, 40), [0, 0, 0, 255], "ASCII stays inside one cell");
    const encoded = await renderer.exportPng(state);
    const png = UPNG.decode(encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength));
    assert.equal(png.width, 40); assert.equal(png.height, 2020);
    assert.deepEqual(new Uint8Array(UPNG.toRGBA8(png)[0]), Uint8Array.from([...top, ...bottom]));
    const paletteState = structuredClone(createBlank({columns: 16, rows: 1, profile: p, rendering: r}));
    for (let x = 0; x < 16; x++) paletteState.cells[x].fg = x;
    // ASCII spaces do not paint foreground; background palette is tested separately.
    for (let x = 0; x < 8; x++) paletteState.cells[x].bg = x;
    const swatches = pixels((await renderer.render(paletteState)).canvases[0]);
    for (const [x, expected] of [[0, [0, 0, 0, 255]], [1, [128, 0, 0, 255]], [2, [0, 128, 0, 255]], [3, [128, 128, 0, 255]], [4, [0, 0, 128, 255]], [5, [128, 0, 128, 255]], [6, [0, 128, 128, 255]], [7, [192, 192, 192, 255]]]) assert.deepEqual(at(swatches, x * 10, 0, 160), expected);
    const foregrounds = [[0, 0, 0, 255], [128, 0, 0, 255], [0, 128, 0, 255], [128, 128, 0, 255], [0, 0, 128, 255], [128, 0, 128, 255], [0, 128, 128, 255], [192, 192, 192, 255], [128, 128, 128, 255], [255, 0, 0, 255], [0, 255, 0, 255], [255, 255, 0, 255], [0, 0, 255, 255], [255, 0, 255, 255], [0, 255, 255, 255], [255, 255, 255, 255]];
    for (let fg = 0; fg < 16; fg++) {
        const block = applyOperation(createBlank({columns: 2, rows: 1, profile: p, rendering: r}), {type: "place", x: 0, y: 0, bytes: [0xa2, 0x69], attrs: [{fg, bg: 0}, {fg, bg: 0}]}, p).state;
        assert.deepEqual(at(pixels((await renderer.render(block)).canvases[0]), 0, 0, 20), foregrounds[fg]);
    }

    const wrong = structuredClone(state); wrong.rendering.faceIndex = 1;
    await assert.rejects(renderer.render(wrong), {code: "RESOURCE_MISMATCH"});
    const missing = createRenderer({profile: p, font: {...font, hasGlyph: () => false}});
    await assert.rejects(missing.render(state), {code: "MISSING_GLYPH"});
    const old = renderer.render(state), newer = renderer.render(state);
    await assert.rejects(old, {code: "STALE_RENDER"}); await newer;
    const mutable = structuredClone(createBlank({columns: 1, rows: 1, profile: p, rendering: r}));
    const pending = renderer.render(mutable);
    mutable.cells[0].bg = 1;
    const captured = pixels((await pending).canvases[0]);
    assert.deepEqual(at(captured, 0, 0, 10), [0, 0, 0, 255], "async render captures the requested snapshot");
    const tall = structuredClone(createBlank({columns: 2, rows: 800, profile: p, rendering: r}));
    tall.cells[199] = {owner: 199, bytes: [32], fg: 7, bg: 4, blink: false};
    tall.cells[200] = {owner: 200, bytes: [32], fg: 7, bg: 2, blink: false};
    tall.cells[1598] = {owner: 1598, bytes: [0xa2, 0x69], fg: 12, bg: 4, blink: true};
    tall.cells[1599] = {owner: 1598, bytes: null, fg: 10, bg: 1, blink: false};
    const stripRenderer = createRenderer({profile: p, font, canvasFactory() {
        const canvas = document.createElement("canvas");
        const getContext = canvas.getContext.bind(canvas);
        canvas.getContext = (...args) => {
            assert.ok(canvas.height <= 2000, "export must not allocate a full-height canvas");
            return getContext(...args);
        };
        return canvas;
    }});
    const tallPng = UPNG.decode(Uint8Array.from(await stripRenderer.exportPng(tall)).buffer);
    assert.deepEqual([tallPng.width, tallPng.height], [20, 16_000]);
    const tallPixels = new Uint8Array(UPNG.toRGBA8(tallPng)[0]);
    assert.deepEqual(at(tallPixels, 19, 1999, 20), [0, 0, 128, 255]);
    assert.deepEqual(at(tallPixels, 0, 2000, 20), [0, 128, 0, 255]);
    assert.deepEqual(at(tallPixels, 0, 15999, 20), [0, 0, 255, 255]);
    assert.deepEqual(at(tallPixels, 19, 15999, 20), [0, 255, 0, 255]);
    const wide = structuredClone(createBlank({columns: 200, rows: 121, profile: p, rendering: r}));
    wide.cells[24_199].bg = 1;
    wide.cells[24_199].blink = true;
    const lazy = await renderer.render(wide);
    assert.deepEqual(lazy.canvases, [], "large artwork does not retain a full-frame bitmap");
    const band = lazy.paintBand(112);
    assert.deepEqual(at(pixels(band.visible), 1999, 179, 2000), [128, 0, 0, 255]);
    assert.deepEqual(at(pixels(band.hidden), 1999, 179, 2000), [128, 0, 0, 255]);
    return "PASS: exact local font, resource errors, missing glyph, independent split colours, palette, fixed cells, 100-row chunks, PNG equality and stale render rejection";
}
module.exports = {run};
