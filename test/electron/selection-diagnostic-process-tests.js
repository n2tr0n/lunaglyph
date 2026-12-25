const {spawnSync} = require('node:child_process');
const assert = require('node:assert/strict'), path = require('node:path');
for (const enabled of [true, false]) {
    const child = spawnSync(path.resolve('node_modules/.bin/electron'), [path.resolve('test/electron/selection-diagnostic-child.js'), ...(enabled ? ['--diagnose-selection', path.resolve('.local-corpus/intake/ANS/503.ans')] : [])],
        {env: process.env, encoding: 'utf8', timeout: 30000});
    console.log(child.stdout, child.stderr);
    assert.equal(child.status, 0, 'Actual flag launch must complete without a modal/stall');
    const reports = [...child.stdout.matchAll(/=== SELECTION TIMING START ===\n([^\n]+)\n=== SELECTION TIMING END ===/g)].map(m => JSON.parse(m[1]));
    assert.equal(reports.length, enabled ? 4 : 0, 'One terminal report per diagnostic window; none by default');
    for (const report of reports.slice(0, 2)) {
        assert.equal(Object.values(report.counts).reduce((a, b) => a + b, 0), report.observed);
        assert.equal(report.observed, report.samples.length + report.dropped);
        const up = report.samples.find(s => s.kind === 'pointerup'); assert.ok(up);
        for (const kind of ['pointerdown', 'pointermove', 'gotpointercapture', 'publication', 'outline', 'frame'])
            assert.ok(report.samples.some(s => s.kind === kind && s.t < up.t), `${kind} must be recorded before release`);
        assert.equal(report.reason, 'release');
        for (const kind of ['window-pointermove', 'document-pointermove'])
            assert.ok(report.counts[kind] > 0, `Trusted held drag must reach ${kind}`);
        assert.ok(report.samples.some(s => s.kind === 'lostpointercapture' && s.t >= up.t), 'Native implicit capture release must be retained');
        assert.ok(report.samples.some(s => s.kind === 'publication' && s.mode === 'rectangle' && s.width === 50 && s.height === 60));
        assert.ok(report.samples.some(s => s.kind === 'outline' && s.visible && s.width === 50 && s.height === 60));
        if (report === reports[0]) {
            assert.ok(report.samples.some(s => s.kind === 'pointermove' && s.t > 5000), 'Late trusted move after held pointer must be retained');
            assert.ok(report.samples.some(s => s.kind === 'publication' && s.width === 50 && s.height === 60), 'Late rectangle publication must be retained');
            assert.ok(report.samples.filter(s => s.kind === 'frame').length <= 32);
            assert.ok(report.counts.frame > 32, 'Counters include frames omitted by sparse sampling');
            assert.ok(report.counts.pointermove > 0);
            for (const kind of ['window-pointermove', 'document-pointermove'])
                assert.ok(report.samples.some(s => s.kind === kind && s.target === 'artwork' && s.t > 5000), `Late pointer route sample missing at ${kind}`);
            for (const kind of ['window-mousemove', 'document-mousemove', 'mousemove'])
                assert.equal(report.counts[kind], 0, `No compatibility ${kind} was observed during the trusted pointer drag`);
        }
    }
    if (enabled) {
        assert.equal(reports[2].reason, 'cancel');
        assert.ok(reports[2].samples.some(s => s.kind === 'pointercancel' && s.trusted));
        assert.equal(reports[3].reason, 'dispose');
        assert.equal(reports[3].samples.at(-1).kind, 'end');
        assert.ok(reports[3].samples.some(s => s.kind === 'pointerdown' && s.trusted));
    }
}
