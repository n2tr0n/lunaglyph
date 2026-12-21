const {app, BrowserWindow, ipcMain} = require("electron");
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
app.setPath("userData", fs.mkdtempSync("/tmp/opencode/stamp-"));
const at = process.argv.indexOf("--config"), configPath = path.resolve(at < 0 ? process.env.MOEB5_LOCAL_CONFIG || "app/big5/data/private-slots-default-config.json" : process.argv[at + 1]);
const watchdog = setTimeout(() => { console.error("Stamp timeout; STOP, no retry"); app.exit(1); }, 120000);
app.whenReady().then(async () => {
    const main = require("../../app/moebius"), owned = new Set();
    const hash = file => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
    const shippedConfig = path.resolve("app/big5/data/private-slots-default-config.json");
    assert.equal(hash(configPath), hash(shippedConfig), "Production test must use the shipped mapping/font configuration (an identical copy is allowed)");
    ipcMain.handle("stamp_test_pointer", async (event, input) => {
        assert.ok(owned.has(BrowserWindow.fromWebContents(event.sender))); assert.equal(event.senderFrame, event.sender.mainFrame);
        event.sender.sendInputEvent(input); await event.sender.executeJavaScript("void 0");
    });
    ipcMain.handle("stamp_test_key", async (event, keyCode) => {
        assert.ok(owned.has(BrowserWindow.fromWebContents(event.sender))); assert.equal(event.senderFrame, event.sender.mainFrame);
        event.sender.sendInputEvent({type: "keyDown", keyCode}); event.sender.sendInputEvent({type: "keyUp", keyCode}); await event.sender.executeJavaScript("void 0");
    });
    const create = async () => { const win = await main.new_document_window({backend: "big5", configPath}); owned.add(win);
        win.webContents.on("console-message", (event, level, message) => { if (message.startsWith("PASS:")) console.log(message); });
        win.focus(); return win; };
    const invoke = (win, method, args) => win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "stamp-tests.js"))})[${JSON.stringify(method)}](${JSON.stringify(args)})`);
    const close = async win => { const done = new Promise(resolve => win.once("closed", resolve)); win.close(); await done; owned.delete(win); };
    const keeper = await create();
    const identity = await keeper.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready.then(ui=>{const s=ui.session.snapshot();return {profileHash:s.state.profileHash,rendering:s.state.rendering}})`);
    console.log(`PASS: Stamp resource identity ${JSON.stringify(identity)}`);
    if (process.argv.includes("--input")) {
        await keeper.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "stamp-input-tests.js"))}).run()`);
        keeper.destroy(); clearTimeout(watchdog); app.quit(); return;
    }
    await invoke(keeper, "interactions");
    const manifest = JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json"));
    for (const id of ["B5-0021", "B5-0012"]) {
        const record = manifest.files.find(r => r.sample_id === id), rawPath = path.resolve(".local-corpus/intake", record.relative_path);
        assert.equal(hash(rawPath), record.sha256_before);
        const file = path.join(app.getPath("userData"), `${id}.ans`), continuedFile = path.join(app.getPath("userData"), `${id}-continued.ans`);
        const first = await create(), expected = await invoke(first, "authentic", {rawPath, file}); await close(first);
        const next = await create(), saved = await invoke(next, "authentic", {rawPath, inputPath: file, file: continuedFile, expected, continued: true}); await close(next);
        const last = await create();
        const reopened = await last.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready.then(async ui=>{await ui.idle();const r=await ui.command({type:'open',kind:'ansi',path:${JSON.stringify(continuedFile)}});require('node:assert/strict').equal(r.ok,true);return ui.session.snapshot().state})`);
        require("../ansi-grid.cjs").assertAnsiGrid(saved.cells, reopened.cells);
        await close(last); assert.equal(hash(rawPath), record.sha256_before);
        console.log(`PASS: ${id} two genuine Close/reopens and unchanged raw source ${record.sha256_before}`);
    }
    console.log(`PASS: Stamp config ${configPath} SHA256 ${hash(configPath)}`);
    await close(keeper); clearTimeout(watchdog); app.quit();
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
