const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const packageJson = require('../../package.json');

function runScript(scriptName, failingScript = null) {
	const fixtureParent = fs.existsSync('/tmp/opencode') ? '/tmp/opencode' : os.tmpdir();
	const directory = fs.mkdtempSync(path.join(fixtureParent, 'big5-scheduling-'));
	const records = path.join(directory, 'commands.jsonl');
	const bin = path.join(directory, 'bin');
	fs.mkdirSync(bin);
	for (const command of ['npm', 'timeout', 'bash']) {
		const commandShim = `#!/usr/bin/env node\nconst fs = require('node:fs');\nconst { spawnSync } = require('node:child_process');\nconst args = process.argv.slice(2);\nfs.appendFileSync(process.env.SCHEDULING_RECORDS, JSON.stringify({command: ${JSON.stringify(command)}, args}) + '\\n');\nif (${JSON.stringify(command)} === 'npm' && args[0] === 'run' && args[1] === process.env.SCHEDULING_FAIL) process.exit(23);\nif (${JSON.stringify(command)} === 'npm' && ['test:big5-tools', 'test:big5-electron'].includes(args[1])) { const pkg = JSON.parse(fs.readFileSync(process.env.SCHEDULING_PACKAGE, 'utf8')); const result = spawnSync('/bin/bash', ['-c', pkg.scripts[args[1]]], { stdio: 'inherit', env: process.env }); process.exit(result.status || 0); }\nif (${JSON.stringify(command)} === 'timeout') { const result = spawnSync(args[4], args.slice(5), { stdio: 'inherit', env: process.env }); process.exit(result.status || 0); }\n`;
		fs.writeFileSync(path.join(bin, command), commandShim, { mode: 0o755 });
	}
	try {
		const result = spawnSync('/bin/bash', ['-c', packageJson.scripts[scriptName]], {
			cwd: path.resolve(__dirname, '../..'),
			encoding: 'utf8',
			env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, SCHEDULING_RECORDS: records, SCHEDULING_FAIL: failingScript || '', SCHEDULING_PACKAGE: path.resolve(__dirname, '../../package.json') }
		});
		const calls = fs.existsSync(records) ? fs.readFileSync(records, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
		return { status: result.status, calls };
	} finally {
		fs.rmSync(directory, { recursive: true, force: true });
	}
}

const electronChecks = ['runtime', 'render', 'ui', 'editing', 'selection', 'stamp', 'stamp-input', 'freehand', 'freehand-input'];
const wrapped = script => ({ command: 'timeout', args: ['--kill-after=5s', '240s', 'bash', 'scripts/headless-run.sh', 'npm', 'run', script] });

// Command-boundary doubles verify scheduling, declared wrapper arguments, and fail-fast behavior;
// they do not exercise the real wrapper, environment delivery, or wall-time deadlines.
// Those require running the full aggregate.
test('aggregate runs configured core, bounded Electron group, then workflows and stops on failure', () => {
	const success = runScript('test:big5-all');
	assert.equal(success.status, 0);
	assert.deepEqual(success.calls.filter(call => call.command === 'timeout'), [wrapped('test:big5'), wrapped('test:big5-electron'), wrapped('test:big5-workflows')]);

	for (const [failedGroup, expectedCalls] of [
		['test:big5', [wrapped('test:big5')]],
		['test:big5-electron', [wrapped('test:big5'), wrapped('test:big5-electron')]]
	]) {
		const failure = runScript('test:big5-all', failedGroup);
		assert.equal(failure.status, 23, `${failedGroup} failure propagates`);
		assert.deepEqual(failure.calls.filter(call => call.command === 'timeout'), expectedCalls, `${failedGroup} failure prevents later groups`);
	}
});

test('tools remains the compatible core-plus-Electron composite and Electron checks retain order', () => {
	const electron = runScript('test:big5-electron');
	assert.equal(electron.status, 0);
	assert.deepEqual(electron.calls, electronChecks.map(name => ({ command: 'npm', args: ['run', `test:big5-${name}`] })));
	const tools = runScript('test:big5-tools');
	assert.equal(tools.status, 0);
	assert.deepEqual(tools.calls, [
		{ command: 'npm', args: ['run', 'test:big5'] },
		{ command: 'npm', args: ['run', 'test:big5-electron'] },
		...electronChecks.map(name => ({ command: 'npm', args: ['run', `test:big5-${name}`] }))
	]);
});
