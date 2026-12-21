const assert = require("node:assert/strict");
const {app, BrowserWindow} = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");
const JSON5 = require("json5");
const {execFile} = require("node:child_process");
const {promisify} = require("node:util");

async function run({win, scratch}) {
    const configPath = path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json");
    const canonicalPath = await fs.realpath(configPath);
    const prefsFile = path.join(app.getPath("userData"), "preferences.json");
    const prefs = require("../../app/prefs");
    prefs.set("sentinel", "keep"); prefs.set("legacy_pref", 23);
    const before = await fs.readFile(prefsFile, "utf8");
    const launchEnv = process.env.MOEB5_LOCAL_CONFIG;
    process.env.MOEB5_LOCAL_CONFIG = path.resolve("app/big5/data/default-config.json");
    let explicitWindow;
    try {
        explicitWindow = await require("../../app/moebius").new_document_window({backend: "big5", configPath});
        assert.equal(new URLSearchParams(await explicitWindow.webContents.executeJavaScript("location.search")).get("config"), configPath, "Explicit configuration takes precedence over a different environment configuration");
        assert.equal(await fs.readFile(prefsFile, "utf8"), before, "explicit launch override must not persist automatically");
    } finally {
        explicitWindow?.destroy();
        if (launchEnv === undefined) delete process.env.MOEB5_LOCAL_CONFIG; else process.env.MOEB5_LOCAL_CONFIG = launchEnv;
    }
    const id = win.id;
    const alias = path.join(scratch, "config-symlink.json");
    await fs.symlink(configPath, alias);
    const invoke = `require('electron').ipcRenderer.invoke('big5_remember_config',${JSON.stringify({id, configPath: alias})})`;
    const result = await win.webContents.executeJavaScript(invoke);
    assert.deepEqual(result, {ok: true, path: canonicalPath});
    const saved = JSON5.parse(await fs.readFile(prefsFile, "utf8"));
    assert.deepEqual(saved, {...JSON5.parse(before), big5_default_config_path: canonicalPath});
    const afterAuthorized = await fs.readFile(prefsFile, "utf8");
    const envConfig = process.env.MOEB5_LOCAL_CONFIG;
    try {
        delete process.env.MOEB5_LOCAL_CONFIG;
        const rememberedWindow = await require("../../app/moebius").new_document_window({backend: "big5"});
        const query = await rememberedWindow.webContents.executeJavaScript("location.search");
        assert.equal(new URLSearchParams(query).get("config"), path.resolve("app/big5/data/private-slots-default-config.json"), "Plain startup uses the application default, not a remembered experiment profile");
        rememberedWindow.destroy();
    } finally { if (envConfig === undefined) delete process.env.MOEB5_LOCAL_CONFIG; else process.env.MOEB5_LOCAL_CONFIG = envConfig; }
    const foreign = BrowserWindow.getAllWindows().find(candidate => candidate !== win && !candidate.isDestroyed());
    assert.ok(foreign, "foreign live sender fixture required");
    const rejected = await foreign.webContents.executeJavaScript(`require('electron').ipcRenderer.invoke('big5_remember_config',${JSON.stringify({id, configPath})})`);
    assert.equal(rejected.ok, false);
    assert.equal(rejected.error.code, "UNAUTHORIZED");
    assert.equal(await fs.readFile(prefsFile, "utf8"), afterAuthorized);
    const windowAPI = require("../../app/window");
    const modal = await windowAPI.new_modal("test/electron/fixtures/blank-window.html", {width: 200, height: 80, parent: win});
    assert.equal(modal.getParentWindow(), win, "Generic modal creation retains its document parent");
    const controllerPath = path.resolve(__dirname, "../../app/big5/controller");
    const stateBeforeModalRequests = await win.webContents.executeJavaScript(`require(${JSON.stringify(controllerPath)}).ready.then(ui=>ui.session.snapshot())`);
    const titleBeforeModalRequests = win.getTitle();
    const editedBeforeModalRequests = win.isDocumentEdited();
    const preferencesBeforeModalRequests = await fs.readFile(prefsFile, "utf8");
    const modalResult = await modal.webContents.executeJavaScript(`require('electron').ipcRenderer.invoke('big5_remember_config',${JSON.stringify({id, configPath})})`);
    assert.equal(modalResult.ok, false); assert.equal(modalResult.error.code, "UNAUTHORIZED");
    assert.equal(await modal.webContents.executeJavaScript(`require('electron').ipcRenderer.sendSync('set_fkey',{id:${win.id},num:-1,fkey_index:0,code:220})`), false);
    assert.equal(await fs.readFile(prefsFile, "utf8"), preferencesBeforeModalRequests, "Rejected modal sync request cannot mutate preferences");
    assert.equal(win.getTitle(), titleBeforeModalRequests, "Rejected modal sync request cannot mutate the document title");
    assert.equal(win.isDocumentEdited(), editedBeforeModalRequests, "Rejected modal sync request cannot alter document dirty state");
    assert.deepEqual(await win.webContents.executeJavaScript(`require(${JSON.stringify(controllerPath)}).ready.then(ui=>ui.session.snapshot())`), stateBeforeModalRequests,
        "Rejected modal requests cannot mutate document contents, selection, dirty state or undo/redo history");
    modal.destroy();
    const staticWindow = await windowAPI.static("app/html/acknowledgements.html", {width: 640, height: 688});
    const staticResult = await staticWindow.webContents.executeJavaScript(`require('electron').ipcRenderer.invoke('big5_remember_config',${JSON.stringify({id, configPath})})`);
    assert.equal(staticResult.ok, false); assert.equal(staticResult.error.code, "UNAUTHORIZED");
    staticWindow.destroy();
    const malformed = await win.webContents.executeJavaScript(`require('electron').ipcRenderer.invoke('big5_remember_config',{id:${JSON.stringify(id)},configPath:${JSON.stringify(configPath)},extra:true})`);
    assert.equal(malformed.ok, false);
    assert.equal(malformed.error.code, "INVALID_RESOURCE");
    const invalidConfig = path.join(scratch, "invalid-config.json");
    const invalidData = JSON.parse(await fs.readFile(configPath, "utf8"));
    invalidData.profilePath = path.resolve(path.dirname(configPath), invalidData.profilePath);
    invalidData.fontPath = path.resolve(path.dirname(configPath), invalidData.fontPath);
    invalidData.profileHash = "0".repeat(64);
    await fs.writeFile(invalidConfig, JSON.stringify(invalidData));
    const invalid = await win.webContents.executeJavaScript(`require('electron').ipcRenderer.invoke('big5_remember_config',${JSON.stringify({id, configPath: invalidConfig})})`);
    assert.equal(invalid.ok, false);
    assert.equal(invalid.error.code, "RESOURCE_MISMATCH");
    assert.equal(await fs.readFile(prefsFile, "utf8"), afterAuthorized, "unvalidated resource metadata must not be persisted");
    // Keep the four tables accepted by extraction/coverage, omit outline/metric tables.
    const {loadLocalConfig} = require("../../app/big5/profile-config");
    const {extractFace, loadFontResource} = require("../../app/big5/font-resource");
    const config = await loadLocalConfig(configPath);
    const source = extractFace(await fs.readFile(config.fontPath), config.faceIndex).bytes;
    const tables = [];
    for (let i = 0; i < source.readUInt16BE(4); i++) {
        const row = 12 + i * 16, tag = source.toString("ascii", row, row + 4);
        if (["head", "name", "cmap", "maxp"].includes(tag)) {
            const offset = source.readUInt32BE(row + 8), length = source.readUInt32BE(row + 12);
            tables.push([tag, source.subarray(offset, offset + length)]);
        }
    }
    assert.equal(tables.length, 4);
    const incomplete = Buffer.alloc(12 + tables.length * 16 + tables.reduce((n, [, bytes]) => n + ((bytes.length + 3) & ~3), 0));
    incomplete.writeUInt32BE(0x00010000); incomplete.writeUInt16BE(tables.length, 4);
    let cursor = 12 + tables.length * 16;
    tables.forEach(([tag, bytes], i) => {
        const row = 12 + i * 16;
        incomplete.write(tag, row, 4, "ascii"); incomplete.writeUInt32BE(cursor, row + 8); incomplete.writeUInt32BE(bytes.length, row + 12);
        bytes.copy(incomplete, cursor); cursor += (bytes.length + 3) & ~3;
    });
    const incompletePath = path.join(scratch, "incomplete.ttf");
    await fs.writeFile(incompletePath, incomplete);
    const incompleteData = {...invalidData, profileHash: config.profile.fingerprint, fontPath: incompletePath,
        fontHash: require("node:crypto").createHash("sha256").update(incomplete).digest("hex"), faceIndex: 0};
    const incompleteConfigPath = path.join(scratch, "incomplete-config.json");
    await fs.writeFile(incompleteConfigPath, JSON.stringify(incompleteData));
    const incompleteConfig = await loadLocalConfig(incompleteConfigPath);
    // Demonstrate why the old production stub was insufficient (test-only stub).
    await loadFontResource(incompleteConfig, {FontFace: class {async load() {return this;}}, fonts: {add() {}, ready: Promise.resolve()}});
    const extracted = extractFace(incomplete, 0).bytes.toString("base64");
    const nativeRejected = await win.webContents.executeJavaScript(`(async () => {try {
        await new FontFace('incomplete-regression', Uint8Array.from(atob(${JSON.stringify(extracted)}), c => c.charCodeAt(0))).load();
        return false; } catch {return true;}})()`);
    assert.equal(nativeRejected, true, "native engine must reject the incomplete selected font");
    const incompleteResult = await win.webContents.executeJavaScript(`require('electron').ipcRenderer.invoke('big5_remember_config',${JSON.stringify({id, configPath: incompleteConfigPath})})`);
    assert.equal(incompleteResult.ok, false, "bridge must reject correctly hashed but unusable fonts");
    assert.equal(incompleteResult.error.code, "FONT_LOAD_FAILED");
    assert.equal(await fs.readFile(prefsFile, "utf8"), afterAuthorized);
    assert.equal(prefs.peek("big5_default_config_path"), canonicalPath);
    console.log("PASS: native incomplete-font rejection and unchanged memory/disk");
    const child = path.resolve(__dirname, "config-child.js");
    await promisify(execFile)(process.execPath, [child, app.getPath("userData"), canonicalPath], {timeout: 30000});
    assert.notEqual(before, await fs.readFile(prefsFile, "utf8"));
    return "PASS: validated bridge persists canonical choice, rejects foreign/malformed senders and survives a fresh Electron process";
}

module.exports = {run};
