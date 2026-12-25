const assert = require("node:assert/strict");
const {ipcRenderer} = require("electron");
const {openChooser} = require("./chooser-controls");
const {assertAnsiGrid} = require("../ansi-grid.cjs");
// Historical fixture name: artist interactions now use unified Draw/Freehand.
// Explicit stampEncoded assertions below remain strict command-core coverage.
const context = s => ({state: s.state, cursor: s.cursor, selection: s.selection, rectangle: s.rectangle});
async function environment() {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const cellEvent = async (type, x, y, held = false) => {
        const s = ui.session.snapshot(), rect = document.getElementById("canvas_container").getBoundingClientRect();
        await ipcRenderer.invoke("stamp_test_pointer", {type, x: Math.round(rect.left + (x + .5) * rect.width / s.state.columns),
            y: Math.round(rect.top + (y + .5) * rect.height / s.state.rows), button: "left", clickCount: 1, ...(held ? {modifiers: ["leftButtonDown"]} : {})});
        await ui.idle();
    };
    const click = async (x, y) => { await cellEvent("mouseDown", x, y); await cellEvent("mouseUp", x, y); };
    const {selectTool: tool} = require("./tool-controls");
    const choose = async bytes => {
        const p = ui.session.activeResources().profile, key = Buffer.from(bytes).toString("hex");
        assert.ok(p.entries().some(e => Buffer.from(e.bytes).toString("hex") === key));
        await require("./chooser-controls").openChooserReady();
        require("./chooser-controls").selectCollection("all");
        const page = document.querySelector("[data-grid-page-input]");
        let node;
        for (let n = 1; n <= Number(page.max) && !node; n++) {
            page.value = String(n); page.dispatchEvent(new Event("change", {bubbles: true}));
            node = document.querySelector(`[data-grid-entry][data-key="${key}"]`);
        }
        assert.ok(node); assert.equal(node.disabled, false); node.focus();
        const deadline = Date.now() + 2000;
        while (!document.querySelector("[data-entry-preview] canvas") && Date.now() < deadline)
            await new Promise(resolve => setTimeout(resolve, 5));
        assert.ok(document.querySelector("[data-entry-preview] canvas"), "Chooser uses renderer-backed previews");
        const before = ui.session.snapshot(); node.click(); await ui.idle(); assert.deepEqual(ui.session.snapshot(), before, "Choosing does not edit");
        assert.equal(document.getElementById("big5-stamp-character"), null, "Character selection does not add a separate brush preview/status display");
    };
    return {ui, ok, click, cellEvent, tool, choose};
}

