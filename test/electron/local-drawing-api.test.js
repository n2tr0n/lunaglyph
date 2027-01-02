const assert = require("node:assert/strict");
const {spawn, execFileSync} = require("node:child_process");
const {once} = require("node:events");
const {existsSync, lstatSync, mkdtempSync, readFileSync, readdirSync, rmSync} = require("node:fs");
const {tmpdir} = require("node:os");
const {createInterface} = require("node:readline");
const path = require("node:path");
const {promisify} = require("node:util");
const {test} = require("node:test");
const execFile = promisify(require("node:child_process").execFile);

test("Unix drawing sessions use separate private endpoints and remove them on close", async t => {
    const home = mkdtempSync(path.join(tmpdir(), "lunaglyph-private-"));
    t.after(() => rmSync(home, {recursive: true, force: true}));
    const profile = path.join(home, "long-profile-".repeat(12));
    const registry = path.join(profile, "mcp-sessions");
    const {startAttachableDrawing, attachDrawing} = require("../../app/local-drawing-attach");
    const first = await startAttachableDrawing(profile, async () => ({ok: true}), {stdio: false, name: "First"});
    t.after(() => first.close());
    const second = await startAttachableDrawing(profile, async () => ({ok: true}), {stdio: false, name: "Second"});
    t.after(() => second.close());
    const record = session => path.join(registry, `${session.sessionId}.json`);
    const endpoint = session => JSON.parse(readFileSync(record(session), "utf8")).directory;
    const firstDirectory = endpoint(first), secondDirectory = endpoint(second);
    assert.notEqual(firstDirectory, secondDirectory);
    assert.equal(lstatSync(registry).mode & 0o077, 0);
    for (const directory of [firstDirectory, secondDirectory]) {
        assert.equal(lstatSync(directory).mode & 0o077, 0);
        assert.ok(lstatSync(path.join(directory, "socket")).isSocket());
    }
    first.setName("Renamed");
    await assert.rejects(attachDrawing(profile), {code: "MCP_SESSION_AMBIGUOUS", message: /Renamed.*Second/});
    const otherProfile = path.join(home, "other");
    await assert.rejects(attachDrawing(otherProfile, first.sessionId), {code: "MCP_SESSION_NOT_FOUND"});
    assert.equal(existsSync(otherProfile), false);

    first.close();
    assert.equal(existsSync(firstDirectory), false);
    assert.deepEqual(readdirSync(registry), [path.basename(record(second))]);
    assert.equal(existsSync(secondDirectory), true);
    second.close();
    assert.equal(existsSync(secondDirectory), false);
    assert.deepEqual(readdirSync(registry), []);
});

function clientLauncher(t) {
    const configHome = mkdtempSync(path.join(tmpdir(), "lunaglyph-mcp-config-"));
    t.after(() => rmSync(configHome, {recursive: true, force: true}));
    return (...args) => launchClient(t, configHome, ...args);
}

function launchClient(t, configHome, ...args) {
    const cwd = path.resolve(__dirname, "../..");
    const child = spawn(require("electron"), [".", ...args], {cwd, stdio: ["pipe", "pipe", "pipe"],
        env: {...process.env, XDG_CONFIG_HOME: configHome}});
    child.stdin.on("error", () => {});
    const lines = createInterface({input: child.stdout});
    let stderr = "";
    child.stderr.setEncoding("utf8").on("data", chunk => { stderr += chunk; });
    t.after(() => { lines.close(); child.kill("SIGKILL"); });
    const messages = lines[Symbol.asyncIterator]();
    let id = 0;
    async function request(method, params) {
        child.stdin.write(`${JSON.stringify({jsonrpc: "2.0", id: ++id, method, params})}\n`);
        let timer;
        try {
            const next = await Promise.race([messages.next(), new Promise((_, reject) => {
                timer = setTimeout(() => reject(Error(`No reply to ${method}: ${stderr}`)), 12000);
            })]);
            assert.equal(next.done, false, stderr);
            const response = JSON.parse(next.value);
            assert.equal(response.id, id);
            assert.equal(response.error, undefined, JSON.stringify(response.error));
            return response.result;
        } finally { clearTimeout(timer); }
    }
    async function call(name, args = {}, expectedError) {
        const reply = await request("tools/call", {name, arguments: args});
        if (expectedError) assert.equal(reply.structuredContent.error?.code, expectedError, JSON.stringify(reply));
        else assert.equal(reply.isError, undefined, JSON.stringify(reply));
        return reply.structuredContent;
    }
    async function initialize() {
        const hello = await request("initialize", {protocolVersion: "2025-11-25", capabilities: {},
            clientInfo: {name: "lunaglyph-test", version: "1"}});
        assert.equal(hello.serverInfo.name, "lunaglyph");
        child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
    }
    return {child, initialize, request, call, stderr: () => stderr};
}

