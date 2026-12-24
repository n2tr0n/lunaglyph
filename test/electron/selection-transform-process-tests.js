"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {app} = require("electron");

require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const scratch = fs.mkdtempSync("/tmp/opencode/p57-selection-");
app.setPath("userData", scratch);
const authentic = process.argv.includes("--authentic");
const baseFont = process.argv.includes("--base-font");
const configPath = authentic ? process.env.MOEB5_LOCAL_CONFIG : path.resolve("app/big5/data",
    baseFont ? "default-config.json" : "private-slots-default-config.json");
const controller = `require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready`;
const timer = setTimeout(() => { console.error("Selection transform check timed out"); app.exit(1); }, 115000);

app.whenReady().then(async () => {
    const main = require("../../app/moebius");
    const menus = require("../../app/menu");
    const documentMenu = menus.document_menu;
    let native;
    menus.document_menu = function (win, ...args) {
        native = documentMenu.call(this, win, ...args);
        return native;
    };
    const win = await main.new_document_window({configPath});
    const js = source => win.webContents.executeJavaScript(source);
    const ui = source => js(`${controller}.then(async ui => { ${source} })`);
    const settle = () => ui("await ui.idle(); return true;");
    async function waitForMenu(predicate) {
        for (let i = 0; i < 100; i++) {
            if (predicate()) return;
            await new Promise(resolve => setTimeout(resolve, 20));
        }
        assert.fail("Selection menu did not reflect the renderer state");
    }
    const command = async value => {
        const result = await ui(`const {ok, error} = await ui.command(${JSON.stringify(value)}); return {ok, error};`);
        assert.equal(result.ok, true, JSON.stringify(result.error));
        await settle();
    };
    const status = () => ui(`const {state, preview, selectionMode} = ui.session.snapshot();
        return {cells: state.cells, columns: state.columns, selectionMode,
            preview: preview && {kind: preview.kind, position: preview.position, mode: preview.mode,
                dimensions: [preview.block.columns, preview.block.rows], bytes: preview.block.cells.map(c => c?.bytes ?? null)}};`);
    const place = (x, y, code, bg = 0) => command({type: "place", x, y, bytes: [code], attrs: [{fg: 15, bg, blink: false}]});
    const key = async (name, repeat = false) => {
        const codes = {Enter: 13, Escape: 27, ArrowDown: 40, "=": 187};
        const virtualKey = codes[name] ?? name.toUpperCase().charCodeAt(0);
        const text = name.length === 1 ? name : undefined;
        await win.webContents.debugger.sendCommand("Input.dispatchKeyEvent", {
            type: "keyDown", key: name, windowsVirtualKeyCode: virtualKey, text, autoRepeat: repeat
        });
        await win.webContents.debugger.sendCommand("Input.dispatchKeyEvent", {type: "keyUp", key: name, windowsVirtualKeyCode: virtualKey});
        await settle();
    };
    const item = id => native.getMenuItemById(id);
    const codes = async (x, y) => (await status()).cells.slice(y * 80 + x, y * 80 + x + 3).map(c => c.bytes?.[0]);
    await settle();
    if (authentic) await command({type: "open", kind: "ansi", path: path.resolve(".local-corpus/intake/ANS/503.ans")});
    assert.equal((await status()).columns, 80);
    for (const [anchor, focus] of [[{x: 0, y: 0}, {x: 2, y: 0}], [{x: 38, y: 1}, {x: 40, y: 2}]]) {
        await command({type: "selectRectangle", anchor, focus});
        await command({type: "clearSelection"});
        await command({type: "deselect"});
    }
    for (const [x, y, byte, bg] of [[0, 0, 40], [1, 0, 32], [2, 0, 66, 1], [39, 1, 67], [39, 2, 68]]) await place(x, y, byte, bg);
    await command({type: "selectRectangle", anchor: {x: 0, y: 0}, focus: {x: 2, y: 0}});
    await command({type: "beginMoveBlock"});
    await ui("ui.focusArtwork();");
    win.webContents.debugger.attach("1.3");
    await waitForMenu(() => item("flip_selection_x")?.enabled);
    const floatingBeforeFocus = (await status()).preview;
    await js(`(() => {
        const field = document.body.appendChild(document.createElement("input"));
        field.id = "selection-test-field"; field.focus();
    })()`);
    await waitForMenu(() => !item("flip_selection_x").enabled);
    item("flip_selection_x").click();
    win.send("big5_command", {type: "transformPreview", direction: "x"});
    await key("x");
    assert.equal(await js("document.getElementById('selection-test-field').value"), "x");
    assert.deepEqual((await status()).preview, floatingBeforeFocus);
    await ui("document.getElementById('selection-test-field').remove(); ui.focusArtwork();");
    await waitForMenu(() => item("flip_selection_x").enabled);
    await key("x");
    assert.deepEqual((await status()).preview.bytes, [[66], [32], [41]]);
    await key("x", true);
    assert.deepEqual((await status()).preview.bytes, [[66], [32], [41]], "Auto-repeat must not flip again");
    await key("=");
    assert.deepEqual((await status()).preview.position, {x: 38, y: 0});
    await key("ArrowDown");
    for (const [shortcut, id, mode] of [["t", "selection_transparent", "transparent"], ["u", "selection_underneath", "underneath"]]) {
        await key(shortcut);
        await waitForMenu(() => item(id).checked);
        assert.equal((await status()).preview.mode, mode);
        await key(shortcut, true);
        assert.equal((await status()).preview.mode, mode, "Holding the shortcut must not change placement mode");
        await key(shortcut);
        assert.equal((await status()).preview.mode, "over", `A second ${shortcut} press returns to Over`);
        await waitForMenu(() => item("selection_over").checked && !item(id).checked);
        item(id).click();
        await waitForMenu(() => item(id).checked);
        item(id).click();
        await waitForMenu(() => item("selection_over").checked && !item(id).checked);
        assert.equal((await status()).preview.mode, "over", "Clicking the active Selection item returns to Over");
    }
    await key("t");
    await key("u");
    assert.equal((await status()).preview.mode, "underneath", "Switch directly between non-default modes");
    await command({type: "setPreviewPlacementMode", mode: "underneath"});
    assert.equal((await status()).preview.mode, "underneath", "Explicit mode setting must not toggle");
    await key("o");
    assert.equal((await status()).preview.mode, "over", "O switches from Underneath to Over");
    await key("o", true);
    assert.equal((await status()).preview.mode, "over", "Holding O must not change placement mode");
    await key("o");
    assert.equal((await status()).preview.mode, "underneath", "Pressing O while Over is active switches to Underneath");
    await waitForMenu(() => item("selection_underneath").checked);
    item("selection_over").click();
    await waitForMenu(() => item("selection_over").checked && !item("selection_underneath").checked);
    assert.equal((await status()).preview.mode, "over", "The Over menu item selects Over directly");
    item("selection_over").click();
    await waitForMenu(() => item("selection_underneath").checked && !item("selection_over").checked);
    assert.equal((await status()).preview.mode, "underneath", "Clicking the active Over item switches to Underneath");
    await key("t");
    await key("o");
    assert.equal((await status()).preview.mode, "over", "O switches from Transparent to Over");
    console.log("P6.22 placement shortcut and Selection menu checks passed");
    item("selection_transparent").click();
    await waitForMenu(() => item("selection_transparent").checked);
    assert.equal((await status()).preview.mode, "transparent");
    assert.deepEqual(await codes(0, 0), [40, 32, 66], "The source is committed only on placement");
    assert.deepEqual(await js(`(() => { const ctx = document.querySelector('#big5-floating-preview canvas').getContext('2d');
        return [0, 10, 20].map(x => ctx.getImageData(x, 0, 1, 1).data[3]); })()`), [255, 0, 255]);
    await key("s");
    assert.deepEqual(await codes(38, 1), [66, 67, 41]);
    assert.deepEqual(await codes(0, 0), [32, 32, 32]);
    assert.equal((await status()).preview.kind, "copy");
    await key("ArrowDown");
    await key("s");
    assert.deepEqual(await codes(38, 2), [66, 68, 41]);
    await key("Escape");
    assert.equal((await status()).preview, null);
    await command({type: "undo"});
    assert.notDeepEqual(await codes(38, 2), [66, 68, 41]);
    await command({type: "redo"});
    assert.deepEqual(await codes(38, 2), [66, 68, 41]);

    await command({type: "selectRectangle", anchor: {x: 38, y: 1}, focus: {x: 40, y: 1}});
    await command({type: "beginCopyBlock"});
    const floating = await status();
    assert.equal(item("rotate_selection"), null);
    await key("r");
    assert.deepEqual(await status(), floating, "R must not change a floating selection");
    assert.equal(await ui(`return (await ui.command({type: "transformPreview", direction: "r"})).error?.code;`), "INVALID_COMMAND");
    await key("Escape");

    await command({type: "selectRectangle", anchor: {x: 10, y: 4}, focus: {x: 11, y: 4}});
    await command({type: "clearSelection"});
    await command({type: "deselect"});
    await command({type: "place", x: 10, y: 4, bytes: [0xa2, 0xa8],
        attrs: [{fg: 15, bg: 2, blink: true}, {fg: 14, bg: 4, blink: false}]});
    await command({type: "selectRectangle", anchor: {x: 10, y: 4}, focus: {x: 11, y: 4}});
    await command({type: "beginCopyBlock"});
    await key("x");
    const mirrored = (await status()).preview;
    assert.deepEqual(mirrored.bytes, [[0xa2, 0xa9], null]);
    const phasePixels = await js(`new Promise((resolve, reject) => {
        const preview = document.getElementById('big5-floating-preview');
        const started = performance.now(), phases = {};
        function read() {
            const displayed = Array.from(preview.children).filter(canvas => getComputedStyle(canvas).display !== 'none');
            if (displayed.length !== 1) return reject(Error("Expected one displayed floating chunk"));
            const canvas = displayed[0], phase = canvas.dataset.blinkPhase;
            phases[phase] = Array.from(canvas.getContext('2d').getImageData(10, 19, 1, 1).data);
            if (phases.visible && phases.hidden) return resolve(phases);
            if (performance.now() - started > 2000) return reject(Error("No floating Blink phase change"));
            requestAnimationFrame(read);
        }
        read();
    })`);
    assert.deepEqual(phasePixels, {visible: [255, 255, 255, 255], hidden: [0, 128, 0, 255]});
    await key("Escape");

    if (baseFont) {
        assert.equal(await ui("return ui.session.activeResources().renderer.glyphStatus([0x9d, 0x48]).available;"), false);
        await command({type: "deselect"});
        await command({type: "place", x: 4, y: 6, bytes: [0x9d, 0x47],
            attrs: [{fg: 15, bg: 0, blink: false}, {fg: 7, bg: 0, blink: false}]});
        await command({type: "selectRectangle", anchor: {x: 4, y: 6}, focus: {x: 5, y: 7}});
        await command({type: "beginCopyBlock"});
        await key("y");
        assert.deepEqual((await status()).preview.bytes, [[32], [32], [0x9d, 0x47], null]);
        await key("Escape");
    }

    const committed = await status();
    const project = path.join(scratch, "selection.ans");
    await command({type: "saveAs", destination: project});
    await command({type: "open", kind: "ansi", path: project});
    assert.deepEqual((await status()).cells, committed.cells);
    await command({type: "moveCursor", action: {type: "point", x: 0, y: 0}});
    await ui("ui.focusArtwork();");
    await key("r");
    assert.deepEqual((await status()).cells[0].bytes, [114], "Plain r still types outside floating placement");
    win.webContents.debugger.detach();
    console.log(`P5.7 selection transforms, placement and stamp: ${authentic ? "authentic 503.ans" : baseFont ? "base-font configuration" : "shipped profile"}`);
    clearTimeout(timer);
    app.exit(0);
}).catch(error => { console.error(error); clearTimeout(timer); app.exit(1); });
