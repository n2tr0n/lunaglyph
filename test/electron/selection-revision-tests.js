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
    const file = require("node:path").join(scratch, "pre-diagnosis.mb5");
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
        await ok({type: "open", path: file, kind: "project"});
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
    const file = require("node:path").join(scratch, "revision-native-placements.mb5");
    await ok({type: "deselect"}); await ok({type: "saveAs", destination: file});
    const project = JSON.parse(await require("node:fs/promises").readFile(file, "utf8"));
    project.state.cells = project.state.cells.map((_, owner) => ({blink: false, owner, bytes: [32], fg: 7, bg: 0}));
    await require("node:fs/promises").writeFile(file, JSON.stringify(project));
    await ok({type: "open", path: file, kind: "project"});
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
module.exports = {heldPointer, authenticDrag, placements};
