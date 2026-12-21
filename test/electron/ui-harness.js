const {app} = require("electron");
const path = require("node:path");
const fs = require("node:fs");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const scratch = fs.mkdtempSync("/tmp/opencode/moeb5-ui-");
app.setPath("userData", scratch);
const timeout = setTimeout(() => { console.error("UI test timeout"); app.exit(1); }, 120000);
app.whenReady().then(async () => {
    if (process.argv.includes('--menu-compatibility')) {
        await require('./routing-tests').menuCompatibility(); clearTimeout(timeout); app.quit(); return;
    }
    const main = require("../../app/moebius");
    const menu = require("../../app/menu");
    const assert = require("node:assert/strict");
    const configPath = path.resolve("app/big5/data/private-slots-default-config.json");
    const win = await main.new_document_window({backend: "big5", configPath});
    assert.equal(await win.webContents.executeJavaScript(`require('../big5/controller').ready.then(ui => {
        const bundle = ui.session.activeResources();
        return bundle.profile.fingerprint === require(${JSON.stringify(configPath)}).profileHash &&
            bundle.rendering.fontHash === require(${JSON.stringify(configPath)}).fontHash;
    })`), true, "Normal ready windows use the packaged mapping and font identity");
    // Keep the real document alive while the isolated menu receiver closes;
    // otherwise its final-window event can quit the app before the UI suite.
    await require('./routing-tests').menuCompatibility();
    const restricted = menu.document_menu(win, false, "big5");
    assert.equal(restricted.getMenuItemById("paste"), null, "Big5 menus must not contain legacy clipboard routes");
    assert.equal(restricted.getMenuItemById("change_font"), null);
    assert.equal(restricted.getMenuItemById("keyboard_shortcuts")?.label, "Keyboard Shortcuts");
    const result = await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "session-tests.js"))}).run()`);
    console.log(result);
    console.log(await require("./png-delivery-tests").run({win, scratch}));
    console.log(await require("./routing-tests").run({win, scratch}));
    console.log(await require("./window-tests").run({win, scratch}));
    console.log(await require("./resource-tests").run({win, scratch}));
    console.log(await require("./setup-tests").run({scratch}));
    console.log(await require("./startup-tests").run());
    if (process.argv.includes("--workflow")) {
        const manifest = JSON.parse(fs.readFileSync(path.resolve(".local-corpus/intake-manifest.json"), "utf8"));
        const failures = [];
        for (const id of ["B5-0021", "B5-0012"]) {
            const record = manifest.files.find(r => r.sample_id === id);
            assert.ok(record, `Required authentic fixture ${id} is unavailable`);
            const rawPath = path.resolve(".local-corpus/intake", record.relative_path);
            assert.equal(require("node:crypto").createHash("sha256").update(fs.readFileSync(rawPath)).digest("hex"), record.sha256_before);
            const artist = await main.new_document_window({backend: "big5", configPath});
            const modulePath = path.resolve(__dirname, "workflow-tests.js");
            const flow = await artist.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).run(${JSON.stringify({id, rawPath, scratch})})`);
            const closed = new Promise(resolve => artist.once("closed", resolve)); artist.close(); await closed;
            const existing = new Set(require("electron").BrowserWindow.getAllWindows().map(w => w.id));
            process.env.MOEB5_LOCAL_CONFIG = configPath;
            await main.open_file(flow.file);
            const reopened = require("electron").BrowserWindow.getAllWindows().find(w => !existing.has(w.id));
            assert.ok(reopened, "Opening a saved .ans file must launch a Big5 backend");
            assert.equal(await reopened.webContents.executeJavaScript(`require('../big5/controller').ready.then(ui => {
                const bundle = ui.session.activeResources();
                return bundle.profile.fingerprint === require(${JSON.stringify(configPath)}).profileHash &&
                    bundle.rendering.fontHash === require(${JSON.stringify(configPath)}).fontHash;
            })`), true, "ANSI reopen uses the exact packaged mapping and font identity");
            let reopenPassed = false;
            try {
                console.log(await reopened.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).reopen(${JSON.stringify({file: flow.file, expected: flow.state})})`));
                reopenPassed = true;
            } catch (error) {
                console.error(`FAIL: ${id} authentic reopen`, error); failures.push(error);
            }
            const ended = new Promise(resolve => reopened.once("closed", resolve)); reopened.close(); await ended;
            if (reopenPassed) console.log(`PASS: ${id} authentic import → pointer replacement → four-colour Apply → undo/redo → save/close/reopen → edit/undo → artwork-only 800×460 PNG`);
        }
        if (failures.length) throw new AggregateError(failures, "Authentic workflow checks failed (all fixtures attempted)");
    }
    clearTimeout(timeout); win.destroy(); fs.rmSync(scratch, {recursive: true, force: true}); app.quit();
}).catch(error => { console.error(error); clearTimeout(timeout); app.exit(1); });
