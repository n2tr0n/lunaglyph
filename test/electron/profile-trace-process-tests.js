const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'moeb5-trace-test-'));
const userData = path.join(scratch, 'real-preferences'); fs.mkdirSync(userData);
const preference = path.join(userData, 'preferences.json');
const original = '{"debug":false,"sentinel":"untouched"}\n'; fs.writeFileSync(preference, original);
const resultFile = path.join(scratch, 'result.json');
const child = spawnSync(require('electron'), [path.join(__dirname, 'profile-trace-observer.js')], {
    cwd: root, env: {...process.env, MOEB5_TRACE_TEST_USER_DATA:userData, MOEB5_TRACE_TEST_RESULT:resultFile},
    encoding:'utf8', timeout:30000, killSignal:'SIGKILL'
});
if (child.stdout) console.log(child.stdout.trim());
if (child.stderr) console.error(child.stderr.trim());
assert.equal(child.status, 0, `Direct trace capture failed: ${child.error || ''}`);
const observed = JSON.parse(fs.readFileSync(resultFile, 'utf8'));
assert.equal(observed.files.length, 2);
assert.notEqual(observed.files[0], observed.files[1], 'Repeated captures must never overwrite each other');
for (const [index, file] of observed.files.entries()) {
    assert.equal(path.relative(observed.userData, file).startsWith('..'), false);
    const trace = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.ok(Array.isArray(trace.traceEvents) && trace.traceEvents.length > 0, 'Native trace must be nonempty JSON');
    assert.ok(trace.traceEvents.some(event => event.name === `moeb5-direct-trace-${index}`), 'Capture must contain renderer workload marker');
    assert.ok(trace.traceEvents.some(event => event.name === 'ProfileChunk' || event.name === 'CpuProfile'), 'Capture must contain sampled CPU profiles');
    assert.equal(trace.traceEvents.some(event => event.name === 'Screenshot'), false, 'Do not collect screenshots');
}
assert.equal(fs.readFileSync(observed.files[0], 'utf8'), observed.firstTrace, 'Second capture must preserve the first file');
assert.equal(fs.readFileSync(preference, 'utf8'), original, 'Normal preferences must remain byte-identical');
assert.equal(observed.runtimeFingerprint, 'linux-electron-45.8.2-chrome-156.0.8078.159-software');
assert.equal(observed.shortcutChangedArtwork, false, 'Recording shortcut must not type F9 or change document state');
console.log('PASS: two native JSON traces with renderer markers/CPU samples; no screenshots, overwrite, preference or shortcut artwork changes');
