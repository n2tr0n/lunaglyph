const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {BrowserWindow, dialog, ipcMain} = require("electron");
const {assertAnsiGrid} = require("../ansi-grid.cjs");
const context = snapshot => ({state: snapshot.state, cursor: snapshot.cursor, selection: snapshot.selection, rectangle: snapshot.rectangle});
const hash = bytes => crypto.createHash("sha256").update(bytes).digest("hex");

async function bankInput(ui, bytes) {
    const key = Buffer.from(bytes).toString("hex");
    await require("./chooser-controls").chooseCollection("all", document, key);
    await ui.idle();
    const glyph = document.querySelector(`#big5-bank-host [data-glyph][data-key="${key}"]`);
    const slot = glyph?.closest("[data-bank-slot]");
    assert.ok(slot && !glyph.disabled, `Chooser must assign ${key} to an enabled F-key slot`);
    ui.focusArtwork();
    await require("electron").ipcRenderer.invoke("bank_authentic_key", `F${Number(slot.dataset.bankSlot) + 1}`);
    await ui.idle();
}

async function combinedShape({id, bytes, ui, ok, calibration}) {
    // These literal identities/attributes and row extensions were hand-checked
    // in the P2c intake. Do not derive expected placement from production planners.
    const is503 = id === "B5-0021", x = is503 ? 71 : 10, y = is503 ? 1 : 0;
    const base = ui.session.snapshot().state, width = 80 - (x - 1);
    const asciiIndex = y * 80 + x, pairIndex = (y + 1) * 80 + x - 1, droppedIndex = is503 ? 153 : 91;
    const ascii = {blink: false, owner: asciiIndex, bytes: [32], fg: is503 ? 0 : 7, bg: is503 ? 7 : 0, explicitSpace: true};
    const pair = {blink: false, owner: pairIndex, bytes: is503 ? [162, 120] : [162, 121], fg: is503 ? 0 : 15, bg: is503 ? 7 : 0};
    assert.equal(base.columns, 80);
    assert.deepEqual(base.cells[asciiIndex], ascii);
    assert.deepEqual(base.cells.slice(pairIndex, pairIndex + 2), [pair, {...pair, bytes: null}]);
    assert.deepEqual(base.cells.slice(droppedIndex, droppedIndex + 2), is503 ?
        [{blink: false, owner: 153, bytes: [162, 105], fg: 7, bg: 7}, {blink: false, owner: 153, bytes: null, fg: 7, bg: 7}] :
        [{blink: false, owner: 91, bytes: [162, 171], fg: 15, bg: 0}, {blink: false, owner: 91, bytes: null, fg: 8, bg: 7}]);
    const transactions = [];
    const transact = async (action, expected, label) => {
        const before = context(ui.session.snapshot()); await action();
        assert.deepEqual(ui.session.snapshot().state, expected, label);
        transactions.push({before, after: context(ui.session.snapshot())});
    };
    await ok({type: "setTypingColors", fg: 6, bg: 3});
    await ok({type: "moveCursor", action: {type: "point", x: droppedIndex % 80, y: Math.floor(droppedIndex / 80)}});
    const stamped = structuredClone(base);
    stamped.cells[droppedIndex] = {blink: false, owner: droppedIndex, bytes: [...bytes], fg: 6, bg: 3};
    stamped.cells[droppedIndex + 1] = {blink: false, owner: droppedIndex, bytes: null, fg: 6, bg: 3};
    await transact(() => bankInput(ui, bytes), stamped, "Combined bank stamp has an independent full-state oracle");
    const ordinary = structuredClone(stamped);
    for (const index of [pairIndex, pairIndex + 1]) Object.assign(ordinary.cells[index], {fg: 2, bg: 0});
    await transact(() => ok({type: "colors", x: x - 1, y: y + 1, target: "whole", fg: 2, bg: 0}), ordinary, "Ordinary colour edit preserves encoded units");
    const split = structuredClone(ordinary);
    Object.assign(split.cells[pairIndex], {fg: 9, bg: 4}); Object.assign(split.cells[pairIndex + 1], {fg: 14, bg: 2});
    await transact(() => ok({type: "colors", x: x - 1, y: y + 1, target: "split", attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 2}]}), split, "Split halves remain independent");
    await ok({type: "selectRectangle", anchor: {x, y}, focus: {x: 79, y: y + 1}});
    const selected = context(ui.session.snapshot());
    assert.deepEqual(selected.rectangle.bounds, {x, y, columns: 80 - x, rows: 2});
    assert.deepEqual(selected.rectangle.footprint, {x: x - 1, y, columns: width, rows: 2,
        mask: [false, ...Array(width - 1).fill(true), ...Array(width).fill(true)]});
    const copied = structuredClone(split), moved = structuredClone(split);
    for (const row of [y, y + 1]) for (let px = row === y ? x : x - 1; px < 80; px++) {
        const owner = row * 80 + px; moved.cells[owner] = {blink: false, owner, bytes: [32], fg: 7, bg: 0};
    }
    for (const expected of [copied, moved]) {
        const a = y * 80 + 79, p = (y + 1) * 80 + 78;
        expected.cells[a] = {...ascii, owner: a};
        expected.cells[p] = {...split.cells[pairIndex], owner: p};
        expected.cells[p + 1] = {...split.cells[pairIndex + 1], owner: p};
    }
    await ok({type: "copySelection"}); assert.deepEqual(context(ui.session.snapshot()), selected);
    await ok({type: "beginPaste"});
    assert.deepEqual(ui.session.snapshot().preview.block.reference, {x: 1, y: 0});
    assert.equal(ui.session.snapshot().preview.block.cells[0], null, "Internal clipboard preserves the shaped hole");
    await ok({type: "positionPreview", x: 79, y});
    assert.equal(ui.session.snapshot().preview.valid, true);
    assert.deepEqual(ui.session.snapshot().state, split, "Floating clipped Paste is not committed");
    // Test-only calibration deliberately omits a real operation. The unchanged
    // full-state oracle must fail, proving sensitivity without product mutation.
    if (calibration !== "paste") await ok({type: "placePreview"});
    assert.deepEqual(ui.session.snapshot().state, copied, "Combined clipped clipboard Paste full-state oracle");
    const pasted = context(ui.session.snapshot());
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), selected);
    await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), pasted);
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), selected);
    await transact(async () => {
        await ok({type: "beginMoveBlock"}); await ok({type: "positionPreview", x: 79, y});
        if (calibration !== "move") await ok({type: "placePreview"});
    }, moved, "Combined clipped overlapping Move clears full source, including omitted bank glyph");
    assert.deepEqual(moved.cells.slice(droppedIndex, droppedIndex + 2),
        [droppedIndex, droppedIndex + 1].map(owner => ({blink: false, owner, bytes: [32], fg: 7, bg: 0})));
    for (const transaction of [...transactions].reverse()) {
        await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), transaction.before);
    }
    assert.deepEqual(ui.session.snapshot().state, base, "Combined history recovers the prior bank-edited authentic artwork");
    for (const transaction of transactions) {
        await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), transaction.after);
    }
    assert.deepEqual(ui.session.snapshot().state, moved);
    console.log(`PASS: ${id} P2e bank/ordinary/split/shaped internal clipboard/clipped overlapping Move/exact full-context history`);
}

