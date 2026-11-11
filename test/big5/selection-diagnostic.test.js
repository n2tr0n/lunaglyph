const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createSelectionTrace} = require('../../app/big5/selection-trace');
const {registerSelectionTraceIPC} = require('../../app/selection-trace-ipc');
const reportTurn = () => new Promise(resolve => setTimeout(resolve, 0));
function fixture(enabled = true, emitFailure = false) {
    class Target extends EventTarget {
        constructor() { super(); this.listeners = new Map(); }
        addEventListener(type, callback, options) { super.addEventListener(type, callback, options); this.listeners.set(type, callback); }
        removeEventListener(type, callback, options) { super.removeEventListener(type, callback, options); if (this.listeners.get(type) === callback) this.listeners.delete(type); }
    }
    const element = new Target(), owner = new Target(), documentTarget = new Target(), outline = {hidden: false, getBoundingClientRect: () => ({x: 10, y: 20, width: 30, height: 40})};
    element.contains = target => target === element;
    let frame, observer, clock = 0, disconnected = false; const reports = [];
    const trace = createSelectionTrace({enabled, element, owner, documentTarget, outline, eligible: () => true, now: () => ++clock,
        requestFrame: cb => { frame = cb; return 1; }, cancelFrame: () => { frame = null; },
        observe: cb => { observer = cb; return () => { disconnected = true; }; }, emit: r => { reports.push(r); if (emitFailure) throw Error('stdout failed'); }});
    function event(type, pointerId = 1, target = element, buttons = 1) { const e = new Event(type); Object.assign(e, {pointerId, button: 0, buttons, clientX: 3, clientY: 4, isPrimary: true}); target.dispatchEvent(e); }
    return {trace, event, owner, documentTarget, element, reports, mutate: () => observer?.(), frame: () => frame?.(), disconnected: () => disconnected, hasFrame: () => !!frame,
        listeners: () => element.listeners.size + owner.listeners.size + documentTarget.listeners.size, advance: ms => { clock += ms; }};
}
test('first drag records publication, DOM and frames before release, ignores other pointers and later drags', async () => {
    const f = fixture(); f.event('pointerdown'); f.event('pointermove', 2); f.event('gotpointercapture');
    f.trace.publication({documentEpoch: 0, selectionMode: 'rectangle', rectangle: {bounds: {x: 1, y: 2, columns: 3, rows: 4}}, cursor: {x: 0, y: 0}});
    f.mutate(); f.frame(); f.event('pointerup'); await reportTurn();
    const r = f.reports[0]; assert.equal(r.reason, 'release');
    assert.deepEqual(r.samples.map(s => s.kind), ['pointerdown', 'gotpointercapture', 'publication', 'outline', 'frame', 'pointerup', 'end']);
    assert.equal(r.samples[2].width, 30); assert.equal(r.samples[2].height, 80);
    assert.equal(r.samples[3].visible, true); assert.equal(f.hasFrame(), false); assert.equal(f.disconnected(), true);
    f.event('pointerdown'); f.event('pointerup'); assert.equal(f.reports.length, 1);
});
test('held route observers distinguish window, document and artwork pointer/mouse movement', async () => {
    const f = fixture(); f.event('pointerdown');
    f.event('pointermove', 1, f.owner); f.event('pointermove', 1, f.documentTarget); f.event('pointermove', 1, f.element);
    f.event('mousemove', 1, f.owner); f.event('mousemove', 1, f.documentTarget); f.event('mousemove', 1, f.element);
    f.event('pointermove', 2, f.owner); f.event('mousemove', 1, f.owner, 0);
    f.event('pointerup'); await reportTurn();
    const report = f.reports[0];
    assert.deepEqual(Object.fromEntries(Object.entries(report.counts).filter(([kind]) => kind.includes('move'))), {
        pointermove: 1, 'window-pointermove': 1, 'document-pointermove': 1,
        mousemove: 1, 'window-mousemove': 1, 'document-mousemove': 1
    });
    for (const [kind, target] of [['window-pointermove','other'], ['document-pointermove','other'], ['pointermove','artwork'],
        ['window-mousemove','other'], ['document-mousemove','other'], ['mousemove','artwork']])
        assert.ok(report.samples.some(sample => sample.kind === kind && sample.target === target), `${kind} must classify its route`);
});
test('route sample flood stays bounded without evicting artwork pointer evidence', async () => {
    const f = fixture(); f.event('pointerdown');
    for (let i = 0; i < 100; i++) f.event('pointermove', 1, f.owner);
    f.event('pointermove', 1, f.element); f.event('pointerup'); await reportTurn();
    const report = f.reports[0];
    assert.equal(report.counts['window-pointermove'], 100);
    assert.ok(report.samples.filter(sample => sample.kind === 'window-pointermove').length <= 32);
    assert.ok(report.samples.some(sample => sample.kind === 'pointermove' && sample.target === 'artwork'));
    assert.equal(report.observed, report.samples.length + report.dropped);
});
test('route retention budget does not consume the independent ordinary non-frame budget', async () => {
    const f = fixture(); f.event('pointerdown');
    for (let i = 0; i < 32; i++) f.event('pointermove', 1, f.owner);
    for (let i = 0; i < 191; i++) f.event('pointermove', 1, f.element);
    f.event('pointerup'); await reportTurn();
    const report = f.reports[0];
    assert.equal(report.samples.filter(sample => sample.kind === 'window-pointermove').length, 32);
    assert.equal(report.samples.filter(sample => sample.kind === 'pointermove').length, 191,
        'The 192 ordinary slots include pointerdown, leaving all 191 artwork moves retainable');
    assert.equal(report.dropped, 0);
});
test('normal launch installs no observer or frame loop and emits nothing', () => {
    const f = fixture(false); f.event('pointerdown'); f.mutate(); f.frame(); f.event('pointerup');
    assert.equal(f.hasFrame(), false); assert.deepEqual(f.reports, []);
});
test('unit publication geometry preserves two-cell glyph width without exporting identity', async () => {
    const f = fixture(); f.event('pointerdown');
    f.trace.publication({documentEpoch: 0, selectionMode: 'unit', cursor: {x: 0, y: 0},
        state: {columns: 2, rows: 1, cells: [{owner: 0, bytes: [164, 64], fg: 7, bg: 0, blink: false}, {owner: 0, bytes: null, fg: 7, bg: 0, blink: false}]}});
    f.event('pointerup'); await reportTurn();
    const sample = f.reports[0].samples.find(s => s.kind === 'publication');
    assert.equal(sample.width, 20); assert.equal(sample.height, 20);
    assert.equal(JSON.stringify(f.reports).includes('bytes'), false);
});
test('bounded storage retains release and end and reports dropped samples', async () => {
    const f = fixture(); f.event('pointerdown'); for (let i = 0; i < 1000; i++) f.event('pointermove');
    f.event('pointerup'); await reportTurn(); const r = f.reports[0];
    assert.ok(r.samples.length <= 258); assert.ok(r.dropped > 0); assert.equal(r.truncated, true);
    assert.deepEqual(r.samples.slice(-2).map(s => s.kind), ['pointerup', 'end']);
});
test('frame flood cannot consume non-frame retention and per-kind counts distinguish dropped moves', async () => {
    const f = fixture(); f.event('pointerdown');
    for (let i = 0; i < 1000; i++) f.frame();
    f.event('gotpointercapture'); f.event('pointermove');
    f.trace.publication({documentEpoch: 0, selectionMode: 'rectangle', rectangle: {bounds: {x: 1, y: 2, columns: 3, rows: 4}}, cursor: {x: 0, y: 0}});
    f.mutate(); f.event('pointerup'); await reportTurn();
    const r = f.reports[0];
    assert.ok(r.samples.some(s => s.kind === 'pointermove'));
    assert.ok(r.samples.some(s => s.kind === 'publication' && s.width === 30));
    assert.ok(r.samples.some(s => s.kind === 'outline'));
    assert.ok(r.samples.filter(s => s.kind === 'frame').length <= 32);
    assert.equal(r.counts.frame, 1000); assert.equal(r.counts.pointermove, 1);
    assert.equal(r.counts.publication, 1); assert.equal(r.counts.outline, 1);
    assert.equal(r.counts.gotpointercapture, 1); assert.equal(r.counts.pointerup, 1); assert.equal(r.counts.end, 1);
    assert.equal(Object.values(r.counts).reduce((a, b) => a + b, 0), r.observed);
    assert.equal(r.observed, r.samples.length + r.dropped);
});
test('unchanged frame samples use a 250ms heartbeat while counting every observed frame', async () => {
    const f = fixture(); f.event('pointerdown');
    for (let i = 0; i < 100; i++) f.frame();
    assert.equal(f.reports.length, 0);
    f.advance(250); f.frame();
    f.event('pointerup'); await reportTurn();
    const r = f.reports[0];
    assert.ok(r.samples.filter(s => s.kind === 'frame').length <= 2);
    assert.equal(r.counts.frame, 101);
});
test('duplicate terminal events cannot exceed the IPC bound', async () => {
    const f = fixture(); f.event('pointerdown'); for (let i = 0; i < 1000; i++) f.event('pointermove');
    f.event('pointerup'); f.event('pointercancel'); f.event('pointerup'); await reportTurn();
    assert.ok(f.reports[0].samples.length <= 258);
});
test('cancellation, capture loss, activation and disposal clean up without cross-document samples', async () => {
    for (const [action, reason] of [['pointercancel', 'cancel'], ['lostpointercapture', 'capture-loss'], ['activation', 'activation'], ['dispose', 'dispose']]) {
        const f = fixture(); f.trace.publication({documentEpoch: 0}); f.event('pointerdown');
        if (action === 'activation') f.trace.publication({documentEpoch: 1}); else if (action === 'dispose') f.trace.dispose(); else f.event(action);
        await reportTurn(); assert.equal(f.reports[0].reason, reason); assert.equal(f.hasFrame(), false); assert.equal(f.disconnected(), true);
        assert.equal(f.reports[0].samples.some(s => s.kind === 'publication'), false);
    }
});
test('diagnostic emission failures do not escape pointer handlers', async () => {
    const f = fixture(true, true); f.event('pointerdown'); f.event('pointerup'); await reportTurn(); assert.equal(f.reports.length, 1);
});
test('terminal write failures are contained including asynchronous stream errors', async () => {
    const {spawnSync} = require('node:child_process');
    const f = fixture(); f.event('pointerdown'); f.event('pointerup'); await reportTurn();
    for (const asynchronous of [false, true]) {
        const script = `const {Writable}=require('node:stream');
            const stream=new Writable({write(chunk,encoding,callback){${asynchronous ? 'setImmediate(()=>callback(Error("broken pipe")))' : 'callback(Error("broken pipe"))'};}});
            const original=Object.getOwnPropertyDescriptor(process,'stdout');
            Object.defineProperty(process,'stdout',{value:stream,configurable:true});
            const sender={mainFrame:{}}; const doc={backend:'big5',diagnoseSelection:true,win:{webContents:sender,isDestroyed:()=>false}};
            let handler;require('./app/selection-trace-ipc').registerSelectionTraceIPC({ipcMain:{on:(c,h)=>handler=h},getDocument:()=>doc});
            handler({sender,senderFrame:sender.mainFrame},{id:1,report:${JSON.stringify(f.reports[0])}});
            Object.defineProperty(process,'stdout',original);
            setImmediate(()=>{require('node:assert/strict').equal(stream.destroyed,true);});`;
        const child = spawnSync(process.execPath, ['-e', script], {encoding: 'utf8'});
        assert.equal(child.status, 0, `Production logging must not crash on broken stdout: ${child.stderr}`);
    }
});
test('main requires opt-in, exact sender/main frame and strict bounded privacy schema; accepts once only', async () => {
    const f = fixture(); f.event('pointerdown'); f.event('pointerup'); await reportTurn();
    const sender = {mainFrame: {}}, doc = {backend: 'big5', diagnoseSelection: true, win: {webContents: sender, isDestroyed: () => false}};
    let handle; const output = [];
    registerSelectionTraceIPC({ipcMain: {on: (channel, listener) => { assert.equal(channel, 'big5_selection_trace'); handle = listener; }}, getDocument: id => id === 1 ? doc : null, write: text => output.push(text)});
    const event = {sender, senderFrame: sender.mainFrame}, dto = {id: 1, report: f.reports[0]};
    for (const bad of [{...dto, extra: 'content'}, {...dto, report: {...dto.report, text: 'secret'}}, {...dto, report: {...dto.report, counts: {...dto.report.counts, secret: 1}}},
        {...dto, report: {...dto.report, counts: {...dto.report.counts, frame: -1}}}, {...dto, report: {...dto.report, counts: {...dto.report.counts, frame: dto.report.counts.frame + 1}}},
        {...dto, report: {...dto.report, samples: Array(10000).fill(dto.report.samples[0])}},
        {...dto, report: {...dto.report, samples: [{...dto.report.samples[0], bytes: [65]}]}}, {...dto, report: {...dto.report, samples: [{...dto.report.samples[0], target: 'secret'}]}}, {...dto, report: {...dto.report, dropped: Infinity}}, {...dto, report: {...dto.report, reason: 'private text'}}]) handle(event, bad);
    handle({sender: {}, senderFrame: sender.mainFrame}, dto); handle({sender, senderFrame: {}}, dto); handle({sender}, dto);
    doc.diagnoseSelection = false; handle(event, dto); doc.diagnoseSelection = true; assert.equal(output.length, 0);
    handle(event, dto); handle(event, dto); assert.equal(output.length, 1); assert.match(output[0], /SELECTION TIMING START/);
});
test('main rejects clone-surviving sample-array names and large extras before accepting valid dense input', async () => {
    const f = fixture(); f.event('pointerdown'); f.event('pointerup'); await reportTurn();
    for (const extra of ['private content', 'x'.repeat(1000000)]) {
        const report = structuredClone(f.reports[0]); report.samples.privateText = extra;
        const cloned = require('node:v8').deserialize(require('node:v8').serialize(report));
        assert.equal(cloned.samples.privateText, extra, 'Extra must actually survive the IPC-like clone boundary');
        assert.ok(JSON.stringify(cloned).length < 65536, 'Output JSON cap alone cannot catch received array extras');
        const sender = {mainFrame: {}}, doc = {backend: 'big5', diagnoseSelection: true, win: {webContents: sender, isDestroyed: () => false}};
        let handle; const output = [];
        registerSelectionTraceIPC({ipcMain: {on: (channel, listener) => { handle = listener; }}, getDocument: () => doc, write: text => output.push(text)});
        handle({sender, senderFrame: sender.mainFrame}, {id: 1, report: cloned});
        assert.equal(output.length, 0, 'Reject received named array content even if it would not enter output JSON');
        handle({sender, senderFrame: sender.mainFrame}, {id: 1, report: f.reports[0]});
        assert.equal(output.length, 1, 'Rejection must not consume the one allowed valid report');
    }
});
test('closed publication synchronously disposes armed/held/ending traces and clears finalization timer', () => {
    for (const phase of ['armed', 'held', 'ending']) {
        const f = fixture(), timers = new Set();
        const set = global.setTimeout, clear = global.clearTimeout;
        try {
            global.setTimeout = (...args) => { const timer = set(...args); timers.add(timer); return timer; };
            global.clearTimeout = timer => { timers.delete(timer); clear(timer); };
            f.trace.publication({documentEpoch: 0});
            if (phase !== 'armed') f.event('pointerdown');
            if (phase === 'ending') { f.event('pointerup'); assert.equal(timers.size, 1); }
            f.trace.publication({documentEpoch: 0, closed: true, selectionMode: 'rectangle', rectangle: {bounds: {x: 0, y: 0, columns: 1, rows: 1}}});
            assert.equal(f.listeners(), 0, 'Successful closed publication removes listeners before close-ready');
            assert.equal(f.hasFrame(), false); assert.equal(timers.size, 0);
            assert.equal(f.reports.length, phase === 'armed' ? 0 : 1, 'Held/ending report must emit in the publication call');
            if (phase !== 'armed') { assert.equal(f.disconnected(), true); assert.equal(f.reports[0].reason, 'dispose'); }
            f.event('pointerdown'); assert.equal(f.hasFrame(), false);
        } finally {
            for (const timer of timers) clear(timer);
            global.setTimeout = set; global.clearTimeout = clear; f.trace.dispose();
        }
    }
});
test('nonclosed publication after canceled close leaves the first trace available', async () => {
    const f = fixture(); f.trace.publication({documentEpoch: 0, closed: false});
    assert.ok(f.listeners() > 0); f.event('pointerdown'); f.event('pointerup'); await reportTurn();
    assert.equal(f.reports.length, 1); assert.equal(f.reports[0].reason, 'release');
});
