"use strict";
const {app, BrowserWindow, ipcMain} = require("electron");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const scratch = fs.mkdtempSync("/tmp/opencode/moeb5-editing-");
app.setPath("userData", scratch);
let completed = false;
const stages = process.argv.filter(arg => ["--panel", "--input", "--authentic", "--palette", "--toolbox"].includes(arg));
console.log(JSON.stringify({scratch, userData: app.getPath("userData"), stages, config: process.env.MOEB5_LOCAL_CONFIG,
    display: process.env.DISPLAY, xauthority: process.env.XAUTHORITY,
    runtime: require("../../app/big5/runtime").runtimeFingerprint(process.versions, process.platform),
    software: app.commandLine.hasSwitch("disable-gpu")}));
function fatal(error) { console.error("FAIL:", error); clearTimeout(watchdog); app.exit(1); }
const watchdog = setTimeout(() => fatal("P2b native harness timeout after 120s; STOP, no retry"), 120000);
process.on("uncaughtException", fatal);
process.on("unhandledRejection", fatal);
app.on("will-quit", () => { if (!completed) fatal("Application quit before main-owned completion"); });
app.on("child-process-gone", (event, details) => fatal(JSON.stringify({event: "child-process-gone", details})));
app.on("browser-window-created", (event, win) => {
    console.log("EVENT: browser-window-created", win.id);
    win.on("close", () => console.log("EVENT: close", win.id));
    win.on("closed", () => console.log("EVENT: closed", win.id));
    win.on("unresponsive", () => fatal(`Window ${win.id} unresponsive; STOP, no retry`));
    win.webContents.on("console-message", (event, level, message, line, source) => {
        console.log(JSON.stringify({event: "renderer-console", level, message, line, source}));
        if (level === 3) fatal(`Renderer error: ${message}`);
    });
    win.webContents.on("render-process-gone", (event, details) => fatal(JSON.stringify({event: "render-process-gone", details})));
    win.webContents.on("did-fail-load", (event, code, description, url, isMainFrame) => { if (isMainFrame) fatal(JSON.stringify({code, description, url})); });
    win.webContents.on("did-finish-load", () => console.log("EVENT: did-finish-load", win.id, win.webContents.getURL()));
});
app.whenReady().then(async () => {
    assert.ok(process.env.MOEB5_LOCAL_CONFIG, "Mandatory headless resource configuration");
    assert.ok(stages.length <= 1, "Select one stage or use default combined run");
    const Module = require("node:module"), load = Module._load;
    Module._load = function (request, parent, ...args) {
        const result = load.call(this, request, parent, ...args);
        if (request !== "electron" || parent?.filename !== path.resolve("app/window.js")) return result;
        return {...result, BrowserWindow: class extends BrowserWindow {
            constructor(options) { super({...options, webPreferences: {...options.webPreferences, preload: path.resolve(__dirname, "freehand-fault-preload.js")}}); }
        }};
    };
    let main;
    try { main = require("../../app/moebius"); } finally { Module._load = load; }
    const menu = require("../../app/menu"), documentMenus = new Map(), originalDocumentMenu = menu.document_menu;
    menu.document_menu = function (win, ...args) {
        const realMenu = originalDocumentMenu.call(this, win, ...args); documentMenus.set(win.id, realMenu); return realMenu;
    };
    const owned = new Set();
    ipcMain.handle("p2b-test-native", async (event, action) => {
        const win = BrowserWindow.fromWebContents(event.sender); assert.ok(owned.has(win));
        assert.equal(event.senderFrame, event.sender.mainFrame);
        if (action.text !== undefined) await event.sender.insertText(action.text);
        else for (const input of action.events) {
            if (input.type === "keyDown" && input.modifiers?.includes("isAutoRepeat") && action.repeatInterval)
                await new Promise(resolve => setTimeout(resolve, action.repeatInterval));
            event.sender.sendInputEvent(input);
        }
        await event.sender.executeJavaScript("void 0");
    });
    ipcMain.handle("p2b-test-toggle-insert-menu", (event, click = true) => {
        const win = BrowserWindow.fromWebContents(event.sender); assert.ok(owned.has(win));
        const item = documentMenus.get(win.id)?.getMenuItemById("toggle_insert_mode"); assert.ok(item);
        if (click) { assert.equal(item.enabled, true, "Only enabled native menu items may be clicked"); item.click(); }
        return {enabled: item.enabled, checked: item.checked};
    });
    ipcMain.handle("p2b-test-size", (event, size) => {
        const win = BrowserWindow.fromWebContents(event.sender); assert.ok(owned.has(win)); assert.equal(event.senderFrame, event.sender.mainFrame);
        const [width, height] = win.getSize(); win.setMinimumSize(800, 320); win.setSize(size.width, size.height);
        return {width, height};
    });
    ipcMain.handle("p2b-test-open-menu", async (event, {file, confirmation}) => {
        const win = BrowserWindow.fromWebContents(event.sender); assert.ok(owned.has(win)); assert.equal(event.senderFrame, event.sender.mainFrame);
        const item = documentMenus.get(win.id)?.getMenuItemById("open_in_current_window"); assert.ok(item); assert.equal(item.enabled, true);
        const {dialog} = require("electron"), original = dialog.showOpenDialogSync, message = dialog.showMessageBox;
        dialog.showOpenDialogSync = () => [file];
        if (confirmation) dialog.showMessageBox = async () => {
            dialog.showMessageBox = message;
            const response = {save: 0, cancel: 1, discard: 2}[confirmation];
            assert.notEqual(response, undefined, `Unknown production confirmation choice: ${confirmation}`);
            return {response};
        };
        try { item.click(); } finally { dialog.showOpenDialogSync = original; }
        await event.sender.executeJavaScript("void 0");
    });
    const modulePath = path.resolve(__dirname, "editing-tests.js");
    const call = (win, method, args) => win.webContents.executeJavaScript(`require(${JSON.stringify(method === "toolbox" ? path.resolve(__dirname, "toolbox-tests.js") : method === "palette" ? path.resolve(__dirname, "typing-palette-production-tests.js") : modulePath)})[${JSON.stringify(method)}](${JSON.stringify(args)})`);
    const controller = `require(${JSON.stringify(path.resolve(__dirname, "../../app/big5/controller"))})`;
    const idle = win => win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.idle())`);
    // Keep an ordinary window alive: Linux production quits when its final
    // window closes.
    const packagedConfig = path.resolve("app/big5/data/private-slots-default-config.json");
    assert.equal(path.resolve(process.env.MOEB5_LOCAL_CONFIG), packagedConfig, "Editing tests require the tracked packaged ANSI configuration");
    const keeper = await main.new_document_window({configPath: packagedConfig, backend: "big5"}); await idle(keeper);
    const alternate = JSON.parse(fs.readFileSync(packagedConfig));
    for (const key of ["profilePath", "fontPath"]) alternate[key] = path.resolve(path.dirname(packagedConfig), alternate[key]);
    for (const key of Object.keys(alternate.observedGlyphFonts)) alternate.observedGlyphFonts[key] = path.resolve(path.dirname(packagedConfig), alternate.observedGlyphFonts[key]);
    const alternatePath = path.join(scratch, "same-resources-alternate-config.json");
    fs.writeFileSync(alternatePath, JSON.stringify(alternate), {flag: "wx"});
    const alternateWin = await main.new_document_window({configPath: alternatePath, backend: "big5"});
    assert.ok(alternateWin, "A config file that names the same resources still reaches the production setup gate");
    await idle(alternateWin);
    assert.equal(await alternateWin.webContents.executeJavaScript(
        `${controller}.ready.then(ui => ui.session.snapshot().state.profileHash)`), alternate.profileHash);
    alternateWin.destroy();
    const missingResource = {...alternate, fontPath: path.join(scratch, "missing-font.ttc")};
    const missingPath = path.join(scratch, "missing-font-config.json");
    fs.writeFileSync(missingPath, JSON.stringify(missingResource), {flag: "wx"});
    const missingWin = await main.new_document_window({configPath: missingPath, backend: "big5"});
    assert.ok(missingWin);
    const missingError = await missingWin.webContents.executeJavaScript(`new Promise(resolve => {
        const root = document.documentElement;
        const check = () => {
            const error = document.getElementById("big5-setup-error");
            if (error?.textContent) { observer.disconnect(); resolve(error.textContent); }
        };
        const observer = new MutationObserver(check);
        observer.observe(root, {subtree: true, childList: true, characterData: true});
        check();
    })`);
    assert.match(missingError, /ENOENT.*missing-font\.ttc/);
    missingWin.destroy();
    for (const stage of stages.length ? stages.map(s => s.slice(2)) : ["toolbox", "palette", "panel", "input", "authentic"]) {
        if (stage === "authentic") {
            const original = path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json");
            const expanded = path.resolve(".local-corpus/moebius-experiment/profile-p1a-v1/config.json");
            const acceptancePath = path.resolve(".local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json");
            const hash = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
            function inventory() {
                const result = new Map();
                function walk(file) {
                    const stat = fs.statSync(file);
                    if (stat.isDirectory()) for (const name of fs.readdirSync(file).sort()) walk(path.join(file, name));
                    else if (stat.isFile()) result.set(file, hash(fs.readFileSync(file)));
                }
                walk(path.resolve(".local-corpus"));
                for (const configPath of [original, expanded, packagedConfig]) {
                    const config = JSON.parse(fs.readFileSync(configPath));
                    for (const key of ["profilePath", "fontPath"]) {
                        const resource = path.resolve(path.dirname(configPath), config[key]);
                        walk(resource);
                        if (key === "fontPath") assert.equal(result.get(resource), config.fontHash, "Immutable configured font hash");
                    }
                    for (const resourcePath of Object.values(config.observedGlyphFonts || {})) walk(path.resolve(path.dirname(configPath), resourcePath));
                }
                return result;
            }
            const preserved = inventory();
            console.log("STAGE: mandatory accepted corpus/resource verification");
            const verified = await keeper.webContents.executeJavaScript(`(async()=>{const bundle=await require(${JSON.stringify(path.resolve("app/big5/resource-bundle.js"))}).loadResourceBundle(${JSON.stringify(expanded)});const report=await require(${JSON.stringify(path.resolve("test/electron/pre-blink-corpus-check.js"))}).verify({...bundle,acceptancePath:${JSON.stringify(acceptancePath)}});return report.fixtures.length})()`);
            assert.equal(verified, 31);
            console.log("PASS: 31 immutable corpus identities; 28 frozen exact renders, 2 retained exclusions, B5-0022 newly supported Blink without a frozen-pixel approval claim");
            const manifest = JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json"));
            const packagedProfile = JSON.parse(fs.readFileSync(packagedConfig)).profileHash;
            const projects = new Map(), markers = [];
            async function close(win) {
                console.log(`STAGE: genuine clean Close ${win.id}`);
                assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.snapshot().dirty)`), false);
                const ended = new Promise(resolve => win.once("closed", resolve)); win.close(); await ended; owned.delete(win);
                console.log(`PASS: genuine closed event ${win.id}`);
            }
            for (const id of ["B5-0021", "B5-0012", "B5-0030", "B5-0018"]) {
                const supplemental = id === "B5-0018";
                const record = manifest.files.find(r => r.sample_id === id); assert.ok(record);
                const rawPath = path.resolve(".local-corpus/intake", record.relative_path);
                assert.equal(hash(fs.readFileSync(rawPath)), record.sha256_before);
                console.log(`STAGE: ${id} production Open with shipped config`);
                const win = await main.open_file(rawPath); assert.ok(win); owned.add(win); await idle(win);
                const file = path.join(scratch, `${id}.ans`);
                const result = await call(win, supplemental ? "authenticTallSave" : "authentic", {id, rawPath, file, expectedProfile: packagedProfile});
                await close(win);
                const reopened = await main.open_file(file); assert.ok(reopened); owned.add(reopened); await idle(reopened);
                const png = await call(reopened, "authenticReopen", {id, file, expected: result.state, scratch});
                await close(reopened); projects.set(id, {file, state: result.state});
                console.log(`COUNTS: ${id} ${supplemental ? "supplemental tall save" : result.transactions + " history transactions"}; ${png.chunks} PNG chunks; ${png.rgbaBytes} RGBA bytes`);
                markers.push(supplemental ? `PASS: ${id} supplemental ANSI tall save/Close/reopen/native continuation/PNG` : `PASS: ${id} authentic ANSI editing/save/Close/reopen/native continuation/PNG`);
            }
            const old = projects.get("B5-0021"), next = projects.get("B5-0030");
            const activationWin = await main.open_file(old.file); assert.ok(activationWin); owned.add(activationWin); await idle(activationWin);
            const activation = await call(activationWin, "activation", {
                original: old.file, expanded: next.file, originalState: old.state, expandedState: next.state
            });
            await close(activationWin); assert.equal(activation.groups, 3);
            assert.deepEqual(inventory(), preserved, "All local resources, acceptance files and original raw sources remain byte-identical");
            console.log(`PASS: preserved ${preserved.size} original source/resource files`);
            for (const marker of markers) console.log(marker);
            console.log("PASS: ANSI authentic workflows");
            continue;
        }
        const win = await main.new_document_window({configPath: packagedConfig, backend: "big5"}); owned.add(win);
        const result = await call(win, stage, {scratch});
        assert.equal(result.marker, stage === "toolbox" ? "PASS: contextual toolbox production interactions" : stage === "palette" ? "PASS: typing palette production interactions" : stage === "panel" ? "PASS: P2b panel controls and feedback" : "PASS: P2b input completion");
        assert.equal(result.groups, stage === "toolbox" ? 8 : stage === "palette" ? 4 : stage === "panel" ? 7 : 11);
        console.log(result.marker); console.log(`COUNTS: ${result.groups} ${stage} assertion groups passed`);
        win.destroy(); owned.delete(win);
    }
    completed = true; clearTimeout(watchdog);
    if (!stages.length) console.log("PASS: ANSI-only basic editing integration");
    // Retain the test artifacts and destroy only harness-owned windows.
    for (const other of BrowserWindow.getAllWindows()) other.destroy();
    app.exit(0);
}).catch(fatal);
