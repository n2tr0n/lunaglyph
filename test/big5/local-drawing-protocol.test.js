const assert = require("node:assert/strict");
const {createInterface} = require("node:readline");
const {PassThrough} = require("node:stream");
const {test} = require("node:test");
const {startLocalDrawingServer} = require("../../app/local-drawing-server");

test("MCP stdio negotiates a version and reports malformed requests without losing the connection", async t => {
    const stdin = new PassThrough(), stdout = new PassThrough();
    const server = startLocalDrawingServer(() => ({ok: true}), {stdin, stdout});
    const reader = createInterface({input: stdout});
    const messages = reader[Symbol.asyncIterator]();
    t.after(() => { server.close(); reader.close(); });
    async function send(line) {
        stdin.write(`${line}\n`);
        return JSON.parse((await messages.next()).value);
    }
    const ping = await send('{"jsonrpc":"2.0","id":1,"method":"ping"}');
    assert.deepEqual(ping, {jsonrpc: "2.0", id: 1, result: {}});
    assert.equal((await send("{")).error.code, -32700);
    const init = await send('{"jsonrpc":"2.0","id":2,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"test","version":"1"}}}');
    assert.equal(init.result.protocolVersion, "2025-06-18");
    stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
    const unknown = await send('{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"unknown"}}');
    assert.equal(unknown.error.code, -32602);
    const call = await send('{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"canvas"}}');
    assert.deepEqual(call.result.structuredContent, {ok: true});
});
