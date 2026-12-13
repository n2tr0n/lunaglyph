"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs/promises"), path = require("node:path");
const {ipcRenderer, clipboard} = require("electron");
const $ = id => document.getElementById(id);
const frames = async () => { await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); };
async function run({scratch}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const snap = () => ui.session.snapshot(), ok = async command => { const r = await ui.command(command); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const original = snap().state, restore = path.join(scratch, "finalfix-preview-original.mb5"), scene = path.join(scratch, "finalfix-preview-scene.mb5");
    await ok({type: "saveAs", destination: restore});
    const project = JSON.parse(await fs.readFile(restore, "utf8"));
    project.state.cells = project.state.cells.map((_, owner) => ({blink: false, owner, bytes: [32], fg: 7, bg: 2}));
    if (Object.hasOwn(project, "explicitSpaces")) project.explicitSpaces = "";
    await fs.writeFile(scene, JSON.stringify(project), {flag: "wx"}); await ok({type: "open", path: scene, kind: "project"});
    const identity = {profileId: snap().state.profileId, profileHash: snap().state.profileHash};
    const left = {...identity, columns: 3, rows: 2, reference: {x: 1, y: 0}, cells: [
        {blink: false, owner: 0, bytes: [164,64], fg: 15, bg: 4}, {blink: false, owner: 0, bytes: null, fg: 15, bg: 4}, {blink: false, owner: 2, bytes: [65], fg: 15, bg: 0},
        null, {blink: false, owner: 4, bytes: [32], fg: 7, bg: 3}, {blink: false, owner: 5, bytes: [66], fg: 15, bg: 0}]};
    const right = {...left, cells: [{blink: false, owner: 0, bytes: [65], fg: 15, bg: 0}, {blink: false, owner: 1, bytes: [164,64], fg: 15, bg: 4}, {blink: false, owner: 1, bytes: null, fg: 15, bg: 4},
        null, {blink: false, owner: 4, bytes: [32], fg: 7, bg: 3}, {blink: false, owner: 5, bytes: [66], fg: 15, bg: 0}]};
    const pair = {...identity, columns: 2, rows: 1, reference: {x: 1, y: 0}, cells: left.cells.slice(0,2)};
    const failures = [];
    function check(label, fn) {
        try { fn(); console.log("FINALFIX_CLIPPED_PIXEL_PASS:", label); }
        catch (error) {
            if (!(error instanceof assert.AssertionError)) throw error;
            failures.push({label, message: error.message.slice(0, 600)});
            console.log("FINALFIX_CLIPPED_PIXEL_FAILURE:", JSON.stringify(failures[failures.length - 1]));
        }
    }
    const capture = async (x, y, width = 6) => {
        await frames(); const r = $("canvas_container").getBoundingClientRect();
        return ipcRenderer.invoke("p2c-native", {capture: {x: Math.round(r.left + x * 10 + 2), y: Math.round(r.top + y * 20 + 2), width, height: 16}});
    };
    const solid = (image, bgra) => assert.deepEqual(image.bitmap, Array.from({length: image.size.width * image.size.height}, () => bgra).flat(), "Literal native composite pixel prefix must equal planned destination, not omitted floating half");
    const transparent = (x, y) => assert.ok(Array.from($("big5-floating-preview").firstChild.getContext("2d").getImageData(x * 10, y * 20, 10, 20).data).every(b => b === 0), "Entire omitted unit cell must be alpha-masked");
    const begin = async (block, x) => {
        clipboard.write(require("../../app/big5/clipboard-codec").encodeClipboard(block, ui.session.activeResources().profile));
        await ok({type: "beginPaste"}); await ok({type: "positionPreview", x, y: 0}); await frames();
    };
    await ipcRenderer.invoke("p2c-native", {events: []}); await frames();
    for (const [name, block, x, omittedLocal, omittedTarget] of [["left", left, 0, 1, 0], ["right", right, 79, 1, 79]]) {
        await begin(block, x);
        assert.equal(snap().preview.valid, true); assert.deepEqual(snap().preview.block.reference, {x: 1, y: 0});
        const image = await capture(omittedTarget, 0);
        console.log("FINALFIX_NATIVE_PREFIX:", JSON.stringify({name, target: omittedTarget, expectedBGRA: [0,128,0,255], actualPrefix: image.bitmap.slice(0,24)}));
        check(`${name} omitted in-grid half native pixels`, () => solid(image, [0,128,0,255]));
        check(`${name} omitted whole unit alpha`, () => { transparent(omittedLocal,0); transparent(omittedLocal === 1 && name === "left" ? 0 : 2,0); });
        const space = await capture(name === "left" ? 0 : 79, 1); check(`${name} selected space still visible/overwrites`, () => solid(space, [0,128,128,255]));
        if (name === "right") { const hole = await capture(78,1); check("hole preserves native destination pixels", () => solid(hole,[0,128,0,255])); }
        await ok({type: "cancelPreview"});
    }
    await begin(pair, 0); assert.equal(snap().preview.valid, false);
    const nofit = await capture(0,0); check("no-fit Copy native half absent", () => solid(nofit,[0,128,0,255]));
    check("no-fit Copy entire pair alpha", () => { transparent(0,0); transparent(1,0); });
    await ok({type: "cancelPreview"});
    await ok({type: "place", x: 10, y: 2, bytes: [164,64], attrs: [{fg: 15, bg: 4}, {fg: 15, bg: 4}]});
    await ok({type: "selectRectangle", anchor: {x: 11, y: 2}, focus: {x: 11, y: 2}});
    const committed = snap().state;
    await ok({type: "beginMoveBlock"}); await ok({type: "positionPreview", x: 0, y: 0}); assert.equal(snap().preview.valid, true);
    const emptyMove = await capture(0,0); check("no-fit Move native half absent", () => solid(emptyMove,[0,128,0,255]));
    check("no-fit Move entire pair alpha", () => { transparent(0,0); transparent(1,0); });
    assert.deepEqual(snap().state, committed, "Preview never commits source clearing");
    await ok({type: "cancelPreview"}); assert.deepEqual(snap().state, committed);
    await ok({type: "deselect"}); await begin(left,3);
    const complete = await capture(2,0,16);
    check("complete fitting glyph remains visible in native frame", () => assert.ok(complete.bitmap.some((_, i, a) => i % 4 === 0 && a[i] === 255 && a[i+1] === 255 && a[i+2] === 255 && a[i+3] === 255)));
    const art = snap().preview.display.blockRender.canvases[0], floating = $("big5-floating-preview").firstChild;
    check("complete fitting glyph exact occupied canvas pixels", () => assert.deepEqual(floating.getContext("2d").getImageData(0,0,20,20).data, art.getContext("2d").getImageData(0,0,20,20).data));
    const hole = await capture(2,1); check("normal placement hole native pixels", () => solid(hole,[0,128,0,255]));
    const space = await capture(3,1); check("normal selected space native pixels", () => solid(space,[0,128,128,255]));
    await ok({type: "cancelPreview"});
    // Supplemental chunk-offset regression: fitting spaces elsewhere must not
    // make omitted pairs at rows99/100 visible in either canvas chunk.
    const chunkFile = path.join(scratch, "finalfix-preview-chunks.mb5");
    project.state.rows = 103;
    project.state.cells = Array.from({length: 80 * 103}, (_, owner) => ({blink: false, owner, bytes: [32], fg: 7, bg: 2}));
    if (Object.hasOwn(project, "explicitSpaces")) project.explicitSpaces = "";
    await fs.writeFile(chunkFile, JSON.stringify(project), {flag: "wx"});
    await ok({type: "open", path: chunkFile, kind: "project", confirm: async () => "discard"});
    const chunkBlock = {...identity, columns: 2, rows: 103, reference: {x: 1, y: 0}, cells:
        Array.from({length: 206}, (_, owner) => ({blink: false, owner, bytes: [32], fg: 7, bg: 3}))};
    for (const y of [99,100]) {
        chunkBlock.cells[y * 2] = {blink: false, owner: y * 2, bytes: [164,64], fg: 15, bg: 4};
        chunkBlock.cells[y * 2 + 1] = {blink: false, owner: y * 2, bytes: null, fg: 15, bg: 4};
    }
    await begin(chunkBlock,80); assert.equal(snap().preview.valid, true);
    $("viewport").scrollTop = 1800; await frames();
    const chunks = $("big5-floating-preview").querySelectorAll("canvas"); assert.equal(chunks.length, 2);
    for (const y of [99,100]) {
        const pixels = chunks[Math.floor(y / 100)].getContext("2d").getImageData(0,(y % 100) * 20,20,20).data;
        check(`chunk row${y} omitted complete pair alpha`, () => assert.ok(Array.from(pixels).every(b => b === 0)));
        const image = await capture(79,y); check(`chunk row${y} native destination remains literal green`, () => solid(image,[0,128,0,255]));
    }
    const fittingSpace = chunks[1].getContext("2d").getImageData(0,40,10,20).data;
    check("chunk row102 fitting selected space survives mask", () => assert.deepEqual(Array.from(fittingSpace), Array.from({length:200}, () => [128,128,0,255]).flat()));
    await ok({type: "cancelPreview"}); $("viewport").scrollTop = 0;
    await ok({type: "open", path: restore, kind: "project", confirm: async () => "discard"}); assert.deepEqual(snap().state, original);
    console.log("FINALFIX_CLIPPED_PIXEL_FAILURES:", JSON.stringify(failures)); assert.deepEqual(failures, []);
    return "PASS: finalfix native clipped composite left/right/no-fit Copy+Move/reference/selected-space/hole/complete-glyph pixels";
}
module.exports = {run};
