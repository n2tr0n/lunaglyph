const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const UPNG = require("upng-js");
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
    await ui.idle(); assert.deepEqual(ui.session.snapshot().selection, {x, y, half: 1});
    document.getElementById("big5-glyph-a269").click(); document.getElementById("big5-replace").click(); await ui.idle();
    assert.deepEqual(ui.session.snapshot().state.cells[index].bytes, [0xa2, 0x69]);
    const replaced = ui.session.snapshot().state;
    document.getElementById("big5-split").click();
    for (const [name, value] of [["left-fg", 9], ["left-bg", 4], ["right-fg", 14], ["right-bg", 2]]) document.getElementById(`big5-${name}`).value = value;
    document.getElementById("big5-apply").click(); await ui.idle();
    const edited = ui.session.snapshot().state;
    assert.deepEqual([edited.cells[index].fg, edited.cells[index].bg, edited.cells[index + 1].fg, edited.cells[index + 1].bg], [9, 4, 14, 2]);
    await ui.command({type: "undo"}); assert.deepEqual(ui.session.snapshot().state, replaced);
    await ui.command({type: "redo"}); assert.deepEqual(ui.session.snapshot().state, edited);
    const file = path.join(scratch, `${id}.mb5`);
    assert.equal((await ui.command({type: "saveAs", destination: file})).ok, true); assert.equal(ui.session.snapshot().dirty, false);
    const saved = JSON.parse(await fs.readFile(file, "utf8")).state; assert.deepEqual(saved, edited);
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
    assert.deepEqual(ui.session.snapshot().state, value.state);
    assert.ok(ui.session.snapshot().blockedReasons.includes("FONT_MISMATCH"));
    assert.equal(document.querySelectorAll("#ice_color_container canvas,#preview canvas").length, 0);
    assert.equal((await ui.command({type: "save"})).ok, false);
    return "PASS: fresh reopen, continued edit/undo, retained blocked resources and cleared preview";
}
module.exports = {run, reopen};
