const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const scratch = fs.mkdtempSync('/tmp/opencode/moeb5-startup-');
const one = path.join(scratch, 'cli.ANS'), two = path.join(scratch, 'cli-two.ans');
fs.writeFileSync(one, 'A'); fs.writeFileSync(two, 'B');
const cases = [
    ...['environment'].flatMap(origin => ['recover', 'close'].map(action => ({
        name: `invalid-${origin}-${action}`, args: [one], environmentPath: origin === 'environment' ? '   ' : undefined,
        preferences: {debug: false, sentinel: {preserve: true}, big5_default_config_path: origin === 'environment' ? process.env.MOEB5_LOCAL_CONFIG : {invalid: true}},
        expected: {windows: 1, errors: 0, setupError: `Invalid ${origin} configuration path`, action, sources: [one], recoveryConfig: process.env.MOEB5_LOCAL_CONFIG},
    }))),
    ...[undefined, process.env.MOEB5_LOCAL_CONFIG, {obsolete: true}].map((remembered, index) => ({
        name: `normal-default-${index}`, args: [], environmentPath: undefined,
        preferences: {debug: false, sentinel: {preserve: true}, ...(remembered === undefined ? {} : {big5_default_config_path: remembered})},
        expected: {windows: 1, errors: 0, defaultProfile: 'c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6', defaultEntries: 19877, preservePreferences: true},
    })),
    {name: 'no-file', args: [], expected: {windows: 1, errors: 0}},
    {name: 'obsolete-backend', args: ['--backend', 'legacy'], expected: {windows: 1, errors: 0}},
    {name: 'pre-ready-os-linux-simulation', args: [], expected: {windows: 1, errors: 0, sources: [one], preReadyOS: one}},
    {name: 'cli-multiple', args: [one, two, one], expected: {windows: 2, errors: 0, sources: [one, two]}},
    {name: 'cli-invalid', args: [path.join(scratch, 'stale.ans'), path.join(scratch, 'wrong.bin'), '123'], expected: {windows: 0, errors: 3, errorPaths: ['stale.ans', 'wrong.bin', '123']}},
];
for (const item of cases) {
    if (process.env.MOEB5_STARTUP_CASE && !item.name.includes(process.env.MOEB5_STARTUP_CASE)) continue;
    const userData = path.join(scratch, item.name); fs.mkdirSync(userData);
    if (item.preferences) fs.writeFileSync(path.join(userData, 'preferences.json'), JSON.stringify(item.preferences));
    const resultFile = path.join(scratch, item.name + '.json');
    const env = {...process.env, MOEB5_STARTUP_USER_DATA: userData, MOEB5_STARTUP_RESULT: resultFile, MOEB5_STARTUP_EXPECT: JSON.stringify(item.expected)};
    if (Object.hasOwn(item, 'environmentPath')) {
        if (item.environmentPath === undefined) delete env.MOEB5_LOCAL_CONFIG;
        else env.MOEB5_LOCAL_CONFIG = item.environmentPath;
    }
    const child = spawnSync(path.resolve('node_modules/.bin/electron'), [path.resolve('test/electron/startup-child.js'), ...item.args], {
        env,
        encoding: 'utf8', timeout: 20000,
    });
    console.log(item.name, child.stdout, child.stderr);
    assert.equal(child.status, 0, `${item.name}: real production startup failed (${child.error || ''})`);
    assert.ok(fs.existsSync(resultFile));
    console.log('PASS:', item.name, fs.readFileSync(resultFile, 'utf8'));
}
