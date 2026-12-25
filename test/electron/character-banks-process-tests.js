const fs = require("node:fs");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const assert = require("node:assert/strict");
const index = process.argv.indexOf("--config");
if (index < 0 || !process.argv[index + 1]) throw Error("Explicit full-profile --config required");
const config = path.resolve(process.argv[index + 1]);
const scratch = fs.mkdtempSync("/tmp/opencode/bank-restart-");
for (const phase of ["write", "read"]) {
    const result = spawnSync(path.resolve("node_modules/.bin/electron"), ["test/electron/character-banks-harness.js", "--persistence", "--config", config, "--user-data", scratch, "--phase", phase], {encoding: "utf8", timeout: 115000, env: {...process.env, ELECTRON_RUN_AS_NODE: ""}});
    fs.writeFileSync(path.join(scratch, `${phase}.log`), `${result.stdout || ""}${result.stderr || ""}`);
    process.stdout.write(result.stdout || ""); process.stderr.write(result.stderr || "");
    assert.equal(result.error, undefined); assert.equal(result.signal, null); assert.equal(result.status, 0);
    assert.ok(result.stdout.includes(`PASS: character-bank persistence ${phase} sentinel/config/category pages`), "Require main-owned phase completion marker");
}
console.log(`PASS: character-bank real quit/relaunch, trusted input and export race; logs ${scratch}`);
