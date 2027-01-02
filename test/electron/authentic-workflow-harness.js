const {app, BrowserWindow, dialog} = require("electron");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {tmpdir} = require("node:os");
const crypto = require("node:crypto");
const UPNG = require("upng-js");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const scratch = fs.mkdtempSync(path.join(tmpdir(), "lunaglyph-authentic-ansi-"));
app.setPath("userData", scratch);
let completed = false;
app.on("will-quit", () => {
    if (!completed) { console.error("FAIL: application quit before all authentic workflow assertions completed"); app.exit(1); }
});
const timeout = setTimeout(() => { console.error("Authentic P1b workflow timeout"); app.exit(1); }, 120000);
const controller = `require(${JSON.stringify(path.resolve(__dirname, "../../app/big5/controller"))})`;
const idle = win => win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.idle())`);
const snapshot = win => win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.snapshot())`);
const hash = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
async function close(win, {discard = false} = {}) {
    const ended = new Promise(resolve => win.once("closed", resolve));
    const original = dialog.showMessageBox;
    if (discard) dialog.showMessageBox = async (...args) =>
        args[0] === win ? {response: 2} : original(...args);
    try { win.close(); await ended; }
    finally { dialog.showMessageBox = original; }
}
function testDrawingShortcuts(main, win) {
    return require("./drawing-shortcut-tests").run(win, {
        idle, evalInEditor: source => win.webContents.executeJavaScript(source),
        async tryOpenCurrent() {
            const openDialog = dialog.showOpenDialogSync;
            let shown = false;
            dialog.showOpenDialogSync = () => { shown = true; };
            try { await main.open(win, true); }
            finally { dialog.showOpenDialogSync = openDialog; }
            return shown;
        },
        showNotification: () => win.webContents.executeJavaScript(`${controller}.ready.then(ui => {
            ui.notify({message: "Focus target for drawing shortcut verification", severity: "warning"});
        })`),
        snapshot: () => win.webContents.executeJavaScript(`${controller}.ready.then(ui => {
            const {state, typingColors, selectionMode, canUndo, line} = ui.session.snapshot();
            return {state, typingColors, selectionMode, canUndo, lineActive: !!line};
        })`)
    });
}
app.whenReady().then(async () => {
    const defaultConfig = path.resolve("app/big5/data/private-slots-default-config.json");
    const authenticSource = path.resolve(".local-corpus/intake/ANS/503.ans");
    const authenticBytes = fs.readFileSync(authenticSource);
    const main = require("../../app/moebius");
    // Production quits when the final Linux window closes. Keep an ordinary
    // blank document alive so logical close/reopen and Help can all complete.
    process.env.MOEB5_LOCAL_CONFIG = defaultConfig;
    const keeper = await main.new_document_window(); await idle(keeper);
    if (process.argv.includes("--shortcuts-only")) {
        await testDrawingShortcuts(main, keeper);
        clearTimeout(timeout);
        completed = true;
        app.exit(0);
        return;
    }
    if (!process.argv.includes("--resize-only")) {
        const large = require("./large-canvas-tests");
        console.log("STAGE: dense ANSI seed open");
        const seed = await main.open_file(authenticSource); assert.ok(seed); await idle(seed);
        console.log("STAGE: dense ANSI seed canvas resize");
        const denseFile = path.join(scratch, "dense-300x1000.ans"), savedFile = path.join(scratch, "large-edited.ans");
        await large.resizeSeed(seed);
        console.log("STAGE: dense ANSI fixture generation");
        const denseHash = await large.prepare(seed, denseFile);
        console.log(`STAGE: dense ANSI fixture generated (${denseHash.bytes} bytes, SHA-256 ${denseHash.sha256})`);
        await close(seed, {discard: true});
        console.log("STAGE: dense ANSI fixture reopen and large-canvas checks");
        const dense = await main.open_file(denseFile); assert.ok(dense); await idle(dense);
        assert.equal((await snapshot(dense)).state.source.sha256, denseHash.sha256);
        const after = await large.run(dense, savedFile);
        await close(dense);
        const reopened = await main.open_file(savedFile); assert.ok(reopened); await idle(reopened);
        const savedHash = hash(fs.readFileSync(savedFile));
        console.log("STAGE: dense ANSI save/reopen and continued edit");
        await large.verifyReopened(reopened, after, savedHash);
        console.log("STAGE: maximum Half Block shape");
        await large.verifyMaximumHalfBlockShape(reopened);
        await close(reopened);
        console.log("PASS: 300×1000 dense ANSI Blink, viewport and floating preview, oversized Cut, Undo/Redo, PNG, save/reopen, continued edit and Half Block shapes");
        if (process.argv.includes("--large-canvas-only")) {
            await close(keeper);
            clearTimeout(timeout);
            completed = true;
            app.exit(0);
            return;
        }
    }
    const resizeWin = await main.open_file(authenticSource); assert.ok(resizeWin); await idle(resizeWin);
    const resizeFile = path.join(scratch, "resized-503.ans");
    const resizeState = await require("./canvas-resize-tests").run(resizeWin, {idle, file: resizeFile});
    await close(resizeWin);
    const resizedReopen = await main.open_file(resizeFile); assert.ok(resizedReopen); await idle(resizedReopen);
    const ansiGrid = require("../ansi-grid.cjs");
    ansiGrid.assertAnsiGrid(resizeState.cells, (await snapshot(resizedReopen)).state.cells);
    assert.deepEqual((await snapshot(resizedReopen)).state.source.diagnostics, []);
    await close(resizedReopen);
    console.log("PASS: 503.ans canvas resize shortcut, cancel, split trimming, Undo/Redo, PNG pixels and ANSI save/reopen grid");
    if (process.argv.includes("--resize-only")) {
        await close(keeper);
        clearTimeout(timeout);
        completed = true;
        app.exit(0);
        return;
    }
    await testDrawingShortcuts(main, keeper);
    const win = await main.open_file(authenticSource); await idle(win);
    const previousOpen = dialog.showOpenDialogSync;
    async function currentOpen(file) {
        dialog.showOpenDialogSync = () => [file];
        await main.open(win, true); await idle(win);
    }
    try {
        const initial = await snapshot(win);
        assert.deepEqual([initial.state.columns, initial.state.rows], [80, 23]);
        assert.equal(initial.state.source.bytesBase64, authenticBytes.toString("base64"));
        assert.equal(initial.state.source.sha256, hash(authenticBytes));
        assert.deepEqual(initial.blockedReasons, []);
        const cellIndex = initial.state.cells.findIndex(cell => cell.bytes?.length === 2);
        assert.ok(cellIndex >= 0, "Authentic ANSI contains a supported Big5 glyph");
        const x = cellIndex % 80, y = Math.floor(cellIndex / 80);
        const edit = (target, fg, bg) => win.webContents.executeJavaScript(`${controller}.ready.then(async ui => {
            const result = await ui.command({type:'colors',x:${x},y:${y},target:${JSON.stringify(target)},fg:${fg},bg:${bg}});
            if (!result.ok) throw new Error(result.error.message);
            return ui.session.snapshot();
        })`);
        const edited = await edit("right", 14, 2);
        assert.deepEqual(edited.state.cells.slice(cellIndex, cellIndex + 2).map(cell => cell.bytes), [[...initial.state.cells[cellIndex].bytes], null]);
        assert.deepEqual(edited.state.cells.slice(cellIndex, cellIndex + 2).map(cell => [cell.fg, cell.bg]), [
            [initial.state.cells[cellIndex].fg, initial.state.cells[cellIndex].bg], [14, 2]
        ]);
        const undone = await win.webContents.executeJavaScript(`${controller}.ready.then(async ui=>{
            const result=await ui.command({type:'undo'}); if(!result.ok)throw Error(result.error.message);
            return ui.session.snapshot().state;
        })`);
        assert.deepEqual(undone, initial.state);
        const redone = await win.webContents.executeJavaScript(`${controller}.ready.then(async ui=>{
            const result=await ui.command({type:'redo'}); if(!result.ok)throw Error(result.error.message);
            return ui.session.snapshot().state;
        })`);
        assert.deepEqual(redone, edited.state);
        const pngBytes = await win.webContents.executeJavaScript(`${controller}.ready.then(async ui=>{
            const result=await ui.command({type:'exportPng'}); if(!result.ok)throw Error(result.error.message); return result.bytes;
        })`);
        const png = UPNG.decode(Uint8Array.from(pngBytes).buffer);
        assert.deepEqual([png.width, png.height], [800, 460]);
        const saved = path.join(scratch, "continued-edit.ans");
        assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(async ui => {
            const result = await ui.command({type:'saveAs', destination:${JSON.stringify(saved)}});
            return result.ok;
        })`), true);
        await currentOpen(saved);
        const reopened = await snapshot(win);
        require("../ansi-grid.cjs").assertAnsiGrid(edited.state.cells, reopened.state.cells);
        assert.equal(reopened.canUndo, false);
        await edit("left", 12, 4);
        assert.equal((await snapshot(win)).dirty, true, "Reopened ANSI artwork remains editable");
        await win.webContents.executeJavaScript(`${controller}.ready.then(async ui=>{const result=await ui.command({type:'undo'});if(!result.ok)throw Error(result.error.message)})`);
        assert.deepEqual((await snapshot(win)).state, reopened.state, "Undo restores the reopened ANSI grid exactly");
        await close(win);
    } finally { dialog.showOpenDialogSync = previousOpen; }
    assert.deepEqual(fs.readFileSync(authenticSource), authenticBytes, "Authentic source ANSI remains untouched");
    // Real supported Help route, not window.static called directly by a test.
    const menu = require("../../app/menu");
    console.log("STAGE: supported Help acknowledgement menu click");
    const created = new Promise(resolve => app.once("browser-window-created", (event, child) => child.webContents.once("did-finish-load", () => resolve(child))));
    const acknowledgementItem = menu.application_menu.getMenuItemById("acknowledgements");
    assert.ok(acknowledgementItem, "Supported Help menu retains its acknowledgement item ID");
    acknowledgementItem.click();
    const help = await created;
    console.log("STAGE: acknowledgement did-finish-load", help.id);
    assert.match(help.webContents.getURL(), /acknowledgements\.html$/);
    assert.equal(await help.webContents.executeJavaScript(
        "document.querySelector('#acknowledgements-cover img')?.naturalWidth"), 640);
    assert.equal(await help.webContents.executeJavaScript("document.querySelector('#third-party-notices').hidden"), true);
    await help.webContents.executeJavaScript("document.getElementById('show-notices').click()");
    const notices = await help.webContents.executeJavaScript("document.querySelector('main')?.innerText ?? ''");
    assert.match(notices, /LunaGlyph \(© 2026 Paul Lopez\) — licensed under Apache 2\.0/);
    assert.match(notices, /Based on Moebius\. © 2022 Andrew Herbert\./,
        "Acknowledgements retains the upstream Moebius copyright notice");
    assert.match(notices, /Google Material Icons/, "Acknowledgements includes the modified icon attribution");
    assert.match(notices, /Arphic Technology/, "Acknowledgements includes the font attribution");
    assert.match(notices, /Firefox 40\.0 Big5 table \(MPL 2\.0\)/, "Acknowledgements includes the mapping notice");
    assert.deepEqual(await help.webContents.executeJavaScript(
        "Array.from(document.querySelectorAll('main li > strong'), item => item.textContent)"
    ), ["AR PL UMing", "DejaVu Sans", "DejaVu Sans Mono", "Noto Serif CJK TC", "LXGW WenKai Mono TC", "Roboto"],
    "Acknowledgements credits each bundled font on its own line");
    assert.equal(await help.webContents.executeJavaScript("document.querySelector('canvas, audio')"), null);
    await require("./setup-tests").wait(help, "require('@electron/remote').getCurrentWindow().isVisible()");
    assert.equal(await help.webContents.executeJavaScript(`
        (() => {
            const notice = document.querySelector('main p:last-child');
            notice.scrollIntoView({block: 'end'});
            const bounds = notice.getBoundingClientRect();
            return bounds.top >= document.querySelector('header').getBoundingClientRect().bottom &&
                bounds.bottom <= window.innerHeight;
        })()
    `), true, "The final notice is readable within the window");
    await help.webContents.executeJavaScript("document.getElementById('back-to-credits').click()");
    assert.equal(await help.webContents.executeJavaScript("document.querySelector('#acknowledgements-cover').hidden"), false);
    const ended = new Promise(resolve => help.once("closed", resolve));
    // The page destroys itself on Escape. Await the owned closed event, not a
    // JavaScript evaluation reply from a renderer that no longer exists.
    help.webContents.sendInputEvent({type: "keyDown", keyCode: "Escape"}); await ended;
    console.log("PASS: supported Help → bundled notices → Escape close");
    const shortcutsItem = menu.application_menu.getMenuItemById("keyboard_shortcuts");
    assert.ok(shortcutsItem, "Help offers Keyboard Shortcuts");
    const beforeHelp = await snapshot(keeper);
    const otherWindowIds = new Set(BrowserWindow.getAllWindows().map(child => child.id));
    const shortcutWindows = () => BrowserWindow.getAllWindows().filter(child => !otherWindowIds.has(child.id));
    async function openShortcuts({repeat = false} = {}) {
        const created = new Promise(resolve => app.once("browser-window-created", (_event, child) => {
            child.webContents.once("did-finish-load", () => resolve(child));
        }));
        shortcutsItem.click();
        if (repeat) shortcutsItem.click();
        const child = await created;
        await require("./setup-tests").wait(child, "require('@electron/remote').getCurrentWindow().isVisible()");
        assert.match(child.webContents.getURL(), /keyboard-shortcuts\.html$/);
        return child;
    }
    async function escapeShortcuts(child) {
        const closed = new Promise(resolve => child.once("closed", resolve));
        child.webContents.sendInputEvent({type: "keyDown", keyCode: "Escape"});
        await closed;
        assert.equal(shortcutWindows().length, 0);
        assert.equal(await keeper.webContents.executeJavaScript("document.querySelector('#big5-attribute-picker')?.open"), false);
        assert.deepEqual(await snapshot(keeper), beforeHelp);
    }
    const shortcuts = await openShortcuts();
    const readHelp = expression => shortcuts.webContents.executeJavaScript(expression);
    assert.equal(shortcuts.getParentWindow(), null, "The reference is independent of the editor");
    const waitForHelp = expression => require("./setup-tests").wait(shortcuts, expression);
    const pageText = "document.getElementById('shortcut-page').textContent";
    const currentImage = "document.querySelector('#shortcut-art img:not([hidden])')";
    const expectPage = (page, name) => waitForHelp(
        `${pageText}.startsWith('${page} / 6') && ${currentImage}?.src.endsWith('/${name}.png')`);
    assert.ok(await readHelp("document.querySelector('#shortcut-art')"),
        "Help contains the illustrated reference");
    await waitForHelp("!document.getElementById('shortcut-art-view').hidden");
    await expectPage(1, "drawing");
    assert.equal(await readHelp("document.getElementById('shortcut-prev').disabled"), true);
    assert.deepEqual(await readHelp(`(() => {
        const artwork = document.querySelector('#shortcut-art img:not([hidden]), #shortcut-art canvas');
        const canvas = document.createElement('canvas');
        canvas.width = 800; canvas.height = 560;
        const context = canvas.getContext('2d');
        context.drawImage(artwork, 0, 0);
        return [76, 133].map(x => [380, 394].map(y => {
            const stroke = context.getImageData(x, y, 1, 5).data;
            return [0, 4, 8, 12, 16].some(offset => stroke[offset] > 100 && stroke[offset + 1] > 100);
        }));
    })()`), [[true, true], [true, true]], "Both brush brackets have visible top and bottom strokes");
    assert.equal(await readHelp("document.querySelector('#shortcut-text, #shortcut-show-text') === null"), true);
    assert.deepEqual(await readHelp(`(() => {
        const image = ${currentImage};
        const bounds = image.getBoundingClientRect();
        return [bounds.width, bounds.height, innerWidth, innerHeight];
    })()`), [800, 560, 800, 560], "The artwork fits the native Help window without a scrollbar");
    const helpKey = keyCode => {
        shortcuts.webContents.sendInputEvent({type: "keyDown", keyCode});
        shortcuts.webContents.sendInputEvent({type: "keyUp", keyCode});
    };
    helpKey("Right");
    await expectPage(2, "editing");
    for (const [page, name] of [[3, "floating"], [4, "workspace"], [5, "dialogs"], [6, "studio"]]) {
        await readHelp("document.getElementById('shortcut-next').click()");
        await expectPage(page, name);
    }
    assert.equal(await readHelp("document.getElementById('shortcut-next').disabled"), true);
    helpKey("Left");
    await expectPage(5, "dialogs");
    await readHelp(`${currentImage}.src = 'missing-shortcut-page.png'`);
    await waitForHelp("!document.getElementById('shortcut-art-error').hidden");
    assert.equal(await readHelp(`${currentImage} === null`), true);
    helpKey("Left");
    await expectPage(4, "workspace");
    assert.equal(await readHelp("document.getElementById('shortcut-art-error').hidden"), true);
    if (!keeper.isFocused()) {
        const focused = new Promise(resolve => keeper.once("focus", resolve));
        keeper.focus();
        await focused;
    }
    const refocused = new Promise(resolve => shortcuts.once("focus", resolve));
    shortcutsItem.click();
    await refocused;
    assert.deepEqual(shortcutWindows().map(child => child.id), [shortcuts.id]);
    await escapeShortcuts(shortcuts);
    const reopenedShortcuts = await openShortcuts({repeat: true});
    assert.notEqual(reopenedShortcuts.id, shortcuts.id);
    await escapeShortcuts(reopenedShortcuts);
    console.log("PASS: Keyboard Shortcuts content, singleton focus, Escape isolation and reopen");
    const bundledConfig = path.resolve("app/big5/data/private-slots-default-config.json");
    const artEditor = await main.new_document_window({configPath: bundledConfig});
    await idle(artEditor);
    await close(artEditor);
    completed = true;
    clearTimeout(timeout); console.log("PASS: ANSI authentic-workflow automation (user interaction acceptance pending)");
    for (const other of BrowserWindow.getAllWindows()) other.destroy();
    app.quit();
}).catch(error => { console.error(error); clearTimeout(timeout); app.exit(1); });
