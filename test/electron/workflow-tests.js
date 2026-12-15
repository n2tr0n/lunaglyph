const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const UPNG = require("upng-js");
async function recolourPair(ui, x, y) {
    await require('./tool-controls').selectTool('draw-colorize');
    const {changeDrawingControl: change, setColorizeChannels} = require('./draw-controls');
    await change('big5-drawing-split', true); await setColorizeChannels(true, true);
    for (const [id, value] of [['left-fg',9],['left-bg',4],['right-fg',14],['right-bg',2]]) await change('big5-drawing-'+id, value);
    const contents = require('@electron/remote').getCurrentWebContents();
    ui.controls.actualSize();
    document.getElementById('viewport').scrollTop = y * 20;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const rect = document.getElementById('canvas_container').getBoundingClientRect(), state = ui.session.snapshot().state;
    const point = {x: Math.round(rect.left+(x+.5)*rect.width/state.columns), y: Math.round(rect.top+(y+.5)*rect.height/state.rows), button:'left', clickCount:1};
    assert.ok(document.getElementById('canvas_container').contains(document.elementFromPoint(point.x,point.y)), 'Native recolour target hits visible artwork');
    for (const type of ['mouseDown','mouseUp']) {
        contents.sendInputEvent({type,...point});
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
    await ui.idle();
    await require('./tool-controls').selectTool('select');
}
async function drawA269At(ui, x, y) {
    const key = "a269", entries = ui.session.activeResources().profile.entries();
    const index = entries.findIndex(entry => Buffer.from(entry.bytes).toString("hex") === key);
    assert.ok(index >= 0, "a269 is present in the active profile");
    await ui.command({type: "select", x, y});
    await ui.idle();
    await require("./chooser-controls").chooseCollection("all", document, key);
    const page = document.querySelector("[data-bank-page-input]");
    page.value = String(Math.floor(index / 12) + 1); page.dispatchEvent(new Event("change", {bubbles: true}));
    await ui.idle();
    const glyph = document.querySelector(`[data-bank-slot] [data-glyph][data-key="${key}"]`);
    assert.ok(glyph, "a269 is available in the lower character bank");
    glyph.click(); await ui.idle();
    const after = ui.session.snapshot();
    assert.deepEqual(after.state.cells[y * 80 + x].bytes, [0xa2, 0x69]);
    assert.deepEqual(after.state.cells[y * 80 + x + 1].bytes, null);
    assert.deepEqual(after.cursor, {x: x + 2, y, preferredX: x + 2});
}
async function run({id, rawPath, scratch}) {
    const ui = await require("../../app/big5/controller").ready;
    const raw = await fs.readFile(rawPath);
    assert.equal((await ui.command({type: "open", path: rawPath, kind: "ansi"})).ok, true);
    const original = ui.session.snapshot().state;
    assert.equal(original.columns, 80); assert.equal(original.rows, 23);
    assert.equal(original.source.bytesBase64, raw.toString("base64"));
    const index = original.cells.findIndex(c => c.bytes?.length === 2), x = index % 80, y = Math.floor(index / 80);
    const canvas = document.getElementById("canvas_container"), rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new MouseEvent("mousedown", {button: 0, clientX: rect.left + (x + 1.5) * rect.width / 80, clientY: rect.top + (y + 0.5) * rect.height / 23, bubbles: true}));
    await ui.idle(); assert.deepEqual(ui.session.snapshot().selection, {x, y, half: 0});
    assert.deepEqual(ui.session.snapshot().cursor, {x, y, preferredX: x + 1});
    assert.equal(document.activeElement.id, "big5-text-input");
    await drawA269At(ui, x, y);
    assert.deepEqual(ui.session.snapshot().state.cells[index].bytes, [0xa2, 0x69]);
    await ui.command({type: "select", x, y}); await ui.idle();
    const replaced = ui.session.snapshot().state;
    await recolourPair(ui, x, y);
    const edited = ui.session.snapshot().state;
    assert.deepEqual([edited.cells[index].fg, edited.cells[index].bg, edited.cells[index + 1].fg, edited.cells[index + 1].bg], [9, 4, 14, 2]);
    await ui.command({type: "undo"}); assert.deepEqual(ui.session.snapshot().state, replaced);
    await ui.command({type: "redo"}); assert.deepEqual(ui.session.snapshot().state, edited);
    const file = path.join(scratch, `${id}.mb5`);
    assert.equal((await ui.command({type: "saveAs", destination: file})).ok, true); assert.equal(ui.session.snapshot().dirty, false);
    const saved = require("../../app/big5/project").decodeProject(await fs.readFile(file)).state; assert.deepEqual(saved, edited);
    ui.controls.zoomIn(); document.getElementById("viewport").scrollTop = 120;
    document.getElementById("reference_image").style.backgroundColor = "red";
    document.getElementById("reference_image").style.opacity = "1";
    document.getElementById("guide").classList.remove("hidden");
    const beforeExport = ui.session.snapshot().state;
    const result = await ui.command({type: "exportPng"}); assert.equal(result.ok, true);
    const png = UPNG.decode(result.bytes.buffer.slice(result.bytes.byteOffset, result.bytes.byteOffset + result.bytes.byteLength));
    assert.equal(png.width, 800); assert.equal(png.height, 460);
    const pixels = new Uint8Array(800 * 460 * 4); let offset = 0;
    for (const c of document.querySelectorAll("#ice_color_container canvas")) { const part = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; pixels.set(part, offset); offset += part.length; }
    assert.deepEqual(new Uint8Array(UPNG.toRGBA8(png)[0]), pixels);
    assert.deepEqual(ui.session.snapshot().state, beforeExport); assert.equal(ui.session.snapshot().dirty, false);
    await fs.writeFile(path.join(scratch, `${id}.png`), result.bytes);
    assert.deepEqual(await fs.readFile(rawPath), raw);
    return {file, state: edited, width: png.width, height: png.height};
}
async function reopen({file, expected}) {
    const ui = await require("../../app/big5/controller").ready;
    await ui.idle();
    assert.equal(ui.session.snapshot().projectPath, file, "Main .mb5 routing must activate the project");
    assert.deepEqual(ui.session.snapshot().state, expected);
    assert.equal(ui.session.snapshot().canUndo, false);
    const index = expected.cells.findIndex(c => c.bytes?.length === 2), x = index % 80, y = Math.floor(index / 80);
    await ui.command({type: "colors", x, y, target: "right", bg: 3});
    assert.equal(ui.session.snapshot().dirty, true);
    await ui.command({type: "undo"}); assert.deepEqual(ui.session.snapshot().state, expected); assert.equal(ui.session.snapshot().dirty, false);
    // A valid incompatible-font project remains retained, with no stale artwork
    // or preview from the preceding document and no allowed mutation.
    const value = JSON.parse(await fs.readFile(file, "utf8")); value.state.rendering.fontHash = "f".repeat(64);
    const blockedFile = file + ".blocked.mb5"; await fs.writeFile(blockedFile, JSON.stringify(value));
    assert.equal((await ui.command({type: "open", path: blockedFile, kind: "project"})).ok, true);
    assert.deepEqual(ui.session.snapshot().state, {...expected, rendering: {...expected.rendering, fontHash: "f".repeat(64)}});
    assert.deepEqual(ui.session.snapshot().blockedReasons, ["PROFILE_UNAVAILABLE", "FONT_UNAVAILABLE", "RUNTIME_UNAVAILABLE"]);
    assert.equal(ui.session.activeResources(), null);
    assert.equal(document.querySelectorAll("#ice_color_container canvas,#preview canvas").length, 0);
    assert.equal((await ui.command({type: "save"})).ok, false);
    return "PASS: fresh reopen, continued edit/undo, retained blocked resources and cleared preview";
}
// Authentic P1b assertions run inside the production document renderer. The
// caller uses main Open routes, not a fixture-specific controller/bootstrap.
async function inspectAuthentic({expected, rawPath, tall = false}) {
    const ui = await require("../../app/big5/controller").ready;
    await ui.idle();
    const snapshot = ui.session.snapshot(), bundle = ui.session.activeResources();
    assert.equal(snapshot.sourcePath, rawPath);
    assert.equal(snapshot.state.source.bytesBase64, (await fs.readFile(rawPath)).toString("base64"));
    assert.deepEqual(snapshot.state.source.diagnostics, expected.diagnostics);
    require('./source-warning-assertions').assertSourceArrival(document, expected.diagnostics);
    assert.equal(bundle.profile.fingerprint, expected.profileHash);
    for (const key of ["fontHash", "faceIndex", "baselinePx", "geometryVersion", "runtimeFingerprint"]) {
        assert.equal(bundle.rendering[key], expected[key], key);
    }
    // Session exposes profile/rendering/renderer, not the private font object.
    // The mandatory accepted-corpus verifier separately pins derivedFontHash.
    const png = await artworkPng(ui);
    assert.equal(png.width, expected.width); assert.equal(png.height, expected.height);
    assert.equal(require("node:crypto").createHash("sha256").update(png.rgba).digest("hex"), expected.rgbaHash,
        "Production editor/PNG must equal the immutable accepted RGBA");
    if (tall) {
        assert.equal(snapshot.state.rows, 266);
        assert.deepEqual(Array.from(document.querySelectorAll("#ice_color_container canvas"), c => [c.width, c.height]),
            [[800, 2000], [800, 2000], [800, 1320]]);
        // Explicitly exercise both chunk joins and the final lower row. Full
        // accepted hash above prevents a self-consistent but wrong render.
        for (const y of [99, 100, 199, 200, 265]) {
            const canvases = document.querySelectorAll("#ice_color_container canvas");
            const local = canvases[Math.floor(y / 100)].getContext("2d").getImageData(0, (y % 100) * 20, 800, 20).data;
            assert.deepEqual(png.rgba.slice(y * 20 * 800 * 4, (y + 1) * 20 * 800 * 4), new Uint8Array(local));
        }
    }
    return snapshot.state;
}
async function artworkPng(ui) {
    const before = ui.session.snapshot();
    ui.controls.zoomIn(); document.getElementById("viewport").scrollTop = 120;
    document.getElementById("reference_image").style.backgroundColor = "red";
    document.getElementById("reference_image").style.opacity = "1";
    document.getElementById("guide").classList.remove("hidden");
    const result = await ui.command({type: "exportPng"}); assert.equal(result.ok, true);
    const png = UPNG.decode(result.bytes.buffer.slice(result.bytes.byteOffset, result.bytes.byteOffset + result.bytes.byteLength));
    const rgba = new Uint8Array(UPNG.toRGBA8(png)[0]), pixels = new Uint8Array(rgba.length);
    let offset = 0;
    for (const c of document.querySelectorAll("#ice_color_container canvas")) {
        const part = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
        pixels.set(part, offset); offset += part.length;
    }
    assert.equal(offset, pixels.length); assert.deepEqual(rgba, pixels);
    assert.deepEqual(ui.session.snapshot(), before, "Artwork-only export does not change state/history/paths");
    return {width: png.width, height: png.height, rgba};
}
async function editAndSave({file}) {
    const ui = await require("../../app/big5/controller").ready;
    const before = ui.session.snapshot().state;
    const index = before.cells.findIndex(c => c.bytes?.length === 2);
    assert.ok(index >= 0);
    const x = index % 80, y = Math.floor(index / 80);
    await drawA269At(ui, x, y);
    assert.deepEqual(ui.session.snapshot().state.cells[index].bytes, [0xa2, 0x69]);
    await ui.command({type: "select", x, y}); await ui.idle();
    await recolourPair(ui, x, y);
    const edited = ui.session.snapshot().state;
    assert.deepEqual([edited.cells[index].fg, edited.cells[index].bg, edited.cells[index + 1].fg, edited.cells[index + 1].bg], [9, 4, 14, 2]);
    await ui.command({type: "undo"}); await ui.command({type: "undo"});
    assert.deepEqual(ui.session.snapshot().state, before);
    await ui.command({type: "redo"}); await ui.command({type: "redo"});
    assert.deepEqual(ui.session.snapshot().state, edited);
    assert.deepEqual(ui.session.snapshot().state.source, before.source);
    assert.equal((await ui.command({type: "saveAs", destination: file})).ok, true);
    assert.deepEqual(require("../../app/big5/project").decodeProject(await fs.readFile(file)).state, edited);
    return edited;
}
async function exactReopen({file, expected, profileHash, afterNotificationId = 0}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    assert.equal(ui.session.snapshot().projectPath, file);
    assert.deepEqual(ui.session.snapshot().state, expected);
    assert.equal(ui.session.snapshot().canUndo, false);
    const bundle = ui.session.activeResources();
    assert.equal(bundle.profile.fingerprint, profileHash);
    assert.deepEqual(bundle.rendering, expected.rendering);
    require('./source-warning-assertions').assertSourceArrival(document, expected.source.diagnostics, afterNotificationId);
    const index = expected.cells.findIndex(c => c.bytes?.length === 2), x = index % 80, y = Math.floor(index / 80);
    await ui.command({type: "colors", x, y, target: "right", bg: (expected.cells[index + 1].bg + 1) % 16});
    assert.equal(ui.session.snapshot().dirty, true);
    await ui.command({type: "undo"}); assert.deepEqual(ui.session.snapshot().state, expected);
    assert.equal(ui.session.snapshot().dirty, false);
    assert.deepEqual(ui.session.snapshot().state.source, expected.source);
    const png = await artworkPng(ui);
    return {profileHash: bundle.profile.fingerprint, bankKeys: bundle.profile.entries().map(entry => Buffer.from(entry.bytes).toString("hex")), width: png.width, height: png.height};
}
module.exports = {run, reopen, inspectAuthentic, editAndSave, exactReopen};
