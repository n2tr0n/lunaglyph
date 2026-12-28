const {app, BrowserWindow, ipcMain} = require("electron");
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
app.setPath("userData", fs.mkdtempSync("/tmp/opencode/colorize-"));
const args = process.argv.slice(2);
assert.ok(args.length === 1 || args.length === 3);
assert.ok(["--interaction", "--authentic"].includes(args[0]));
if (args.length === 3) { assert.equal(args[1], "--config"); assert.ok(args[2]); }
const configPath = path.resolve(args[2] || process.env.MOEB5_LOCAL_CONFIG);
const watchdog = setTimeout(() => { console.error("Colorize timeout; STOP, no retry"); app.exit(1); }, 120000);
app.whenReady().then(async () => {
    const Module = require("node:module"), load = Module._load;
    Module._load = function(request, parent, ...args) {
        const result = load.call(this, request, parent, ...args);
        if (request !== "electron" || parent?.filename !== path.resolve("app/window.js")) return result;
        return {...result, BrowserWindow: class extends BrowserWindow {
            constructor(options) { super({...options, webPreferences: {...options.webPreferences, preload: path.resolve(__dirname, "freehand-fault-preload.js")}}); }
        }};
    };
    let main;
    try { main = require("../../app/moebius"); } finally { Module._load = load; }
    const owned = new Set();
    ipcMain.handle("colorize_test_native", async (event, action) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        assert.ok(owned.has(win)); assert.equal(event.senderFrame, event.sender.mainFrame);
        if (action.cancelOpen) {
            const {dialog} = require("electron"), original = dialog.showMessageBox;
            dialog.showMessageBox = async () => { dialog.showMessageBox = original; return {response: 1}; };
        }
        event.sender.send("big5_command", action.command); await event.sender.executeJavaScript("void 0");
    });
    ipcMain.handle("colorize_test_pointer", async (event, input) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        assert.ok(owned.has(win)); assert.equal(event.senderFrame, event.sender.mainFrame); assert.equal(win.isFocused(), true);
        event.sender.sendInputEvent(input); await event.sender.executeJavaScript("void 0");
    });
    const create = async () => {
        const win = await main.new_document_window({backend: "big5", configPath}); owned.add(win);
        win.webContents.on("console-message", (event, level, message) => { if (message.startsWith("PASS:")) console.log(message); }); win.focus(); return win;
    };
    const invoke = (win, method, args) => win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "colorize-tests.js"))})[${JSON.stringify(method)}](${JSON.stringify(args)})`);
    const close = async win => { const done = new Promise(resolve => win.once("closed", resolve)); win.close(); await done; owned.delete(win); };
    const keeper = await create();
    const identity = await keeper.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready.then(ui=>{const s=ui.session.snapshot();return {profileHash:s.state.profileHash,rendering:s.state.rendering}})`);
    assert.equal(identity.profileHash, JSON.parse(fs.readFileSync(configPath)).profileHash);
    assert.equal(identity.rendering.fontHash, "fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2");
    assert.equal(identity.rendering.faceIndex, 0);
    assert.equal(identity.rendering.runtimeFingerprint, "linux-electron-45.8.2-chrome-156.0.8078.159-software");
    console.log(`PASS: Colorize resource identity ${JSON.stringify(identity)}`);
    if (args[0] === "--interaction") await invoke(keeper, "interactions");
    else {
        const manifest = JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json"));
        const hash = file => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
        for (const id of ["B5-0021", "B5-0012"]) {
            const record = manifest.files.find(r => r.sample_id === id), rawPath = path.resolve(".local-corpus/intake", record.relative_path);
            assert.equal(hash(rawPath), record.sha256_before);
            const file = path.join(app.getPath("userData"), `${id}.ans`), expectSplit = id === "B5-0012";
            const first = await create(), expected = await invoke(first, "authentic", {rawPath, file, expectSplit}); await close(first);
            const next = await create(), saved = await invoke(next, "authentic", {rawPath, file, expectSplit, expected, continued: true}); await close(next);
            const last = await create();
            const reopened = await last.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready.then(async ui=>{await ui.idle();const r=await ui.command({type:'open',kind:'ansi',path:${JSON.stringify(file)}});require('node:assert/strict').equal(r.ok,true,JSON.stringify(r));return ui.session.snapshot().state})`);
            require("./saved-ansi.cjs").assertReopenedAnsi(reopened, saved);
            await close(last); assert.equal(hash(rawPath), record.sha256_before);
            console.log(`PASS: Colorize ${id} two genuine Close/reopens and unchanged source ${record.sha256_before}`);
        }
    }
    keeper.destroy(); clearTimeout(watchdog); app.quit();
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
