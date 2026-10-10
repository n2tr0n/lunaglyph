const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {BrowserWindow, ipcMain} = require("electron");

async function exercise({rawPath, file, expectedProfile, bytes}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const ok = async command => { const result = await ui.command(command); assert.equal(result.ok, true, JSON.stringify(result)); return result; };
    await ok({type: "open", kind: "ansi", path: rawPath});
    const initial = ui.session.snapshot().state;
    assert.equal(initial.profileHash, expectedProfile);
    const raw = require("node:fs").readFileSync(rawPath);
    assert.equal(initial.source.bytesBase64, raw.toString("base64"));
    assert.equal(initial.source.sha256, require("node:crypto").createHash("sha256").update(raw).digest("hex"));
    const index = initial.cells.findIndex((cell, i) => cell.bytes?.length === 2 && i % initial.columns < initial.columns - 5);
    assert.ok(index >= 0);
    const x = index % initial.columns, y = Math.floor(index / initial.columns);
    await ok({type: "moveCursor", action: {type: "point", x, y}});
    const before = ui.session.snapshot();
    const entries = ui.session.activeResources().profile.entries();
    const position = entries.findIndex(entry => entry.bytes.length === bytes.length && entry.bytes.every((byte, i) => byte === bytes[i]));
    assert.ok(position >= 0);
    const group = document.querySelector("[data-bank-group]"); group.value = "all"; group.dispatchEvent(new Event("change", {bubbles: true}));
    const page = document.querySelector("[data-bank-page-input]"); page.value = String(Math.floor(position / 12) + 1); page.dispatchEvent(new Event("change", {bubbles: true}));
    document.getElementById("big5-text-input").focus();
    await require("electron").ipcRenderer.invoke("bank_authentic_key", `F${position % 12 + 1}`); await ui.idle();
    const after = ui.session.snapshot();
    assert.deepEqual(after.state.cells[index].bytes, bytes);
    assert.deepEqual(after.state.cells[index + 1], {owner: index, bytes: null, fg: 7, bg: 0});
    assert.deepEqual(after.state.cells.slice(0, y * initial.columns), initial.cells.slice(0, y * initial.columns));
    assert.deepEqual(after.state.cells.slice((y + 1) * initial.columns), initial.cells.slice((y + 1) * initial.columns));
    assert.deepEqual(after.state.source, initial.source);
    await ok({type: "undo"});
    assert.deepEqual(ui.session.snapshot().state, before.state); assert.deepEqual(ui.session.snapshot().cursor, before.cursor);
    await ok({type: "redo"}); assert.deepEqual(ui.session.snapshot().state, after.state);
    // Independent split attributes survive one move transaction and exact Undo/Redo.
    await ok({type: "colors", x, y, target: "split", attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 2}]});
    const split = ui.session.snapshot().state;
    await ok({type: "selectRectangle", anchor: {x, y}, focus: {x: x + 1, y}});
    await ok({type: "beginMoveBlock"}); await ok({type: "positionPreview", x: x + 1, y}); await ok({type: "placePreview"});
    const moved = ui.session.snapshot().state;
    await ok({type: "undo"}); assert.deepEqual(ui.session.snapshot().state, split);
    await ok({type: "redo"}); assert.deepEqual(ui.session.snapshot().state, moved);
    await ok({type: "undo"}); await ok({type: "deselect"});
    await ok({type: "selectRectangle", anchor: {x, y}, focus: {x: x + 1, y}});
    await ok({type: "beginCopyBlock"}); await ok({type: "positionPreview", x: initial.columns - 1, y: initial.rows - 1});
    assert.equal(ui.session.snapshot().preview.valid, false, "Clipped pair cannot be partially placed");
    await ok({type: "cancelPreview"}); await ok({type: "deselect"});
    assert.deepEqual(ui.session.snapshot().state, split);
    await ok({type: "saveAs", destination: file});
    return ui.session.snapshot().state;
}

