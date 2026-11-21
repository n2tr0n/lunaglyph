const {spawnSync} = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), crypto = require('node:crypto');
const args = process.argv.slice(2);
assert.ok(args.length === 0 || args.length === 2 && args[0] === '--config' && args[1], 'only --config PATH is supported');
const configPath = path.resolve(args[1] || process.env.MOEB5_LOCAL_CONFIG || '.local-corpus/moebius-experiment/profile-v1/config.json');
const artifacts = path.resolve(process.env.MOEB5_SETTINGS_TEST_ARTIFACTS || '.superpowers/sdd/2026-10-25-glyph-border-settings-implementation/panel-A/restart');
fs.mkdirSync(artifacts, {recursive: true});
const userData = fs.mkdtempSync(path.join(artifacts, 'user-data-'));
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
for (const phase of ['write', 'read']) {
    const childArgs = ['--kill-after=5s', '120s', 'bash', 'scripts/headless-run.sh', 'node_modules/.bin/electron', 'test/electron/settings-harness.js', '--phase', phase, '--user-data', userData, '--config', configPath];
    console.log(JSON.stringify({command: ['timeout', ...childArgs], phase, configPath, configHash: hash(configPath), userData}));
    const result = spawnSync('timeout', childArgs, {encoding: 'utf8', env: {...process.env, ELECTRON_RUN_AS_NODE: undefined}});
    const log = path.join(artifacts, `${phase}.log`);
    fs.writeFileSync(log, `${result.stdout || ''}${result.stderr || ''}`);
    console.log(result.stdout || '');
    if (result.status !== 0) console.error(result.stderr || '', result.error || '');
    console.log(JSON.stringify({phase, exit: result.status, signal: result.signal, log, sha256: hash(log)}));
    assert.equal(result.status, 0, `Settings genuine ${phase} process completes within its unchanged bound`);
}
console.log('PASS: Settings actual process quit/relaunch with isolated durable preferences');
