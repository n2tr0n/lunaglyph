const assert = require("node:assert/strict");
const {dialog, ipcMain} = require("electron");
const path = require("node:path");
const fs = require("node:fs/promises");
async function wait(win, expression) {
    for (let i = 0; i < 100; i++) {
        if (await win.webContents.executeJavaScript(expression)) return;
        await new Promise(resolve => setTimeout(resolve, 20));
    }
    assert.fail(`Setup condition did not become true: ${expression}`);
}
async function run({scratch}) {
    const main = require("../../app/moebius"), prefs = require("../../app/prefs");
    const good = path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json");
    const previousDialog = dialog.showOpenDialog, previousEnv = process.env.MOEB5_LOCAL_CONFIG;
    const previousRemembered = prefs.peek("big5_default_config_path");
    let win, notifications = 0;
    const activations = [];
    const status = (event, data) => { if (win && data.id === win.id && data.sourcePath) activations.push(data.sourcePath); };
    const count = (event, data) => { if (win && data.id === win.id) notifications++; };
    ipcMain.on("big5_ready", count);
    ipcMain.on("big5_session_status", status);
    try {
        delete process.env.MOEB5_LOCAL_CONFIG;
        prefs.set("big5_default_config_path", null);
        // No remembered preference now boots the accepted application default.
        // Exercise setup/recovery with a genuinely missing selected resource.
        const missing = path.join(scratch, "missing-configuration.json");
        win = await main.new_document_window({backend: "big5", configPath: missing});
        await wait(win, `!!document.getElementById('big5-setup-error') && document.getElementById('big5-setup-error').textContent.includes(${JSON.stringify(missing)})`);
        assert.equal(await win.webContents.executeJavaScript("!!document.getElementById('big5-panel')"), false, "Missing selected resources must not fall through to the usable application default");
        assert.equal(notifications, 0);
        const first = path.join(scratch, "queued-first.ans"), second = path.join(scratch, "queued-second.ans");
        await fs.writeFile(first, "A"); await fs.writeFile(second, "B");
        win.send("big5_initialize", {path: first, kind: "ansi"});
        win.send("big5_initialize");
        win.send("big5_command", {type: "open", path: second, kind: "ansi"});
        dialog.showOpenDialog = async () => ({canceled: true, filePaths: []});
        await win.webContents.executeJavaScript("document.getElementById('big5-setup-choose').click();true");
        await wait(win, "!document.getElementById('big5-setup-choose').disabled");
        assert.equal(notifications, 0);
        const wrong = path.join(scratch, "setup-mismatch.json");
        const config = JSON.parse(await fs.readFile(good, "utf8"));
        await fs.writeFile(wrong, JSON.stringify({...config, profilePath: path.resolve(path.dirname(good), config.profilePath),
            fontPath: path.resolve(path.dirname(good), config.fontPath), profileHash: "0".repeat(64)}));
        dialog.showOpenDialog = async () => ({canceled: false, filePaths: [wrong]});
        await win.webContents.executeJavaScript("document.getElementById('big5-setup-choose').click();true");
        await wait(win, `document.getElementById('big5-setup-error').textContent.includes(${JSON.stringify(wrong)}) && !document.getElementById('big5-setup-choose').disabled`);
        assert.equal(notifications, 0, "Root identity mismatch remains recoverable setup");
        dialog.showOpenDialog = async () => ({canceled: false, filePaths: [good]});
        await win.webContents.executeJavaScript("document.getElementById('big5-setup-choose').click();document.getElementById('big5-setup-choose').click();true");
        await win.webContents.executeJavaScript("require('../big5/controller').ready.then(ui=>ui.idle())");
        assert.equal(notifications, 1, "Concurrent retry must create just one usable session");
        assert.equal(await win.webContents.executeJavaScript("document.querySelectorAll('#big5-panel').length"), 1);
        assert.equal(prefs.peek("big5_default_config_path"), good);
        assert.deepEqual(activations, [first, second], "Pre-ready requests activate in receive order exactly once");
        win.destroy();
        win = await main.new_document_window({backend: "big5", configPath: "/tmp/opencode/task4-missing.json"});
        await wait(win, "!!document.getElementById('big5-setup-error') && document.getElementById('big5-setup-error').textContent.includes('task4-missing.json')");
        assert.equal(await win.webContents.executeJavaScript("!!document.getElementById('big5-panel')"), false, "Bad explicit must not fall through to good remembered");
        const closed = new Promise(resolve => win.once("closed", resolve)); win.close();
        await Promise.race([closed, new Promise((resolve, reject) => setTimeout(() => reject(Error("Setup Close failed")), 5000))]);
        win = await main.new_document_window({backend: "big5", configPath: "/tmp/opencode/task4-missing.json"});
        await wait(win, "!!document.getElementById('big5-setup-error') && !document.getElementById('big5-setup-choose').disabled");
        const prefsFile = path.join(require("electron").app.getPath("userData"), "preferences.json"), backup = prefsFile + ".task4-backup";
        await fs.rename(prefsFile, backup); await fs.mkdir(prefsFile);
        try {
            await win.webContents.executeJavaScript("document.getElementById('big5-setup-choose').click();true");
            await win.webContents.executeJavaScript("require('../big5/controller').ready.then(ui=>ui.idle())");
            assert.match(await win.webContents.executeJavaScript("document.getElementById('big5-config-notice').textContent"), /Temporary selection.*not remembered/);
        } finally { await fs.rmdir(prefsFile); await fs.rename(backup, prefsFile); }
        win.destroy();
        win = await main.new_document_window({backend: "big5", configPath: "/tmp/opencode/task4-missing.json"});
        await wait(win, "!!document.getElementById('big5-setup-error') && !document.getElementById('big5-setup-choose').disabled");
        const beforeDestroyed = notifications;
        await win.webContents.executeJavaScript(`{
            const original = FontFace.prototype.load;
            FontFace.prototype.load = function() { window.__fontPending = true; return new Promise(resolve => setTimeout(() => resolve(original.call(this)), 200)); };
            document.getElementById('big5-setup-choose').click(); true;
        }`);
        await wait(win, "window.__fontPending === true");
        assert.equal(await win.webContents.executeJavaScript("!!document.getElementById('big5-panel')"), false);
        win.destroy(); await new Promise(resolve => setTimeout(resolve, 300));
        assert.equal(notifications, beforeDestroyed, "Destroyed pending loader must not announce usable readiness");
        win = await main.new_document_window({backend: "big5", configPath: "/tmp/opencode/task4-missing.json"});
        await wait(win, "!!document.getElementById('big5-setup-error') && !document.getElementById('big5-setup-choose').disabled");
        await win.webContents.executeJavaScript(`{
            const original = FontFace.prototype.load;
            FontFace.prototype.load = function() { window.__fontPending = true; return new Promise(resolve => setTimeout(() => resolve(original.call(this)), 200)); };
            document.getElementById('big5-setup-choose').click(); true;
        }`);
        await wait(win, "window.__fontPending === true");
        const pendingClosed = new Promise(resolve => win.once("closed", resolve)); win.close();
        await Promise.race([pendingClosed, new Promise((resolve, reject) => setTimeout(() => reject(Error("Pending-loader Close failed")), 5000))]);
        await new Promise(resolve => setTimeout(resolve, 300));
        assert.equal(notifications, beforeDestroyed, "Closing pending loader must not announce usable readiness");
        return "PASS: setup missing/cancel/concurrent retry once; ordered initial files; bad explicit; genuine Close; persistence failure temporary notice; destroyed pending loader";
    } finally {
        if (win && !win.isDestroyed()) win.destroy();
        dialog.showOpenDialog = previousDialog; ipcMain.removeListener("big5_ready", count);
        ipcMain.removeListener("big5_session_status", status);
        prefs.set("big5_default_config_path", previousRemembered);
        if (previousEnv === undefined) delete process.env.MOEB5_LOCAL_CONFIG; else process.env.MOEB5_LOCAL_CONFIG = previousEnv;
    }
}
module.exports = {run, wait};
