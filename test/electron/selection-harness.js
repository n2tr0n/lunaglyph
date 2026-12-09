"use strict";
const {app, BrowserWindow, ipcMain, clipboard} = require("electron");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const scratch = fs.mkdtempSync("/tmp/opencode/moeb5-selection-");
app.setPath("userData", scratch);
let completed = false;
function fatal(error) { console.error("FAIL:", error); clearTimeout(watchdog); app.exit(1); }
const watchdog = setTimeout(() => fatal("P2c native harness timeout after 120s; STOP, no retry"), 120000);
process.on("uncaughtException", fatal); process.on("unhandledRejection", fatal);
app.on("will-quit", () => { if (!completed) fatal("Application quit before main-owned completion"); });
app.on("child-process-gone", (event, details) => fatal(JSON.stringify(details)));
app.on("browser-window-created", (event, win) => {
    win.on("unresponsive", () => fatal(`Window ${win.id} unresponsive; STOP, no retry`));
    win.webContents.on("render-process-gone", (event, details) => fatal(JSON.stringify(details)));
    win.webContents.on("did-fail-load", (event, code, description, url, main) => { if (main) fatal(JSON.stringify({code, description, url})); });
    win.webContents.on("console-message", (event, level, message) => {
        console.log(JSON.stringify({window: win.id, level, message}));
        if (level === 3) fatal(`Renderer error: ${message}`);
    });
});
app.whenReady().then(async () => {
    assert.ok(process.env.MOEB5_LOCAL_CONFIG);
    const stages = process.argv.filter(a => ["--interaction", "--authentic", "--mouse-fallback"].includes(a));
    assert.ok(stages.length <= 1);
    console.log(JSON.stringify({scratch, config: process.env.MOEB5_LOCAL_CONFIG, display: process.env.DISPLAY,
        xauthority: process.env.XAUTHORITY, runtime: require("../../app/big5/runtime").runtimeFingerprint(process.versions, process.platform),
        software: app.commandLine.hasSwitch("disable-gpu")}));
    const owned = new Set(), menus = new Map();
    let heldDialog;
    // Keep production main/window creation intact; add only a test-owned preload
    // to app/window's Electron constructor import, before its first require.
    const Module = require("node:module"), load = Module._load;
    Module._load = function (request, parent, ...args) {
        const result = load.call(this, request, parent, ...args);
        if (request !== "electron" || parent?.filename !== path.resolve("app/window.js")) return result;
        return {...result, BrowserWindow: class extends BrowserWindow {
            constructor(options) { super({...options, webPreferences: {...options.webPreferences, preload: path.resolve(__dirname, "selection-fault-preload.js")}}); }
        }};
    };
    let main;
    try { main = require("../../app/moebius"); } finally { Module._load = load; }
    const menu = require("../../app/menu"), makeMenu = menu.document_menu;
    menu.document_menu = function (win, ...args) { const result = makeMenu.call(this, win, ...args); menus.set(win.id, result); return result; };
    ipcMain.handle("p2c-native", async (event, action) => {
        const win = BrowserWindow.fromWebContents(event.sender); assert.ok(owned.has(win));
        if (action.holdDialog) {
            assert.equal(heldDialog, undefined);
            const {dialog} = require('electron'), original = dialog.showSaveDialog;
            let entered, release;
            const started = new Promise(resolve => { entered = resolve; }), gate = new Promise(resolve => { release = resolve; });
            heldDialog = {started, release, original};
            dialog.showSaveDialog = async () => { entered(); await gate; return {canceled: true}; };
            return;
        }
        if (action.waitDialog) { await heldDialog.started; return; }
        if (action.releaseDialog) {
            require('electron').dialog.showSaveDialog = heldDialog.original;
            heldDialog.release(); heldDialog = undefined; return;
        }
        if (action.capture) {
            const image = await event.sender.capturePage(action.capture);
            return {size: image.getSize(), bitmap: Array.from(image.toBitmap())};
        }
        if (action.reducedMotion !== undefined) {
            if (!event.sender.debugger.isAttached()) event.sender.debugger.attach("1.3");
            await event.sender.debugger.sendCommand("Emulation.setEmulatedMedia", {
                features: action.reducedMotion ? [{name: "prefers-reduced-motion", value: "reduce"}] : []});
            return;
        }
        win.focus();
        if (action.menuState) {
            const current = menus.get(win.id);
            return {labels: current.items.map(item => item.label), file: current.items.find(item => item.label.replace('&', '') === 'File')?.submenu.items.map(item => ({id: item.id, enabled: item.enabled})), edit: current.items.find(item => item.label.replace('&', '') === 'Edit')?.submenu.items.map(item => ({id: item.id, enabled: item.enabled, accelerator: item.accelerator || null})), selection: current.items.find(item => item.label.replace('&', '') === 'Selection')?.submenu.items.map(item => ({id: item.id, label: item.label, enabled: item.enabled, accelerator: item.accelerator || null}))};
        }
        if (action.menuClick) menus.get(win.id).getMenuItemById(action.menuClick).click();
        else if (action.command) {
            if (action.cancelOpen) {
                const {dialog} = require("electron"), original = dialog.showMessageBox;
                dialog.showMessageBox = async () => { dialog.showMessageBox = original; return {response: 1}; };
            }
            event.sender.send("big5_command", action.command);
        }
        else if (action.browserPaste) event.sender.paste();
        else if (action.mouse) {
            // Electron 28's MouseInputEvent converter leaves pointer_type unknown.
            // Pinned Chrome 120 CDP sets mouse identity and acknowledges dispatch.
            if (!event.sender.debugger.isAttached()) event.sender.debugger.attach("1.3");
            await event.sender.debugger.sendCommand("Input.dispatchMouseEvent", action.mouse);
        }
        else if (action.touch) {
            if (!event.sender.debugger.isAttached()) event.sender.debugger.attach("1.3");
            await event.sender.debugger.sendCommand("Input.dispatchTouchEvent", action.touch);
        }
        else if (action.shortcutKeys) {
            // Explicitly exercise the real registered main-process handler.
            // This is policy simulation, not a native OS key injection proof:
            // CDP bypasses before-input-event in pinned Electron 28.
            for (const input of action.shortcutKeys) {
                const flags = input.modifiers || [];
                const keyboard = {type: input.type, key: input.keyCode.toLowerCase(), control: flags.includes('control'),
                    meta: flags.includes('meta'), alt: flags.includes('alt'), shift: flags.includes('shift'),
                    isAutoRepeat: flags.includes('isAutoRepeat'), isComposing: false};
                const routed = {defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }};
                event.sender.emit('before-input-event', routed, keyboard);
                if (!routed.defaultPrevented) {
                    if (!event.sender.debugger.isAttached()) event.sender.debugger.attach('1.3');
                    await event.sender.debugger.sendCommand('Input.dispatchKeyEvent', {type: input.type, key: keyboard.key,
                        code: 'Key' + input.keyCode, windowsVirtualKeyCode: input.keyCode.charCodeAt(0),
                        modifiers: (keyboard.alt ? 1 : 0) | (keyboard.control ? 2 : 0) | (keyboard.meta ? 4 : 0) | (keyboard.shift ? 8 : 0), autoRepeat: keyboard.isAutoRepeat});
                }
            }
        }
        else if (action.keys) {
            if (!event.sender.debugger.isAttached()) event.sender.debugger.attach("1.3");
            for (const input of action.keys) await event.sender.debugger.sendCommand("Input.dispatchKeyEvent", input);
        }
        else for (const input of action.events) event.sender.sendInputEvent(input);
        await event.sender.executeJavaScript("void 0");
    });
    ipcMain.handle("p2c-status-tests", (event, base) => {
        const win = BrowserWindow.fromWebContents(event.sender); assert.ok(owned.has(win));
        const current = menus.get(win.id), item = id => current.getMenuItemById(id).enabled;
        const emit = payload => ipcMain.emit("big5_session_status", {sender: event.sender}, {id: win.id, ...payload});
        emit(base);
        const before = [win.getTitle(), item("copy_selection"), item("paste_block"), item("undo")];
        for (const malformed of [{...base, selectionMode: "bad"}, {...base, hasRectangle: "true"}, {...base, previewValid: 1},
            {...base, selectionMode: "rectangle", hasRectangle: false}, {...base, selectionMode: "unit", hasRectangle: true},
            {...base, selectionMode: "unit", previewValid: true}, {...base, selectionMode: "preview", canUndo: true}, {...base, extra: true}]) {
            emit({...malformed, dirty: !base.dirty});
            assert.deepEqual([win.getTitle(), item("copy_selection"), item("paste_block"), item("undo")], before);
        }
        const foreign = Array.from(owned).find(other => other !== win);
        ipcMain.emit("big5_session_status", {sender: foreign.webContents}, {id: win.id, ...base, dirty: !base.dirty});
        assert.equal(win.getTitle(), before[0]);
        emit({...base, selectionMode: "rectangle", hasRectangle: true, previewValid: false});
        assert.equal(item("copy_selection"), true); assert.equal(item("cut_selection"), true); assert.equal(item("paste_block"), true);
        emit({...base, selectionMode: "preview", previewValid: false, canUndo: false, canRedo: false});
        for (const id of ["copy_selection", "cut_selection", "paste_block", "select_all", "undo", "redo"]) assert.equal(item(id), false, id);
        assert.equal(item("export_png"), true); emit(base);
        return "PASS: exact status capabilities/invalid metadata/foreign window validation";
    });
    const mod = path.resolve(__dirname, "selection-tests.js");
    const call = (win, method, args = {}) => win.webContents.executeJavaScript(`require(${JSON.stringify(mod)})[${JSON.stringify(method)}](${JSON.stringify(args)})`);
    const windows = [];
    for (let i = 0; i < 2; i++) {
        const win = await main.new_document_window({configPath: process.env.MOEB5_LOCAL_CONFIG});
        owned.add(win); windows.push(win);
        await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller"))}).ready.then(ui=>ui.idle())`);
    }
    menu.document_menu = makeMenu;
    const revisions = JSON.stringify(path.resolve(__dirname, "selection-revision-tests.js"));
    const revision = (win, name, args) => win.webContents.executeJavaScript(
        `require(${revisions})[${JSON.stringify(name)}](${JSON.stringify(args)})`);
    const pickerReview = async (fresh, artwork) => {
        const failures = [];
        for (const [win, name, args] of [[fresh, "pickerFreshEscape"], [artwork, "pickerEnterHold", {keypad: false}],
            [artwork, "pickerEnterHold", {keypad: true}], [artwork, "pickerRejectedColors"],
            [artwork, "pickerHeldArtworkKeys"], [artwork, "pickerFileMenu"]]) {
            try { console.log(await revision(win, name, args)); }
            catch (error) { console.error(error.message); failures.push(name); }
        }
        assert.deepEqual(failures, [], "Colour picker review regressions");
    };
    if (process.argv.includes("--picker-review")) {
        await pickerReview(windows[0], windows[1]);
    } else if (process.argv.includes("--selection-menu")) {
        console.log(await windows[0].webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "selection-menu-tests.js"))}).${process.argv.includes('--probe-red') ? 'red' : 'run'}(${JSON.stringify({scratch})})`));
    } else if (process.argv.includes("--mouse-fallback")) {
        await call(windows[0], "mouseFallback");
    } else if (process.argv.includes("--authentic")) {
        const crypto = require("node:crypto"), hash = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
        const original = path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json");
        const expanded = path.resolve(".local-corpus/moebius-experiment/profile-p1a-v1/config.json");
        const acceptancePath = path.resolve(".local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json");
        const manifest = JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json"));
        function registry(name, root, other) {
            const config = JSON.parse(fs.readFileSync(root));
            for (const key of ["profilePath", "fontPath"]) config[key] = path.resolve(path.dirname(root), config[key]);
            config.resourceConfigPaths = [other]; const file = path.join(scratch, name);
            fs.writeFileSync(file, JSON.stringify(config), {flag: "wx"}); return file;
        }
        const originals = registry("original.json", original, expanded), expandedConfig = registry("expanded.json", expanded, original);
        const counts = await windows[0].webContents.executeJavaScript(`(async()=>{const bundle=await require(${JSON.stringify(path.resolve("app/big5/resource-bundle.js"))}).loadResourceBundle(${JSON.stringify(expanded)});const report=await require(${JSON.stringify(path.resolve("test/electron/pre-blink-corpus-check.js"))}).verify({...bundle,acceptancePath:${JSON.stringify(acceptancePath)}});return {outcomes:report.fixtures.length,renders:report.fixtures.filter(f=>f.visualStatus==="reviewed-exact-match").length,exclusions:report.fixtures.filter(f=>f.status==="blocked").length,blinkAdditions:report.fixtures.filter(f=>f.visualStatus==="new-blink-supported-not-frozen").length,wideAdditions:report.fixtures.filter(f=>f.visualStatus==="new-wide-supported-not-frozen").length}})()`);
        assert.deepEqual(counts, {outcomes: 31, renders: 28, exclusions: 1, blinkAdditions: 1, wideAdditions: 1});
        console.log("PASS: P2c 31 immutable corpus identities/resources; 28 frozen exact renders, one exclusion and two newly supported files");
        const authenticModule = path.resolve(__dirname, "selection-authentic-tests.js");
        const run = (win, method, args) => win.webContents.executeJavaScript(`require(${JSON.stringify(authenticModule)})[${JSON.stringify(method)}](${JSON.stringify(args)})`);
        const idle = win => win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller"))}).ready.then(ui=>ui.idle())`);
        const close = async win => {
            assert.equal(await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller"))}).ready.then(ui=>ui.session.snapshot().dirty)`), false);
            console.log("STAGE: P2c genuine clean Close", win.id);
            const closed = new Promise(resolve => win.once("closed", resolve)); win.close(); await closed;
            owned.delete(win); console.log("PASS: P2c genuine closed event", win.id);
        };
        for (const id of ["B5-0021", "B5-0012", "B5-0030"]) {
            const useExpanded = id === "B5-0030", root = useExpanded ? expanded : original;
            process.env.MOEB5_LOCAL_CONFIG = useExpanded ? expandedConfig : originals;
            const record = manifest.files.find(r => r.sample_id === id), rawPath = path.resolve(".local-corpus/intake", record.relative_path);
            const sourceHash = hash(fs.readFileSync(rawPath)); assert.equal(sourceHash, record.sha256_before);
            console.log("STAGE: P2c authentic Open", id, sourceHash);
            const win = await main.open_file(rawPath); owned.add(win); await idle(win);
            const file = path.join(scratch, id + "-p2c.mb5"), expectedProfile = JSON.parse(fs.readFileSync(root)).profileHash;
            const result = await run(win, "authentic", {id, rawPath, file, expectedProfile, red: process.argv.includes("--red")});
            await close(win); process.env.MOEB5_LOCAL_CONFIG = originals;
            const reopened = await main.open_file(file); owned.add(reopened); await idle(reopened);
            await run(reopened, "reopen", {id, file, expected: result.state, scratch}); await close(reopened);
            assert.equal(hash(fs.readFileSync(rawPath)), sourceHash);
            console.log(`PASS: ${id} authentic P2c selection/clipboard/save/Close/reopen/PNG`);
        }
        console.log("PASS: P2c authentic workflows");
    } else if (process.argv.includes("--preview-finalfix-only")) {
        console.log(await windows[0].webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "selection-clipped-preview-tests.js"))}).run(${JSON.stringify({scratch})})`));
    } else if (process.argv.includes("--finalfix-only")) {
        console.log(await windows[0].webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "selection-finalfix-tests.js"))}).run(${JSON.stringify({scratch})})`));
    } else if (process.argv.includes("--red")) {
        const result = await call(windows[0], "red");
        console.log(JSON.stringify(result)); assert.deepEqual(result.failures, [], "Initial production behavioral RED");
    } else {
        console.log(await call(windows[0], "mouseFallback"));
        if (process.argv.includes("--interaction")) {
            console.log(await windows[0].webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "selection-clipped-preview-tests.js"))}).run(${JSON.stringify({scratch})})`));
            await windows[0].webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "selection-revision-tests.js"))}).authenticDrag(${JSON.stringify({scratch})})`);
            console.log(await windows[0].webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "selection-revision-tests.js"))}).heldPointer()`));
        }
        console.log(await windows[0].webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "selection-finalfix-tests.js"))}).run(${JSON.stringify({scratch})})`));
        console.log(await call(windows[0], "clickFailure", {scratch}));
        console.log(await call(windows[0], "interaction", {scratch}));
        const source = await call(windows[0], "copySource");
        assert.ok(clipboard.readHTML().includes("data-moeb5-clipboard")); assert.equal(clipboard.readText(), source.text);
        console.log(await call(windows[1], "crossWindow", source));
        console.log(await call(windows[0], "cutSource", source));
        if (process.argv.includes("--interaction")) {
            console.log(await revision(windows[0], "placements", {scratch}));
            console.log(await revision(windows[0], "attributePicker", {scratch}));
            const fresh = await main.new_document_window({configPath: process.env.MOEB5_LOCAL_CONFIG});
            owned.add(fresh); windows.push(fresh);
            await pickerReview(fresh, windows[0]);
        }
        console.log("PASS: P2c interaction/native cross-window transport");
    }
    completed = true; clearTimeout(watchdog);
    for (const win of windows) win.destroy(); app.exit(0);
}).catch(fatal);
