const {spawnSync} = require("node:child_process");
const path = require("node:path");
const result = spawnSync(path.resolve("node_modules/.bin/electron"), [path.resolve("test/electron/split-drawing-harness.js"), ...process.argv.slice(2)], {
    env: process.env, encoding: "utf8", timeout: 115000
});
console.log(result.stdout, result.stderr);
const mode = process.argv.includes("--draw-controls") ? "draw-controls" : process.argv.includes("--authentic") ? "authentic" : "interaction";
require("./test-process-result").validateProcessResult(result, `PASS: Split drawing ${mode} mode complete`);
