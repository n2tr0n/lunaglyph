const path = require("node:path");
const {spawnSync} = require("node:child_process");
const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== "--config" || !args[1]) throw Error("Usage: npm run test:big5-banks -- --config PATH");
const config = path.resolve(args[1]);
const root = path.resolve(__dirname, "..");
for (const stage of ["renderer", "view", "input", "persistence", "authentic", "process"]) {
    const command = stage === "process" ? ["node", "test/electron/character-banks-process-tests.js", "--config", config] :
        ["node_modules/.bin/electron", "test/electron/character-banks-harness.js", `--${stage}`, "--config", config];
    const result = spawnSync("timeout", ["--kill-after=5s", "120s", "bash", "scripts/headless-run.sh", ...command], {cwd: root, stdio: "inherit", env: process.env});
    if (result.error || result.signal || result.status !== 0) {
        console.error(`Character-bank ${stage} failed: status=${result.status}, signal=${result.signal}, error=${result.error?.message || "none"}`);
        process.exit(result.status || 1);
    }
}
console.log("PASS: character-bank focused sequential matrix");
