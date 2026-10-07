const assert = require("node:assert/strict");
const {app, ipcMain} = require("electron");
const path = require("node:path");
async function run() {
    const main = require("../../app/moebius");
    let registered;
    app.once("browser-window-created", (event, win) => {
        win.webContents.once("did-start-loading", () => {
            ipcMain.emit("big5_session_status", {sender: win.webContents}, {id: win.id, path: null, sourcePath: null, dirty: true, saving: false, canUndo: false, canRedo: false});
            registered = win.getTitle().startsWith("* ");
        });
    });
    const early = await main.new_document_window({backend: "big5", configPath: path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json")});
    assert.equal(registered, true, "Backend/window state must exist before page loading starts");
    await early.webContents.executeJavaScript("require('../big5/controller').ready.then(ui=>ui.idle())");
    const closed = new Promise(resolve => early.once("closed", resolve)); early.close(); await closed;
    let pendingClose, wasRetained;
    app.once("browser-window-created", (event, win) => {
        pendingClose = new Promise(resolve => win.once("closed", resolve));
        win.webContents.once("did-start-loading", () => { win.close(); wasRetained = !win.isDestroyed(); });
    });
    await main.new_document_window({backend: "big5", configPath: path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json")});
    assert.equal(wasRetained, true, "Pre-boot Close must be queued rather than dropped or bypassed");
    await pendingClose;
    const failed = await main.new_document_window({backend: "big5", configPath: "/tmp/opencode/nonexistent-profile-config.json"});
    await failed.webContents.executeJavaScript("require('../big5/controller').ready.catch(()=>true)");
    const ended = new Promise(resolve => failed.once("closed", resolve)); failed.close();
    await Promise.race([ended, new Promise((resolve, reject) => setTimeout(() => reject(Error("Failed-startup window cannot close")), 5000))]);
    assert.equal(failed.isDestroyed(), true);
    return "PASS: backend registered before load, pre-boot Close queued, failed-startup window closable";
}
module.exports = {run};
