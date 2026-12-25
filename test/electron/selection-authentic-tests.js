"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const clipboard = require("../../app/big5/desktop-clipboard");
const clone = value => structuredClone(value);
const context = snapshot => ({state: snapshot.state, cursor: snapshot.cursor, selection: snapshot.selection, rectangle: snapshot.rectangle});
function editableContent(state) {
    const content = clone(state);
    delete content.source;
    content.cells.forEach(cell => { delete cell.explicitSpace; });
    return content;
}
async function tools() {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const snap = () => ui.session.snapshot();
    const ok = async command => { const result = await ui.command(command); assert.equal(result.ok, true, JSON.stringify(result)); return result; };
    return {ui, snap, ok};
}
async function shapedEdges(id, initial) {
    const {snap, ok} = await tools();
    const is503 = id === "B5-0021", x = is503 ? 71 : 10, y = is503 ? 1 : 0;
    const envelopeX = x - 1, columns = 80 - envelopeX;
    // Hand-checked originals from task4-authentic-{left-}literal-inspection logs.
    // Row0 starts with an ASCII space; row1 starts at a continuation, extending
    // left one cell. Move to79 translates the envelope to78: only the row0 space
    // at79 and row1 pair at78/79 fit. Every later selected unit is dropped.
    const ascii = {blink: false, owner: y * 80 + x, bytes: [32], fg: is503 ? 0 : 7, bg: is503 ? 7 : 0, explicitSpace: true};
    const pair = {blink: false, owner: (y + 1) * 80 + envelopeX, bytes: is503 ? [162,120] : [162,121], fg: is503 ? 0 : 15, bg: is503 ? 7 : 0};
    const continuation = {...pair, bytes: null};
    const droppedIndex = is503 ? 153 : 91;
    const dropped = is503 ? [{blink: false, owner: 153, bytes: [162,105], fg: 7, bg: 7}, {blink: false, owner: 153, bytes: null, fg: 7, bg: 7}] :
        [{blink: false, owner: 91, bytes: [162,171], fg: 15, bg: 0}, {blink: false, owner: 91, bytes: null, fg: 8, bg: 7}];
    assert.deepEqual(initial.cells[y * 80 + x], ascii);
    assert.deepEqual(initial.cells.slice(pair.owner, pair.owner + 2), [pair, continuation]);
    assert.deepEqual(initial.cells.slice(droppedIndex, droppedIndex + 2), dropped);
    await ok({type: "deselect"}); await ok({type: "selectRectangle", anchor: {x, y}, focus: {x: 79, y: y + 1}});
    const selected = context(snap());
    assert.deepEqual(snap().rectangle.bounds, {x, y, columns: 80 - x, rows: 2});
    assert.deepEqual(snap().rectangle.footprint, {x: envelopeX, y, columns, rows: 2,
        mask: [false, ...Array(columns - 1).fill(true), ...Array(columns).fill(true)]});
    const copied = clone(initial), moved = clone(initial), cleared = clone(initial);
    for (const row of [y, y + 1]) for (let px = row === y ? x : envelopeX; px < 80; px++) {
        const owner = row * 80 + px; cleared.cells[owner] = {blink: false, owner, bytes: [32], fg: 7, bg: 0};
    }
    moved.cells = clone(cleared.cells);
    const targetAscii = y * 80 + 79, targetPair = (y + 1) * 80 + 78;
    for (const candidate of [copied, moved]) {
        candidate.cells[targetAscii] = {...ascii, owner: targetAscii};
        candidate.cells[targetPair] = {...pair, owner: targetPair};
        candidate.cells[targetPair + 1] = {...continuation, owner: targetPair};
    }
    console.log("REVISION_LITERAL_ORACLE:", JSON.stringify({id, x, y, ascii, pair, continuation, droppedIndex, dropped, targetAscii, targetPair, sourceClearRows: [y, y + 1], envelopeX}));
    for (const type of ["clearSelection", "cutSelection"]) {
        await ok({type}); assert.deepEqual(snap().state, cleared);
        const after = context(snap()); await ok({type: "undo"}); assert.deepEqual(context(snap()), selected);
        await ok({type: "redo"}); assert.deepEqual(context(snap()), after);
        await ok({type: "undo"}); assert.deepEqual(context(snap()), selected);
    }
    await ok({type: "beginCopyBlock"}); assert.deepEqual(snap().preview.block.reference, {x: 1, y: 0});
    assert.equal(snap().preview.block.cells[0], null);
    const floating = document.getElementById("big5-floating-preview").firstChild;
    assert.ok(Array.from(floating.getContext("2d").getImageData(0, 0, 10, 20).data).every(b => b === 0), "Authentic floating hole is transparent");
    await ok({type: "positionPreview", x: 79, y}); assert.equal(snap().preview.valid, true);
    assert.deepEqual(snap().preview.display.candidateRender ? snap().state : null, initial, "Preview leaves committed artwork intact");
    await ok({type: "placePreview"}); assert.deepEqual(snap().state, copied);
    await ok({type: "undo"}); assert.deepEqual(context(snap()), selected);
    await ok({type: "beginMoveBlock"}); await ok({type: "positionPreview", x: 79, y});
    await ok({type: "cancelPreview"}); assert.deepEqual(context(snap()), selected);
    await ok({type: "beginMoveBlock"}); await ok({type: "positionPreview", x: 79, y});
    await ok({type: "placePreview"}); assert.deepEqual(snap().state, moved);
    const after = context(snap());
    assert.deepEqual(snap().state.cells.slice(droppedIndex, droppedIndex + 2),
        [droppedIndex, droppedIndex + 1].map(owner => ({blink: false, owner, bytes: [32], fg: 7, bg: 0})));
    await ok({type: "undo"}); assert.deepEqual(context(snap()), selected);
    assert.deepEqual(snap().state.cells.slice(droppedIndex, droppedIndex + 2), dropped, "Undo recovers omitted authentic split glyph exactly");
    await ok({type: "redo"}); assert.deepEqual(context(snap()), after);
    console.log(`PASS: ${id} revision partial-edge shape/ref/hole/black Delete+Cut/clipped overlapping Move/dropped recovered Undo+Redo literal full-state`);
    return moved;
}
async function authentic({id, rawPath, file, expectedProfile, red}) {
    const {snap, ok} = await tools(), initial = snap().state, raw = await fs.readFile(rawPath);
    assert.equal(initial.source.bytesBase64, raw.toString("base64")); assert.equal(initial.profileHash, expectedProfile);
    const warnings = initial.source.diagnostics;
    const width = initial.columns; assert.equal(width, 80); assert.ok(initial.rows >= 8);
    // Independent row-copy oracle: whole 80-cell rows have no boundary spill.
    // Captured fixture values (including owner indices and independent attributes)
    // are copied by a literal row displacement, never by block/planner helpers.
    // Select an authentic pair and give its halves explicit, distinguishable colours.
    const pair = initial.cells.findIndex((c, i) => c.owner === i && c.bytes.length === 2 && Math.floor(i / width) < initial.rows - 6);
    assert.ok(pair >= 0, `${id} authentic pair required`);
    const row = Math.floor(pair / width), transactions = [];
    const transact = async (action, expected) => {
        const before = context(snap()); await action();
        assert.deepEqual(snap().state, expected, `${id} independent full-state cell oracle`);
        transactions.push({before, after: context(snap())});
    };
    const left = clone(initial); left.cells[pair].fg = 9; left.cells[pair].bg = 4;
    const split = clone(left);
    split.cells[pair + 1].fg = 14; split.cells[pair + 1].bg = 2;
    await transact(() => ok({type: "colors", x: pair % width, y: row, target: "left", fg: 9, bg: 4}), left);
    await transact(() => ok({type: "colors", x: pair % width, y: row, target: "right", fg: 14, bg: 2}), split);
    await ok({type: "selectRectangle", anchor: {x: 0, y: row}, focus: {x: 79, y: row + 1}});
    assert.deepEqual(snap().rectangle.bounds, {x: 0, y: row, columns: 80, rows: 2});
    const selected = context(snap()); await ok({type: "copySelection"}); assert.deepEqual(context(snap()), selected);
    const copied = clone(split);
    for (let i = 0; i < 160; i++) copied.cells[(row + 2) * width + i] = {...clone(split.cells[row * width + i]), owner: split.cells[row * width + i].owner + 160};
    console.log("ORACLE:", JSON.stringify({id, pair, sourceRows: [row, row + 1], copyRows: [row + 2, row + 3], capturedCells: split.cells.slice(row * width, (row + 2) * width), expectedCopy: copied.cells.slice((row + 2) * width, (row + 4) * width)}));
    await transact(async () => {
        await ok({type: "beginCopyBlock"}); await ok({type: "positionPreview", x: 0, y: row + 2});
        // RED calibration deliberately omits actual placement, proving the new
        // exact artwork oracle detects absent authentic copy behavior, not an API.
        if (!red) await ok({type: "placePreview"});
    }, copied);
    assert.deepEqual(copied.cells[pair + 160], {...split.cells[pair], owner: pair + 160});
    assert.deepEqual(copied.cells[pair + 161], {...split.cells[pair + 1], owner: pair + 160});
    const internal = clone(copied);
    for (let i = 0; i < 160; i++) internal.cells[(row + 4) * width + i] = {...clone(split.cells[row * width + i]), owner: split.cells[row * width + i].owner + 320};
    await transact(async () => { await ok({type: "beginPaste"}); await ok({type: "positionPreview", x: 0, y: row + 4}); await ok({type: "placePreview"}); }, internal);
    assert.deepEqual(snap().state.cells[pair + 320], {...split.cells[pair], owner: pair + 320});
    assert.deepEqual(snap().state.cells[pair + 321], {...split.cells[pair + 1], owner: pair + 320});
    await ok({type: "selectRectangle", anchor: {x: 0, y: row + 2}, focus: {x: 79, y: row + 3}});
    const moved = clone(internal);
    // Move down one row overlaps. Capture BOTH rows before clearing, then write
    // the captured 160 literal cells with +80 owners; source-only row is spaces.
    for (let i = (row + 2) * width; i < (row + 4) * width; i++) moved.cells[i] = {blink: false, owner: i, bytes: [32], fg: 7, bg: 0};
    for (let i = 0; i < 160; i++) moved.cells[(row + 3) * width + i] = {...clone(copied.cells[(row + 2) * width + i]), owner: copied.cells[(row + 2) * width + i].owner + 80};
    await transact(async () => { await ok({type: "beginMoveBlock"}); await ok({type: "positionPreview", x: 0, y: row + 3}); await ok({type: "placePreview"}); }, moved);
    await ok({type: "setTypingColors", fg: 6, bg: 3});
    const pasted = clone(moved), externalRow = row + 3;
    // Literal external text is 80 cells wide, with a short row and final empty
    // row. '?' substitution and all padding are explicitly authored below.
    for (let y = 0; y < 3; y++) for (let x = 0; x < 80; x++) {
        const i = (externalRow + y) * width + x;
        pasted.cells[i] = {blink: false, owner: i, bytes: [y === 0 ? (x === 0 ? 63 : 88) : (y === 1 && x === 0 ? 65 : 32)], fg: 6, bg: 3};
    }
    await clipboard.writeText("😀" + "X".repeat(79) + "\nA\n");
    await transact(async () => {
        await ok({type: "beginPaste"}); assert.equal(snap().preview.block.rows, 3);
        assert.equal(snap().preview.block.columns, 80);
        assert.match(document.getElementById("big5-notification-list").textContent, /SUBSTITUTED_INPUT|😀/);
        await clipboard.writeText("clipboard changed after capture");
        await ok({type: "positionPreview", x: 0, y: externalRow}); await ok({type: "placePreview"});
    }, pasted);
    for (const transaction of [...transactions].reverse()) { await ok({type: "undo"}); assert.deepEqual(context(snap()), transaction.before); }
    assert.deepEqual(snap().state, initial);
    for (const transaction of transactions) { await ok({type: "redo"}); assert.deepEqual(context(snap()), transaction.after); }
    assert.equal(snap().canRedo, false); assert.deepEqual(snap().state.source, initial.source);
    assert.deepEqual(snap().state.source.diagnostics, warnings); assert.deepEqual(snap().state.rendering, initial.rendering);
    let finalState = pasted;
    if (id !== "B5-0030") {
        for (const transaction of [...transactions].reverse()) { await ok({type: "undo"}); assert.deepEqual(context(snap()), transaction.before); }
        assert.deepEqual(snap().state, initial); finalState = await shapedEdges(id, initial);
    }
    await ok({type: "saveAs", destination: file}); assert.equal(snap().dirty, false);
    const resources = (await require("../../app/big5/controller").ready).session.activeResources();
    const reopened = require("../../app/big5/import").importAnsi(await fs.readFile(file), resources.profile, resources.rendering);
    assert.deepEqual(editableContent(reopened), editableContent(finalState));
    assert.deepEqual(require("../../app/big5/ansi-write").encodeAnsi(reopened, resources),
        await fs.readFile(file), "ANSI save/reopen is byte-stable");
    assert.deepEqual(await fs.readFile(rawPath), raw);
    console.log(`PASS: ${id} P2c independent row/copy-overwrite/split/overlap/external-warning/full-context Undo+Redo/save`);
    return {state: finalState};
}
async function reopen({id, file, expected, scratch}) {
    const {ui, snap, ok} = await tools();
    assert.equal(snap().savePath, file);
    assert.deepEqual(editableContent(snap().state), editableContent(expected));
    assert.equal(snap().dirty, false); assert.equal(snap().canUndo, false); assert.equal(snap().canRedo, false);
    assert.equal(snap().rectangle, null); assert.equal(snap().preview, null);
    assert.deepEqual(snap().cursor, {x: 0, y: 0, preferredX: 0});
    assert.equal(ui.session.activeResources().profile.fingerprint, expected.profileHash);
    assert.deepEqual(ui.session.activeResources().rendering, expected.rendering);
    const reopenedState = snap().state, before = context(snap()), edited = clone(reopenedState);
    // Full first-row external continuation has a literal independent ASCII oracle.
    for (let x = 0; x < 80; x++) edited.cells[x] = {blink: false, owner: x, bytes: [67], fg: 7, bg: 0};
    await clipboard.writeText("C".repeat(80)); await ok({type: "beginPaste"});
    await ok({type: "positionPreview", x: 0, y: 0}); await ok({type: "placePreview"});
    assert.deepEqual(snap().state, edited); await ok({type: "undo"}); assert.deepEqual(context(snap()), before); assert.equal(snap().dirty, false);
    const UPNG = require("upng-js");
    const rgba = bytes => { const png = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)); assert.equal(png.width, expected.columns * 10); assert.equal(png.height, expected.rows * 20); return new Uint8Array(UPNG.toRGBA8(png)[0]); };
    const base = await ok({type: "exportPng"}), pixels = new Uint8Array(expected.columns * 10 * expected.rows * 20 * 4);
    let offset = 0;
    for (const canvas of document.querySelectorAll("#ice_color_container canvas")) { const part = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data; pixels.set(part, offset); offset += part.length; }
    assert.equal(offset, pixels.length); assert.deepEqual(rgba(base.bytes), pixels);
    await clipboard.writeText("overlay only"); await ok({type: "beginPaste"}); await ok({type: "positionPreview", x: 5, y: 5});
    ui.controls.zoomIn(); document.getElementById("guide").classList.remove("hidden");
    document.getElementById("reference_image").style.backgroundColor = "red";
    document.getElementById("reference_image").style.opacity = "1";
    const overlay = await ok({type: "exportPng"}); assert.deepEqual(rgba(overlay.bytes), pixels);
    await ok({type: "cancelPreview"}); assert.deepEqual(snap().state, reopenedState); assert.equal(snap().dirty, false);
    await fs.writeFile(require("node:path").join(scratch, id + "-p2c.png"), overlay.bytes, {flag: "wx"});
    console.log(`PASS: ${id} P2c reopen/resources/continued-edit/Undo/exact PNG RGBA/no overlays (${pixels.length} bytes)`);
    return pixels.length;
}
module.exports = {authentic, reopen};
