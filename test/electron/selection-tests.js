"use strict";
const assert = require("node:assert/strict");
const {ipcRenderer} = require("electron");
const clipboard = require("../../app/big5/desktop-clipboard");
const $ = id => document.getElementById(id);
async function context() {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const snap = () => ui.session.snapshot();
    const ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const key = async (key, options = {}) => { $("big5-text-input").dispatchEvent(new KeyboardEvent("keydown", {key, bubbles: true, cancelable: true, ...options})); await ui.idle(); };
    const pointer = async (type, x, y, options = {}) => {
        const element = $("canvas_container"), r = element.getBoundingClientRect(), s = snap().state;
        element.dispatchEvent(new PointerEvent(type, {pointerId: 7, pointerType: "mouse", button: 0, buttons: type === "pointerup" ? 0 : 1, bubbles: true, cancelable: true,
            clientX: r.left + (x + .5) * r.width / s.columns, clientY: r.top + (y + .5) * r.height / s.rows, ...options}));
        await ui.idle();
    };
    const native = async (keyCode, modifiers = ["control"]) => {
        $("big5-text-input").focus(); await ui.idle();
        const originalWrite = clipboard.write, originalRead = clipboard.read, counts = {writes: 0, reads: 0};
        const deliveries = [], received = (event, command) => deliveries.push(command.type);
        ipcRenderer.on("big5_command", received);
        clipboard.write = function (...args) { counts.writes++; return originalWrite.apply(this, args); };
        clipboard.read = function (...args) { counts.reads++; return originalRead.apply(this, args); };
        try {
            await ipcRenderer.invoke("p2c-native", {events: [{type: "keyDown", keyCode, modifiers}, {type: "keyUp", keyCode, modifiers}]}); await ui.idle();
            const expected = {C: "copySelection", X: "cutSelection", V: "beginPaste", A: "selectAll", Z: modifiers.includes("shift") ? "redo" : "undo"}[keyCode];
            assert.deepEqual(deliveries, [expected], "Native accelerator is main-menu-owned and delivered exactly once");
            return counts;
        } finally { clipboard.write = originalWrite; clipboard.read = originalRead; ipcRenderer.removeListener("big5_command", received); }
    };
    return {ui, snap, ok, key, pointer, native};
}
async function red() {
    const {ui, snap, pointer} = await context(); const failures = [];
    const result = await ui.command({type: "selectAll"});
    if (!result.ok) failures.push({assertion: "actual production strict selectAll route succeeds", result});
    await pointer("pointerdown", 0, 0); await pointer("pointermove", 3, 1); await pointer("pointerup", 3, 1);
    if (!snap().rectangle) failures.push({assertion: "DOM pointer drag creates rectangle", actual: snap().rectangle});
    console.log("BEHAVIORAL_RED:", JSON.stringify(failures)); return {failures};
}
async function mouseFallback() {
    const {ui, snap, pointer} = await context(), element = $("canvas_container");
    const coordinates = (x, y) => {
        const r = element.getBoundingClientRect(), s = snap().state;
        return {clientX: r.left + (x + .5) * r.width / s.columns, clientY: r.top + (y + .5) * r.height / s.rows};
    };
    const mouseEvent = (type, x, y, buttons = 1) => element.dispatchEvent(new MouseEvent(type, {bubbles: true, cancelable: true, button: 0, buttons, ...coordinates(x, y)}));
    const pointerEvent = (type, x, y, options = {}) => element.dispatchEvent(new PointerEvent(type, {pointerId: 7, pointerType: "mouse", button: 0,
        buttons: type === "pointerup" || type === "pointercancel" ? 0 : 1, bubbles: true, cancelable: true, ...coordinates(x, y), ...options}));
    const mouse = async (type, x, y, buttons = 1) => {
        mouseEvent(type, x, y, buttons);
        await ui.idle();
    };
    await pointer("pointerdown", 1, 1, {pointerType: "mouse"});
    await mouse("mousemove", 4, 3);
    assert.deepEqual(snap().rectangle?.focus, {x: 4, y: 3}, "Held mousemove updates active mouse selection before pointerup");
    const once = snap().rectangle;
    await mouse("mousemove", 4, 3);
    assert.equal(snap().rectangle, once, "Same-cell mouse event is deduplicated synchronously");
    await pointer("pointermove", 4, 3, {pointerType: "mouse"});
    assert.equal(snap().rectangle, once, "Same-cell pointer event after mouse event is deduplicated");
    await mouse("mousemove", 6, 4);
    assert.deepEqual(snap().rectangle?.focus, {x: 6, y: 4});
    await pointer("pointerup", 6, 4, {pointerType: "mouse"});
    assert.deepEqual(snap().rectangle?.focus, {x: 6, y: 4}, "Final pointerup position remains authoritative");
    await pointer("pointerdown", 2, 2, {pointerType: "pen", shiftKey: true}); const penStart = snap().rectangle; await mouse("mousemove", 7, 5);
    assert.deepEqual(snap().rectangle, penStart, "Mouse fallback ignores non-mouse pointer drags");
    await pointer("pointerup", 2, 2);
    await pointer("pointerdown", 2, 2, {pointerType: "touch", shiftKey: true}); const touchStart = snap().rectangle; await mouse("mousemove", 7, 5);
    assert.deepEqual(snap().rectangle, touchStart, "Mouse fallback ignores touch pointer drags");
    await pointer("pointerup", 2, 2);
    await pointer("pointerdown", 2, 2, {pointerType: "mouse", shiftKey: true}); const activeMouse = snap().rectangle;
    await pointer("pointermove", 7, 5, {pointerId: 8, pointerType: "pen"});
    assert.equal(snap().rectangle, activeMouse, "Unowned pointer cannot move the active drag");
    await pointer("pointercancel", 2, 2); await mouse("mousemove", 8, 5);
    assert.deepEqual(snap().rectangle?.focus, {x: 2, y: 2}, "Cancel prevents stale mouse edits");
    await pointer("pointerdown", 3, 3, {pointerType: "mouse", shiftKey: true});
    const held = snap().rectangle;
    await mouse("mousemove", 8, 5, 0);
    assert.equal(snap().rectangle, held, "Button-up mousemove cannot continue drag");
    await pointer("pointercancel", 3, 3);
    const idle = snap().rectangle;
    await mouse("mousemove", 9, 5);
    assert.equal(snap().rectangle, idle, "Mousemove cannot initiate a drag");

    const {bindInput} = require("../../app/big5/input"), testElement = document.createElement("div");
    document.body.appendChild(testElement);
    testElement.getBoundingClientRect = () => ({left: 0, top: 0, width: 800, height: 460});
    const testStatus = {state: {columns: 80, rows: 23}, documentEpoch: 1, cursor: {x: 0, y: 0}, rectangle: null, preview: null};
    const routed = [];
    const testInput = bindInput({element: testElement, snapshot: () => testStatus, command: command => {
        if (command.type === "selectRectangle") {
            routed.push({anchor: command.anchor, focus: command.focus});
            testStatus.rectangle = {anchor: command.anchor, focus: command.focus};
        } else if (command.type === "moveCursor") testStatus.cursor = {x: command.action.x, y: command.action.y};
        else if (command.type === "deselect") testStatus.rectangle = null;
        return Promise.resolve({ok: true});
    }});
    const testCell = (type, x, y, pointerEvent = false, options = {}) => {
        const point = {clientX: (x + .5) * 10, clientY: (y + .5) * 20, bubbles: true, cancelable: true};
        testElement.dispatchEvent(pointerEvent ? new PointerEvent(type, {pointerId: 7, pointerType: "mouse", button: 0,
            buttons: type === "pointerup" ? 0 : 1, ...point, ...options}) : new MouseEvent(type, {button: 0, buttons: 1, ...point, ...options}));
    };
    try {
        testCell("pointerdown", 1, 1, true); await testInput.idle();
        routed.length = 0;
        testCell("pointermove", 2, 1, true); testCell("mousemove", 2, 1);
        testCell("mousemove", 4, 2); testCell("pointermove", 4, 2, true);
        testCell("pointermove", 5, 3, true); testCell("mousemove", 5, 3);
        testCell("pointerup", 6, 4, true);
        await testInput.idle();
        assert.deepEqual(routed.map(item => item.focus), [{x: 2, y: 1}, {x: 4, y: 2}, {x: 5, y: 3}, {x: 6, y: 4}],
            "Both pointer/mouse orders deduplicate synchronously, each changed cell dispatches once, and different release coordinates are applied");
        assert.deepEqual(testStatus.rectangle.focus, {x: 6, y: 4});

        testCell("pointerdown", 1, 1, true, {shiftKey: true}); await testInput.idle();
        routed.length = 0;
        testCell("mousemove", 4, 3); testCell("pointerup", 4, 3, true);
        await testInput.idle();
        assert.deepEqual(routed, [{anchor: {x: 1, y: 1}, focus: {x: 4, y: 3}}], "Same-position release adds no duplicate rectangle command");
        testCell("pointerdown", 1, 1, true); await testInput.idle(); routed.length = 0;
        const testSink = Array.from(document.querySelectorAll("textarea[data-big5-input-owned]")).at(-1);
        testSink.dispatchEvent(new CompositionEvent("compositionstart", {bubbles: true, data: "一"}));
        testCell("mousemove", 8, 5); await testInput.idle();
        assert.deepEqual(routed, [], "Mouse fallback dispatches nothing during composition");
        testSink.dispatchEvent(new CompositionEvent("compositionend", {bubbles: true, data: "一"}));
    } finally { testInput.dispose(); testElement.remove(); $("big5-text-input").focus(); await ui.idle(); }
    console.log("PASS: real DOM MouseEvent fallback is scoped to active mouse selection drag");
}
async function clickFailure({scratch}) {
    const {snap, ok, key, pointer, ui} = await context();
    const faults = require("./selection-faults"), initial = snap();
    await ok({type: "commitText", text: "A", documentEpoch: snap().documentEpoch}); const first = snap();
    await ok({type: "commitText", text: "B", documentEpoch: snap().documentEpoch}); const second = snap();
    await ok({type: "undo"});
    const artworkContext = () => ({state: snap().state, cursor: snap().cursor, selection: snap().selection, rectangle: snap().rectangle});
    for (const {route, phase} of [
        {route: "positionPreview", phase: 0},
        {route: "transformPreview", phase: 0},
        {route: "transformPreview", phase: 1}
    ]) {
        const before = snap(); assert.equal(before.canUndo, true); assert.equal(before.canRedo, true);
        await clipboard.writeText("P"); await ok({type: "beginPaste"});
        const retained = snap(), displayed = $("ice_color_container").firstChild;
        faults.takeCommands(); faults.failRenderAfter(phase);
        if (route === "positionPreview") {
            await pointer("pointerdown", 20, 4); await pointer("pointerup", 20, 4);
        } else {
            const result = await ui.command({type: "transformPreview", direction: "x"});
            assert.equal(result.error?.code, "INJECTED_PREVIEW_RENDER");
        }
        const commands = faults.takeCommands();
        console.log("PREVIEW_FAILURE_RESULT:", JSON.stringify({route, phase, commands, consumed: faults.pendingFault() === null,
            artworkRetained: snap().state === retained.state, previewRetained: snap().preview === retained.preview,
            error: $("big5-error").textContent}));
        assert.equal(faults.pendingFault(), null, "Fault must be consumed by rendering this preview, before placement");
        assert.deepEqual(commands, [route], "A preview render failure must never dispatch placement");
        assert.deepEqual(snap(), retained, "Failed preview render preserves full artwork/context/checkpoint/history/preview snapshot");
        assert.equal(snap().preview, retained.preview); assert.equal($("ice_color_container").firstChild, displayed);
        assert.match($("big5-error").textContent, /INJECTED_PREVIEW_RENDER/);
        await key("Escape");
        assert.equal(snap().canUndo, true); assert.equal(snap().canRedo, true);
        assert.deepEqual(artworkContext(), {state: before.state, cursor: before.cursor, selection: before.selection, rectangle: before.rectangle});
        await ok({type: "redo"}); assert.deepEqual(snap().state, second.state, "Retained Redo target after failure/cancel");
        await ok({type: "undo"}); assert.deepEqual(snap().state, first.state);
    }
    await clipboard.writeText("P"); await ok({type: "beginPaste"});
    const beforeInvalid = snap(); faults.takeCommands();
    await pointer("pointerdown", snap().state.columns, snap().state.rows); await pointer("pointerup", snap().state.columns, snap().state.rows);
    const invalidCommands = faults.takeCommands();
    assert.ok(snap().preview); assert.equal(snap().preview.valid, false);
    assert.deepEqual(snap().preview.position, {x: snap().state.columns, y: snap().state.rows});
    assert.deepEqual(snap().state, beforeInvalid.state); assert.deepEqual(snap().cursor, beforeInvalid.cursor);
    assert.deepEqual(snap().selection, beforeInvalid.selection); assert.deepEqual(snap().rectangle, beforeInvalid.rectangle);
    assert.equal(snap().dirty, beforeInvalid.dirty); assert.equal(snap().documentEpoch, beforeInvalid.documentEpoch);
    // No fitting content keeps a cancelable preview, never the old destination.
    assert.deepEqual(invalidCommands, ["positionPreview", "placePreview"]);
    assert.match($("big5-error").textContent, /NO_FITTING_CONTENT/);
    await key("Escape"); assert.equal(snap().canUndo, true); assert.equal(snap().canRedo, true);
    await ok({type: "redo"}); assert.deepEqual(snap().state, second.state); await ok({type: "undo"});
    await ok({type: "undo"}); assert.deepEqual(snap().state, initial.state); assert.equal(snap().canUndo, false);
    const fixture = require("node:path").join(scratch, "click-epoch.ans");
    await ok({type: "saveAs", destination: fixture});
    await clipboard.writeText("P"); await ok({type: "beginPaste"});
    const epoch = snap().documentEpoch; faults.takeCommands();
    faults.afterNextPosition(async result => {
        assert.equal(result.ok, true);
        await ok({type: "open", path: fixture, kind: "ansi"});
    });
    await pointer("pointerdown", 20, 4); await pointer("pointerup", 20, 4);
    assert.deepEqual(faults.takeCommands(), ["positionPreview", "open"], "Captured click epoch forbids placement after real document activation");
    assert.equal(snap().documentEpoch, epoch + 1); assert.equal(snap().preview, null);
    assert.deepEqual({...snap().state, source: undefined}, {...initial.state, source: undefined});
    assert.equal(snap().dirty, false);
    assert.equal(snap().canUndo, false); assert.equal(snap().canRedo, false);
    await ui.idle();
    return "PASS: click render failure retains destination/artwork/context/Undo+Redo; invalid click visibly rejects; captured epoch forbids post-activation placement";
}
async function interaction({scratch}) {
    const {ui, snap, ok, key, pointer, native} = await context();
    await ok({type: "place", x: 1, y: 0, bytes: [0xa4, 0x40], attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 2}]});
    await ok({type: "place", x: 2, y: 1, bytes: [0xa4, 0x40]});
    await pointer("pointerdown", 2, 0); await pointer("pointermove", 2, 1);
    assert.deepEqual(snap().rectangle.bounds, {x: 2, y: 0, columns: 1, rows: 2});
    assert.deepEqual(snap().rectangle.footprint.mask, [true, true, false, false, true, true]);
    await pointer("pointermove", 2, 0); await pointer("pointerup", 2, 0);
    assert.deepEqual(snap().rectangle.bounds, {x: 2, y: 0, columns: 1, rows: 1}, "Raw endpoints shrink requested geometry");
    assert.equal($("big5-selection").style.width, "10px");
    assert.equal($("big5-apply"), null); assert.equal(document.querySelector("[data-glyph]").disabled, true);
    const state = snap().state; await key("Q");
    $("big5-text-input").dispatchEvent(new InputEvent("beforeinput", {inputType: "insertText", data: "Q", bubbles: true, cancelable: true}));
    $("big5-text-input").dispatchEvent(new InputEvent("input", {inputType: "insertText", data: "Q", bubbles: true})); await ui.idle();
    assert.deepEqual(snap().state, state);
    await key("Delete"); assert.deepEqual(snap().state.cells.slice(1, 3).map(c => c.bytes), [[32], [32]]);
    await ok({type: "undo"}); assert.deepEqual(snap().state, state); assert.ok(snap().rectangle);
    await key("Escape"); assert.equal(snap().rectangle, null);

    const artworkHistory = ({state, dirty, canUndo, canRedo}) => ({state, dirty, canUndo, canRedo});
    const beforeSwitch = artworkHistory(snap());
    assert.equal(beforeSwitch.canUndo, true); assert.equal(beforeSwitch.canRedo, true);
    const activeTool = () => $("big5-panel").dataset.activeTool;
    const sidebarClick = async id => { $(`big5-tool-${id}`).click(); await ui.idle(); };
    const selectBox = () => ok({type: "selectRectangle", anchor: {x: 2, y: 0}, focus: {x: 2, y: 1}});
    for (const [button, tool] of [["draw", "freehand"], ["fill", "fill"]]) {
        await selectBox();
        const rectangle = snap().rectangle;
        await sidebarClick("select");
        assert.deepEqual(snap().rectangle, rectangle, "Clicking the active tool keeps the box");
        assert.equal($("big5-selection").dataset.mode, "rectangle");
        await sidebarClick(button);
        assert.equal(activeTool(), tool, `The ${button} sidebar button switches tools with a box selected`);
        assert.equal(snap().rectangle, null);
        assert.equal($("big5-selection").dataset.mode, "unit");
        assert.deepEqual(artworkHistory(snap()), beforeSwitch, `${button} changes no artwork or history`);
        await selectBox();
        await sidebarClick(button);
        assert.equal(activeTool(), tool);
        assert.equal(snap().selectionMode, "rectangle", `Clicking active ${button} keeps the box`);
        await sidebarClick("select");
        assert.equal(snap().rectangle, null);
    }
    for (const [type, kind] of [["beginMoveBlock", "move"], ["beginCopyBlock", "copy"]]) {
        await selectBox();
        const rectangle = snap().rectangle;
        await ok({type});
        await ok({type: "positionPreview", x: 6, y: 3});
        const preview = snap().preview;
        const whileFloating = artworkHistory(snap());
        assert.equal(preview.kind, kind);
        assert.equal(whileFloating.state, beforeSwitch.state);
        assert.equal(whileFloating.dirty, beforeSwitch.dirty);
        for (const button of ["draw", "fill", "rectangle"]) {
            await sidebarClick(button);
            assert.equal(activeTool(), "select", `${button} cannot leave Select/Text during floating ${kind}`);
            assert.equal(snap().preview, preview, `Tool click neither places nor cancels floating ${kind}`);
            assert.equal($("big5-floating-preview").hidden, false);
            assert.deepEqual(artworkHistory(snap()), whileFloating);
        }
        await key("Escape");
        assert.equal(snap().preview, null);
        assert.deepEqual(snap().rectangle, rectangle, "Explicit cancellation restores the rectangle");
        assert.deepEqual(artworkHistory(snap()), beforeSwitch);
        await key("Escape");
    }
    await selectBox();
    const retainedBox = snap().rectangle;
    const heldClipboard = require("./selection-faults").gateNextClipboardWrite();
    const copying = ok({type: "copySelection"});
    try {
        await heldClipboard.entered;
        $("big5-tool-draw").click();
        await new Promise(requestAnimationFrame);
        $("big5-tool-select").click();
    } finally {
        heldClipboard.release();
    }
    await copying; await ui.idle();
    assert.equal(activeTool(), "select");
    assert.equal(snap().rectangle, retainedBox, "A superseded switch cannot dismiss the queued rectangle");
    assert.deepEqual(artworkHistory(snap()), beforeSwitch);
    await ok({type: "deselect"});

    await sidebarClick("eyedropper");
    await selectBox();
    await ok({type: "beginMoveBlock"});
    await key("Escape");
    assert.equal(activeTool(), "eyedropper", "Escape cancels a floating Move before leaving Eyedropper");
    assert.equal(snap().preview, null);
    assert.equal(snap().selectionMode, "rectangle");
    assert.deepEqual(artworkHistory(snap()), beforeSwitch);
    await ok({type: "deselect"});
    await sidebarClick("select");
    console.log("PASS: sidebar switch dismisses only a plain rectangle, retaining artwork/history and floating Move/Copy");

    await pointer("pointerdown", 1, 0); await pointer("pointerup", 1, 0);
    await key("ArrowRight", {shiftKey: true}); assert.equal(snap().rectangle.focus.x, 3);
    await native("A"); assert.deepEqual(snap().rectangle.bounds, {x: 0, y: 0, columns: snap().state.columns, rows: snap().state.rows});
    await key("Escape");
    // Genuine Chromium pointer capture/release, not just synthetic DOM events.
    let capturedId = null;
    const captured = event => { if (event.isTrusted) capturedId = event.pointerId; };
    $("canvas_container").addEventListener("gotpointercapture", captured);
    const rect = $("canvas_container").getBoundingClientRect();
    const tracePointer = event => { if (event.isTrusted) console.log("NATIVE_POINTER:", JSON.stringify({type: event.type, target: event.target.id, x: event.clientX, y: event.clientY, button: event.button, buttons: event.buttons, pointerId: event.pointerId, pointerType: event.pointerType})); };
    for (const type of ["pointerdown", "pointermove", "pointerup", "gotpointercapture", "lostpointercapture"]) document.addEventListener(type, tracePointer, true);
    const mouse = async (type, x, y) => {
        const px = Math.round(rect.left + x * 10 + 5), py = Math.round(rect.top + y * 20 + 10);
        console.log("NATIVE_POINTER_SEND:", JSON.stringify({type, px, py, hit: document.elementFromPoint(px, py)?.id, rect: rect.toJSON()}));
        await ipcRenderer.invoke("p2c-native", {mouse: {type: {mouseDown: "mousePressed", mouseUp: "mouseReleased", mouseMove: "mouseMoved"}[type], x: px, y: py, button: "left", buttons: type === "mouseUp" ? 0 : 1, clickCount: 1, pointerType: "mouse"}}); await ui.idle();
    };
    await mouse("mouseDown", 2, 0); await mouse("mouseMove", 2, 1);
    assert.ok(capturedId !== null); assert.equal($("canvas_container").hasPointerCapture(capturedId), true);
    await mouse("mouseUp", 2, 1); assert.equal($("canvas_container").hasPointerCapture(capturedId), false);
    $("canvas_container").removeEventListener("gotpointercapture", captured);
    for (const type of ["pointerdown", "pointermove", "pointerup", "gotpointercapture", "lostpointercapture"]) document.removeEventListener(type, tracePointer, true);
    assert.deepEqual(snap().rectangle.bounds, {x: 2, y: 0, columns: 1, rows: 2});
    await key("Escape");
    await ok({type: "selectRectangle", anchor: {x: 1, y: 0}, focus: {x: 2, y: 1}});
    $("big5-text-input").focus(); await ipcRenderer.invoke("p2c-native", {menuClick: "copy_block"}); await ui.idle(); assert.equal(snap().preview.kind, "copy");
    assert.equal(document.activeElement, $("big5-text-input"), "Block action returns artwork focus for arrows/Enter/Escape");
    const before = snap().state;
    const mode = snap().editMode; await key("Insert"); assert.notEqual(snap().editMode, mode);
    assert.deepEqual(snap().state, before); assert.equal(snap().preview.kind, "copy"); await key("Insert");
    await ok({type: "positionPreview", x: 2, y: 3});
    assert.equal(snap().preview.display.candidateRender.state, undefined, "Floating artwork does not build a new document state");
    assert.equal($("big5-floating-preview").style.left, "20px");
    assert.equal($("big5-floating-preview").style.top, "60px");
    const displayed = Array.from(document.querySelectorAll("#ice_color_container canvas"));
    assert.equal(displayed[0], snap().preview.display.candidateRender.canvases[0], "Destination candidate installed without browser text layout");
    const floating = Array.from($("big5-floating-preview").querySelectorAll("canvas"));
    assert.deepEqual(floating.map(c => [c.width, c.height]), snap().preview.display.blockRender.canvases.map(c => [c.width, c.height]));
    let rowOffset = 0;
    for (let i = 0; i < floating.length; i++) {
        const expected = new Uint8ClampedArray(snap().preview.display.blockRender.canvases[i].getContext("2d").getImageData(0, 0, floating[i].width, floating[i].height).data);
        const block = snap().preview.block;
        for (let y = 0; y < floating[i].height / 20; y++) for (let x = 0; x < block.columns; x++) if (block.cells[(rowOffset + y) * block.columns + x] === null) {
            for (let py = y * 20; py < (y + 1) * 20; py++) expected.fill(0, (py * floating[i].width + x * 10) * 4, (py * floating[i].width + (x + 1) * 10) * 4);
        }
        assert.deepEqual(floating[i].getContext("2d").getImageData(0, 0, floating[i].width, floating[i].height).data, expected, "Floating holes are transparent, occupied artwork exact");
        rowOffset += floating[i].height / 20;
    }
    const retained = snap().preview;
    const stale = ui.command({type: "positionPreview", x: 6, y: 5});
    const superseding = Promise.resolve().then(() => ui.session.activeResources().renderer.render(before));
    const staleResult = await stale; await superseding;
    assert.equal(staleResult.ok, false); assert.equal(staleResult.error.code, "STALE_RENDER");
    assert.equal(snap().preview, retained); assert.equal($("big5-floating-preview").style.left, "20px");
    assert.equal($("ice_color_container").firstChild, retained.display.candidateRender.canvases[0], "Failed stale render cannot publish new display");
    ui.controls.zoomIn(); $("viewport").scrollTop = 20; $("viewport").scrollLeft = 10;
    const r = $("canvas_container").getBoundingClientRect(), f = $("big5-floating-preview").getBoundingClientRect();
    assert.ok(Math.abs((f.left - r.left) - 20) < .01); assert.ok(Math.abs((f.top - r.top) - 60) < .01);
    ui.controls.actualSize();
    const png = await ok({type: "exportPng"});
    const UPNG = require("upng-js"), image = UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset, png.bytes.byteOffset + png.bytes.byteLength));
    const committed = await ui.session.activeResources().renderer.render(before);
    const pixels = Buffer.concat(committed.canvases.map(c => Buffer.from(c.getContext("2d").getImageData(0, 0, c.width, c.height).data)));
    assert.deepEqual(Buffer.from(UPNG.toRGBA8(image)[0]), pixels, "Preview excluded from PNG");
    await pointer("pointermove", 79, snap().state.rows - 1); assert.equal(snap().preview.valid, false);
    assert.equal($("big5-floating-preview").dataset.valid, "false");
    await key("Enter"); assert.deepEqual(snap().state, before); assert.ok(snap().preview);
    await key("ArrowRight"); assert.equal(snap().preview.position.x, 80);
    await key("ArrowLeft"); assert.equal(snap().preview.position.x, 79);
    await key("Escape"); assert.equal(snap().preview, null); assert.deepEqual(snap().state, before);
    await clipboard.writeText("Q"); await ok({type: "beginPaste"}); await ok({type: "positionPreview", x: 2, y: 0});
    assert.deepEqual(snap().preview.display.spill, [{x: 1, y: 0}]);
    const spill = $("big5-preview-spill").firstChild;
    assert.equal(spill.style.left, "10px"); assert.equal(spill.style.top, "0px");
    const candidate = snap().preview.display.candidateRender.canvases[0];
    assert.deepEqual(candidate.getContext("2d").getImageData(10, 0, 10, 20).data,
        $("ice_color_container").firstChild.getContext("2d").getImageData(10, 0, 10, 20).data);
    await key("Escape");
    await key("m"); assert.equal(snap().preview.kind, "move");
    await ok({type: "positionPreview", x: 5, y: 3}); await key("Enter"); assert.equal(snap().preview, null);
    const moved = snap().state; await native("Z"); assert.deepEqual(snap().state, before);
    await native("Z", ["control", "shift"]); assert.deepEqual(snap().state, moved, "Native Redo once");
    await key("Escape");
    await clipboard.writeText("A\n一😀\n"); await native("V"); assert.ok(snap().preview);
    assert.equal(snap().preview.block.rows, 3); assert.equal(snap().preview.block.columns, 3);
    assert.ok($("big5-notification-list").textContent.includes("😀"));
    const capturedBlock = snap().preview.block; await clipboard.writeText("DIFFERENT");
    await key("ArrowRight"); assert.deepEqual(snap().preview.block, capturedBlock);
    await key("Escape");
    await clipboard.writeText("B"); $("big5-text-input").focus();
    const retainedNotifications = $("big5-error").textContent;
    $("big5-dismiss-notifications").click(); assert.equal($("big5-error").textContent, ""); $("big5-text-input").focus();
    assert.ok(retainedNotifications.includes("SUBSTITUTED_INPUT"), "Earlier feedback remains until explicitly dismissed");
    let pasteEvents = 0; const count = () => pasteEvents++; $("big5-text-input").addEventListener("paste", count);
    const read = clipboard.read; let pasteReads = 0;
    clipboard.read = function (...args) { pasteReads++; return read.apply(this, args); };
    try { await ipcRenderer.invoke("p2c-native", {browserPaste: true}); await ui.idle(); }
    finally { clipboard.read = read; $("big5-text-input").removeEventListener("paste", count); }
    assert.equal(pasteEvents, 1, "Actual Chromium paste event"); assert.equal(snap().preview.kind, "paste");
    assert.equal(pasteReads, 1, "Browser paste takes exactly one session clipboard capture");
    assert.equal($("big5-error").textContent, "", "Paste route must not dispatch duplicate beginPaste"); await key("Escape");
    await clipboard.write({text: "A", html: '<div data-moeb5-clipboard="!">not plain text fallback</div>'});
    const malformed = await ui.handleCommand({type: "beginPaste"}); assert.equal(malformed.ok, false); assert.equal(snap().preview, null);
    const incompatible = {...capturedBlock, profileHash: "f".repeat(64)};
    const metadata = Buffer.from(JSON.stringify({format: "moeb5ius-clipboard", version: 3, block: incompatible})).toString("base64");
    await clipboard.write({text: "A", html: `<div data-moeb5-clipboard="${metadata}"></div>`});
    assert.equal((await ui.handleCommand({type: "beginPaste"})).ok, false); assert.equal(snap().preview, null, "Profile mismatch cannot silently fall back to text");
    await clipboard.write({text: "D", html: "<b>ordinary external HTML</b>"}); await ok({type: "beginPaste"});
    assert.deepEqual(snap().preview.block.cells[0].bytes, [68]); await key("Escape");
    const unchanged = snap().state;
    $("big5-text-input").dispatchEvent(new CompositionEvent("compositionstart", {bubbles: true, data: "一"}));
    await clipboard.writeText("C"); await ui.handleCommand({type: "beginPaste"}); await native("V");
    await ipcRenderer.invoke("p2c-native", {browserPaste: true}); await ui.idle();
    assert.equal(snap().preview, null); assert.deepEqual(snap().state, unchanged);
    $("big5-text-input").dispatchEvent(new CompositionEvent("compositionend", {bubbles: true, data: "一"}));
    await key("ArrowRight");
    $("big5-text-input").dispatchEvent(new Event("drop", {bubbles: true, cancelable: true})); await ui.idle(); assert.deepEqual(snap().state, unchanged);
    const form = document.createElement("textarea"); document.body.appendChild(form); form.value = "normal form"; form.focus();
    await ui.handleCommand({type: "selectAll"}); await ui.handleCommand({type: "beginPaste"});
    assert.equal(snap().preview, null); assert.equal(snap().rectangle, null);
    form.dispatchEvent(new ClipboardEvent("paste", {bubbles: true, cancelable: true})); await ui.idle(); assert.deepEqual(snap().state, unchanged);
    form.select(); await ui.idle();
    await ipcRenderer.invoke("p2c-native", {events: [{type: "keyDown", keyCode: "C", modifiers: ["control"]}, {type: "keyUp", keyCode: "C", modifiers: ["control"]}]}); await ui.idle();
    assert.equal((await clipboard.read()).text, "normal form", "Native form Copy keeps Chromium behavior");
    await clipboard.writeText("form paste");
    await ipcRenderer.invoke("p2c-native", {events: [{type: "keyDown", keyCode: "V", modifiers: ["control"]}, {type: "keyUp", keyCode: "V", modifiers: ["control"]}]}); await ui.idle();
    assert.equal(form.value, "form paste"); assert.equal(snap().preview, null); assert.deepEqual(snap().state, unchanged); form.remove();
    await clipboard.writeText("P"); await ok({type: "beginPaste"});
    const beforeClick = snap().state;
    await pointer("pointerdown", 20, 4); await pointer("pointerup", 20, 4);
    assert.equal(snap().preview, null); assert.deepEqual(snap().state.cells[4 * snap().state.columns + 20].bytes, [80]);
    await ok({type: "undo"}); assert.deepEqual(snap().state, beforeClick, "Single preview click produces one artwork transaction");
    await key("Escape");
    await pointer("pointerdown", 8, 2); await pointer("pointermove", 9, 3);
    const selected = snap().rectangle;
    $("big5-typing-palette").querySelector("[data-typing-color=\"7\"]").focus(); await pointer("pointermove", 15, 5); assert.deepEqual(snap().rectangle, selected, "Blur releases drag");
    await pointer("pointerdown", 8, 2); await pointer("pointermove", 9, 3); await pointer("pointercancel", 9, 3);
    const canceledDrag = snap().rectangle; await pointer("pointermove", 15, 5); assert.deepEqual(snap().rectangle, canceledDrag, "Pointer cancel releases drag");
    await key("Escape");
    const s = snap();
    console.log(await ipcRenderer.invoke("p2c-status-tests", {path: s.savePath, sourcePath: s.sourcePath, dirty: s.dirty, saving: s.saving,
        canUndo: s.canUndo, canRedo: s.canRedo, blocked: false, selectionMode: s.selectionMode, hasRectangle: !!s.rectangle, previewValid: !!s.preview?.valid, editMode: s.editMode}));
    // Synthetic tall UI fixture only; authentic P2c workflows belong to Task 6.
    const path = require("node:path"), fixture = path.join(scratch, "selection-tall.ans");
    const tallState = structuredClone(snap().state); tallState.rows = 103;
    tallState.cells = Array.from({length: tallState.columns * 103}, (_, owner) => ({blink: false, owner, bytes: [32], fg: 7, bg: 0}));
    await require("./selection-ansi-fixtures").write(tallState, fixture);
    await ok({type: "open", path: fixture, kind: "ansi", confirm: async () => "discard"});
    await ok({type: "place", x: 2, y: 99, bytes: [0xa4, 0x40], attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 2}]});
    await ok({type: "place", x: 2, y: 100, bytes: [0xa4, 0x40]});
    await ok({type: "selectRectangle", anchor: {x: 2, y: 0}, focus: {x: 3, y: 102}}); await ok({type: "beginCopyBlock"});
    assert.deepEqual(Array.from($("big5-floating-preview").querySelectorAll("canvas"), c => [c.width, c.height]), [[20, 2000], [20, 60]]);
    assert.deepEqual(Array.from($("ice_color_container").querySelectorAll("canvas"), c => [c.width, c.height]), [[800, 2000], [800, 60]]);
    $("viewport").scrollTop = 1800; ui.controls.zoomIn();
    const cr = $("canvas_container").getBoundingClientRect(), fr = $("big5-floating-preview").getBoundingClientRect();
    assert.ok(Math.abs(fr.left - cr.left - 20) < .01); assert.ok(Math.abs(fr.top - cr.top) < .01);
    const blockChunks = Array.from($("big5-floating-preview").querySelectorAll("canvas"));
    for (const y of [99, 100, 102]) {
        const local = y % 100 * 20, chunk = Math.floor(y / 100);
        assert.deepEqual(blockChunks[chunk].getContext("2d").getImageData(0, local, 20, 20).data,
            snap().preview.display.candidateRender.canvases[chunk].getContext("2d").getImageData(20, local, 20, 20).data, `Preview pixels at chunk row ${y}`);
    }
    ui.controls.actualSize(); await key("Escape");
    console.log("PASS: synthetic multi-chunk preview rows 99/100/102 with scroll/zoom");
    await ok({type: "deselect"});
    await ok({type: "moveCursor", action: {type: "point", x: 1, y: 99}});
    await sidebarClick("draw");
    ui.focusArtwork();
    await key("ArrowRight");
    assert.equal(snap().cursor.x, 2);
    assert.deepEqual(await native("C"), {writes: 1, reads: 1}, "Copy works at the arrow cursor without a rectangle");
    await key("ArrowRight");
    assert.equal(snap().cursor.x, 4);
    const beforeCellPaste = snap().state;
    await ok({type: "setEditMode", mode: "insert"});
    assert.deepEqual(await native("V"), {writes: 0, reads: 1});
    assert.equal(snap().selectionMode, "unit");
    const source = 99 * snap().state.columns + 2, target = source + 2;
    assert.deepEqual(snap().state.cells.slice(target, target + 2),
        beforeCellPaste.cells.slice(source, source + 2).map(cell => ({...cell, owner: target})));
    await native("Z");
    assert.deepEqual(snap().state, beforeCellPaste);
    await ok({type: "setEditMode", mode: "overwrite"});
    await sidebarClick("select");

    $("viewport").scrollTop = 0;
    const origin = {x: 10, y: 2};
    await ok({type: "place", ...origin, bytes: [65]});
    for (const shortcut of ["m", "c"]) {
        await pointer("pointermove", 20, 4);
        await ok({type: "selectRectangle", anchor: origin, focus: origin});
        ui.focusArtwork();
        await key(shortcut);
        assert.deepEqual(snap().preview.position, origin, `${shortcut} starts at the selection`);
        await pointer("pointermove", 20, 4);
        assert.deepEqual(snap().preview.position, origin, "A stationary mouse does not take over");
        await key("Escape");

        await Promise.all([key(shortcut), key("ArrowRight")]);
        assert.deepEqual(snap().preview.position, {x: 11, y: 2}, "A quick first arrow is retained during preview start");
        await pointer("pointermove", 21, 4);
        assert.deepEqual(snap().preview.position, {x: 21, y: 4}, "Mouse motion takes over from the keyboard");
        await Promise.all([key("ArrowDown"), pointer("pointermove", 20, 4), pointer("pointermove", 21, 4), key("ArrowRight")]);
        assert.deepEqual(snap().preview.position, {x: 22, y: 4}, "Queued pointer and arrow moves run in arrival order");
        await pointer("pointermove", 21, 4);
        assert.deepEqual(snap().preview.position, {x: 22, y: 4}, "A stationary mouse does not override the next arrow");
        if (shortcut === "m") await pointer("pointerdown", 21, 4);
        else await key("Enter");
        assert.equal(snap().preview, null);
        const bytesAt = (x, y) => snap().state.cells[y * snap().state.columns + x].bytes;
        assert.deepEqual(bytesAt(22, 4), [65], "Placement uses the displayed position");
        assert.deepEqual(bytesAt(21, 4), [32], "Placement does not jump to the parked mouse");
        assert.deepEqual(bytesAt(10, 2), [shortcut === "m" ? 32 : 65]);
        await ok({type: "undo"});
        assert.deepEqual(bytesAt(10, 2), [65]);
        assert.deepEqual(bytesAt(22, 4), [32]);
    }
    await pointer("pointermove", 20, 4);
    const drawn = await ui.localDrawing("draw", {actions: [{type: "gesture", points: [origin, {x: 21, y: 4}]}]});
    assert.equal(drawn.ok, true);
    await key("m");
    const canvasBounds = $("canvas_container").getBoundingClientRect();
    await pointer("pointermove", 21, 4, {
        clientX: canvasBounds.left + 21.55 * canvasBounds.width / snap().state.columns,
        clientY: canvasBounds.top + 4.525 * canvasBounds.height / snap().state.rows
    });
    assert.deepEqual(snap().preview.position, {x: 21, y: 4}, "A scripted drag does not reset the physical mouse position");

    const faults = require("./selection-faults");
    let entered, releasePlacement;
    const placementEntered = new Promise(resolve => { entered = resolve; });
    const placementHeld = new Promise(resolve => { releasePlacement = resolve; });
    faults.beforeNextCommand("placePreview", async () => { entered(); await placementHeld; });
    const placement = key("Enter");
    try {
        await placementEntered;
        await ok({type: "cancelPreview"});
        await clipboard.writeText("P");
        await ok({type: "beginPaste"});
    } finally { releasePlacement(); }
    await placement;
    assert.equal(snap().preview?.kind, "paste", "An Enter queued for Move cannot place a replacement Paste");
    await key("Escape");
    await ok({type: "deselect"});
    await ok({type: "resizeCanvas", columns: 80, rows: 400});
    await ok({type: "place", x: 10, y: 201, bytes: [162, 98]});
    await ok({type: "place", x: 10, y: 202, bytes: [162, 105]});
    await ok({type: "selectRectangle", anchor: {x: 10, y: 202}, focus: {x: 11, y: 202}});
    await key("c");
    await ok({type: "positionPreview", x: 10, y: 201});
    const thumbnailPixels = render => {
        const canvas = render.paintThumbnail();
        return Buffer.from(canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data);
    };
    const previewPixels = thumbnailPixels(snap().preview.display.candidateRender);
    const placedPreview = await ok({type: "placePreview"});
    assert.ok(previewPixels.equals(thumbnailPixels(placedPreview.render)), "A changed Big5 owner repaints both halves in the thumbnail");
    console.log("PASS: production selection/preview/input/pixels/PNG/form/composition interaction");
    return "PASS: interaction";
}
async function copySource() {
    const {ui, snap, ok, native} = await context();
    $("big5-dismiss-notifications").click(); ui.focusArtwork(); assert.equal($("big5-error").textContent, "");
    await ok({type: "deselect"});
    await ok({type: "place", x: 10, y: 0, bytes: [0xa4, 0x40]});
    await ok({type: "colors", x: 10, y: 0, target: "split", attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 2}]});
    await ok({type: "place", x: 11, y: 1, bytes: [0xa4, 0x40], attrs: [{fg: 2, bg: 3}, {fg: 6, bg: 1}]});
    await ok({type: "selectRectangle", anchor: {x: 11, y: 0}, focus: {x: 11, y: 1}});
    const before = snap(); assert.deepEqual(await native("C"), {writes: 1, reads: 1}, "One verified native clipboard Copy"); assert.deepEqual(snap().state, before.state); assert.deepEqual(snap().rectangle, before.rectangle);
    assert.equal($("big5-error").textContent, "");
    const {text, html} = await clipboard.read();
    const envelope = require("../../app/big5/clipboard-envelope").parseEnvelope(html);
    assert.equal(envelope.version, 3); assert.deepEqual(envelope.block.reference, {x: 1, y: 0});
    assert.deepEqual(envelope.block.cells, [{blink: false, owner: 0, bytes: [164,64], fg: 9, bg: 4}, {blink: false, owner: 0, bytes: null, fg: 14, bg: 2}, null,
        null, {blink: false, owner: 4, bytes: [164,64], fg: 2, bg: 3}, {blink: false, owner: 4, bytes: null, fg: 6, bg: 1}]);
    return {text, block: envelope.block};
}
async function crossWindow({block}) {
    const {snap, ok, key, native} = await context();
    $("big5-dismiss-notifications").click(); $("big5-text-input").focus(); assert.equal($("big5-error").textContent, "");
    const before = snap().state;
    assert.deepEqual(await native("V"), {writes: 0, reads: 1}, "One native Paste capture"); assert.deepEqual(snap().preview.block, block); assert.equal($("big5-error").textContent, "");
    // Native window focus can deliver a genuine hover and reposition the floating
    // preview. Pin the destination used by the independent cell/history oracle.
    await ok({type: "positionPreview", x: 1, y: 0});
    assert.equal($("big5-floating-preview").style.left, "0px", "Requested position minus nonzero reference");
    await key("Enter"); const after = snap().state;
    assert.deepEqual(after.cells.slice(0, 2).map(c => [c.bytes, c.fg, c.bg]), block.cells.slice(0, 2).map(c => [c.bytes, c.fg, c.bg]));
    assert.deepEqual(after.cells[2], before.cells[2]); assert.deepEqual(after.cells[80], before.cells[80]);
    assert.deepEqual(after.cells[81], {blink: false, owner: 81, bytes: [164,64], fg: 2, bg: 3});
    assert.deepEqual(after.cells[82], {blink: false, owner: 81, bytes: null, fg: 6, bg: 1});
    await native("Z"); assert.deepEqual(snap().state, before); assert.equal(snap().canUndo, false, "Exactly one paste transaction");
    await native("Z", ["control", "shift"]); assert.deepEqual(snap().state, after); assert.equal(snap().canRedo, false);
    await key("Escape"); await ok({type: "colors", x: 0, y: 0, target: "left", fg: 6});
    const second = snap().state;
    await native("Z"); assert.deepEqual(snap().state, after);
    await native("Z"); assert.deepEqual(snap().state, before);
    await native("Z", ["control", "shift"]); assert.deepEqual(snap().state, after); assert.equal(snap().canRedo, true, "Redo must consume exactly one of two available entries");
    await native("Z", ["control", "shift"]); assert.deepEqual(snap().state, second); assert.equal(snap().canRedo, false);
    return "PASS: cross-window bytes/split attrs/native Paste/Undo/Redo exactly once";
}
async function cutSource() {
    const {snap, native} = await context(); const before = snap().state;
    $("big5-dismiss-notifications").click(); $("big5-text-input").focus(); assert.equal($("big5-error").textContent, "");
    assert.deepEqual(await native("X"), {writes: 1, reads: 1}, "One verified native clipboard Cut"); const after = snap().state;
    assert.deepEqual(after.cells.slice(10, 12).map(c => c.bytes), [[32], [32]]); assert.equal($("big5-error").textContent, "");
    await native("Z"); assert.deepEqual(snap().state, before);
    await native("Z", ["control", "shift"]); assert.deepEqual(snap().state, after); assert.equal(snap().canRedo, false);
    return "PASS: native Cut/Undo/Redo exactly once";
}
module.exports = {red, mouseFallback, clickFailure, interaction, copySource, crossWindow, cutSource};
