const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const path = require("node:path");
const UPNG = require("upng-js");
const {createRenderer} = require("../../app/big5/renderer");
const {loadFontResource} = require("../../app/big5/font-resource");
const {loadLocalConfig} = require("../../app/big5/profile-config");
const {loadResourceBundle} = require("../../app/big5/resource-bundle");
const {createBlank} = require("../../app/big5/model");
const {importAnsi} = require("../../app/big5/import");
const {applyOperation} = require("../../app/big5/operations");
const {profile, rendering} = require("../big5/helpers");

function pixels(canvas) { return canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data; }
const at = (bytes, x, y, width) => Array.from(bytes.slice((y * width + x) * 4, (y * width + x) * 4 + 4));

async function verifySharpDrawing() {
    const {profile, rendering, renderer} = await loadResourceBundle(path.resolve("app/big5/data/private-slots-default-config.json"));
    const attrs = [{fg: 15, bg: 0}, {fg: 10, bg: 4}];
    const underscores = importAnsi(Buffer.from([0x5f, 0x20, 0xa1, 0xc4, 13, 10, 0xa2, 0x69, 0xa2, 0x69]), profile, rendering);
    const underscoreCanvas = (await renderer.render(underscores)).canvases[0];
    const underscorePixels = pixels(underscoreCanvas);
    for (const x of [5, 20, 39]) {
        assert.deepEqual(at(underscorePixels, x, 19, underscoreCanvas.width), [192, 192, 192, 255]);
        assert.deepEqual(at(underscorePixels, x, 20, underscoreCanvas.width), [192, 192, 192, 255]);
    }
    assert.ok(at(underscorePixels, 5, 18, underscoreCanvas.width)[0] > 0);
    assert.deepEqual(at(underscorePixels, 20, 18, underscoreCanvas.width), [0, 0, 0, 255]);
    renderer.setDisplay({smoothAnsiArt: false, smoothText: false});
    const crisp = (await renderer.render(underscores)).canvases[0];
    assert.deepEqual(at(pixels(crisp), 5, 18, crisp.width), [0, 0, 0, 255]);
    assert.deepEqual(at(pixels(crisp), 5, 19, crisp.width), [192, 192, 192, 255]);
    const steps = importAnsi(Buffer.from([0xa2, 0x62, 0xa2, 0x65, 0xa2, 0x68]), profile, rendering);
    const flat = pixels((await renderer.render(steps)).canvases[0]);
    renderer.setDisplay({smoothAnsiArt: true, smoothText: false});
    const sloped = (await renderer.render(steps)).canvases[0];
    // Samples from the pinned ptt-term renderer at 10×20 pixels per cell.
    for (const [x, y, red] of [[0, 18, 0], [10, 18, 192], [39, 8, 192], [59, 1, 192]]) {
        assert.equal(at(pixels(sloped), x, y, sloped.width)[0], red, `PTT staircase at ${x},${y}`);
    }
    for (const pattern of [[0x62, 0x69], [0x65, 0x65, 0x69]]) {
        const join = importAnsi(Buffer.from(pattern.flatMap(byte => [0xa2, byte])), profile, rendering);
        const smoothed = pixels((await renderer.render(join)).canvases[0]);
        renderer.setDisplay({smoothAnsiArt: false, smoothText: false});
        assert.deepEqual(smoothed, pixels((await renderer.render(join)).canvases[0]), "PTT leaves a short step or flat bar square");
        renderer.setDisplay({smoothAnsiArt: true, smoothText: false});
    }
    const capture = async ansi => renderer.render(importAnsi(Buffer.from(ansi, "latin1"), profile, rendering));
    const split = (await capture("\xa2\x1b[31m\x65\xa2\x68")).canvases[0];
    assert.deepEqual(at(pixels(split), 9, 8, split.width), [0, 0, 0, 255], "no gray bevel against the red half");
    assert.deepEqual(at(pixels(split), 19, 9, split.width), [128, 0, 0, 255], "the red half joins the red slope");
    const blink = await capture("\xa2\x62\x1b[5m\xa2\x68");
    assert.deepEqual(at(pixels(blink.canvases[0]), 19, 12, blink.width), [192, 192, 192, 255]);
    assert.deepEqual(at(pixels(blink.hiddenCanvases[0]), 19, 12, blink.width), [0, 0, 0, 255], "a hidden block no longer drives its neighbor's ramp");
    const wedge = (await capture(" \x1b[43m \x1b[0m \r\n \x1b[33m\xa2\x6f\x1b[0m\r\n  \x1b[43m \x1b[0m ")).canvases[0];
    assert.deepEqual(at(pixels(wedge), 20, 19, wedge.width), [128, 128, 0, 255], "ramp continues into neighboring background fill");
    assert.deepEqual(at(pixels(wedge), 21, 0, wedge.width), [0, 0, 0, 255], "the continuation tapers at the outside edge");
    const corner = (await capture("\xa2\xa8")).canvases[0];
    const diagonal = at(pixels(corner), 10, 9, corner.width)[0];
    assert.ok(diagonal > 0 && diagonal < 192, "PTT triangles soften the diagonal but keep solid fill");
    assert.deepEqual(at(pixels(corner), 18, 18, corner.width), [192, 192, 192, 255]);
    const inverted = (await capture("\x1b[30;47m\xa2\x79\x1b[0m\r\n\x1b[47m  \x1b[0m\xa2\x6d")).canvases[0];
    assert.deepEqual(at(pixels(inverted), 23, 20, inverted.width), [0, 0, 0, 255], "inverted blocks pin the same two-color contour");
    assert.deepEqual(at(pixels(inverted), 37, 39, inverted.width), [192, 192, 192, 255]);
    const cornerBesideBlock = (await capture("  \xa2\x69\xa2\xab\r\n\x1b[47m  \x1b[0m\xa2\x69")).canvases[0];
    assert.deepEqual(at(pixels(cornerBesideBlock), 37, 30, cornerBesideBlock.width), [192, 192, 192, 255],
        "a neighboring triangle alone does not bevel a full block");
    assert.notDeepEqual(pixels(sloped), flat);
    assert.ok(pixels(sloped).some((v, i) => i % 4 === 0 && v > 0 && v < 192), "sloped shapes have blended edge pixels with text smoothing off");
    const smoothPng = UPNG.decode(Uint8Array.from(await renderer.exportPng(steps)).buffer);
    assert.deepEqual(new Uint8Array(UPNG.toRGBA8(smoothPng)[0]), Uint8Array.from(pixels(sloped)));
    const edited = importAnsi(Buffer.from([0xa2, 0x62, 0xa2, 0x67, 0xa2, 0x68]), profile, rendering);
    const updated = await renderer.render(edited, {state: steps, cursor: {y: 0}});
    const updatedCanvas = (updated.full?.() ?? updated).canvases[0];
    assert.deepEqual(pixels(updatedCanvas), pixels((await renderer.render(edited)).canvases[0]));
    assert.notDeepEqual(at(pixels(updatedCanvas), 19, 13, updatedCanvas.width), at(pixels(sloped), 19, 13, sloped.width));
    const columns = 2, boundary = createBlank({columns, rows: 101, profile, rendering});
    const leftBlock = glyph => profile.entries().find(entry => entry.unicode === glyph).bytes;
    const upper = applyOperation(boundary, {type: "place", x: 0, y: 99, bytes: leftBlock("▏")}, profile).state;
    const beforeBand = (await renderer.render(upper)).canvases[0];
    const across = applyOperation(upper, {type: "place", x: 0, y: 100, bytes: leftBlock("▉")}, profile).state;
    const frame = await renderer.render(across, {state: upper, cursor: {y: 100}});
    const bands = (frame.full?.() ?? frame).canvases;
    assert.equal(bands.length, 2);
    assert.deepEqual(at(pixels(beforeBand), 8, 1999, 20), [0, 0, 0, 255]);
    assert.deepEqual(at(pixels(bands[0]), 8, 1999, 20), [192, 192, 192, 255]);
    const bandPng = UPNG.decode(Uint8Array.from(await renderer.exportPng(across)).buffer);
    assert.deepEqual(at(new Uint8Array(UPNG.toRGBA8(bandPng)[0]), 8, 1999, 20), [192, 192, 192, 255]);
    renderer.setDisplay({smoothAnsiArt: false, smoothText: true});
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
        ["╳", (x, y) => x === y || x + y === 19],
        ["■", () => true], ["▔", (x, y) => y < 3],
        ["▏", x => x < 3], ["▎", x => x < 5], ["▍", x => x < 8],
        ["▌", x => x < 10], ["▋", x => x < 13], ["▊", x => x < 15],
        ["▉", x => x < 18], ["▕", x => x >= 18],
        ["╴", (x, y) => y === 9 && x <= 10]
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
    const solidGrey = [192, 192, 192, 255], black = [0, 0, 0, 255];
    const rows = [
        [[0xf9, 0xdd], [0xa2, 0xa4], [0xf9, 0xde], [0xf9, 0xf9], [0xf9, 0xdf]],
        [[0xf9, 0xe0], [0xa2, 0xa4], [0xf9, 0xe1], [0xf9, 0xf9], [0xf9, 0xe2]],
        [[0xf9, 0xe3], [0xa2, 0xa4], [0xf9, 0xe4], [0xf9, 0xf9], [0xf9, 0xe5]],
        [[0xf9, 0xe7], [0xf9, 0xed], [0xf9, 0xf0], [0xf9, 0xf3], [0xf9, 0xf6]],
        [[0xf9, 0xf8], [0x9d, 0x7e]],
        [[0xf9, 0xf8], [0x9d, 0x7e]]
    ];
    const box = importAnsi(Buffer.from(rows.flatMap((row, index) =>
        [...(index ? [13, 10] : []), ...row.flat()])), profile, rendering);
    assert.equal(profile.lookup([0xa1, 0x5a]).unicode, "╴");
    for (const [y, row] of rows.entries()) {
        for (const [x, bytes] of row.entries()) assert.deepEqual(box.cells[y * box.columns + x * 2].bytes, bytes);
    }
    const boxCanvas = (await renderer.render(box)).canvases[0];
    const boxPixels = pixels(boxCanvas);
    const strokeAt = (x, y) => at(boxPixels, x, y, boxCanvas.width);
    for (let row = 0; row < 4; row++) {
        for (let column = 0; column < 5; column++) {
            const rails = row < 3 || column < 2 ? [8, 10] : [9];
            for (const edge of [0, 19]) {
                if (row < 3 && ((column === 0 && edge === 0) || (column === 4 && edge === 19))) continue;
                for (const y of [8, 9, 10]) {
                    assert.deepEqual(strokeAt(column * 20 + edge, row * 20 + y), rails.includes(y) ? solidGrey : black,
                        `horizontal rails in box row ${row}, tile ${column}, edge ${edge}`);
                }
            }
        }
    }
    for (const y of [19, 20, 39, 40, 99, 100]) {
        const columns = y < 60 ? [0, 40, 80] : [0];
        for (const x of columns) {
            for (const rail of [9, 11]) assert.deepEqual(strokeAt(x + rail, y), solidGrey);
            assert.deepEqual(strokeAt(x + 10, y), black, "double rails stay separate");
        }
    }
    for (const y of [80, 99, 100, 119]) {
        for (const x of [29, 30, 31]) assert.deepEqual(strokeAt(x, y), solidGrey);
        assert.deepEqual(strokeAt(28, y), black);
        assert.deepEqual(strokeAt(32, y), black);
    }
    for (const [x, y] of [[9, 8], [11, 10], [49, 28], [51, 30]]) assert.deepEqual(strokeAt(x, y), solidGrey);
    assert.deepEqual(strokeAt(50, 29), black, "double crossing keeps its center open");
    for (const glyph of ["╭", "中"]) {
        const {bytes} = profile.entries().find(entry => entry.unicode === glyph);
        const white = [{fg: 15, bg: 0}, {fg: 15, bg: 0}];
        const preview = pixels((await renderer.renderGlyph({bytes, rendering, attrs: white})).canvas);
        assert.ok(preview.some((value, i) => i % 4 === 0 && value > 0 && value < 255), `${glyph} retains blended edges`);
    }
    const logo = importAnsi(readFileSync("assets/ansi/NI-LOGO1.ANS"), profile, rendering);
    const canvas = (await renderer.render(logo)).canvases[0];
    const rgba = pixels(canvas);
    for (let y = 160; y < 220; y++) {
        for (const x of [118, 119]) {
            assert.deepEqual(at(rgba, x, y, canvas.width), [192, 192, 192, 255], `solid moon rim at ${x},${y}`);
        }
        assert.deepEqual(at(rgba, 116, y, canvas.width), [0, 0, 0, 255]);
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
