const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const {app, BrowserWindow, ipcMain, dialog} = require("electron");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const args = process.argv.slice(2), stages = args.filter(a => ["--new", "--ordinary", "--split", "--comparison"].includes(a));
assert.equal(stages.length, 1, "Specify one workflow stage");
const stage = stages[0].slice(2);
let configPath = path.resolve("app/big5/data/default-config.json"), calibration;
for (let i = 0; i < args.length; i++) {
    if (args[i] === "--config") { assert.ok(args[i + 1]); configPath = path.resolve(args[++i]); }
    else if (args[i] === "--calibrate") { calibration = args[++i]; assert.ok(["draw", "move", "save", "png"].includes(calibration)); }
    else assert.ok(stages.includes(args[i]), `Unknown argument ${args[i]}`);
}
if (calibration) assert.ok(stage === "new" && ["draw", "save", "png"].includes(calibration) || stage === "split" && calibration === "move", "Calibration must apply to selected scenario");
const scratch = fs.mkdtempSync("/tmp/opencode/p4f-artist-"); app.setPath("userData", scratch);
const watchdog = setTimeout(() => { console.error("Artist workflow timeout; STOP, no retry"); app.exit(1); }, 115000);
const hash = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
app.whenReady().then(async () => {
    const main = require("../../app/moebius"), owned = new Set();
    const create = async () => {
        const win = await main.new_document_window({backend: "big5", configPath}); owned.add(win); win.focus();
        win.webContents.on("console-message", (event, level, message) => { if (message.startsWith("PASS:")) console.log(message); });
        await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready.then(ui=>ui.idle())`);
        return win;
    };
    const close = async win => { const done = new Promise(resolve => win.once("closed", resolve)); win.close(); await done; owned.delete(win); };
    ipcMain.handle("artist_workflow_input", async (event, input) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        assert.ok(owned.has(win)); assert.equal(event.senderFrame, event.sender.mainFrame); assert.equal(win.isFocused(), true);
        assert.ok(["mouseDown", "mouseUp", "mouseMove", "keyDown", "keyUp"].includes(input.type));
        if (input.type.startsWith("key")) { assert.match(input.keyCode, /^F(?:[1-9]|1[0-2])$/); assert.deepEqual(Object.keys(input).sort(), ["keyCode", "type"]); }
        else {
            assert.ok(Number.isFinite(input.x) && Number.isFinite(input.y)); assert.equal(input.button, "left"); assert.equal(input.clickCount, 1);
            assert.deepEqual(Object.keys(input).sort(), (input.modifiers ? ["button", "clickCount", "modifiers", "type", "x", "y"] : ["button", "clickCount", "type", "x", "y"]));
            if (input.modifiers) assert.deepEqual(input.modifiers, ["leftButtonDown"]);
        }
        event.sender.sendInputEvent(input); await event.sender.executeJavaScript("void 0");
    });
    const invoke = (win, module, method, payload) => win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("test/electron", module))})[${JSON.stringify(method)}](${JSON.stringify(payload)})`);
    ipcMain.handle("artist_workflow_png", async (event, destination) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        assert.ok(owned.has(win)); assert.equal(event.senderFrame, event.sender.mainFrame);
        assert.equal(path.dirname(destination), scratch); assert.equal(path.extname(destination), ".png"); assert.equal(fs.existsSync(destination), false);
        const originalDialog = dialog.showSaveDialog;
        try {
            dialog.showSaveDialog = async () => ({canceled: false, filePath: destination});
            await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready.then(ui=>ui.handleCommand({type:'exportPng'}))`);
            assert.ok(fs.statSync(destination).size > 0, "Native PNG route wrote destination");
        } finally { dialog.showSaveDialog = originalDialog; }
    });
    const keeper = await create(), win = await create();
    const identity = await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready.then(ui=>({profile:ui.session.snapshot().state.profileHash,rendering:ui.session.snapshot().state.rendering}))`);
    assert.equal(identity.profile, JSON.parse(fs.readFileSync(configPath)).profileHash);
    assert.equal(identity.rendering.fontHash, "fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2");
    assert.equal(identity.rendering.faceIndex, 0); assert.equal(identity.rendering.cellWidth, 10); assert.equal(identity.rendering.cellHeight, 20);
    assert.equal(identity.rendering.runtimeFingerprint, "linux-electron-45.8.2-chrome-156.0.8078.159-software");
    assert.deepEqual(identity.rendering.palette, require("../big5/helpers").palette);
    console.log(`PASS: artist pinned resources ${JSON.stringify(identity)}`);
    const file = path.join(scratch, `${stage}.mb5`);
    let rawPath, original, expected;
    if (stage === "new") expected = await invoke(win, "artist-workflow-tests.js", "createDrawing", {file, calibration});
    else if (stage === "comparison") expected = await invoke(win, "artist-workflow-lifecycle.js", "comparison", {file});
    else {
        const id = stage === "ordinary" ? "B5-0021" : "B5-0012";
        const record = JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json")).files.find(r => r.sample_id === id);
        assert.ok(record); rawPath = path.resolve(".local-corpus/intake", record.relative_path); original = fs.readFileSync(rawPath);
        assert.equal(hash(original), record.sha256_before);
        expected = await invoke(win, "artist-workflow-tests.js", "reviseAuthentic", {file, rawPath, id, calibration});
    }
    const project = JSON.parse(fs.readFileSync(file));
    assert.equal(project.format, "moeB5ius-experiment"); assert.equal(project.version, 2);
    assert.ok(Object.keys(project).every(key => ["format","version","state","explicitSpaces","legacyAnsiPadding"].includes(key)));
    assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(file)).state, expected);
    await close(win);
    if (stage !== "comparison") {
        const second = await create(); expected = await invoke(second, "artist-workflow-lifecycle.js", "resume", {file, expected, calibration}); await close(second);
        const last = await create(); await invoke(last, "artist-workflow-lifecycle.js", "resume", {file, expected, verifyOnly: true});
        await invoke(last, "artist-workflow-lifecycle.js", "verifyPng", {destination: path.join(scratch, `${stage}.png`), calibration}); await close(last);
    }
    if (rawPath) assert.deepEqual(fs.readFileSync(rawPath), original);
    await close(keeper); ipcMain.removeHandler("artist_workflow_input"); ipcMain.removeHandler("artist_workflow_png");
    clearTimeout(watchdog); console.log(`PASS: artist ${stage}; scratch ${scratch}`); app.quit();
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
