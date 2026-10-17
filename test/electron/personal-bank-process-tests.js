const {spawnSync} = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), crypto = require("node:crypto");
const at = process.argv.indexOf("--config"), configPath = path.resolve(at < 0 ? process.env.MOEB5_LOCAL_CONFIG || ".local-corpus/moebius-experiment/profile-v1/config.json" : process.argv[at + 1]);
const userData = fs.mkdtempSync("/tmp/opencode/personal-restart-");
const hash = file => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
for (const phase of ["write", "read"]) {
    if (phase === 'read' && process.argv.includes('--calibrate-slot')) {
        const expected = JSON.parse(fs.readFileSync(path.join(userData, 'expected-personal.json'))), file = path.join(userData, 'preferences.json');
        const saved = require('json5').parse(fs.readFileSync(file, 'utf8'));
        saved.big5_personal_character_banks.profiles[expected.profileHash].banks.find(bank => bank.id === expected.id).slots[0] = '41';
        fs.writeFileSync(file, JSON.stringify(saved));
        console.log('CALIBRATION: changed only the owned restart fixture F1 bytes; product/source/resources untouched');
    }
    const args = ["--kill-after=5s", "120s", "bash", "scripts/headless-run.sh", "node_modules/.bin/electron", "test/electron/personal-bank-harness.js", "--persistence", "--phase", phase, "--user-data", userData, "--config", configPath];
    console.log(JSON.stringify({command: ["timeout", ...args], phase, configPath, configHash: hash(configPath), userData}));
    const result = spawnSync("timeout", args, {encoding: "utf8", env: {...process.env, ELECTRON_RUN_AS_NODE: undefined}});
    const log = path.join(userData, `${phase}.log`); fs.writeFileSync(log, `${result.stdout || ""}${result.stderr || ""}`);
    console.log(result.stdout || ""); if (result.status !== 0) console.error(result.stderr || "");
    console.log(JSON.stringify({phase, exit: result.status, signal: result.signal, log, sha256: hash(log)}));
    if (phase === 'read' && process.argv.includes('--calibrate-slot')) {
        assert.notEqual(result.status, 0); assert.match(fs.readFileSync(log, 'utf8'), /AssertionError/);
        console.log('PASS: restart exact-slot oracle detected the owned fixture mutation (not product RED)');
        process.exit(0);
    }
    assert.equal(result.status, 0, `Personal-bank genuine ${phase} process completes without extending its deadline`);
}
console.log(`PASS: personal-bank actual quit/relaunch; evidence ${userData}`);