async function exercise({id, combined, calibration, rawPath, file, expectedProfile, bytes}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const ok = async command => { const result = await ui.command(command); assert.equal(result.ok, true, JSON.stringify(result)); return result; };
    await ok({type: "open", kind: "ansi", path: rawPath});
    const initial = ui.session.snapshot().state;
    assert.equal(initial.profileHash, expectedProfile);
    const raw = require("node:fs").readFileSync(rawPath);
    assert.equal(initial.source.bytesBase64, raw.toString("base64"));
    assert.equal(initial.source.sha256, hash(raw));
    if (id === "B5-0030") assert.ok(initial.source.diagnostics.length, "The original retains its incomplete-control warning");
    const index = initial.cells.findIndex((cell, i) => cell.bytes?.length === 2 && i % initial.columns < initial.columns - 5 && (!combined || Math.floor(i / initial.columns) >= 4));
    assert.ok(index >= 0);
    const x = index % initial.columns, y = Math.floor(index / initial.columns);
    await ok({type: "moveCursor", action: {type: "point", x, y}});
    const before = ui.session.snapshot();
    await bankInput(ui, bytes);
    const after = ui.session.snapshot();
    assert.deepEqual(after.state.cells[index].bytes, bytes);
    assert.deepEqual(after.state.cells[index + 1], {blink: false, owner: index, bytes: null, fg: 7, bg: 0});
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
    if (combined) await combinedShape({id, bytes, ui, ok, calibration});
    const state = ui.session.snapshot().state;
    const png = await ok({type: "exportPng"});
    await ok({type: "saveAs"});
    const saved = ui.session.snapshot();
    assert.equal(saved.savePath, file);
    assert.equal(saved.dirty, false);
    assertAnsiGrid(state.cells, saved.state.cells);
    assert.deepEqual(saved.state.rendering, initial.rendering);
    return {state, pngHash: hash(png.bytes)};
}

