"use strict";
const assert = require("node:assert/strict");
const {ipcRenderer} = require("electron");
const $ = id => document.getElementById(id);
const frames = async () => { await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); };
const selectionMotion = () => $("big5-selection-contour").getAnimations({subtree: true});
function pauseSelectionMotion() {
    const animations = selectionMotion();
    assert.equal(animations.length, 1, "Selection perimeter has one marching-ants animation");
    const [animation] = animations;
    animation.pause();
    return animation;
}
async function authenticDrag({scratch}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); };
    const file = require("node:path").join(scratch, "pre-diagnosis.ans");
    await ok({type: "saveAs", destination: file});
    await ok({type: "open", path: require("node:path").resolve(".local-corpus/intake/ANS/503.ans"), kind: "ansi"});
    const faults = require("./selection-faults"), events = [];
    const trace = e => { if (e.isTrusted) events.push({type: e.type, target: e.target.id, buttons: e.buttons, pointerId: e.pointerId, focus: document.activeElement?.id}); };
    for (const type of ["pointerdown", "pointermove", "gotpointercapture", "lostpointercapture", "pointerup"]) document.addEventListener(type, trace, true);
    const mouse = async (type, x, y) => {
        const r = $("canvas_container").getBoundingClientRect(), s = ui.session.snapshot().state;
        await ipcRenderer.invoke("p2c-native", {mouse: {type, x: Math.round(r.left + (x + .5) * r.width / s.columns),
            y: Math.round(r.top + (y + .5) * r.height / s.rows), button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, pointerType: "mouse"}});
    };
    await ipcRenderer.invoke("p2c-native", {events: []}); await frames();
    try {
        for (const zoomed of [false, true]) {
            if (zoomed) { ui.controls.zoomIn(); $("viewport").scrollLeft = 10; $("viewport").scrollTop = 20; }
            await mouse("mouseMoved", 2, 2); faults.takeCommands(); events.length = 0;
            await mouse("mousePressed", 2, 2);
            // No controller/input idle or frame wait between trusted movements.
            for (const [x, y] of [[5, 3], [8, 4], [3, 3], [1, 2], [2, 3]]) await mouse("mouseMoved", x, y);
            await frames();
            const s = ui.session.snapshot(), r = $("big5-selection").getBoundingClientRect();
            const area = {x: Math.round(r.left), y: Math.round(r.top), width: Math.max(1, Math.round(r.width)), height: Math.max(1, Math.round(r.height))};
            const motion = pauseSelectionMotion();
            motion.currentTime = 0; await frames();
            const image = await ipcRenderer.invoke("p2c-native", {capture: area});
            motion.currentTime = 400; await frames();
            const advanced = await ipcRenderer.invoke("p2c-native", {capture: area});
            console.log("REVISION_AUTHENTIC_RAPID_HELD:", JSON.stringify({zoomed, events, commands: faults.takeCommands(), rectangle: s.rectangle, capture: $("canvas_container").hasPointerCapture(1), frame: image.size}));
            assert.ok(s.rectangle); assert.deepEqual(s.rectangle.focus, {x: 2, y: 3});
            assert.notDeepEqual(image.bitmap, advanced.bitmap, "Ants are visibly moving while the pointer is held");
            assert.equal($("canvas_container").hasPointerCapture(1), true);
            await mouse("mouseReleased", 2, 3); await ui.idle();
            assert.equal($("canvas_container").hasPointerCapture(1), false);
            await ok({type: "deselect"});
        }
        ui.controls.actualSize(); $("viewport").scrollTop = 0; $("viewport").scrollLeft = 0;
        await ok({type: "open", path: file, kind: "ansi"});
        console.log("PASS: authentic503 rapid trusted held-frame publication/paint/capture/focus/scroll/zoom; missing-outline not reproduced");
    } finally { for (const type of ["pointerdown", "pointermove", "gotpointercapture", "lostpointercapture", "pointerup"]) document.removeEventListener(type, trace, true); }
}
async function heldPointer() {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); };
    await ok({type: "place", x: 1, y: 0, bytes: [0xa4, 0x40]});
    await ok({type: "place", x: 2, y: 1, bytes: [0xa4, 0x40]});
    const faults = require("./selection-faults"), events = [];
    const trace = e => { if (e.isTrusted) events.push({type: e.type, target: e.target.id, buttons: e.buttons, pointerId: e.pointerId, focus: document.activeElement?.id}); };
    const types = ["pointerdown", "pointermove", "pointerup", "pointercancel", "gotpointercapture", "lostpointercapture", "focusin", "focusout"];
    for (const type of types) document.addEventListener(type, trace, true);
    const mouse = async (type, x, y) => {
        const r = $("canvas_container").getBoundingClientRect(), s = ui.session.snapshot().state;
        await ipcRenderer.invoke("p2c-native", {mouse: {type, x: Math.round(r.left + (x + .5) * r.width / s.columns),
            y: Math.round(r.top + (y + .5) * r.height / s.rows), button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, pointerType: "mouse"}});
        await ui.idle(); await frames();
        const outline = $("big5-selection"), context = ui.session.snapshot().rectangle;
        console.log("REVISION_HELD_PAINT:", JSON.stringify({type, x, y, events: events.splice(0), commands: faults.takeCommands(),
            context, outline: {hidden: outline.hidden, left: outline.style.left, top: outline.style.top, width: outline.style.width, height: outline.style.height},
            capture: $("canvas_container").hasPointerCapture(1), focus: document.activeElement?.id}));
        return context;
    };
    await ipcRenderer.invoke("p2c-native", {events: []}); await frames();
    const artwork = $("canvas_container").getBoundingClientRect();
    const captureFootprint = () => ipcRenderer.invoke("p2c-native", {capture: {
        x: Math.round(artwork.left) + 10, y: Math.round(artwork.top), width: 30, height: 40}});
    const pixel = ({bitmap, size}, x, y) => bitmap.slice((y * size.width + x) * 4, (y * size.width + x) * 4 + 4);
    const beforeSelection = await captureFootprint();
    assert.equal(selectionMotion().length, 0, "The unit cursor does not animate");
    await mouse("mouseMoved", 2, 0);
    faults.takeCommands();
    try {
        await mouse("mousePressed", 2, 0);
        const intermediate = await mouse("mouseMoved", 2, 1);
        assert.ok(intermediate, "Held native pointer must publish and paint an intermediate rectangle BEFORE release");
        assert.deepEqual(intermediate.bounds, {x: 2, y: 0, columns: 1, rows: 2});
        assert.equal($("big5-selection").style.width, "10px");
        assert.equal($("big5-selection").style.height, "40px");
        assert.equal($("big5-selection").hidden, false);
        const motion = pauseSelectionMotion();
        const captureAt = async time => { motion.currentTime = time; await frames(); return captureFootprint(); };
        const selected = await captureAt(0);
        assert.deepEqual((await captureAt(99)).bitmap, selected.bitmap, "Dash phase is stationary within each 100 ms step");
        const marched = await captureAt(100);
        const black = [0, 0, 0, 255], white = [255, 255, 255, 255];
        assert.deepEqual(pixel(selected, 3, 0), white);
        assert.deepEqual(pixel(selected, 4, 0), black);
        assert.deepEqual(pixel(marched, 8, 0), black, "The white dash advances by one artwork pixel");
        assert.deepEqual(pixel(marched, 9, 0), white);
        assert.deepEqual(pixel(marched, 12, 0), white);
        assert.deepEqual(pixel(marched, 13, 0), black);
        // The overlap is inside the footprint, across both rows and their join.
        for (const [x, y] of [[9, 10], [10, 10], [19, 30], [20, 30], [15, 19], [15, 20]]) {
            assert.deepEqual(pixel(selected, x, y), pixel(beforeSelection, x, y), `No internal selection seam at ${x},${y}`);
        }
        for (const [x, y] of [[5, 5], [25, 25], [25, 5], [5, 25]]) {
            assert.deepEqual(pixel(selected, x, y), pixel(beforeSelection, x, y), `Selection leaves artwork untinted at ${x},${y}`);
        }
        const opposite = await captureAt(400);
        for (const [x, y] of [[0, 10], [5, 0], [5, 19], [19, 10], [10, 30], [25, 20], [25, 39], [29, 30]]) {
            const phases = [pixel(selected, x, y), pixel(opposite, x, y)].sort((a, b) => a[0] - b[0]);
            assert.deepEqual(phases, [black, white], `Black and white perimeter at ${x},${y}`);
        }
        for (const [x, y] of [[20, 10], [9, 30], [5, 20], [25, 19]]) {
            for (const phase of [selected, opposite]) {
                assert.deepEqual(pixel(phase, x, y), pixel(beforeSelection, x, y), `No stroke outside the footprint at ${x},${y}`);
            }
        }
        await mouse("mouseMoved", 2, 0);
        assert.deepEqual(ui.session.snapshot().rectangle.bounds, {x: 2, y: 0, columns: 1, rows: 1});
        assert.equal(selectionMotion()[0], motion, "Drag updates keep the same animation");
        await mouse("mouseMoved", 0, 1);
        assert.deepEqual(ui.session.snapshot().rectangle.bounds, {x: 0, y: 0, columns: 3, rows: 2});
        await mouse("mouseReleased", 0, 1);
        await ok({type: "beginCopyBlock"}); assert.equal(selectionMotion().length, 0, "Floating Copy does not animate the selection");
        await ok({type: "cancelPreview"});
        await ok({type: "deselect"});
        const r = $("canvas_container").getBoundingClientRect();
        const touch = async (type, x, y) => { await ipcRenderer.invoke("p2c-native", {touch: {type, touchPoints: type === "touchCancel" ? [] : [{x: r.left + x * 10 + 5, y: r.top + y * 20 + 10, id: 2}]}}); await ui.idle(); await frames(); };
        await touch("touchStart", 5, 2); await touch("touchMove", 6, 2);
        const canceled = ui.session.snapshot().rectangle;
        assert.ok(canceled); await touch("touchCancel");
        assert.ok(events.some(e => e.type === "pointercancel" && e.pointerId === 2), "Actual trusted pointercancel observed");
        assert.equal($("canvas_container").hasPointerCapture(2), false);
        await mouse("mouseMoved", 10, 3); assert.deepEqual(ui.session.snapshot().rectangle, canceled, "Trusted pointer cancellation stops subsequent movement selection");
        const rect = $("big5-selection").getBoundingClientRect();
        const captureTouchSelection = () => ipcRenderer.invoke("p2c-native", {capture: {
            x: Math.round(rect.left), y: Math.round(rect.top), width: Math.round(rect.width), height: Math.round(rect.height)}});
        const touchMotion = pauseSelectionMotion();
        touchMotion.currentTime = 0;
        await frames();
        const phaseZero = await captureTouchSelection();
        await ipcRenderer.invoke("p2c-native", {reducedMotion: true});
        try {
            await frames();
            assert.ok(matchMedia("(prefers-reduced-motion: reduce)").matches, "Chromium applied reduced-motion emulation");
            // Chromium can retain the WAAPI-paused animation object after the CSS
            // rule is removed. Check the applied CSS and the painted result.
            assert.equal(getComputedStyle($("big5-selection-contour").lastElementChild).animationName,
                "none", "Reduced motion removes the marching-ants CSS animation");
            assert.deepEqual((await captureTouchSelection()).bitmap, phaseZero.bitmap, "Reduced motion retains the visible phase-zero pattern");
        } finally {
            await ipcRenderer.invoke("p2c-native", {reducedMotion: false});
        }
        await ok({type: "deselect"});
        await ok({type: "undo"}); await ok({type: "undo"});
        return "PASS: revision genuine held-pointer intermediate requested/row-extension paint shrink/reverse";
    } finally {
        for (const type of types) document.removeEventListener(type, trace, true);
    }
}
async function placements({scratch}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const snap = () => ui.session.snapshot(), ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const file = require("node:path").join(scratch, "revision-native-placements.ans");
    await ok({type: "deselect"});
    const emptyState = structuredClone(snap().state);
    emptyState.cells = emptyState.cells.map((_, owner) => ({blink: false, owner, bytes: [32], fg: 7, bg: 0}));
    await require("./selection-ansi-fixtures").write(emptyState, file);
    await ok({type: "open", path: file, kind: "ansi", confirm: async () => "discard"});
    await ok({type: "place", x: 77, y: 0, bytes: [65], attrs: [{fg: 3, bg: 4}]});
    await ok({type: "place", x: 78, y: 0, bytes: [164,64], attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 2}]});
    await ok({type: "selectRectangle", anchor: {x: 77, y: 0}, focus: {x: 79, y: 0}});
    const before = snap(), beforeState = before.state;
    const key = async key => { $("big5-text-input").focus(); $("big5-text-input").dispatchEvent(new KeyboardEvent("keydown", {key, bubbles: true, cancelable: true})); await ui.idle(); };
    for (const kind of ["copy", "move"]) {
        await key(kind === "copy" ? "c" : "m"); assert.equal(snap().preview.kind, kind);
        await key("ArrowRight"); await key("ArrowRight"); assert.deepEqual(snap().preview.position, {x: 79, y: 0}); assert.equal(snap().preview.valid, true);
        const expected = structuredClone(beforeState);
        if (kind === "move") for (const owner of [77,78,79]) expected.cells[owner] = {blink: false, owner, bytes: [32], fg: 7, bg: 0};
        else expected.cells[78] = {blink: false, owner: 78, bytes: [32], fg: 9, bg: 4}; // Destination whole-glyph spill.
        expected.cells[79] = {blink: false, owner: 79, bytes: [65], fg: 3, bg: 4};
        await key("Enter"); assert.equal(snap().preview, null); assert.deepEqual(snap().state, expected);
        await ipcRenderer.invoke("p2c-native", {events: [{type: "keyDown", keyCode: "Z", modifiers: ["control"]}, {type: "keyUp", keyCode: "Z", modifiers: ["control"]}]}); await ui.idle();
        assert.deepEqual(snap().state, beforeState); assert.deepEqual(snap().rectangle, before.rectangle);
    }
    await key("c"); await ok({type: "positionPreview", x: 100, y: 100});
    const nofit = snap(); assert.equal(nofit.preview.valid, false); await key("Enter"); assert.deepEqual(snap(), nofit);
    await key("Escape"); assert.deepEqual(snap().state, beforeState);
    await key("m"); await ok({type: "positionPreview", x: 100, y: 100});
    assert.equal(snap().preview.valid, true); await key("Escape"); assert.deepEqual(snap().state, beforeState);
    await key("m"); await ok({type: "positionPreview", x: 100, y: 100}); await key("Enter");
    const cleared = structuredClone(beforeState); for (const owner of [77,78,79]) cleared.cells[owner] = {blink: false, owner, bytes: [32], fg: 7, bg: 0};
    assert.deepEqual(snap().state, cleared); assert.equal(snap().rectangle, null);
    await ok({type: "undo"}); assert.deepEqual(snap().state, beforeState); await ok({type: "redo"}); assert.deepEqual(snap().state, cleared);
    return "PASS: native production clipped Copy/overlapping Move/dropped glyph/Undo/no-fit Copy cancel/offgrid Move clear/cancel/Redo";
}
async function pickerKey(name, {code = name, repeat = false, keepHeld = false, keypad = false} = {}) {
    const windowsVirtualKeyCode = {Escape: 27, Enter: 13, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Delete: 46}[name];
    const input = {key: name, code, windowsVirtualKeyCode, isKeypad: keypad};
    const keys = [{...input, type: "rawKeyDown", autoRepeat: repeat}];
    if (!keepHeld) keys.push({...input, type: "keyUp"});
    await ipcRenderer.invoke("p2c-native", {keys});
}
async function attributePicker({scratch}) {
    const ui = await require("../../app/big5/controller").ready;
    const snap = () => ui.session.snapshot();
    const ok = async command => assert.equal((await ui.command(command)).ok, true, command.type);
    const native = action => ipcRenderer.invoke("p2c-native", action);
    const key = async (name, options) => { await pickerKey(name, options); await ui.idle(); };
    const mouse = async (type, x, y) => {
        await native({mouse: {type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, pointerType: "mouse"}});
        await ui.idle();
    };
    const tool = async id => { $(`big5-tool-${id}`).click(); await ui.idle(); ui.focusArtwork(); };
    const picker = () => $("big5-attribute-picker");
    const shown = () => !!picker()?.open;
    const activeTool = () => $("big5-panel").dataset.activeTool;
    const pair = () => $("big5-attribute-pair");
    const checkColors = (fg, bg) => {
        assert.deepEqual(snap().typingColors, {fg, bg});
        assert.equal($("big5-typing-fg").dataset.colorIndex, String(fg));
        assert.equal($("big5-typing-bg").dataset.colorIndex, String(bg));
        if (shown()) {
            assert.equal(pair().dataset.fg, String(fg));
            assert.equal(pair().dataset.bg, String(bg));
        }
    };
    const centre = element => {
        const rect = element.getBoundingClientRect();
        return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
    };
    const swatches = channel => [...picker().querySelectorAll(`button[data-channel="${channel}"]`)];
    const assertClosed = () => {
        assert.equal(shown(), false);
        assert.equal(document.activeElement, $("big5-text-input"));
    };
    const assertOpens = async (context, options) => {
        await key("Escape", options);
        assert.equal(shown(), true, `Escape opens the attribute picker ${context}`);
        assert.ok(picker().contains(document.activeElement), "Picker owns focus");
    };

    await ok({type: "setTypingColors", fg: 0, bg: 15});
    await ok({type: "undo"});
    await tool("select");
    await ok({type: "deselect"});
    const artworkHistory = ({state, dirty, canUndo, canRedo}) => ({state, dirty, canUndo, canRedo});
    const before = artworkHistory(snap());
    const beforeCursor = snap().cursor;
    assert.equal(before.canUndo, true);
    assert.equal(before.canRedo, true);
    const menuItemEnabled = async id => (await native({menuState: true})).edit.find(item => item.id === id).enabled;
    assert.equal(await menuItemEnabled("undo"), true);
    await assertOpens("in idle Select", {keepHeld: true});
    await key("Escape", {repeat: true});
    assert.equal(shown(), true, "Repeat from the opening press leaves the picker open");
    assert.equal(await menuItemEnabled("undo"), false);
    checkColors(0, 15);
    const dialogCenter = centre(picker());
    assert.ok(Math.abs(dialogCenter.x - innerWidth / 2) <= 1 && Math.abs(dialogCenter.y - innerHeight / 2) <= 1);
    for (const [index, position] of [[0, "fg"], [15, "bg"]]) {
        const swatch = document.querySelector(`[data-typing-color="${index}"]`);
        const paint = position === "fg" ? pair().firstElementChild : pair();
        assert.equal(getComputedStyle(paint).backgroundColor, getComputedStyle(swatch).backgroundColor);
    }
    const checkCross = () => {
        const intersection = centre(pair());
        for (const [channel, parallel, perpendicular] of [["fg", "y", "x"], ["bg", "x", "y"]]) {
            assert.equal(swatches(channel).length, 16);
            const points = swatches(channel).map(centre);
            assert.ok(points.every(point => point[perpendicular] === intersection[perpendicular]));
            assert.ok(points.every((point, index) => !index || points[index - 1][parallel] < point[parallel]));
            const selected = Number(pair().dataset[channel]);
            assert.equal(points[selected][parallel], intersection[parallel]);
        }
    };
    checkCross();
    for (const [arrow, fg, bg] of [["ArrowUp", 15, 15], ["ArrowRight", 15, 0], ["ArrowDown", 0, 0], ["ArrowLeft", 0, 15]]) {
        await key(arrow); assert.equal(shown(), true); checkColors(fg, bg); checkCross();
    }
    await key("ArrowUp"); await key("Escape", {keepHeld: true}); assertClosed(); checkColors(15, 15);
    await key("Escape", {repeat: true}); assertClosed();
    assert.equal(await menuItemEnabled("undo"), true);
    await assertOpens("after a fresh Escape");
    await key("ArrowRight"); await key("Enter"); assertClosed(); checkColors(15, 0);
    await assertOpens("after Enter");
    await key("ArrowDown"); await key("Enter", {code: "NumpadEnter", keypad: true}); assertClosed(); checkColors(0, 0);
    for (const [channel, index, fg, bg] of [["fg", 6, 6, 0], ["bg", 11, 6, 11]]) {
        await assertOpens(`before choosing ${channel}`);
        checkColors(channel === "fg" ? 0 : 6, 0);
        const swatch = swatches(channel)[index];
        assert.match(swatch.getAttribute("aria-label"), new RegExp(`${channel === "fg" ? "Foreground" : "Background"}.*${index}`));
        const {x, y} = centre(swatch);
        await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y);
        assertClosed(); checkColors(fg, bg);
    }
    for (const [button, expected] of [["draw", "freehand"], ["line", "line-character"], ["rectangle", "rectangle-character"],
        ["ellipse", "ellipse-character"], ["fill", "fill"]]) {
        await tool(button); assert.equal(activeTool(), expected);
        await assertOpens(`in idle ${button}`); await key("Escape"); assertClosed();
        assert.equal(activeTool(), expected, `${button} stays selected`);
    }
    await tool("eyedropper");
    assert.equal(activeTool(), "eyedropper");
    await key("Escape");
    assertClosed();
    assert.equal(activeTool(), "fill", "Escape cancels idle Eyedropper and returns to the prior tool");
    assert.deepEqual(artworkHistory(snap()), before);
    assert.deepEqual(snap().cursor, beforeCursor);

    await tool("select");
    const selectBox = () => ok({type: "selectRectangle", anchor: {x: 1, y: 0}, focus: {x: 2, y: 1}});
    await selectBox();
    await key("Escape", {keepHeld: true}); assert.equal(snap().rectangle, null); assertClosed();
    await key("Escape", {repeat: true}); assertClosed();
    await assertOpens("after deselect"); await key("Escape");
    await selectBox(); await ok({type: "beginCopyBlock"});
    assert.equal(snap().preview.kind, "copy");
    await key("Escape"); assert.equal(snap().preview, null); assert.ok(snap().rectangle); assertClosed();
    await key("Escape"); assert.equal(snap().rectangle, null); assertClosed();
    await assertOpens("after cancelling Copy and deselecting"); await key("Escape");

    await tool("rectangle");
    $("viewport").scrollTo(0, 0);
    await frames();
    const artwork = $("canvas_container").getBoundingClientRect();
    await mouse("mousePressed", artwork.left + 15, artwork.top + 10);
    await mouse("mouseMoved", artwork.left + 45, artwork.top + 30);
    assert.ok(snap().line, "Held shape has an active preview before Escape");
    await key("Escape"); assert.equal(snap().line, null); assertClosed();
    await mouse("mouseReleased", artwork.left + 45, artwork.top + 30);
    await assertOpens("after cancelling a held shape"); await key("Escape"); assertClosed();
    assert.deepEqual(artworkHistory(snap()), before);

    const chooser = await require("./chooser-controls").openChooserReady();
    await key("Escape"); assert.equal(chooser.hidden, true); assert.equal(shown(), false);
    const form = document.createElement("input");
    document.body.append(form); form.focus();
    try { await key("Escape"); assert.equal(shown(), false); assert.equal(document.activeElement, form); }
    finally { form.remove(); ui.focusArtwork(); }
    const project = require("node:path").join(scratch, "attribute-picker-reopen.ans");
    await ok({type: "saveAs", destination: project});
    await assertOpens("before a document replacement");
    const epoch = snap().documentEpoch;
    await ok({type: "open", kind: "ansi", path: project});
    assert.equal(snap().documentEpoch, epoch + 1);
    assertClosed();
    await assertOpens("in the replacement document"); await key("Escape"); assertClosed();
    return "PASS: renderer attribute picker tools/cross/live colours/close/menu gating/Escape precedence/history/lifecycle";
}
async function pickerFreshEscape() {
    const ui = await require("../../app/big5/controller").ready;
    const picker = $("big5-attribute-picker");
    await pickerKey("Escape"); await ui.idle();
    assert.equal(picker.open, true, "Fresh editor opens the picker without a prior artwork click");
    await pickerKey("Escape"); await ui.idle();
    assert.equal(document.activeElement, $("big5-text-input"));
    $("canvas_container").focus();
    await pickerKey("Escape"); await ui.idle();
    assert.equal(picker.open, true, "Escape opens the picker when the artwork canvas has keyboard focus");
    await pickerKey("Escape"); await ui.idle();
    return "PASS: fresh production editor and canvas-focused Escape";
}
async function pickerEnterHold({keypad}) {
    const ui = await require("../../app/big5/controller").ready;
    const faults = require("./selection-faults");
    const options = {code: keypad ? "NumpadEnter" : "Enter", keypad};
    ui.focusArtwork();
    await pickerKey("Escape"); await ui.idle();
    assert.equal($("big5-attribute-picker").open, true);
    const before = ui.session.snapshot();
    const presses = [];
    const observe = event => presses.push({trusted: event.isTrusted, repeat: event.repeat, code: event.code});
    window.addEventListener("keydown", observe, true);
    try {
        faults.takeCommands();
        await pickerKey("Enter", {...options, keepHeld: true});
        assert.equal($("big5-attribute-picker").open, false);
        assert.equal(document.activeElement, $("big5-text-input"));
        await pickerKey("Enter", {...options, repeat: true, keepHeld: true});
        await pickerKey("Enter", {...options, repeat: true});
        await ui.idle();
        assert.deepEqual(presses, [false, true, true].map(repeat => ({trusted: true, repeat, code: options.code})));
        assert.equal(faults.takeCommands().includes("enterText"), false, `${options.code} repeat from closing hold leaked to artwork`);
        assert.deepEqual(ui.session.snapshot(), before);
        await pickerKey("Enter", options); await ui.idle();
        assert.deepEqual(faults.takeCommands(), ["enterText"], "A new physical Enter press reaches artwork");
        assert.notDeepEqual(ui.session.snapshot().cursor, before.cursor);

        await pickerKey("Escape"); await ui.idle();
        await pickerKey("Enter", {...options, keepHeld: true});
        window.dispatchEvent(new Event("blur"));
        await pickerKey("Enter", options); await ui.idle();
        assert.deepEqual(faults.takeCommands(), ["enterText"], "Artwork accepts a fresh Enter after a blur without the closing keyup");
    } finally {
        window.removeEventListener("keydown", observe, true);
    }
    return `PASS: trusted ${options.code} hold and subsequent artwork Enter`;
}
async function pickerRejectedColors() {
    const ui = await require("../../app/big5/controller").ready;
    const faults = require("./selection-faults");
    assert.equal((await ui.command({type: "setTypingColors", fg: 0, bg: 15})).ok, true);
    ui.focusArtwork();
    await pickerKey("Escape"); await ui.idle();
    const pair = $("big5-attribute-pair");
    faults.rejectNextCommand("setTypingColors");
    await pickerKey("ArrowUp"); await ui.idle();
    assert.deepEqual(ui.session.snapshot().typingColors, {fg: 0, bg: 15});
    assert.equal($("big5-typing-fg").dataset.colorIndex, "0");
    await pickerKey("ArrowRight"); await ui.idle();
    assert.deepEqual(ui.session.snapshot().typingColors, {fg: 0, bg: 0}, "Changing background does not revive rejected foreground");
    assert.equal(pair.dataset.fg, "0");
    assert.equal(pair.dataset.bg, "0");

    let firstSettled, releaseFirst, nextEntered, releaseNext;
    const firstReady = new Promise(resolve => { firstSettled = resolve; });
    const firstHeld = new Promise(resolve => { releaseFirst = resolve; });
    const nextReady = new Promise(resolve => { nextEntered = resolve; });
    const nextHeld = new Promise(resolve => { releaseNext = resolve; });
    faults.afterNextCommand("setTypingColors", async () => { firstSettled(); await firstHeld; });
    try {
        await pickerKey("ArrowDown"); await firstReady;
        faults.beforeNextCommand("setTypingColors", async () => { nextEntered(); await nextHeld; });
        await pickerKey("ArrowRight"); await nextReady;
        releaseFirst();
        await frames();
        assert.deepEqual(ui.session.snapshot().typingColors, {fg: 1, bg: 0});
        assert.equal(pair.dataset.bg, "1", "Settling the earlier command does not overwrite newer input");
        assert.equal($("big5-typing-bg").dataset.colorIndex, "1");
    } finally {
        releaseFirst(); releaseNext();
    }
    await ui.idle();
    assert.deepEqual(ui.session.snapshot().typingColors, {fg: 1, bg: 1});
    await pickerKey("Escape"); await ui.idle();
    return "PASS: open picker reconciles rejected foreground and preserves newer pending background";
}
async function pickerHeldArtworkKeys() {
    const ui = await require("../../app/big5/controller").ready;
    const faults = require("./selection-faults");
    ui.focusArtwork();
    await pickerKey("Escape"); await ui.idle();
    assert.equal($("big5-attribute-picker").open, true);
    await pickerKey("ArrowRight", {keepHeld: true});
    await pickerKey("Delete", {keepHeld: true});
    await pickerKey("Escape"); await ui.idle();
    assert.equal($("big5-attribute-picker").open, false);
    faults.takeCommands();
    await pickerKey("ArrowRight", {repeat: true});
    await pickerKey("Delete", {repeat: true});
    await ui.idle();
    assert.deepEqual(faults.takeCommands(), [], "Keys held in the picker cannot move or delete artwork after dismissal");
    await pickerKey("ArrowRight"); await ui.idle();
    assert.deepEqual(faults.takeCommands(), ["moveCursor"]);
    return "PASS: trusted non-closing picker keys cannot edit artwork until released";
}
async function pickerFileMenu() {
    const ui = await require("../../app/big5/controller").ready;
    const enabled = async () => {
        const {file} = await ipcRenderer.invoke("p2c-native", {menuState: true});
        return ["open", "open_in_current_window", "save", "save_as", "export_png"].map(id => file.find(item => item.id === id).enabled);
    };
    ui.focusArtwork();
    assert.deepEqual(await enabled(), [true, true, true, true, true]);
    await pickerKey("Escape"); await ui.idle();
    const whileOpen = await enabled();
    await pickerKey("Escape"); await ui.idle();
    assert.deepEqual(whileOpen, [false, false, false, false, false], "File commands cannot open a competing dialog");
    assert.deepEqual(await enabled(), [true, true, true, true, true]);
    return "PASS: picker gates competing File actions and restores them on close";
}
module.exports = {heldPointer, authenticDrag, placements, attributePicker, pickerFreshEscape, pickerEnterHold, pickerRejectedColors, pickerHeldArtworkKeys, pickerFileMenu};