test("stdio launches an editor whose artwork is readable and has shared undo history", {timeout: 30000}, async t => {
    const {initialize, request, call} = clientLauncher(t)("--mcp");
    await initialize();
    const listing = await request("tools/list");
    assert.ok(listing.tools.some(tool => tool.name === "draw"));
    const region = {x: 0, y: 0, width: 3, height: 1};
    const before = await call("canvas", region);
    const inventory = await call("controls");
    assert.ok(inventory.menus.some(item => item.id === "save_as" && item.action === "saveAs"));
    assert.deepEqual(inventory.menus.filter(item => item.unmapped), []);
    const drawTool = inventory.controls.find(control => control.name === "big5-tool-draw");
    assert.ok(drawTool);
    await call("controls", {id: drawTool.id});
    assert.equal((await call("canvas")).tool, "freehand");
    await call("draw", {actions: [{type: "gesture", points: [{x: 4, y: 0}, {x: 6, y: 0}]}]});
    assert.ok((await call("canvas", {x: 4, y: 0, width: 3, height: 1})).units.some(unit => unit.bytes[0] !== 32));
    await call("editor", {action: "undo"});
    const select = inventory.controls.find(control => control.name === "big5-tool-select");
    await call("controls", {id: select.id});
    await call("draw", {actions: [{type: "text", x: 0, y: 0, text: "A"}, {type: "text", x: 2, y: 0, text: "B"}]});
    const drawn = await call("canvas", region);
    assert.deepEqual(drawn.units.map(unit => unit.bytes), [[65], [32], [66]]);

    const displayItems = ["ptt_style", "smooth_ansi_art", "smooth_artwork_text"];
    async function displayChecks() {
        const {menus} = await call("controls");
        return displayItems.map(id => menus.find(item => item.id === id).checked);
    }
    const displayBefore = await displayChecks();
    assert.deepEqual(displayBefore, [false, false, true]);
    const actions = [
        ["ptt_style", "pttStyle", [true, true, true]],
        ["smooth_ansi_art", "smoothAnsiArt", [false, false, true]],
        ["smooth_artwork_text", "smoothText", [false, false, false]]
    ];
    for (const [id, expectedOption, checks] of actions) {
        const {action, option, disabled} = inventory.menus.find(item => item.id === id);
        assert.equal(disabled, false);
        assert.equal(action, "setArtworkDisplay");
        assert.equal(option, expectedOption);
        const result = await call("editor", {action, option});
        assert.equal(result.changed, false);
        assert.deepEqual(await displayChecks(), checks);
    }
    await call("editor", {action: "setArtworkDisplay", option: "unknown"}, "INVALID_COMMAND");
    await call("editor", {action: "setArtworkDisplay", option: "smoothText"});
    assert.deepEqual(await displayChecks(), displayBefore);
    const afterDisplay = await call("canvas", region);
    assert.deepEqual(afterDisplay.units, drawn.units);
    for (const key of ["dirty", "canUndo", "canRedo"]) assert.equal(afterDisplay[key], drawn[key]);

    const favoritesMenu = inventory.menus.find(item => item.id === "open_favorites_manager");
    assert.equal(favoritesMenu.desktopOnly, true);
    assert.equal(favoritesMenu.action, undefined);
    const favorites = (await call("controls")).controls.find(item => item.label === "Open Favorites Manager (Ctrl+F)");
    assert.ok(favorites);
    await call("controls", {id: favorites.id});
    const manager = (await call("controls")).controls;
    assert.ok(manager.some(item => item.label === "+ New favorite"));
    await call("controls", {id: manager.find(item => item.label === "Close").id});
    assert.ok(!(await call("controls")).controls.some(item => item.label === "+ New favorite"));

    const fillTool = inventory.controls.find(control => control.name === "big5-tool-fill");
    await call("controls", {id: fillTool.id});
    const refused = await request("tools/call", {name: "draw", arguments: {actions: [
        {type: "gesture", points: [{x: 0, y: 0}]},
        {type: "text", x: 1, y: 0, text: "C"}
    ]}});
    assert.equal(refused.isError, true, JSON.stringify(refused));
    assert.equal(refused.structuredContent.failedAt, 0);
    assert.equal(refused.structuredContent.results[0].refused, true);
    assert.deepEqual((await call("canvas", region)).units, drawn.units);
    await call("controls", {id: select.id});
    // This uses the OS keyboard, not an editor API call. The Ctrl+Z
    // accelerator must reverse both MCP edits in the same window.
    const windows = execFileSync("xwininfo", ["-root", "-tree"], {encoding: "utf8"});
    const match = windows.match(/(0x[\da-f]+) "\* Untitled — LunaGlyph"/i);
    assert.ok(match, windows);
    execFileSync("python3", ["-c", `
import ctypes as c
x = c.CDLL('libX11.so.6')
t = c.CDLL('libXtst.so.6')
x.XOpenDisplay.restype = c.c_void_p
d = c.c_void_p(x.XOpenDisplay(None))
assert d.value
x.XSetInputFocus(d, c.c_ulong(${match[1]}), 1, 0)
ctrl = x.XKeysymToKeycode(d, 0xffe3)
z = x.XKeysymToKeycode(d, ord('z'))
for key, down in [(ctrl, 1), (z, 1), (z, 0), (ctrl, 0)]:
    assert t.XTestFakeKeyEvent(d, key, down, 0)
x.XSync(d, 0)
`]);
    for (let attempt = 0; attempt < 30 && (await call("canvas")).canUndo; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 30));
    }
    assert.deepEqual((await call("canvas", region)).units, before.units);
    await call("editor", {action: "redo"});
    const partial = await request("tools/call", {name: "draw", arguments: {actions: [
        {type: "text", x: 1, y: 0, text: "C"}, {type: "text", x: 999, y: 0, text: "D"}
    ]}});
    assert.equal(partial.structuredContent.failedAt, 1);
    assert.equal(partial.structuredContent.results[1].error.code, "OUT_OF_BOUNDS");
    assert.deepEqual((await call("canvas", region)).units.map(unit => unit.bytes), [[65], [67], [66]]);
    await call("editor", {action: "undo"});
    assert.deepEqual((await call("canvas", region)).units, drawn.units);
    await call("editor", {action: "new", columns: 10, rows: 5}, "UNSAVED_WORK");
    const folder = mkdtempSync(path.join(tmpdir(), "lunaglyph-mcp-"));
    t.after(() => rmSync(folder, {recursive: true, force: true}));
    const file = path.join(folder, "art.ans"), png = path.join(folder, "art.png");
    await call("editor", {action: "saveAs", path: file});
    await call("editor", {action: "saveAs", path: file}, "EEXIST");
    const saved = readFileSync(file);
    await call("draw", {actions: [{type: "text", x: 4, y: 0, text: "D"}]});
    await call("editor", {action: "save"}, "OVERWRITE_REQUIRED");
    assert.deepEqual(readFileSync(file), saved);
    await call("editor", {action: "save", overwrite: true});
    assert.notDeepEqual(readFileSync(file), saved);
    await call("editor", {action: "exportPng", path: png});
    assert.deepEqual([...readFileSync(png).subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    await call("editor", {action: "new", columns: 10, rows: 5});
    assert.equal((await call("canvas")).columns, 10);
    await call("editor", {action: "open", path: file});
    assert.deepEqual((await call("canvas", region)).units, drawn.units);
    await call("editor", {action: "moveCursor", to: {type: "point", x: 5, y: 2}});
    assert.equal((await call("canvas")).cursor.x, 5);
    await call("editor", {action: "setDrawingGrid", presetId: "8x4"});
    assert.equal((await call("controls")).menus.find(item => item.id === "8x4").checked, true);
    await call("editor", {action: "showSettings"});
    assert.ok((await call("controls")).controls.some(item => /glyph preview borders/i.test(item.label)));
    const cancel = (await call("controls")).controls.find(item => item.label === "Close");
    assert.ok(cancel);
    await call("controls", {id: cancel.id});
    assert.equal((await call("editor", {action: "close"})).closed, true);
});

