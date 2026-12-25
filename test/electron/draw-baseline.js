"use strict";
// Opt-in measurement runner, not a timing gate or part of the product.
const {app, BrowserWindow, contentTracing, dialog} = require("electron");
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const {createHash} = require("node:crypto");
const os = require("node:os");
const root = path.resolve(__dirname, "../..");
const probePath = path.join(__dirname, "draw-baseline-probe.js");
const output = fs.mkdtempSync(path.join(os.tmpdir(), "moeb5-draw-baseline-"));
console.log(`Draw baseline artifacts: ${output}`);
const config = process.env.MOEB5_LOCAL_CONFIG;
assert.ok(config, "Run via scripts/headless-run.sh");
const sha256 = file => createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const manifest = require("../../.local-corpus/intake-manifest.json");
const fixtureId = process.env.MOEB5_DRAW_FIXTURE || "blank";
assert.ok(["blank", "B5-0012", "B5-0016"].includes(fixtureId), "Unknown MOEB5_DRAW_FIXTURE");
const fixtures = [fixtureId].map(id => {
    if (id === "blank") return {id};
    const record = manifest.files.find(f => f.sample_id === id);
    const file = path.join(root, ".local-corpus/intake", record.relative_path);
    assert.equal(sha256(file), record.sha256_before);
    return {id, file, hash: record.sha256_before};
});
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(root);
app.setPath("userData", path.join(output, "user-data"));
dialog.showErrorBox = (title, message) => { throw Error(`${title}: ${message}`); };
// Same window and renderer startup as production, with benchmark-only preload.
const Module = require("node:module"), load = Module._load;
Module._load = function (request, parent, ...args) {
    const result = load.call(this, request, parent, ...args);
    if (request !== "electron" || parent?.filename !== path.join(root, "app/window.js")) return result;
    return {...result, BrowserWindow: class extends BrowserWindow {
        constructor(options) {
            super(options.webPreferences.preload ? options : {...options, webPreferences: {...options.webPreferences, preload: probePath}});
        }
    }};
};
try { require("../../app/moebius"); } finally { Module._load = load; }
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let stage = "startup";
const watchdog = setTimeout(() => { console.error(`Draw baseline deadline exceeded at ${stage}; diagnose before retry`); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const {isPage, waitForWelcome, chooseNew} = require('./welcome-driver');
    await chooseNew(await waitForWelcome());
    const deadline = Date.now() + 5000;
    let first;
    while (!(first = BrowserWindow.getAllWindows().find(win => isPage(win, 'document'))) && Date.now() < deadline) await delay(10);
    assert.ok(first, "Production startup window");
    const data = {platform: process.platform, release: os.release(), cpu: os.cpus()[0].model,
        versions: process.versions, configHash: sha256(config), fixtures: []};
    for (const {id, file, hash} of fixtures) {
        stage = `${id} preparation`;
        console.log(stage);
        const win = first;
        win.setContentSize(1120, 760);
        win.focus();
        const contents = win.webContents;
        const call = (fn, ...args) => contents.executeJavaScript(`require(${JSON.stringify(probePath)})[${JSON.stringify(fn)}](...${JSON.stringify(args)})`);
        const panelDetail = process.env.MOEB5_DRAW_PANEL_DETAIL === "1";
        const identity = await call("prepare", file ?? null, panelDetail);
        assert.equal(identity.profileHash, JSON.parse(fs.readFileSync(config)).profileHash);
        assert.equal(identity.rendering.runtimeFingerprint, "linux-electron-45.8.2-chrome-156.0.8078.159-software");
        contents.debugger.attach("1.3");
        const mouse = (type, [x, y], buttons) => contents.debugger.sendCommand("Input.dispatchMouseEvent", {
            type, x: identity.origin.x + x * 10 + 5, y: identity.origin.y + y * 20 + 10,
            button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, pointerType: "mouse",
            clickCount: type === "mouseMoved" && !buttons ? 0 : 1
        });
        const gestures = [];
        async function gesture(kind, index, trace, checkRedo) {
            stage = `${id} ${kind} ${index} (trace=${trace})`;
            // Identical start and brush in every case, seven adjacent units in drags.
            const targets = Array.from({length: kind === "click" ? 1 : 7}, (_, i) => [8 + i * 2, 4]);
            await mouse("mouseMoved", targets[0], 0);
            await call("start", `${id}:${kind}:${index}`, trace);
            await mouse("mousePressed", targets[0], 1);
            for (const p of targets.slice(1)) {
                if (kind === "paced") await delay(45);
                await mouse("mouseMoved", p, 1);
            }
            await mouse("mouseReleased", targets.at(-1), 0);
            const result = await call("stop", targets, checkRedo);
            gestures.push({kind, index, ...result});
        }
        const kinds = ["click", "paced", "unpaced"];
        for (const kind of kinds) await gesture(kind, -1, false, true);
        for (let i = 0; i < 6; i++) {
            for (const kind of kinds) await gesture(kind, i, false, false);
        }
        const tracePath = path.join(output, `${id}-trace.json`);
        await contentTracing.startRecording({
            recording_mode: "record-until-full", trace_buffer_size_in_kb: 32768,
            included_categories: ["devtools.timeline", "disabled-by-default-devtools.timeline",
                "disabled-by-default-devtools.timeline.frame", "blink.user_timing", "latencyInfo"],
            excluded_categories: ["*"]
        });
        for (let i = 0; i < 3; i++) {
            for (const kind of kinds) await gesture(kind, i, true, false);
        }
        stage = `${id} write trace`;
        await contentTracing.stopRecording(tracePath);
        assert.ok(fs.statSync(tracePath).size > 0);
        if (file) assert.equal(sha256(file), hash, `${id} original unchanged`);
        data.fixtures.push({id, identity, gestures});
        fs.writeFileSync(path.join(output, "timings.json"), JSON.stringify(data, null, 2));
        console.log(`${id}: ${identity.columns}x${identity.rows}, checked ${gestures.length} gestures (${gestures.filter(g => g.trace).length} traced)`);
    }
    clearTimeout(watchdog);
    app.exit(0);
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
