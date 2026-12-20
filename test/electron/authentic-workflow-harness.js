const {app, BrowserWindow, dialog} = require("electron");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const scratch = fs.mkdtempSync("/tmp/opencode/moeb5-authentic-p1b-");
app.setPath("userData", scratch);
let completed = false;
app.on("will-quit", () => {
    if (!completed) { console.error("FAIL: application quit before all authentic workflow assertions completed"); app.exit(1); }
});
const timeout = setTimeout(() => { console.error("Authentic P1b workflow timeout"); app.exit(1); }, 120000);
const modulePath = path.resolve(__dirname, "workflow-tests.js");
const controller = `require(${JSON.stringify(path.resolve(__dirname, "../../app/big5/controller"))})`;
const call = (win, method, args) => win.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).${method}(${JSON.stringify(args)})`);
const idle = win => win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.idle())`);
const snapshot = win => win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.snapshot())`);
const hash = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
function registryConfig(name, root, auxiliary) {
    const config = JSON.parse(fs.readFileSync(root));
    for (const key of ["profilePath", "fontPath"]) config[key] = path.resolve(path.dirname(root), config[key]);
    config.resourceConfigPaths = [auxiliary];
    const file = path.join(scratch, name); fs.writeFileSync(file, JSON.stringify(config), {flag: "wx"}); return file;
}
async function close(win) { const ended = new Promise(resolve => win.once("closed", resolve)); win.close(); await ended; }
app.whenReady().then(async () => {
    const original = path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json");
    const expanded = path.resolve(".local-corpus/moebius-experiment/profile-p1a-v1/config.json");
    const originalDefault = registryConfig("original-default.json", original, expanded);
    const expandedDefault = registryConfig("expanded-default.json", expanded, original);
    console.log(JSON.stringify({scratch, originalDefault, expandedDefault, original, expanded}));
    const originals = [original, expanded].map(file => [file, fs.readFileSync(file)]);
    const manifest = JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json"));
    const acceptancePath = path.resolve(".local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json");
    const acceptanceBytes = fs.readFileSync(acceptancePath), accepted = JSON.parse(acceptanceBytes);
    const rawFiles = new Map();
    function raw(id) {
        const record = manifest.files.find(r => r.sample_id === id); assert.ok(record);
        const file = path.resolve(".local-corpus/intake", record.relative_path), bytes = fs.readFileSync(file);
        assert.equal(hash(bytes), record.sha256_before); rawFiles.set(file, bytes); return file;
    }
    const main = require("../../app/moebius");
    // Production quits when the final Linux window closes. Keep an ordinary
    // blank document alive so logical close/reopen and Help can all complete.
    process.env.MOEB5_LOCAL_CONFIG = originalDefault;
    const keeper = await main.new_document_window(); await idle(keeper);
    if (!process.argv.includes("--resize-only")) {
        const large = require("./large-canvas-tests");
        const denseFile = path.join(scratch, "dense-300x1000.mb5"), savedFile = path.join(scratch, "large-edited.mb5");
        const seed = await main.open_file(raw("B5-0021")); assert.ok(seed); await idle(seed);
        const sourceHash = await large.prepare(seed, denseFile);
        assert.equal(await seed.webContents.executeJavaScript(`${controller}.ready.then(async ui=>(await ui.command({type:"undo"})).ok)`), true);
        await close(seed);
        const dense = await main.open_file(denseFile); assert.ok(dense); await idle(dense);
        const after = await large.run(dense, savedFile);
        await close(dense);
        const reopened = await main.open_file(savedFile); assert.ok(reopened); await idle(reopened);
        await large.verifyReopened(reopened, after, sourceHash);
        await large.verifyMaximumHalfBlockShape(reopened);
        await close(reopened);
        console.log("PASS: 300×1000 dense Blink, viewport and floating preview, oversized Cut, Undo/Redo, full PNG, editable reopen and Half Block shapes");
        if (process.argv.includes("--large-canvas-only")) {
            await close(keeper);
            clearTimeout(timeout);
            completed = true;
            app.exit(0);
            return;
        }
    }
    const resizeWin = await main.open_file(raw("B5-0021")); assert.ok(resizeWin); await idle(resizeWin);
    const resizeFile = path.join(scratch, "resized-503.mb5");
    const resizeState = await require("./canvas-resize-tests").run(resizeWin, {idle, file: resizeFile});
    await close(resizeWin);
    const resizedReopen = await main.open_file(resizeFile); assert.ok(resizedReopen); await idle(resizedReopen);
    assert.deepEqual((await snapshot(resizedReopen)).state, resizeState);
    await close(resizedReopen);
    console.log("PASS: B5-0021 canvas resize shortcut, cancel, split trimming, exact Undo/Redo, PNG pixels and editable reopen");
    if (process.argv.includes("--resize-only")) {
        await close(keeper);
        clearTimeout(timeout);
        completed = true;
        app.exit(0);
        return;
    }
    await require("./drawing-shortcut-tests").run(keeper, {
        idle, evalInEditor: source => keeper.webContents.executeJavaScript(source),
        showNotification: () => keeper.webContents.executeJavaScript(`${controller}.ready.then(ui => {
            ui.notify({message: "Focus target for drawing shortcut verification", severity: "warning"});
        })`),
        snapshot: win => win.webContents.executeJavaScript(`${controller}.ready.then(ui => {
            const {state, typingColors, selectionMode, canUndo, line} = ui.session.snapshot();
            return {state, typingColors, selectionMode, canUndo, lineActive: !!line};
        })`)
    });
    const projects = new Map();
    for (const id of ["B5-0021", "B5-0012", "B5-0030", "B5-0018"]) {
        process.env.MOEB5_LOCAL_CONFIG = id === "B5-0021" || id === "B5-0012" ? originalDefault : expandedDefault;
        const rawPath = raw(id);
        console.log(`STAGE: ${id} ordinary Open`);
        const win = await main.open_file(rawPath); assert.ok(win); await idle(win);
        if (id === "B5-0030" || id === "B5-0018") {
            await call(win, "inspectAuthentic", {expected: accepted.fixtures.find(f => f.id === id), rawPath, tall: id === "B5-0018"});
        }
        const file = path.join(scratch, id + ".mb5"), state = await call(win, "editAndSave", {file});
        projects.set(id, {file, state});
        console.log(`STAGE: ${id} logical close`); await close(win);
        process.env.MOEB5_LOCAL_CONFIG = originalDefault;
        const reopened = await main.open_file(file); assert.ok(reopened); await idle(reopened);
        await call(reopened, "exactReopen", {file, expected: state, profileHash: state.profileHash});
        await close(reopened);
        console.log(`PASS: ${id} normal Open/edit/split/undo/redo/save/close/reopen/exact resources/continued edit/artwork-only PNG`);
    }
    process.env.MOEB5_LOCAL_CONFIG = originalDefault;
    const old = projects.get("B5-0021"), expandedProject = projects.get("B5-0030");
    let win = await main.open_file(old.file); await idle(win);
    const previousOpen = dialog.showOpenDialogSync;
    async function currentOpen(file) {
        dialog.showOpenDialogSync = () => [file];
        await main.open(win, true); await idle(win);
    }
    try {
        const identities = [];
        for (const project of [old, expandedProject, old]) {
            const afterNotificationId = await win.webContents.executeJavaScript("Math.max(0, ...[...document.querySelectorAll('#big5-notification-list > div')].map(node => Number(node.dataset.notificationId)))");
            await currentOpen(project.file);
            identities.push(await call(win, "exactReopen", {file: project.file, expected: project.state, profileHash: project.state.profileHash, afterNotificationId}));
        }
        assert.notEqual(identities[0].profileHash, identities[1].profileHash); assert.deepEqual(identities[0], identities[2]);
        // Accepted profiles intentionally share their ten picker entries. Exact
        // fingerprint/rendering checks, not fabricated picker variants, distinguish them.
        await currentOpen(raw("B5-0021"));
        assert.equal((await snapshot(win)).state.profileHash, old.state.profileHash, "ANSI default stays original after expanded project activation");
        await close(win);
        // Accepted exclusion codes belong to the expanded working profile, not
        // to the deliberately smaller original mapping.
        process.env.MOEB5_LOCAL_CONFIG = expandedDefault;
        win = await main.open_file(raw("B5-0030")); await idle(win);
        const beforeDirty = await snapshot(win);
        await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'colors',x:0,y:0,target:'whole',fg:9,bg:4})).then(r=>{if(!r.ok)throw Error(r.error.message)})`);
        const before = await snapshot(win); assert.equal(before.canUndo, true);
        await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>{window.__p1bResources=ui.session.activeResources();window.__p1bArtwork=document.querySelector('#ice_color_container canvas');return true})`);
        {
            const id = "B5-0005";
            const requested = raw(id); await currentOpen(requested);
            assert.deepEqual(await snapshot(win), before, `${id} excluded normal Open preserves work, history, selection and paths`);
            assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.activeResources()===window.__p1bResources && document.querySelector('#ice_color_container canvas')===window.__p1bArtwork)`), true,
                "Excluded candidate cannot replace active resources or artwork");
            assert.deepEqual((await snapshot(win)).state.source, before.state.source, 'failed import preserves source metadata');
            const error = await win.webContents.executeJavaScript("document.getElementById('big5-error').textContent");
            const expected = accepted.fixtures.find(f => f.id === id).diagnostics[0];
            assert.ok(error.includes(expected.code), `${id}: ${error}`);
            assert.ok(error.includes(requested), `Rejected Open must identify requested path: ${error}`);
            if (expected.offset !== null) assert.ok(error.includes(String(expected.offset)));
            console.log(`PASS: ${id} explicit exclusion ${expected.code}, no candidate activation/history loss`);
        }
        await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'undo'})).then(r=>r.ok)`);
        assert.deepEqual((await snapshot(win)).state, beforeDirty.state, "Undo after all failed imports restores the actual preceding history state");
        console.log("STAGE: exclusions undo complete, logical close", (await snapshot(win)).dirty);
        await close(win);
        // Historical SGR5 exclusion is not today's expanded-profile outcome.
        // Keep the reviewed manifest unchanged; inspect supported blink separately.
        const blinkRaw = raw("B5-0022");
        win = await main.open_file(blinkRaw); await idle(win);
        const blink = await snapshot(win), blinkBytes = fs.readFileSync(blinkRaw);
        assert.equal(blink.blockedReasons.length, 0);
        assert.ok(blink.state.cells.some(cell => cell.blink === true), "B5-0022 retains imported SGR5 blink");
        assert.equal(blink.state.source.bytesBase64, blinkBytes.toString("base64"));
        assert.equal(blink.state.source.sha256, hash(blinkBytes));
        assert.equal(blink.state.profileHash, expandedProject.state.profileHash);
        await close(win);
        console.log("PASS: B5-0022 expanded-profile normal Open supports blink with exact source retained; historical reviewed exclusion unchanged");
        const wideRaw = raw("B5-0027");
        win = await main.open_file(wideRaw); await idle(win);
        const wide = await snapshot(win);
        assert.deepEqual([wide.state.columns, wide.state.rows], [90, 23]);
        assert.equal(wide.state.source.sha256, hash(fs.readFileSync(wideRaw)));
        await close(win);
        console.log("PASS: B5-0027 normal Open preserves the original 90-column physical row");
    } finally { dialog.showOpenDialogSync = previousOpen; }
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
    const notices = await help.webContents.executeJavaScript("document.querySelector('main')?.innerText ?? ''");
    assert.match(notices, /LunaGlyph \(© 2026 Paul Lopez\) — licensed under Apache 2\.0/);
    assert.match(notices, /Andy Herbert/, "Acknowledgements credits upstream Moebius");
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
    async function openShortcuts() {
        const created = new Promise(resolve => app.once("browser-window-created", (_event, child) => {
            child.webContents.once("did-finish-load", () => resolve(child));
        }));
        shortcutsItem.click();
        shortcutsItem.click();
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
    const page = () => readHelp("document.getElementById('shortcut-page').textContent");
    const helpKey = keyCode => {
        shortcuts.webContents.sendInputEvent({type: "keyDown", keyCode});
        shortcuts.webContents.sendInputEvent({type: "keyUp", keyCode});
    };
    const waitForHelp = expression => require("./setup-tests").wait(shortcuts, expression);
    assert.equal(shortcuts.isResizable(), false, "The art window stays at its native size");
    assert.equal(shortcuts.getParentWindow(), null, "The reference is independent of the editor");
    assert.deepEqual(shortcuts.getContentSize(), [800, 560]);
    await waitForHelp("document.querySelector('#shortcut-art canvas')?.width === 800");
    const editorZoom = keeper.webContents.getZoomFactor();
    try {
        keeper.webContents.setZoomFactor(1.5);
        assert.equal(shortcuts.webContents.getZoomFactor(), 1, "Zooming the editor leaves the cheatsheet at 1:1");
    } finally {
        keeper.webContents.setZoomFactor(editorZoom);
    }
    assert.deepEqual(await readHelp(`(() => {
        const canvas = document.querySelector("#shortcut-art canvas");
        const bounds = canvas.getBoundingClientRect();
        return [canvas.width, canvas.height, bounds.x, bounds.y, bounds.width, bounds.height, document.documentElement.scrollHeight];
    })()`), [800, 560, 0, 0, 800, 560, 560]);
    const initialPixels = await readHelp("document.querySelector('#shortcut-art canvas').toDataURL()");
    assert.match(await page(), /^1 \/ 4/);
    assert.equal(await readHelp("document.getElementById('shortcut-prev').disabled"), true);
    helpKey("Right");
    await waitForHelp("document.getElementById('shortcut-page').textContent.startsWith('2 / 4')");
    assert.notEqual(await readHelp("document.querySelector('#shortcut-art canvas').toDataURL()"), initialPixels);
    for (const expected of [3, 4]) {
        shortcuts.webContents.sendInputEvent({type: "mouseDown", button: "left", clickCount: 1, x: 714, y: 530});
        shortcuts.webContents.sendInputEvent({type: "mouseUp", button: "left", clickCount: 1, x: 714, y: 530});
        await waitForHelp(`document.getElementById('shortcut-page').textContent.startsWith('${expected} / 4')`);
    }
    assert.equal(await readHelp("document.getElementById('shortcut-next').disabled"), true);
    assert.equal(await readHelp("document.activeElement.id"), "shortcut-prev");
    helpKey("Left");
    await waitForHelp("document.getElementById('shortcut-page').textContent.startsWith('3 / 4')");
    assert.equal(await readHelp("document.getElementById('shortcut-text').hidden"), true);
    const shortcutRows = await shortcuts.webContents.executeJavaScript(`
        Array.from(document.querySelectorAll("dl > div:not([hidden])"), row => ({
            keys: row.querySelector("dt").textContent.trim(),
            action: row.querySelector("dd").textContent.trim()
        }))
    `);
    const headings = await readHelp(`Array.from(document.querySelectorAll("#shortcut-text h1, #shortcut-text h2"), heading => heading.textContent)`);
    const text = [...headings, ...shortcutRows.map(row => row.keys)].join("\n");
    const mac = process.platform === "darwin";
    for (const [keys, action] of [
        [mac ? "Ctrl+Option+O" : "Ctrl+Alt+O", /open in current window/i],
        [mac ? "Cmd+Shift+O" : "Ctrl+Shift+O", /open reference image/i],
        ["Ctrl+wheel", /zoom.*viewport/i],
        ["Middle-click", /reset zoom to 100%/i],
        [mac ? "Option+wheel" : "Alt+wheel", /reference image opacity/i],
        [mac ? "Option+[ / Option+]" : "Alt+[ / Alt+]", /reference image opacity/i],
        ["Ctrl+Tab", /show or hide the reference image/i],
        ["Home / End", /start or end of the row/i],
        ["Shift+Arrow keys / Shift+Home / Shift+End", /selection/i],
        ["Shift+click", /selection/i],
        ["Backspace / Delete", /before or at the cursor/i],
        ["Ctrl+click", /background colour/i],
        ["Shift+F10 / Menu", /toggle a favourite/i],
        ["Escape / Enter", /close the colour picker.*keeping/i],
        ["Tab / Shift+Tab", /move.*focus/i]
    ]) assert.ok(shortcutRows.some(row => row.keys === keys && action.test(row.action)), `Help lists ${keys} for ${action}`);
    for (const heading of ["Keyboard Shortcuts", "Files", "Editing", "Selection & placement", "Character bank", "View"])
        assert.ok(text.includes(heading), `Help shows ${heading}`);
    assert.match(text, process.platform === "darwin" ? /Cmd\+Shift\+Z/ : /Ctrl\+Y/);
    assert.match(text, process.platform === "darwin" ? /Cmd\+Shift\+E/ : /Ctrl\+Shift\+E/);
    assert.match(text, process.platform === "darwin" ? /Cmd\+,/ : /Ctrl\+,/);
    if (process.platform === "darwin") assert.doesNotMatch(text, /Ctrl\+Y|Ctrl\+Shift\+Z/);
    else {
        assert.match(text, /Ctrl\+Shift\+Z/);
        assert.doesNotMatch(text, /Cmd\+Shift\+Z/);
    }
    assert.match(text, process.platform === "darwin" ? /Cmd\+Page Up/ : /Ctrl\+Page Up/);
    assert.ok(text.includes("Page Down"));
    assert.doesNotMatch(text, /Ctrl\/Cmd/);
    assert.match(text, /F1[–-]F12/);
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
    const reopenedShortcuts = await openShortcuts();
    assert.notEqual(reopenedShortcuts.id, shortcuts.id);
    await escapeShortcuts(reopenedShortcuts);
    console.log("PASS: Keyboard Shortcuts content, singleton focus, Escape isolation and reopen");
    const bundledConfig = path.resolve("app/big5/data/private-slots-default-config.json");
    const artEditor = await main.new_document_window({configPath: bundledConfig});
    await idle(artEditor);
    const runtime = (await snapshot(artEditor)).state.rendering.runtimeFingerprint;
    try {
        for (const name of ["drawing", "editing", "workspace", "dialogs"]) {
            const file = path.resolve(`assets/shortcuts/${name}.mb5`);
            const expected = require("../../app/big5/project").decodeProject(fs.readFileSync(file)).state;
            // Read-only Help works across runtimes; ordinary project editing intentionally requires the saved one.
            if (expected.rendering.runtimeFingerprint !== runtime) continue;
            dialog.showOpenDialogSync = () => [file];
            await main.open(artEditor, true);
            await idle(artEditor);
            const opened = await snapshot(artEditor);
            assert.equal(opened.projectPath, file);
            assert.deepEqual(opened.blockedReasons, []);
            assert.deepEqual(opened.state, expected);
            const edited = await artEditor.webContents.executeJavaScript(`${controller}.ready.then(async ui => {
                const ctx = ui.session.snapshot();
                const moved = await ui.command({type: "moveCursor", action: {type: "point", x: 4, y: 1}});
                if (!moved.ok) throw new Error(moved.error.message);
                const result = await ui.command({type: "commitText", text: "!", documentEpoch: ctx.documentEpoch});
                if (!result.ok || !ui.session.snapshot().dirty) throw new Error(result.error?.message || "Expected an artwork edit");
                const save = await ui.command({type: "saveAs", destination: ${JSON.stringify(path.join(scratch, `${name}-edited.mb5`))}});
                if (!save.ok) throw new Error(save.error.message);
                return ui.session.snapshot().state;
            })`);
            dialog.showOpenDialogSync = () => [path.join(scratch, `${name}-edited.mb5`)];
            await main.open(artEditor, true);
            await idle(artEditor);
            assert.deepEqual((await snapshot(artEditor)).state, edited);
            console.log(`PASS: editable shortcut page ${name} opens, edits, saves and reopens`);
        }
    } finally {
        dialog.showOpenDialogSync = previousOpen;
        await close(artEditor);
    }
    for (const [file, bytes] of [...originals, ...rawFiles]) assert.deepEqual(fs.readFileSync(file), bytes);
    assert.deepEqual(fs.readFileSync(acceptancePath), acceptanceBytes);
    completed = true;
    clearTimeout(timeout); console.log("PASS: authentic P1b automation (user interaction acceptance pending)");
    for (const other of BrowserWindow.getAllWindows()) other.destroy();
    app.quit();
}).catch(error => { console.error(error); clearTimeout(timeout); app.exit(1); });