test("a new stdio client can attach after EOF and undo work from the original client", {timeout: 30000}, async t => {
    const launch = clientLauncher(t);
    const original = launch("--mcp");
    await original.initialize();
    const region = {x: 0, y: 0, width: 2, height: 1};
    await original.call("draw", {actions: [{type: "text", x: 0, y: 0, text: "A"}]});
    const identified = await original.call("canvas", region);
    assert.match(identified.sessionId, /^\d+-\d+$/);
    const busy = launch(`--mcp-attach=${identified.sessionId}`);
    assert.equal((await once(busy.child, "close"))[0], 1);
    assert.match(busy.stderr(), /already has a client/);
    const disconnected = once(original.child.stdout, "end");
    original.child.stdin.end();
    await disconnected;

    const attached = launch("--mcp-attach");
    await attached.initialize();
    const canvas = await attached.call("canvas", region);
    assert.equal(canvas.sessionId, identified.sessionId);
    assert.equal(canvas.dirty, true);
    assert.equal(canvas.savePath, null);
    assert.deepEqual(canvas.units.map(unit => unit.bytes), [[65], [32]]);
    await attached.call("draw", {actions: [{type: "text", x: 1, y: 0, text: "B"}]});
    await attached.call("editor", {action: "undo"});
    assert.deepEqual((await attached.call("canvas", region)).units, canvas.units);
    await attached.call("editor", {action: "undo"});
    assert.deepEqual((await attached.call("canvas", region)).units.map(unit => unit.bytes), [[32], [32]]);
    const proxyExited = once(attached.child, "exit");
    attached.child.stdin.end();
    assert.equal((await proxyExited)[0], 0);

    const byId = launch(`--mcp-attach=${identified.sessionId}`);
    await byId.initialize();
    assert.equal((await byId.call("canvas", region)).canRedo, true);
    const exited = once(original.child, "exit");
    assert.equal((await byId.call("editor", {action: "close"})).closed, true);
    assert.equal((await exited)[0], 0);
    const missing = launch(`--mcp-attach=${identified.sessionId}`);
    assert.equal((await once(missing.child, "close"))[0], 1);
    assert.match(missing.stderr(), /No matching LunaGlyph MCP window is open/);
});