// Catches default activation, cursor-first stamps, pointer/mousedown double edits,
// and stealing chooser/composition/selection input. Drag behavior lives in Freehand tests.
async function interactions() {
    const {ui, ok, click, cellEvent, tool, choose} = await environment();
    assert.equal(require("./tool-controls").activeTool(), "select", "Select/Text remains default");
    const blank = ui.session.snapshot().state;
    await click(8, 0); assert.equal(ui.session.snapshot().cursor.x, 8); assert.deepEqual(ui.session.snapshot().state, blank);
    await cellEvent("mouseDown", 8, 0); await cellEvent("mouseMove", 12, 1, true); await cellEvent("mouseUp", 12, 1);
    assert.equal(ui.session.snapshot().selectionMode, "rectangle", "Default live mouse selection remains functional");
    await ok({type: "deselect"});
    await choose([162, 98]); await tool("stamp");
    await ok({type: "setTypingColors", fg: 6, bg: 3});
    const before = context(ui.session.snapshot()), want = structuredClone(before);
    want.state.cells[2] = {blink: false, owner: 2, bytes: [162, 98], fg: 6, bg: 3};
    want.state.cells[3] = {blink: false, owner: 2, bytes: null, fg: 6, bg: 3};
    const events = [];
    const observe = e => events.push([e.type, e.isTrusted]);
    const artwork = document.getElementById("canvas_container");
    artwork.addEventListener("pointerdown", observe); artwork.addEventListener("mousedown", observe);
    await cellEvent("mouseDown", 2, 0); await cellEvent("mouseUp", 2, 0);
    artwork.removeEventListener("pointerdown", observe); artwork.removeEventListener("mousedown", observe);
    assert.ok(events.some(([type, trusted]) => type === "pointerdown" && trusted));
    // preventDefault on native pointerdown may suppress compatibility mousedown.
    // The complete-state and single-Undo oracle below covers either event stream.
    assert.ok(events.filter(([type]) => type === "mousedown").every(([, trusted]) => trusted));
    assert.deepEqual(context(ui.session.snapshot()), want, "Unified Draw click paints once without cursor movement");
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before, "One Undo recovers the complete prior context");
    assert.equal(ui.session.snapshot().canUndo, false); await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), want);
    // The strict command remains spaces-only; it is no longer an artist Draw mode.
    const strict = await ui.command({type:'stampEncoded',bytes:[162,98],x:3,y:0,fg:6,bg:3,documentEpoch:ui.session.snapshot().documentEpoch,profileHash:ui.session.snapshot().state.profileHash});
    assert.equal(strict.error?.code,'OCCUPIED_CELL');
    for (const x of [79]) {
        const refused = ui.session.snapshot(), artworkRect = document.getElementById("canvas_container").getBoundingClientRect();
        document.getElementById("big5-panel").scrollTop = 0;
        await click(x, 0);
        assert.deepEqual(context(ui.session.snapshot()),context(refused),'No-fit Draw click preserves full artwork/cursor/selection');
        for(const field of ['dirty','canUndo','canRedo']) assert.equal(ui.session.snapshot()[field],refused[field]);
        assert.equal(ui.session.snapshot().inputFeedback.at(-1).diagnostics[0].code,'FREEHAND_NO_FIT');
        const panel = document.getElementById("big5-notifications"), error = document.getElementById("big5-error");
        const rect = error.getBoundingClientRect(), panelRect = panel.getBoundingClientRect();
        assert.ok(error.textContent, "No-fit is visibly refused");
        assert.ok(rect.height > 0 && rect.bottom > panelRect.top && rect.top < panelRect.bottom,
            "Refusal feedback must be revealed inside bottom notifications");
        assert.ok(rect.bottom > 0 && rect.top < innerHeight, "Refusal feedback must be inside the viewport");
        const visiblePoint = [Math.max(rect.left, panelRect.left) + 2, Math.max(rect.top, panelRect.top) + 2];
        assert.ok(error.contains(document.elementFromPoint(...visiblePoint)), "Refusal feedback must not be clipped/covered");
        assert.deepEqual(document.getElementById("canvas_container").getBoundingClientRect(), artworkRect, "Revealing feedback must not move artwork viewport");
    }
    openChooser(document);
    let guarded = ui.session.snapshot(); await click(20, 0); assert.deepEqual(ui.session.snapshot(), guarded);
    document.querySelector("[data-chooser-cancel]").click();
    const sink = document.getElementById("big5-text-input"); sink.focus(); sink.dispatchEvent(new CompositionEvent("compositionstart", {bubbles: true}));
    await ui.idle();
    guarded = ui.session.snapshot(); await click(20, 0); assert.deepEqual(ui.session.snapshot(), guarded);
    sink.dispatchEvent(new CompositionEvent("compositionend", {bubbles: true}));
    guarded = ui.session.snapshot(); await click(20, 0); assert.deepEqual(ui.session.snapshot(), guarded, "Quarantine is not cleared by stamp clicks");
    sink.focus(); await ipcRenderer.invoke("stamp_test_key", "Right"); await ui.idle();
    await ok({type: "selectAll"}); guarded = ui.session.snapshot(); await click(20, 0); assert.deepEqual(ui.session.snapshot(), guarded);
    await ok({type: "beginCopyBlock"}); guarded = ui.session.snapshot(); await click(20, 0); assert.deepEqual(ui.session.snapshot(), guarded, "Stamp must not place a floating preview");
    await ok({type: "cancelPreview"}); await ok({type: "deselect"});
    await choose([65]);
    await tool('select'); // The full glyph/F-key bank is intentionally not visible in Draw.
    // Bank glyph/F-key typing remains cursor-based, even with Stamp selected.
    await ok({type: "moveCursor", action: {type: "point", x: 30, y: 0}});
    document.querySelector('[data-glyph][data-key="41"]').click(); await ui.idle();
    assert.deepEqual(ui.session.snapshot().state.cells[30].bytes, [65]); assert.equal(ui.session.snapshot().cursor.x, 31);
    sink.focus(); const glyph = document.querySelector('[data-glyph][data-key="41"]'), slot = Number(glyph.closest("[data-bank-slot]").dataset.bankSlot);
    await ipcRenderer.invoke("stamp_test_key", `F${slot + 1}`); await ui.idle();
    assert.deepEqual(ui.session.snapshot().state.cells[31].bytes, [65]); assert.equal(ui.session.snapshot().cursor.x, 32);
    const form = document.querySelector("#big5-typing-palette [data-typing-color=\"7\"]"); form.focus(); guarded = ui.session.snapshot();
    await ipcRenderer.invoke("stamp_test_key", `F${slot + 1}`); await ui.idle(); assert.deepEqual(ui.session.snapshot(), guarded);
    sink.focus();
    const ingress = {type: "stampEncoded", bytes: [65], x: 25, y: 0, fg: 6, bg: 3,
        documentEpoch: ui.session.snapshot().documentEpoch, profileHash: ui.session.snapshot().state.profileHash};
    ipcRenderer.emit("big5_command", {}, ingress);
    ingress.bytes[0] = 66; ingress.x = 26; ingress.fg = 1;
    await ui.idle();
    assert.deepEqual(ui.session.snapshot().state.cells[25], {blink: false, owner: 25, bytes: [65], fg: 6, bg: 3}, "Native controller ingress must capture caller-owned data before delivery");
    await ok({type: "selectAll"}); guarded = ui.session.snapshot().state;
    ipcRenderer.emit("big5_command", {}, {type: "deselect"});
    ipcRenderer.emit("big5_command", {}, {...ingress, bytes: [65], x: 27});
    await ui.idle(); assert.deepEqual(ui.session.snapshot().state, guarded, "Native stamp received in selection mode cannot gain authorization from queued deselection");
    console.log("PASS: production Draw opt-in/default, chooser previews, exact physical click, trusted compatibility exactly-once, strict Stamp command refusal, no-fit/history/guards and Select bank typing");
    await ok({type: "saveAs", destination: require("node:path").join(require("@electron/remote").app.getPath("userData"), "interaction.ans")});
}