async function reopen({file, expected}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const result = await ui.command({type: "open", kind: "project", path: file}); assert.equal(result.ok, true);
    assert.deepEqual(ui.session.snapshot().state, expected); assert.equal(ui.session.snapshot().dirty, false);
    const continued = await ui.command({type: "typeEncoded", bytes: [65], profileHash: expected.profileHash, documentEpoch: ui.session.snapshot().documentEpoch});
    assert.equal(continued.ok, true); await ui.command({type: "undo"}); assert.deepEqual(ui.session.snapshot().state, expected);
    const pngResult = await ui.command({type: "exportPng"}); assert.equal(pngResult.ok, true);
    const UPNG = require("upng-js"), bytes = pngResult.bytes;
    const png = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const rgba = new Uint8Array(UPNG.toRGBA8(png)[0]), pixels = new Uint8Array(rgba.length);
    let offset = 0;
    for (const canvas of document.querySelectorAll("#ice_color_container canvas")) {
        const part = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
        pixels.set(part, offset); offset += part.length;
    }
    assert.equal(offset, rgba.length); assert.deepEqual(rgba, pixels);
    assert.equal(png.width, expected.columns * 10); assert.equal(png.height, expected.rows * 20);
    return rgba.length;
}

async function run({main, configPath, scratch}) {
    const manifest = JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json"));
    const hash = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
    const modulePath = JSON.stringify(__filename), owned = new Set();
    ipcMain.handle("bank_authentic_key", async (event, keyCode) => {
        const win = BrowserWindow.fromWebContents(event.sender); assert.ok(owned.has(win)); assert.equal(event.senderFrame, event.sender.mainFrame);
        event.sender.sendInputEvent({type: "keyDown", keyCode}); event.sender.sendInputEvent({type: "keyUp", keyCode});
        await event.sender.executeJavaScript("void 0");
    });
    const close = async win => { const closed = new Promise(resolve => win.once("closed", resolve)); win.close(); await closed; owned.delete(win); };
    for (const profileMode of ["original", "uao"]) for (const id of ["B5-0021", "B5-0012", "B5-0030"]) {
        const config = profileMode === "uao" ? configPath : path.resolve(`.local-corpus/moebius-experiment/${id === "B5-0030" ? "profile-p1a-v1" : "profile-v1"}/config.json`);
        const expectedProfile = JSON.parse(fs.readFileSync(config)).profileHash;
        const entry = manifest.files.find(record => record.sample_id === id), rawPath = path.resolve(".local-corpus/intake", entry.relative_path);
        assert.equal(hash(fs.readFileSync(rawPath)), entry.sha256_before);
        const file = path.join(scratch, `${id}-${profileMode}.mb5`);
        const win = await main.new_document_window({backend: "big5", configPath: config}); owned.add(win); win.focus();
        const expected = await win.webContents.executeJavaScript(`require(${modulePath}).exercise(${JSON.stringify({rawPath, file, expectedProfile, bytes: profileMode === "uao" ? [162, 204] : [162, 98]})})`);
        assert.equal(expected.profileHash, expectedProfile);
        if (id === "B5-0030") assert.ok(expected.source.diagnostics.length);
        await close(win);
        // Full config's auxiliary resources reopen exact old profiles without upgrade.
        const next = await main.new_document_window({backend: "big5", configPath}); owned.add(next); next.focus();
        const count = await next.webContents.executeJavaScript(`require(${modulePath}).reopen(${JSON.stringify({file, expected})})`);
        await close(next);
        assert.equal(hash(fs.readFileSync(rawPath)), entry.sha256_before);
        console.log(`PASS: character-bank authentic ${id} ${profileMode} exact F-key/history/split/clipped preview/move/save/Close/reopen/PNG ${count} RGBA bytes`);
    }
    ipcMain.removeHandler("bank_authentic_key");
    return "PASS: character-bank authentic six original/UAO workflows";
}
module.exports = {run, exercise, reopen};
