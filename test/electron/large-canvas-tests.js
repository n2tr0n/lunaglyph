"use strict";
const assert = require("node:assert/strict");
const UPNG = require("upng-js");

const controller = JSON.stringify(require.resolve("../../app/big5/controller"));
const ansiIO = JSON.stringify(require.resolve("../../app/big5/ansi-io"));
const inEditor = (win, script) => win.webContents.executeJavaScript(`require(${controller}).ready.then(async ui => { ${script} })`);
const command = (win, value) => inEditor(win, `const {ok, error, changed} = await ui.command(${JSON.stringify(value)});
    return {ok, error, changed};`);
async function dispatch(win, value) {
    const result = await command(win, value);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    return result.changed;
}
function tail(win) { return inEditor(win, "return ui.session.snapshot().state.cells.slice(-2);"); }

const resizeSeed = win => dispatch(win, {type: "resizeCanvas", columns: 300, rows: 1000});
async function prepare(win, denseFile) {
    return inEditor(win, `
        const {state} = ui.session.snapshot();
        const {profile, rendering} = ui.session.activeResources();
        if (state.columns !== 300 || state.rows !== 1000) throw Error("Resize did not reach the maximum");
        const cells = Array.from({length: 300_000}, (_, index) => ({
            owner: index - index % 2, bytes: index % 2 ? null : [162, 105],
            fg: index % 2 ? 10 : 9, bg: index % 2 ? 2 : 4, blink: index % 2 === 0
        }));
        const dense = {...state, cells};
        const destination = ${JSON.stringify(denseFile)};
        const saved = await require(${ansiIO}).createAnsiIO().saveAnsi({state: dense, defaults: {profile, rendering}, destination});
        const bytes = await require("node:fs/promises").readFile(destination);
        if (bytes.length > 5 * 1024 * 1024) throw Error("Dense ANSI fixture exceeds the 5 MiB import limit");
        const sha256 = require("node:crypto").createHash("sha256").update(bytes).digest("hex");
        if (saved.sha256 !== sha256) throw Error("ANSI I/O did not save the encoded dense fixture");
        return {sha256, bytes: bytes.length};`);
}