// Catches authentic source/resource changes, partial histories, lost editable
// stamps after actual window Close/reopen, and exported UI overlays.
async function authentic({rawPath, inputPath, file, expected, continued = false}) {
    const {ui, ok, click, tool, choose} = await environment();
    await ok({type: "open", kind: "ansi", path: expected ? inputPath : rawPath});
    assert.equal(require("./tool-controls").activeTool(), "select", "Document activation resets ephemeral tool");
    if (expected) assertAnsiGrid(expected.cells, ui.session.snapshot().state.cells);
    const base = ui.session.snapshot().state;
    const index = base.cells.findIndex((c, i) => Math.floor(i / 80) < 4 && i % 80 < 70 && c.bytes?.[0] === 32 && c.bytes.length === 1 && base.cells[i + 1]?.bytes?.[0] === 32);
    assert.ok(index >= 0, "Authentic fixture has consecutive spaces in visible rows");
    await choose([162, 98]); await tool("stamp"); await ok({type: "setTypingColors", fg: continued ? 14 : 6, bg: 3});
    const before = context(ui.session.snapshot()), want = structuredClone(before);
    want.state.cells[index] = {blink: false, owner: index, bytes: [162, 98], fg: continued ? 14 : 6, bg: 3};
    want.state.cells[index + 1] = {blink: false, owner: index, bytes: null, fg: continued ? 14 : 6, bg: 3};
    await click(index % 80, Math.floor(index / 80)); assert.deepEqual(context(ui.session.snapshot()), want, "Independent full-state authentic stamp oracle");
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before);
    await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), want);
    await ok({type: "saveAs", destination: file});
    const {importAnsi} = require("../../app/big5/import");
    const parsed = importAnsi(require("node:fs").readFileSync(file), ui.session.activeResources().profile, want.state.rendering);
    assertAnsiGrid(want.state.cells, parsed.cells);
    assert.deepEqual(want.state.source, base.source); assert.deepEqual(want.state.rendering, base.rendering);
    const png = await ok({type: "exportPng"}), UPNG = require("upng-js");
    const image = UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset, png.bytes.byteOffset + png.bytes.byteLength));
    const pixels = new Uint8Array(image.width * image.height * 4); let offset = 0;
    for (const canvas of document.querySelectorAll("#ice_color_container canvas")) { const rgba = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data; pixels.set(rgba, offset); offset += rgba.length; }
    assert.equal(offset, pixels.length); assert.deepEqual(new Uint8Array(UPNG.toRGBA8(image)[0]), pixels);
    assert.equal(image.width, base.columns * 10); assert.equal(image.height, base.rows * 20);
    await ok({type: "selectRectangle", anchor: {x: 0, y: 0}, focus: {x: 3, y: 1}});
    assert.equal(document.getElementById("big5-selection").hidden, false);
    const overlay = await ok({type: "exportPng"}); assert.deepEqual(overlay.bytes, png.bytes, "PNG excludes visible selection and Stamp UI");
    console.log(`PASS: authentic ${continued ? "reopened continued" : "initial"} unified Draw click/full-state/Undo/Redo/editable save/artwork-only PNG ${rawPath}`);
    return want.state;
}
module.exports = {interactions, authentic};