test("the smoke command launches from a different working directory", {timeout: 20000}, async t => {
    const cwd = mkdtempSync(path.join(tmpdir(), "LunaGlyph smoke "));
    t.after(() => rmSync(cwd, {recursive: true, force: true}));
    const root = path.resolve(__dirname, "../..");
    const {stdout} = await execFile(process.execPath, [path.join(root, "scripts/smoke-local-drawing.js"),
        "--exe", require("electron"), "--cwd", cwd, "--", root, "--mcp"], {
        env: {...process.env, XDG_CONFIG_HOME: cwd}, timeout: 15000
    });
    assert.match(stdout, /^OK session=\S+ canvas=\d+x\d+/);
});

test("compact runs and scoped recolour keep split attributes and undo as one edit", {timeout: 30000}, async t => {
    const {initialize, call} = clientLauncher(t)("--mcp");
    await initialize();
    const capabilities = await call("editor", {action: "drawingCapabilities"});
    assert.ok(capabilities.blocks.some(block => block.name === "full"));
    const region = {x: 0, y: 0, width: 6, height: 1};
    const runs = [{x: 0, y: 0, count: 3, block: "full", attrs: [{fg: 1, bg: 0, blink: true}, {fg: 9, bg: 1}]}];
    assert.equal((await call("draw", {actions: [{type: "blockRuns", runs, preview: true}]})).results[0].cells, 6);
    assert.equal((await call("canvas", region)).dirty, false);
    await call("draw", {actions: [{type: "blockRuns", runs}]});
    const initial = (await call("canvas", region)).units;
    const scope = {mask: [{x: 1, y: 0, length: 3}], replacements: {fg: {"1": 2, "9": 10}}};
    const preview = await call("editor", {action: "previewRecolor", ...scope});
    assert.equal(preview.affectedCells, 3);
    await call("editor", {action: "applyRecolor", previewId: preview.previewId});
    const changed = (await call("canvas", region)).units;
    assert.deepEqual(changed.map(unit => unit.attrs.map(attr => attr.fg)), [[1, 10], [2, 10], [1, 9]]);
    assert.deepEqual(changed.map(unit => unit.bytes), initial.map(unit => unit.bytes));
    assert.deepEqual(changed.map(unit => unit.attrs.map(({bg, blink}) => ({bg, blink}))),
        initial.map(unit => unit.attrs.map(({bg, blink}) => ({bg, blink}))));
    await call("editor", {action: "undo"});
    assert.deepEqual((await call("canvas", region)).units, initial);
    const stale = await call("editor", {action: "previewRecolor", ...scope});
    await call("editor", {action: "undo"});
    await call("editor", {action: "applyRecolor", previewId: stale.previewId}, "STALE_RECOLOR");
    await call("editor", {action: "new", columns: 80, rows: 30});
    const portraitSized = Array.from({length: 27}, (_, y) =>
        ({x: 0, y, count: y < 26 ? 40 : 22, block: "full", attrs: {fg: y % 16, bg: 0}}));
    const summary = await call("draw", {actions: [{type: "blockRuns", runs: portraitSized}]});
    assert.equal(summary.results[0].glyphs, 1062);
    await call("editor", {action: "undo"});
    assert.equal((await call("canvas")).dirty, false);
    assert.equal((await call("editor", {action: "close"})).closed, true);
});

test("the desktop can share one existing document and keep its undo history", {timeout: 25000}, async t => {
    const configHome = mkdtempSync(path.join(tmpdir(), "lunaglyph-mcp-desktop-"));
    t.after(() => rmSync(configHome, {recursive: true, force: true}));
    await execFile(require("electron"), [path.join(__dirname, "local-drawing-desktop-harness.js")], {
        env: {...process.env, XDG_CONFIG_HOME: configHome}, timeout: 20000, killSignal: "SIGKILL"
    });
});