async function reopen({file, expected, bytes, combined, calibration, verifyOnly = false}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const result = await ui.command({type: "open", kind: "ansi", path: file});
    assert.equal(result.ok, true, JSON.stringify(result));
    const reopened = ui.session.snapshot();
    const state = reopened.state, wanted = expected.state;
    assert.deepEqual([state.columns, state.rows], [wanted.columns, wanted.rows]);
    assertAnsiGrid(wanted.cells, state.cells);
    const savedBytes = fs.readFileSync(file);
    assert.equal(state.source.sha256, hash(savedBytes));
    if (wanted.source.diagnostics.length) {
        assert.deepEqual(savedBytes.subarray(-2), Buffer.from([0x1b, 0x5b]), "Save preserves the incomplete final escape bytes");
        assert.equal(state.source.diagnostics.length, 1);
        assert.match(state.source.diagnostics[0], /^INCOMPLETE_ESCAPE_TAIL /);
        require("./source-warning-assertions").assertSourceArrival(document, state.source.diagnostics);
    } else {
        assert.deepEqual(state.source.diagnostics, []);
    }
    assert.equal(reopened.dirty, false);
    assert.equal(ui.session.snapshot().canUndo, false); assert.equal(ui.session.snapshot().canRedo, false);
    assert.equal(ui.session.snapshot().rectangle, null); assert.equal(ui.session.snapshot().preview, null);
    assert.equal(ui.session.activeResources().profile.fingerprint, wanted.profileHash);
    assert.deepEqual(ui.session.activeResources().rendering, wanted.rendering);
    const reopenedPng = await ui.command({type: "exportPng"});
    assert.equal(reopenedPng.ok, true);
    assert.equal(hash(reopenedPng.bytes), expected.pngHash, "Reopened ANSI renders the same PNG");
    let continuedState = state;
    if (combined && !verifyOnly) {
        const ok = async command => { const result = await ui.command(command); assert.equal(result.ok, true, JSON.stringify(result)); return result; };
        const index = state.cells.findIndex((cell, i) => cell.bytes?.length === 2 && Math.floor(i / state.columns) >= 4);
        assert.ok(index >= 0);
        await ok({type: "setTypingColors", fg: 6, bg: 3});
        await ok({type: "moveCursor", action: {type: "point", x: index % state.columns, y: Math.floor(index / state.columns)}});
        const before = context(ui.session.snapshot());
        continuedState = structuredClone(state);
        continuedState.cells[index] = {blink: false, owner: index, bytes: [...bytes], fg: 6, bg: 3};
        continuedState.cells[index + 1] = {blink: false, owner: index, bytes: null, fg: 6, bg: 3};
        await bankInput(ui, bytes);
        assert.deepEqual(ui.session.snapshot().state, continuedState);
        const after = context(ui.session.snapshot());
        await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before); assert.equal(ui.session.snapshot().dirty, false);
        await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), after); assert.equal(ui.session.snapshot().dirty, true);
        if (calibration !== "continued-save") await ok({type: "save"});
        assert.equal(ui.session.snapshot().dirty, false, "Continued bank edit must be saved in place");
    } else if (!verifyOnly) {
        const continued = await ui.command({type: "typeEncoded", bytes: [65], profileHash: state.profileHash, documentEpoch: ui.session.snapshot().documentEpoch});
        assert.equal(continued.ok, true); await ui.command({type: "undo"}); assert.deepEqual(ui.session.snapshot().state, state);
    }
    const pngResult = await ui.command({type: "exportPng"}); assert.equal(pngResult.ok, true);
    const UPNG = require("upng-js"), pngBytes = pngResult.bytes;
    const png = UPNG.decode(pngBytes.buffer.slice(pngBytes.byteOffset, pngBytes.byteOffset + pngBytes.byteLength));
    const rgba = new Uint8Array(UPNG.toRGBA8(png)[0]), pixels = new Uint8Array(rgba.length);
    let offset = 0;
    for (const canvas of document.querySelectorAll("#ice_color_container canvas")) {
        const part = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
        pixels.set(part, offset); offset += part.length;
    }
    assert.equal(offset, rgba.length); assert.deepEqual(rgba, pixels);
    assert.equal(png.width, state.columns * 10); assert.equal(png.height, state.rows * 20);
    if (combined) {
        const snapshot = ui.session.snapshot();
        assert.equal((await ui.command({type: "selectRectangle", anchor: {x: 0, y: 0}, focus: {x: 3, y: 1}})).ok, true);
        const outline = document.getElementById("big5-selection"), bounds = outline.getBoundingClientRect();
        assert.equal(outline.hidden, false); assert.ok(bounds.width > 0 && bounds.height > 0);
        assert.equal(getComputedStyle(outline).borderTopStyle, "solid");
        assert.ok(parseFloat(getComputedStyle(outline).borderTopWidth) > 0, "Visible selection has a painted border at the current zoom");
        const selectedPng = await ui.command({type: "exportPng"}); assert.equal(selectedPng.ok, true);
        const selectedImage = UPNG.decode(selectedPng.bytes.buffer.slice(selectedPng.bytes.byteOffset, selectedPng.bytes.byteOffset + selectedPng.bytes.byteLength));
        assert.equal(selectedImage.width, state.columns * 10); assert.equal(selectedImage.height, state.rows * 20);
        assert.deepEqual(new Uint8Array(UPNG.toRGBA8(selectedImage)[0]), pixels, "Combined PNG excludes the visible rectangle selection before floating preview hides it");
        assert.equal((await ui.command({type: "beginCopyBlock"})).ok, true);
        assert.equal((await ui.command({type: "positionPreview", x: 5, y: 5})).ok, true);
        assert.ok(document.getElementById("big5-floating-preview").firstChild);
        assert.ok(document.getElementById("big5-bank-host"));
        ui.controls.zoomIn();
        const guide = document.getElementById("guide"); guide.classList.remove("hidden");
        guide.classList.add("guide_column", "guide_row");
        Object.assign(guide.style, {position: "absolute", left: "20px", top: "20px", width: "40px", height: "40px"});
        const guideBounds = guide.getBoundingClientRect(), guideStyle = getComputedStyle(guide);
        assert.ok(guideBounds.width > 0 && guideBounds.height > 0);
        assert.notEqual(guideStyle.display, "none"); assert.equal(guideStyle.borderRightStyle, "dashed");
        assert.equal(guideStyle.borderBottomStyle, "dashed");
        assert.ok(parseFloat(guideStyle.borderRightWidth) > 0 && parseFloat(guideStyle.borderBottomWidth) > 0);
        document.getElementById("reference_image").style.backgroundColor = "red";
        document.getElementById("reference_image").style.opacity = "1";
        const overlay = await ui.command({type: "exportPng"}); assert.equal(overlay.ok, true);
        const image = UPNG.decode(overlay.bytes.buffer.slice(overlay.bytes.byteOffset, overlay.bytes.byteOffset + overlay.bytes.byteLength));
        assert.equal(image.width, state.columns * 10); assert.equal(image.height, state.rows * 20);
        assert.deepEqual(new Uint8Array(UPNG.toRGBA8(image)[0]), pixels, "Combined PNG excludes selection/floating/banks/zoom/guides/reference overlays");
        await ui.command({type: "cancelPreview"}); await ui.command({type: "deselect"});
        assert.deepEqual(ui.session.snapshot().state, snapshot.state); assert.equal(ui.session.snapshot().dirty, snapshot.dirty);
        console.log("PASS: P2e genuine reopen/resources/continued bank edit/history/second save/exact artwork-only PNG");
    }
    return {count: rgba.length, state: continuedState, pngHash: hash(pngBytes)};
}