async function run(win, savedFile) {
    const before = await tail(win);
    assert.deepEqual(before, [
        {owner: 299_998, bytes: [162, 105], fg: 9, bg: 4, blink: true},
        {owner: 299_998, bytes: null, fg: 10, bg: 2, blink: false}
    ]);
    const bandsAfterResize = await inEditor(win, `
        const viewport = document.getElementById("viewport"), oldHeight = viewport.style.height;
        const count = () => document.getElementById("ice_color_container").childElementCount;
        const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        viewport.style.height = "310px";
        viewport.scrollTop = 320;
        await frame();
        const before = count();
        viewport.style.height = "350px";
        await frame();
        const after = count();
        viewport.style.height = oldHeight;
        return [before, after];`);
    assert.deepEqual(bandsAfterResize, [1, 2], "changing the viewport height refreshes artwork without scrolling");
    const phases = await inEditor(win, `
        const viewport = document.getElementById("viewport");
        viewport.scrollTop = viewport.scrollHeight;
        viewport.scrollLeft = viewport.scrollWidth;
        viewport.dispatchEvent(new Event("scroll"));
        const sample = id => {
            const layer = document.getElementById(id);
            const canvas = layer.lastElementChild;
            const ctx = canvas.getContext("2d");
            return Array.from(ctx.getImageData(2980, canvas.height - 1, 1, 1).data);
        };
        return [sample("ice_color_container"), sample("blink_off_container")];`);
    assert.deepEqual(phases, [[255, 0, 0, 255], [0, 0, 128, 255]]);

    // Internal floating blocks can exceed the native transfer budget. Check
    // both that only viewport bands mount and that the far edge is painted.
    await dispatch(win, {type: "selectRectangle", anchor: {x: 0, y: 875}, focus: {x: 299, y: 999}});
    await dispatch(win, {type: "beginCopyBlock"});
    const floating = await inEditor(win, `
        const layer = document.getElementById("big5-floating-preview");
        const visible = [...layer.querySelectorAll('canvas[data-blink-phase="visible"]')];
        const last = visible.at(-1);
        return [visible.length, Array.from(last.getContext("2d").getImageData(2980, last.height - 1, 1, 1).data)];
    `);
    assert.ok(floating[0] > 0 && floating[0] < 8, "floating block only mounts viewport strips");
    assert.deepEqual(floating[1], [255, 0, 0, 255]);
    await dispatch(win, {type: "cancelPreview"});

    const match = await inEditor(win, `
        const command = async request => {
            const result = await ui.command(request);
            if (!result.ok) throw Error(JSON.stringify(result.error));
        };
        const pixels = canvas => Buffer.from(canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data);
        await command({type: "selectRectangle", anchor: {x: 292, y: 982}, focus: {x: 297, y: 986}});
        await command({type: "beginMoveBlock"});
        await command({type: "positionPreview", x: 295, y: 996});
        const preview = ui.session.snapshot().preview.display.candidateRender;
        const thumbnail = pixels(preview.paintThumbnail());
        const band = preview.paintBand(992);
        const visible = pixels(band.visible), hidden = pixels(band.hidden);
        await command({type: "placePreview"});
        const committed = await ui.session.activeResources().renderer.render(ui.session.snapshot().state);
        const committedBand = committed.paintBand(992);
        const same = [thumbnail.equals(pixels(committed.paintThumbnail())), visible.equals(pixels(committedBand.visible)),
            hidden.equals(pixels(committedBand.hidden))];
        await command({type: "undo"});
        return same;
    `);
    assert.deepEqual(match, [true, true, true], "Clipped Move preview matches committed thumbnail and both Blink phases");

    const pairThumbnail = await inEditor(win, `
        const command = async request => {
            const result = await ui.command(request);
            if (!result.ok) throw Error(JSON.stringify(result.error));
        };
        const pixels = canvas => Buffer.from(canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data);
        await command({type: "deselect"});
        await command({type: "replace", x: 290, y: 984, bytes: [162, 98]});
        await command({type: "selectRectangle", anchor: {x: 290, y: 986}, focus: {x: 291, y: 986}});
        const ctx = CanvasRenderingContext2D.prototype, createImageData = ctx.createImageData;
        let fullThumbnails = 0;
        ctx.createImageData = function(width, height) {
            if (width === 260 && height === 1733) fullThumbnails++;
            return createImageData.call(this, width, height);
        };
        let floating;
        try {
            await command({type: "beginCopyBlock"});
            await command({type: "transformPreview", direction: "y"});
            await command({type: "positionPreview", x: 290, y: 984});
            floating = pixels(ui.session.snapshot().preview.display.candidateRender.paintThumbnail());
        } finally { ctx.createImageData = createImageData; }
        await command({type: "placePreview"});
        const committed = await ui.session.activeResources().renderer.render(ui.session.snapshot().state);
        const matches = floating.equals(pixels(committed.paintThumbnail()));
        for (let i = 0; i < 2; i++) await command({type: "undo"});
        return {matches, fullThumbnails};
    `);
    assert.equal(pairThumbnail.matches, true, "A replaced Big5 owner updates both thumbnail halves");
    assert.equal(pairThumbnail.fullThumbnails, 0, "Floating previews reuse the committed thumbnail pixels");

    await dispatch(win, {type: "selectAll"});
    assert.equal((await command(win, {type: "cutSelection"})).error.code, "CLIPBOARD_TOO_LARGE");
    assert.deepEqual(await tail(win), before);
    await dispatch(win, {type: "deselect"});

    const samples = [];
    for (const fg of [11, 12, 13, 14]) {
        const start = performance.now();
        assert.equal(await dispatch(win, {type: "colors", x: 298, y: 999, target: "right", fg, bg: 1}), true);
        samples.push(Math.round(performance.now() - start));
    }
    const after = await tail(win);
    assert.deepEqual(after, [before[0], {...before[1], fg: 14, bg: 1}]);
    for (let i = 0; i < samples.length; i++) await dispatch(win, {type: "undo"});
    assert.deepEqual(await tail(win), before);
    for (let i = 0; i < samples.length; i++) await dispatch(win, {type: "redo"});
    assert.deepEqual(await tail(win), after);

    await dispatch(win, {type: "saveAs", destination: savedFile});
    const expectedState = await inEditor(win, "return ui.session.snapshot().state;");
    const start = performance.now();
    const bytes = await inEditor(win, `const result = await ui.command({type: "exportPng"});
        if (!result.ok) throw Error(JSON.stringify(result.error));
        return result.bytes;`);
    const pngMs = Math.round(performance.now() - start);
    const png = UPNG.decode(Uint8Array.from(bytes).buffer);
    assert.deepEqual([png.width, png.height], [3000, 20_000]);
    const pixels = new Uint8Array(UPNG.toRGBA8(png)[0]);
    const pixel = (x, y) => [...pixels.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 4)];
    assert.deepEqual(pixel(0, 159), [255, 0, 0, 255]);
    assert.deepEqual(pixel(10, 160), [0, 255, 0, 255]);
    assert.deepEqual(pixel(2980, 19_999), [255, 0, 0, 255]);
    assert.deepEqual(pixel(2999, 19_999), [0, 255, 255, 255]);
    const rssMiB = await inEditor(win, "return Math.round(process.memoryUsage().rss / 1048576);");
    console.log(`300×1000 dense Blink: four renders ${samples.join("/")} ms; PNG ${pngMs} ms, ${bytes.length} bytes; renderer RSS after export ${rssMiB} MiB`);
    return {after, expectedState};
}

