const assert = require("node:assert/strict");
const {execFile, spawn} = require("node:child_process");
const {once} = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const {createInterface} = require("node:readline");
const {promisify} = require("node:util");
const {test} = require("node:test");

const run = promisify(execFile);
const root = path.resolve(__dirname, "../..");
const windowsOptions = {skip: process.platform !== "win32", timeout: 45000};

function settings(t) {
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "LunaGlyph MCP "));
    t.after(() => fs.rmSync(scratch, {recursive: true, force: true}));
    const executable = require("electron");
    const launcher = path.join(root, "dist/windows-mcp/lunaglyph-mcp.exe");
    assert.ok(fs.existsSync(launcher), "Run npm run build:mcp-win first");
    const profile = path.join(scratch, "Editor Profile");
    fs.mkdirSync(profile);
    const env = {...process.env, APPDATA: scratch, XDG_CONFIG_HOME: scratch};
    delete env.ELECTRON_RUN_AS_NODE;
    return {executable, launcher, profile, options: {cwd: scratch, env, timeout: 35000}};
}

async function connect(t, launcher, args, options) {
    const child = spawn(launcher, args, {...options, stdio: ["pipe", "pipe", "pipe"], windowsHide: true});
    const exited = once(child, "exit");
    const lines = createInterface({input: child.stdout});
    let stderr = "", id = 0;
    child.stderr.setEncoding("utf8").on("data", chunk => {stderr += chunk;});
    child.stdin.on("error", () => {});
    t.after(() => {lines.close(); if (child.exitCode === null) child.kill();});
    const replies = lines[Symbol.asyncIterator]();
    const send = message => child.stdin.write(JSON.stringify({jsonrpc: "2.0", ...message}) + "\n");
    async function request(method, params) {
        send({id: ++id, method, params});
        const line = await replies.next();
        assert.equal(line.done, false, stderr);
        const reply = JSON.parse(line.value);
        assert.equal(reply.id, id);
        assert.equal(reply.error, undefined, JSON.stringify(reply.error));
        return reply.result;
    }
    await request("initialize", {protocolVersion: "2025-11-25", capabilities: {},
        clientInfo: {name: "windows-reconnect-test", version: "1"}});
    send({method: "notifications/initialized"});
    return {
        async call(name, args) {
            const reply = await request("tools/call", {name, arguments: args});
            assert.equal(reply.isError, undefined, JSON.stringify(reply));
            return reply.structuredContent;
        },
        async disconnect() {
            child.stdin.end();
            assert.equal((await exited)[0], 0, stderr);
        },
        exited
    };
}

test("the Windows launcher opens a visible editor and answers through stdio", windowsOptions, async t => {
    const {executable, launcher, profile, options} = settings(t);
    const {stdout} = await run(process.execPath, [path.join(root, "scripts/smoke-local-drawing.js"),
        "--exe", launcher, "--cwd", options.cwd, "--", "--mcp", executable, root, `--user-data-dir=${profile}`], options);
    assert.match(stdout, /^OK session=[a-f\d-]{36} canvas=\d+x\d+ window=\d+/i);
});

test("copied Windows settings attach to the right drawing and preserve desktop undo", windowsOptions, async t => {
    const {executable, profile, options} = settings(t);
    await run(executable, [path.join(__dirname, "local-drawing-desktop-harness.js"), `--user-data-dir=${profile}`], options);
});

test("a Windows client can reconnect after EOF and undo its unsaved drawing", windowsOptions, async t => {
    const {executable, launcher, profile, options} = settings(t);
    const client = await connect(t, launcher, ["--mcp", executable, root, `--user-data-dir=${profile}`], options);
    await client.call("draw", {actions: [{type: "text", x: 0, y: 0, text: "A"}]});
    const region = {x: 0, y: 0, width: 1, height: 1};
    const canvas = await client.call("canvas", region);
    await client.disconnect();
    const resumed = await connect(t, launcher, [`--mcp-attach=${canvas.sessionId}`], options);
    const attached = await resumed.call("canvas", region);
    assert.equal(attached.windowId, canvas.windowId);
    assert.equal(attached.dirty, true);
    assert.deepEqual(attached.units[0].bytes, [65]);
    await resumed.call("editor", {action: "undo"});
    assert.deepEqual((await resumed.call("canvas", region)).units[0].bytes, [32]);
    assert.equal((await resumed.call("editor", {action: "close", discard: true})).closed, true);
    assert.equal((await resumed.exited)[0], 0);
});