async function run({main, configPath, scratch}) {
    const manifest = JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json"));
    const expectedProfile = JSON.parse(fs.readFileSync(configPath)).profileHash;
    const modulePath = JSON.stringify(__filename), owned = new Set();
    ipcMain.handle("bank_authentic_key", async (event, keyCode) => {
        const win = BrowserWindow.fromWebContents(event.sender); assert.ok(owned.has(win)); assert.equal(event.senderFrame, event.sender.mainFrame);
        event.sender.sendInputEvent({type: "keyDown", keyCode}); event.sender.sendInputEvent({type: "keyUp", keyCode});
        await event.sender.executeJavaScript("void 0");
    });
    const close = async win => { const closed = new Promise(resolve => win.once("closed", resolve)); win.close(); await closed; owned.delete(win); };
    for (const id of ["B5-0021", "B5-0012", "B5-0030"]) {
        const combined = id !== "B5-0030", calibration = process.env.MOEB5_P2E_CALIBRATION;
        const bytes = [162, 204];
        const entry = manifest.files.find(record => record.sample_id === id), rawPath = path.resolve(".local-corpus/intake", entry.relative_path);
        assert.equal(hash(fs.readFileSync(rawPath)), entry.sha256_before);
        const file = path.join(scratch, `${id}-bank.ans`);
        const win = await main.new_document_window({backend: "big5", configPath}); owned.add(win); win.focus();
        const previousDialog = dialog.showSaveDialog;
        let saves = 0;
        dialog.showSaveDialog = async (owner, options) => {
            assert.equal(owner, win);
            assert.deepEqual(options.filters[0].extensions, ["ans"]);
            assert.equal(++saves, 1, "Save As must ask for one ANSI destination");
            return {canceled: false, filePath: file};
        };
        let expected;
        try {
            expected = await win.webContents.executeJavaScript(`require(${modulePath}).exercise(${JSON.stringify({id, combined, calibration, rawPath, file, expectedProfile, bytes})})`);
        } finally {
            dialog.showSaveDialog = previousDialog;
        }
        assert.equal(saves, 1);
        await close(win);
        const next = await main.new_document_window({backend: "big5", configPath}); owned.add(next); next.focus();
        const reopened = await next.webContents.executeJavaScript(`require(${modulePath}).reopen(${JSON.stringify({file, expected, combined, calibration, bytes})})`);
        await close(next);
        if (combined) {
            const last = await main.new_document_window({backend: "big5", configPath}); owned.add(last); last.focus();
            await last.webContents.executeJavaScript(`require(${modulePath}).reopen(${JSON.stringify({file, expected: reopened, combined, verifyOnly: true})})`);
            await close(last);
            console.log(`PASS: ${id} P2e second genuine Close/reopen preserves continued bank edit`);
        }
        assert.equal(hash(fs.readFileSync(rawPath)), entry.sha256_before);
        console.log(`PASS: character-bank authentic ${id} exact F-key/history/split/clipped preview/move/ANSI save/Close/reopen/PNG ${reopened.count} RGBA bytes`);
    }
    ipcMain.removeHandler("bank_authentic_key");
    return "PASS: character-bank authentic ANSI workflows on the packaged Big5-UAO profile";
}
module.exports = {run, exercise, reopen};