async function verifyReopened(win, expected, sourceHash) {
    const actual = await inEditor(win, "return ui.session.snapshot().state;");
    require("../ansi-grid.cjs").assertAnsiGrid(expected.expectedState.cells, actual.cells);
    assert.deepEqual(await tail(win), expected.after);
    assert.deepEqual(await inEditor(win, `const {state, blockedReasons, canUndo} = ui.session.snapshot();
        return [state.columns, state.rows, state.source.sha256, blockedReasons, canUndo];`), [300, 1000, sourceHash, [], false]);
    await dispatch(win, {type: "colors", x: 298, y: 999, target: "left", fg: 12, bg: 4});
    assert.deepEqual(await tail(win), [{...expected.after[0], fg: 12, bg: 4}, expected.after[1]]);
    await dispatch(win, {type: "undo"});
    assert.deepEqual(await tail(win), expected.after);
}

async function verifyMaximumHalfBlockShape(win) {
    const d = await require("./half-block-driver").createDriver(win);
    const sessionModule = JSON.stringify(require.resolve("../../app/big5/session"));
    const viewModule = JSON.stringify(require.resolve("../../app/big5/half-block-shape-view"));
    const ansiWriter = JSON.stringify(require.resolve("../../app/big5/ansi-write"));
    win.focus();
    await d.click("#big5-tool-rectangle");
    await d.click("#big5-rectangle-half-block");
    await d.js(`const viewport = document.getElementById("viewport");
        viewport.scrollTo(3000, 20000);
        if (document.getElementById("big5-tool-rectangle").dataset.style !== "filled") {
            document.getElementById("big5-tool-rectangle").dispatchEvent(new MouseEvent("contextmenu", {bubbles: true, cancelable: true}));
        } true;`);
    await d.colors(3, 0);
    const before = await tail(win);
    await d.stroke([298, 1998], [299, 1999]);
    assert.notDeepEqual(await tail(win), before);
    await dispatch(win, {type: "undo"});
    assert.deepEqual(await tail(win), before);
    win.webContents.debugger.detach();

    // A native drag cancels if the artwork geometry scrolls under it. Test
    // full-canvas admission/release through the actual candidate coordinator
    // and overlay, separately from the trusted lower-right pointer gesture.
    await inEditor(win, `
        const assert = require("node:assert/strict");
        const layer = document.createElement("div"), statusRoot = document.createElement("div");
        const viewport = document.getElementById("viewport");
        const view = require(${viewModule}).createHalfBlockShapeView({layer, statusRoot, columns: 300, viewport});
        const original = ui.session.snapshot().state, cells = [...original.cells];
        for (const index of [299998, 299999]) cells[index] = {owner: index, bytes: [65], fg: 7, bg: 0, blink: false};
        const state = {...original, cells};
        const session = require(${sessionModule}).createSession({defaultBundle: ui.session.activeResources(),
            io: {async openAnsi() { return {bytes: require(${ansiWriter}).encodeAnsi(state, ui.session.activeResources()), canonicalPath: "/shape-probe.ans"}; }},
            notify(status) {
                if (status.line?.mode === "half-block") view.show({...status.line, isCurrent: () => true});
                else view.clear();
            }});
        async function send(command) {
            const response = await session.dispatch(command);
            assert.equal(response.ok, true, JSON.stringify(response.error));
        }
        try {
            await send({type: "open", kind: "ansi", path: "/shape-probe.ans"});
            const settled = session.snapshot();
            const token = {lineId: 1, documentEpoch: settled.documentEpoch, profileHash: settled.state.profileHash};
            await send({type: "beginRectangle", ...token, mode: "half-block", fill: "filled", origin: {x: 0, hy: 0}, color: 3});
            await send({type: "updateRectangle", ...token, endpoint: {x: 299, hy: 1999}});
            assert.equal(session.snapshot().line.outcomes.length, 600_000);
            assert.equal(session.snapshot().state, settled.state, "held shape is still a preview");
            const marks = layer.firstElementChild;
            assert.equal(marks.hidden, false, "protected bottom-row marks are visible");
            assert.ok(marks.height <= viewport.clientHeight + 20, "marks are bounded to the viewport");
            await send({type: "commitRectangle", ...token});
            assert.notDeepEqual(session.snapshot().state.cells[299996], settled.state.cells[299996]);
            assert.deepEqual(session.snapshot().state.cells.slice(-2), settled.state.cells.slice(-2));
            await send({type: "undo"});
            assert.equal(session.snapshot().state, settled.state);
        } finally { view.dispose(); }
        return true;`);
}

module.exports = {resizeSeed, prepare, run, verifyReopened, verifyMaximumHalfBlockShape};
