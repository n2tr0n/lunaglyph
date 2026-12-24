const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'moeb5-profile-test-'));
assert.ok(process.env.MOEB5_LOCAL_CONFIG, 'Run with the configured headless wrapper');
for (const scenario of ['profile-default', 'profile-environment', 'ordinary']) {
    const profiling = scenario !== 'ordinary';
    const userData = path.join(scratch, scenario); fs.mkdirSync(userData);
    const preference = path.join(userData, 'preferences.json');
    const original = '{"debug":false,"sentinel":"unchanged"}\n'; fs.writeFileSync(preference, original);
    const resultFile = path.join(scratch, scenario + '.json');
    const env = {...process.env, MOEB5_PROFILE_TEST_USER_DATA:userData, MOEB5_PROFILE_TEST_RESULT:resultFile,
        MOEB5_PROFILE_TEST_MODE: profiling ? 'profile' : 'ordinary'};
    if (scenario === 'profile-default') delete env.MOEB5_LOCAL_CONFIG;
    const configPath = env.MOEB5_LOCAL_CONFIG || path.join(root, 'app/big5/data/private-slots-default-config.json');
    const child = spawnSync(require('electron'), [path.join(root, 'test/electron/profile-big5-observer.js')],
        {cwd:profiling ? scratch : root, env, encoding:'utf8', timeout:20000, killSignal:'SIGKILL'});
    if (child.stdout) console.log(child.stdout.trim());
    if (child.stderr) console.error(child.stderr.trim());
    assert.equal(child.status, 0, `${scenario}: production launch failed (${child.error || ''})`);
    assert.ok(fs.existsSync(resultFile), `${scenario}: missing real observation`);
    const observed = JSON.parse(fs.readFileSync(resultFile, 'utf8'));
    assert.equal(observed.backend, 'big5'); assert.equal(observed.controllerReady, true);
    assert.equal(observed.devTools, profiling);
    assert.equal(observed.softwareSwitch, true);
    assert.equal(observed.rendering.runtimeFingerprint, 'linux-electron-45.8.2-chrome-156.0.8078.159-software');
    assert.equal(observed.profileHash, JSON.parse(fs.readFileSync(configPath)).profileHash);
    assert.equal(observed.configPath, path.resolve(configPath));
    assert.equal(observed.unrelatedDevTools, false, 'Do not open DevTools for unrelated windows');
    assert.equal(observed.dirty, false); assert.equal(observed.sourcePath, null);
    if (profiling) {
        assert.notEqual(observed.userData, userData);
        assert.equal(path.dirname(observed.userData), os.tmpdir());
        assert.equal(path.basename(observed.userData).startsWith('moeb5-profile-'), true);
        assert.equal(fs.readFileSync(preference, 'utf8'), original, 'real preferences must remain byte-identical');
    } else {
        assert.equal(observed.userData, userData);
        const saved = JSON.parse(fs.readFileSync(preference));
        assert.equal(saved.sentinel, 'unchanged'); assert.equal(saved.debug, false);
    }
    console.log(`PASS: ${scenario}: real DevTools/config/software-runtime/preferences isolation`);
}
