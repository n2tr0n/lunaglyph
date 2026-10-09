"use strict";
const {app, BrowserWindow} = require("electron");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const scratch = fs.mkdtempSync("/tmp/opencode/moeb5-p2a-core-");
app.setPath("userData", scratch);
let completed = false;
const timeout = setTimeout(() => { console.error("FAIL: P2a core harness timeout; stop acceptance, no retry"); app.exit(1); }, 120000);
function fatal(error) { console.error(error); clearTimeout(timeout); app.exit(1); }
process.on("uncaughtException", fatal);
process.on("unhandledRejection", fatal);
app.on("will-quit", () => { if (!completed) { console.error("FAIL: quit before P2a completion"); app.exit(1); } });
const modulePath = path.resolve(__dirname, "edit-core-tests.js");
const newModules = ["edit-cursor", "row-edit", "text-edit", "edit-history", "text-input"].map(name => path.resolve(__dirname, `../../app/big5/${name}.js`));
app.whenReady().then(async () => {
    assert.ok(process.env.MOEB5_LOCAL_CONFIG, "Mandatory local config supplied by headless wrapper");
    const tests = require(modulePath), verified = await tests.verifyResources();
    console.log(JSON.stringify({scratch, resources: verified.configs, fixtures: verified.fixtures.map(f => f.id)}));
    // Real application bootstrap in its own renderer, BEFORE loading test-only core.
    const main = require("../../app/moebius");
    const normal = await main.new_document_window();
    const controllerPath = path.resolve(__dirname, "../../app/big5/controller.js");
    const boot = await normal.webContents.executeJavaScript(`require(${JSON.stringify(controllerPath)}).ready.then(async ui => {
        await ui.idle();
        return {backend: document.body.dataset.backend, blocked: ui.session.snapshot().blockedReasons,
            painted: !!document.querySelector('#ice_color_container canvas'), loaded: Object.keys(require.cache)};
    })`);
    assert.equal(boot.backend, "big5"); assert.deepEqual(boot.blocked, []); assert.equal(boot.painted, true);
    assert.ok(boot.loaded.includes(controllerPath), "Positive control: normal document actually loaded its production controller");
    assert.deepEqual(newModules.filter(file => boot.loaded.includes(file)), newModules, "Production Big5 renderer must activate cursor/text/history editing modules");
    assert.deepEqual(boot.loaded.filter(file => /app\/document\/(doc\.js|palette\.js|input\/keyboard\.js|tools\/|ui\/ui\.js)/.test(file)), [], "Production Big5 renderer must still exclude SBCS editing modules");
    assert.ok(require.cache[require.resolve("../../app/moebius")], "Positive control: real main bootstrap loaded");
    assert.deepEqual(newModules.filter(file => require.cache[file]), [], "Normal main routing must not load new editing modules");
    console.log("PASS: production renderer activates Big5 editing modules; main remains unloaded and SBCS excluded");
    // Keep the clean ordinary window alive until test completion (Linux final-window quit).
    const win = new BrowserWindow({show: false, webPreferences: {nodeIntegration: true, contextIsolation: false, sandbox: false}});
    // Renderer console is not automatically copied to the terminal. Preserve all
    // named fixture stages/PASS markers in the controller's durable evidence log.
    win.webContents.on("console-message", (event, level, message) => console.log(message));
    win.webContents.on("render-process-gone", (event, details) => fatal(Error(`P2a renderer gone: ${JSON.stringify(details)}`)));
    await win.loadURL("data:text/html,<html><body>Isolated P2a core renderer tests</body></html>");
    const result = await win.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).run(${JSON.stringify({scratch, verified})})`);
    assert.equal(result, "PASS: P2a authentic core contracts");
    await tests.assertPreserved(verified.preserved);
    completed = true; clearTimeout(timeout); console.log(result);
    for (const owned of BrowserWindow.getAllWindows()) owned.destroy();
    app.quit();
}).catch(fatal);
