const assert = require("node:assert/strict");
const {EventEmitter, once} = require("node:events");
const {PassThrough} = require("node:stream");
const {test} = require("node:test");

test("the Windows pipe can hand a drawing off to a second client", {timeout: 2500}, async t => {
    const {startWindowsDrawing} = require("../../app/windows-drawing-transport");
    const launches = new EventEmitter();
    const children = [];
    const states = [];
    const id = "35e852a9-de1b-4908-a0d1-48e23e848383";
    const transport = await startWindowsDrawing((tool, args) => ({ok: true, tool, args}), {
        executable: "C:\\LunaGlyph\\lunaglyph-mcp.exe", sessionId: id,
        onConnectionChange: connected => states.push(connected),
        spawn(executable, args) {
            assert.equal(executable, "C:\\LunaGlyph\\lunaglyph-mcp.exe");
            assert.deepEqual(args, ["--serve", id, String(process.pid)]);
            const child = new EventEmitter();
            Object.assign(child, {stdout: new PassThrough(), stdin: new PassThrough(), stderr: new PassThrough(),
                kill() { queueMicrotask(() => child.emit("close", 1)); }});
            children.push(child);
            queueMicrotask(() => { child.stderr.write("READY\n"); launches.emit("ready"); });
            return child;
        }
    });
    t.after(() => {transport.close();});
    async function readCanvas(child) {
        child.stderr.write("CONNECTED\n");
        const chunks = [];
        child.stdin.on("data", chunk => chunks.push(chunk.toString()));
        for (const message of [
            {id: 1, method: "initialize", params: {protocolVersion: "2025-11-25", capabilities: {}, clientInfo: {name: "test", version: "1"}}},
            {method: "notifications/initialized"},
            {id: 2, method: "tools/call", params: {name: "canvas", arguments: {}}}
        ]) child.stdout.write(`${JSON.stringify({jsonrpc: "2.0", ...message})}\n`);
        await new Promise(resolve => setImmediate(resolve));
        return chunks.flatMap(chunk => chunk.trim().split("\n")).map(JSON.parse).at(-1).result.structuredContent;
    }
    assert.deepEqual(await readCanvas(children[0]), {ok: true, tool: "canvas", args: {}, sessionId: id});
    const secondLaunch = once(launches, "ready");
    children[0].stdout.end();
    children[0].emit("close", 0);
    await secondLaunch;
    assert.deepEqual(await readCanvas(children[1]), {ok: true, tool: "canvas", args: {}, sessionId: id});
    assert.deepEqual(states, [true, false, true]);
    const drained = transport.close();
    assert.equal(children[1].stdin.writableEnded, true);
    children[1].emit("close", 0);
    await drained;
    assert.deepEqual(states, [true, false, true, false]);
});
