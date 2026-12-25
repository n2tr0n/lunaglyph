const {app, BrowserWindow, ipcMain} = require("electron");
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../..")); app.setPath("userData", fs.mkdtempSync("/tmp/opencode/split-drawing-"));
const at = process.argv.indexOf("--config"), configPath = path.resolve(at < 0 ? process.env.MOEB5_LOCAL_CONFIG : process.argv[at + 1]);
const watchdog = setTimeout(() => { console.error("Split drawing timeout; STOP, no retry"); app.exit(1); }, 115000);
let completed = false; app.on("before-quit", event => { if (!completed) event.preventDefault(); });
app.whenReady().then(async () => {
    const Module = require("node:module"), load = Module._load;
    Module._load = function(request, parent, ...args) {
        const result = load.call(this, request, parent, ...args);
        if (request !== "electron" || parent?.filename !== path.resolve("app/window.js")) return result;
        return {...result, BrowserWindow: class extends BrowserWindow {
            constructor(options) { super({...options, webPreferences: {...options.webPreferences, preload: path.resolve(__dirname, "freehand-fault-preload.js")}}); }
        }};
    };
    let main; try { main = require("../../app/moebius"); } finally { Module._load = load; }
    const owned = new Set();
    const finish = async mode => {
        for (const win of [...owned]) { if (!win.isDestroyed()) { const closed = new Promise(resolve => win.once("closed", resolve)); win.destroy(); await closed; } owned.delete(win); }
        completed = true; console.log(`PASS: Split drawing ${mode} mode complete`); clearTimeout(watchdog); app.quit();
    };
    ipcMain.handle("split_drawing_pointer", async (event, input) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        assert.ok(owned.has(win)); assert.equal(event.senderFrame, event.sender.mainFrame); assert.equal(win.isFocused(), true);
        event.sender.sendInputEvent(input); await event.sender.executeJavaScript("void 0");
    });
    const create = async () => {
        const win = await main.new_document_window({backend: "big5", configPath}); owned.add(win); win.focus();
        win.webContents.on("console-message", (event, level, message) => { if (message.startsWith("PASS:")) console.log(message); }); return win;
    };
    const invoke = (win, method, args) => win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "split-drawing-tests.js"))})[${JSON.stringify(method)}](${JSON.stringify(args)})`);
    const close = async win => { const done = new Promise(r => win.once("closed", r)); win.close(); await done; owned.delete(win); };
    const keeper = await create();
    const identity = await keeper.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready.then(ui=>({profileHash:ui.session.snapshot().state.profileHash,rendering:ui.session.snapshot().state.rendering}))`);
    assert.equal(identity.profileHash, JSON.parse(fs.readFileSync(configPath)).profileHash);
    assert.equal(identity.rendering.fontHash, "fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2");
    assert.equal(identity.rendering.faceIndex, 0); assert.equal(identity.rendering.runtimeFingerprint, "linux-electron-45.8.2-chrome-156.0.8078.159-software");
    console.log(`PASS: Split drawing pinned resource identity ${JSON.stringify(identity)}`);
    let mode;
    if (process.argv.includes('--draw-controls')) { mode = "draw-controls"; await invoke(keeper, 'drawControlsInteractions'); }
    else if (!process.argv.includes("--authentic")) { mode = "interaction"; await invoke(keeper, "interactions"); }
    else {
        mode = "authentic";
        const manifest = JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json"));
        const hash = file => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
        for (const id of ["B5-0021", "B5-0012"]) {
            const record = manifest.files.find(r => r.sample_id === id), rawPath = path.resolve(".local-corpus/intake", record.relative_path), file = path.join(app.getPath("userData"), `${id}.mb5`);
            assert.equal(hash(rawPath), record.sha256_before);
            const first = await create(), expected = await invoke(first, "authentic", {rawPath, file, id}); await close(first);
            const second = await create(), saved = await invoke(second, "authentic", {file, id, expected, continued: true}); await close(second);
            const last = await create(); await invoke(last, "reopen", {file, expected: saved}); await close(last);
            assert.equal(hash(rawPath), record.sha256_before); console.log(`PASS: Split drawing ${id} two genuine Close/reopens and original SHA256 ${record.sha256_before}`);
        }
    }
    await finish(mode);
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
