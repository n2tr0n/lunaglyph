const assert = require("node:assert/strict");
const {app, ipcMain, Menu} = require("electron");
const path = require("node:path");
async function run() {
    console.log('Startup: early registration');
    const main = require("../../app/moebius");
    const readiness = [];
    const shell = (event, data) => readiness.push([data.id, "shell"]);
    const usable = (event, data) => readiness.push([data.id, "usable"]);
    ipcMain.on("big5_shell_ready", shell); ipcMain.on("big5_ready", usable);
    let registered;
    app.once("browser-window-created", (event, win) => {
        win.webContents.once("did-start-loading", () => {
            ipcMain.emit("big5_session_status", {sender: win.webContents}, {id: win.id, path: null, sourcePath: null, dirty: true, saving: false, canUndo: false, canRedo: false, blocked: false,
                selectionMode: "unit", hasRectangle: false, previewValid: false, editMode: "overwrite"});
            registered = win.getTitle().startsWith("* ");
        });
    });
    const early = await main.new_document_window({backend: "big5", configPath: path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json")});
    assert.equal(registered, true, "Backend/window state must exist before page loading starts");
    await early.webContents.executeJavaScript("require('../big5/controller').ready.then(ui=>ui.idle())");
    assert.deepEqual(readiness.filter(([id]) => id === early.id).map(([, state]) => state), ["shell", "usable"]);
    ipcMain.removeListener("big5_shell_ready", shell); ipcMain.removeListener("big5_ready", usable);
    console.log('Startup: live focus and controlled post-close focus');
    const darwin = process.platform === "darwin";
    const menuTarget = darwin ? Menu : early;
    const menuMethod = darwin ? "setApplicationMenu" : "setMenu";
    const originalSetMenu = menuTarget[menuMethod];
    const liveMenuCalls = [];
    menuTarget[menuMethod] = function (selectedMenu) {
        liveMenuCalls.push(selectedMenu);
        return originalSetMenu.call(this, selectedMenu);
    };
    try { assert.doesNotThrow(() => early.emit("focus", {}), "Live focus must not throw"); }
    finally { menuTarget[menuMethod] = originalSetMenu; }
    assert.equal(liveMenuCalls.length, 1, "Live focus must forward one document-menu selection to the platform's real menu method");
    assert.ok(liveMenuCalls[0], "Live focus must pass a document menu to the platform's real menu method");
    let controlledFocusError;
    let syntheticFocusInjected = false;
    const injectFocusAfterAllowedClose = event => {
        if (event.defaultPrevented) return;
        early.removeListener("close", injectFocusAfterAllowedClose);
        // Synthetic event-order invariant only; native focus in this interval is not established.
        syntheticFocusInjected = true;
        try { early.emit("focus", {}); } catch (error) { controlledFocusError = error; }
    };
    early.on("close", injectFocusAfterAllowedClose);
    const closed = new Promise(resolve => early.once("closed", resolve)); early.close(); await closed;
    assert.equal(syntheticFocusInjected, true, "The synthetic focus event must run after the close handler allows closing");
    assert.equal(controlledFocusError, undefined, "Synthetic focus after allowed close cleanup must be harmless");
    assert.doesNotThrow(() => early.emit("focus", {}), "Focus emitted after closed must be harmless");
    console.log('Startup: early window closed; preboot close');
    let pendingClose, wasRetained;
    app.once("browser-window-created", (event, win) => {
        pendingClose = new Promise(resolve => win.once("closed", resolve));
        win.webContents.on('dom-ready', () => console.log('Startup: preboot DOM ready', win.id));
        win.webContents.on('did-finish-load', () => console.log('Startup: preboot load finished', win.id));
        win.on('close', () => console.log('Startup: preboot close event', win.id));
        win.on('closed', () => console.log('Startup: preboot closed event', win.id));
        win.webContents.once("did-start-loading", () => {
            ipcMain.emit("big5_shell_ready", {sender: {}}, {id: win.id});
            console.log('Startup: preboot close entering', win.id);
            win.close(); wasRetained = !win.isDestroyed();
            console.log('Startup: preboot close returned', win.id);
        });
    });
    await main.new_document_window({backend: "big5", configPath: path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json")});
    assert.equal(wasRetained, true, "Pre-boot Close must be queued rather than dropped or bypassed");
    await pendingClose;
    console.log('Startup: preboot closed; setup-close');
    const failed = await main.new_document_window({backend: "big5", configPath: "/tmp/opencode/nonexistent-profile-config.json"});
    await require("./setup-tests").wait(failed, "!!document.getElementById('big5-setup-error') && document.getElementById('big5-setup-error').textContent.includes('nonexistent-profile-config.json')");
    const ended = new Promise(resolve => failed.once("closed", resolve)); failed.close();
    await Promise.race([ended, new Promise((resolve, reject) => setTimeout(() => reject(Error("Failed-startup window cannot close")), 5000))]);
    assert.equal(failed.isDestroyed(), true);
    return "PASS: backend registered before load, pre-boot Close queued, failed-startup window closable";
}
module.exports = {run};
