const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");
const path = require("node:path");
const {test} = require("node:test");

const script = path.resolve(__dirname, "../../scripts/smoke-local-drawing.js");
const server = `
    require("node:readline").createInterface({input: process.stdin}).on("line", line => {
        const request = JSON.parse(line);
        if (!Object.hasOwn(request, "id")) return;
        const {name} = request.params || {};
        const data = name === "canvas" ? {columns: 80, rows: 23} : {closed: process.argv[1] === "closed"};
        const result = request.method === "initialize" ? {} : {structuredContent: data};
        console.log(JSON.stringify({jsonrpc: "2.0", id: request.id, result}));
        if (name === "editor" && data.closed) process.exitCode = 4;
    });
`;

for (const [mode, message] of [["refused", /did not close/], ["closed", /exit.*4/i]]) {
    test(`the smoke command rejects a fresh editor that ${mode === "closed" ? "exits with an error" : "refuses Close"}`, () => {
        const result = spawnSync(process.execPath, [script, "--exe", process.execPath, "--cwd", __dirname, "--",
            "-e", server, "--", mode, "--mcp"], {encoding: "utf8", timeout: 5000});
        assert.notEqual(result.status, 0);
        assert.doesNotMatch(result.stdout, /^OK/m);
        assert.match(result.stderr, message);
    });
}
