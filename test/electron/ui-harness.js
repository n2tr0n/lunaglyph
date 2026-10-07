const {app} = require("electron");
const path = require("node:path");
const fs = require("node:fs");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const scratch = fs.mkdtempSync("/tmp/opencode/moeb5-ui-");
app.setPath("userData", scratch);
const timeout = setTimeout(() => { console.error("UI test timeout"); app.exit(1); }, 120000);
app.whenReady().then(async () => {
    const main = require("../../app/moebius");
    const menu = require("../../app/menu");
    const win = await main.new_document_window({backend: "big5", configPath: path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json")});
    const restricted = menu.document_menu(win, false, "big5");
    const assert = require("node:assert/strict");
    assert.equal(restricted.getMenuItemById("paste"), null, "Big5 menus must not contain legacy clipboard routes");
    assert.equal(restricted.getMenuItemById("change_font"), null);
    const result = await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "session-tests.js"))}).run()`);
    console.log(result);
    const legacy = await main.new_document_window();
    console.log(await legacy.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "legacy-tests.js"))}).run(${JSON.stringify({scratch})})`));
    console.log(await require("./modal-tests").run({legacy, win}));
    console.log(await require("./window-tests").run({win, legacy, scratch}));
    console.log(await require("./resource-tests").run({win, scratch}));
    console.log(await require("./startup-tests").run());
    if (process.argv.includes("--workflow")) {
        const manifest = JSON.parse(fs.readFileSync(path.resolve(".local-corpus/intake-manifest.json"), "utf8"));
        for (const id of ["B5-0021", "B5-0012"]) {
            const record = manifest.files.find(r => r.sample_id === id);
            assert.ok(record, `Required authentic fixture ${id} is unavailable`);
            const rawPath = path.resolve(".local-corpus/intake", record.relative_path);
            assert.equal(require("node:crypto").createHash("sha256").update(fs.readFileSync(rawPath)).digest("hex"), record.sha256_before);
            const artist = await main.new_document_window({backend: "big5", configPath: path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json")});
            const modulePath = path.resolve(__dirname, "workflow-tests.js");
            const flow = await artist.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).run(${JSON.stringify({id, rawPath, scratch})})`);
            const closed = new Promise(resolve => artist.once("closed", resolve)); artist.close(); await closed;
            const existing = new Set(require("electron").BrowserWindow.getAllWindows().map(w => w.id));
            process.env.MOEB5_LOCAL_CONFIG = path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json");
            await main.open_file(flow.file);
            const reopened = require("electron").BrowserWindow.getAllWindows().find(w => !existing.has(w.id));
            assert.ok(reopened, "Opening .mb5 must launch a Big5 backend");
            console.log(await reopened.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).reopen(${JSON.stringify({file: flow.file, expected: flow.state})})`));
            const ended = new Promise(resolve => reopened.once("closed", resolve)); reopened.close(); await ended;
            console.log(`PASS: ${id} authentic import → pointer replacement → four-colour Apply → undo/redo → save/close/reopen → edit/undo → artwork-only 800×460 PNG`);
        }
    }
    clearTimeout(timeout); win.destroy(); legacy.destroy(); fs.rmSync(scratch, {recursive: true, force: true}); app.quit();
}).catch(error => { console.error(error); clearTimeout(timeout); app.exit(1); });
