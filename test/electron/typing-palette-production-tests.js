const assert = require("node:assert/strict");
const {ipcRenderer} = require("electron");
const {openChooser} = require("./chooser-controls");

async function palette() {
    const ui = await require("../../app/big5/controller").ready;
    await ui.idle();
    const $ = id => document.getElementById(id), snapshot = () => ui.session.snapshot();
    const swatch = index => document.querySelector(`[data-typing-color="${index}"]`);
    const selected = () => ({fg: Number($("big5-typing-fg").dataset.colorIndex), bg: Number($("big5-typing-bg").dataset.colorIndex)});
    const ok = async command => { const result = await ui.command(command); assert.equal(result.ok, true, JSON.stringify(result)); return result; };
    const native = async (node, button = "left", modifiers = []) => {
        const rect = node.getBoundingClientRect(), x = Math.round(rect.left + rect.width / 2), y = Math.round(rect.top + rect.height / 2);
        await ipcRenderer.invoke("p2b-test-native", {events: [{type: "mouseMove", x, y},
            {type: "mouseDown", button, modifiers, clickCount: 1, x, y}, {type: "mouseUp", button, modifiers, clickCount: 1, x, y}]});
        await ui.idle();
    };
    const unchanged = before => {
        const after = snapshot();
        for (const field of ["state", "cursor", "selection", "rectangle", "preview", "dirty", "canUndo", "canRedo", "documentEpoch", "projectPath"]) assert.deepEqual(after[field], before[field], field);
    };
    let groups = 0;
    const pass = name => { groups++; console.log(`PASS: typing palette ${name}`); };

    assert.notEqual(getComputedStyle($("sidebar")).display, "none", "approved sidebar is visible in the real document");
    assert.equal($("sidebar").getBoundingClientRect().width, 48);
    assert.equal($("sidebar").contains($("big5-typing-palette")), true);
    assert.equal(document.querySelectorAll("#big5-typing-palette [data-typing-color]").length, 16);
    assert.deepEqual([...document.querySelectorAll("#big5-typing-palette [data-typing-color]")].map(node => Number(node.dataset.typingColor)), [0, 4, 2, 6, 1, 5, 3, 7, 8, 12, 10, 14, 9, 13, 11, 15], "real sidebar DOM/tab order follows the original Moebius palette order");
    assert.equal(document.querySelector("#big5-typing-controls select#big5-typing-fg"), null, "typing dropdowns are replaced rather than hidden");
    for (const node of $("sidebar").children) if (!["big5-typing-palette", "big5-toolbox"].includes(node.id)) assert.equal(getComputedStyle(node).display, "none", "unreviewed legacy controls remain hidden");
    const fg = $("big5-typing-fg").getBoundingClientRect(), bg = $("big5-typing-bg").getBoundingClientRect();
    assert.ok(fg.left < bg.left && fg.top < bg.top && fg.right > bg.left && fg.bottom > bg.top, "FG overlaps BG at upper left");
    assert.equal(swatch(0).getBoundingClientRect().left, swatch(7).getBoundingClientRect().left);
    assert.equal(swatch(0).getBoundingClientRect().top, swatch(8).getBoundingClientRect().top);
    assert.equal(swatch(8).getBoundingClientRect().left - swatch(0).getBoundingClientRect().left, 24);
    assert.equal($("canvas_container").getBoundingClientRect().left >= 48, true, "artwork clears the sidebar");
    assert.deepEqual(selected(), {fg: 7, bg: 0});
    pass("real sidebar layout and independent defaults");

    await ok({type: "commitText", text: "A", documentEpoch: snapshot().documentEpoch});
    await ok({type: "undo"});
    const before = snapshot(); assert.equal(before.canRedo, true);
    await native(swatch(12)); assert.deepEqual(snapshot().typingColors, {fg: 12, bg: 0});
    await native(swatch(3), "right"); assert.deepEqual(snapshot().typingColors, {fg: 12, bg: 3});
    await native(swatch(6), "left", ["control"]); assert.deepEqual(snapshot().typingColors, {fg: 12, bg: 6});
    assert.deepEqual(selected(), {fg: 12, bg: 6}); unchanged(before);
    await native(swatch(9), "right");
    assert.deepEqual(selected(), {fg: 12, bg: 9}); assert.deepEqual(snapshot().typingColors, {fg: 12, bg: 9}); unchanged(before);
    swatch(11).focus();
    await ipcRenderer.invoke("p2b-test-native", {events: [{type: "keyDown", keyCode: "Space"}, {type: "keyUp", keyCode: "Space"}]});
    await ui.idle(); assert.deepEqual(selected(), {fg: 11, bg: 9}); assert.deepEqual(snapshot().typingColors, {fg: 11, bg: 9}); unchanged(before);
    pass("trusted FG, right/Ctrl BG and bright-BG selection preserve history");

    openChooser(document); await ui.idle();
    assert.ok([...document.querySelectorAll("[data-typing-color]")].every(node => node.disabled), "modal disables external sidebar controls");
    const modal = snapshot();
    swatch(1).dispatchEvent(new MouseEvent("mousedown", {button: 0, bubbles: true, cancelable: true}));
    swatch(2).click(); await ui.idle();
    assert.deepEqual(snapshot(), modal);
    document.querySelector("[data-chooser-cancel]").click(); await ui.idle();
    assert.equal(swatch(1).disabled, false);
    await ok({type: "setTypingColors", fg: 10, bg: 4}); assert.deepEqual(selected(), {fg: 10, bg: 4}, "authoritative session updates refresh both previews");
    pass("modal guarding and session refresh");

    const contents = require("@electron/remote").getCurrentWebContents();
    for (const factor of [0.5, 1, 1.5, 2]) {
        contents.zoomFactor = factor;
        // Zoom can wrap the bar, whose ResizeObserver then moves the viewport.
        // Two frames are not a geometry/delivery barrier. Do not click a stale
        // point or accept the previous iteration's unchanged cursor as evidence.
        const deadline = performance.now() + 1000;
        let previous, stable = 0;
        while (stable < 3 && performance.now() < deadline) {
            await new Promise(resolve => requestAnimationFrame(resolve));
            const toolbar = $("toolbar").getBoundingClientRect(), viewport = $("viewport").getBoundingClientRect();
            const geometry = JSON.stringify([$("canvas_container").getBoundingClientRect().toJSON(), toolbar.toJSON(), viewport.toJSON()]);
            const declared = parseFloat(getComputedStyle(document.body).getPropertyValue("--toolbar-height"));
            stable = geometry === previous && Math.abs(declared - toolbar.height) <= 1 && Math.abs(viewport.top - toolbar.bottom) <= 1 ? stable + 1 : 0;
            previous = geometry;
        }
        assert.equal(stable, 3, `zoom ${factor} toolbar/viewport geometry settles before trusted input`);
        assert.equal($("toolbar").getBoundingClientRect().top, 0, `toolbar remains beside sidebar at zoom ${factor}`);
        assert.equal($("viewport").getBoundingClientRect().top, $("toolbar").getBoundingClientRect().bottom, `viewport stays below toolbar, not below sidebar at zoom ${factor}`);
        const rect = $("canvas_container").getBoundingClientRect(), state = snapshot().state;
        const x = Math.round((rect.left + rect.width * 3.5 / state.columns) * factor), y = Math.round((rect.top + rect.height * 0.5 / state.rows) * factor);
        let releaseTimer, observedRelease;
        const released = new Promise((resolve, reject) => {
            observedRelease = event => { if (event.isTrusted) { clearTimeout(releaseTimer); document.removeEventListener("pointerup", observedRelease, true); resolve({artwork:event.composedPath().includes($("canvas_container"))}); } };
            document.addEventListener("pointerup", observedRelease, true);
            releaseTimer = setTimeout(() => { document.removeEventListener("pointerup", observedRelease, true); reject(Error(`zoom ${factor}: trusted release not delivered`)); }, 1000);
        });
        const [release] = await Promise.all([released, ipcRenderer.invoke("p2b-test-native", {events: [{type: "mouseMove", x, y}, {type: "mouseDown", button: "left", clickCount: 1, x, y}, {type: "mouseUp", button: "left", clickCount: 1, x, y}]})]);
        assert.ok(release.artwork, `zoom ${factor}: trusted release targets artwork`);
        await ui.idle();
        assert.equal(snapshot().cursor.x, 3, `shifted artwork pointer maps to cell 3 at zoom ${factor}`);
        assert.equal(document.activeElement, $("big5-text-input"), `artwork owns focus at zoom ${factor}, point ${x},${y}, rect ${JSON.stringify(rect.toJSON())}`);
    }
    contents.zoomFactor = 1;
    await ok({type: "commitText", text: "B", documentEpoch: snapshot().documentEpoch});
    assert.deepEqual([snapshot().state.cells[3].fg, snapshot().state.cells[3].bg], [10, 4]);
    await ok({type: "undo"});
    pass("shifted trusted artwork coordinates and continued typing");
    return {marker: "PASS: typing palette production interactions", groups};
}
module.exports = {palette};
