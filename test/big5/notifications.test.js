const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const modulePath = require.resolve('../../app/big5/panel');
const storePath = modulePath.replace(/panel\.js$/, 'notification-store.js');
function clock() {
    let time = 0, serial = 0; const jobs = new Map();
    return {now: () => time, setTimeout(fn, delay) { jobs.set(++serial, {fn, at: time + delay}); return serial; },
        clearTimeout(id) { jobs.delete(id); }, advance(ms) { const end = time + ms;
            while (true) { const next = [...jobs].sort((a, b) => a[1].at - b[1].at)[0]; if (!next || next[1].at > end) break;
                time = next[1].at; jobs.delete(next[0]); next[1].fn(); } time = end; }, pending: () => jobs.size};
}
test('notification store is available for bounded transient UI', () => assert.ok(fs.existsSync(storePath), 'missing notification store'));
test('exact thirty-second independent expiry, pause reasons and remaining lifetime', () => {
    assert.ok(fs.existsSync(storePath), 'missing notification store');
    const c = clock(), s = require(storePath).createNotificationStore({clock: c});
    s.push({message: 'first'}); c.advance(3000); s.push({message: 'second'}); c.advance(26999);
    assert.equal(s.snapshot().length, 2); c.advance(1); assert.deepEqual(s.snapshot().map(x => x.message), ['second']);
    s.pause('hover', true); c.advance(20000); s.pause('focus', true); s.pause('hover', false); c.advance(20000);
    assert.equal(s.snapshot().length, 1); s.pause('focus', false); c.advance(2999); assert.equal(s.snapshot().length, 1);
    c.advance(1); assert.equal(s.snapshot().length, 0); assert.equal(c.pending(), 0);
});
test('event updates deduplicate, repeated errors stack; bounded oldest-first eviction and text truncation', () => {
    assert.ok(fs.existsSync(storePath), 'missing notification store');
    const c = clock(), s = require(storePath).createNotificationStore({clock: c});
    const id = s.push({key: 'event-1', message: 'initial'}); c.advance(29000);
    assert.equal(s.push({key: 'event-1', message: 'expanded'}), id);
    s.push({message: 'expanded'}); assert.equal(s.snapshot().length, 2); c.advance(1000);
    assert.equal(s.snapshot().length, 1);
    for (let i = 0; i < 101; i++) s.push({message: String(i)});
    assert.equal(s.snapshot().length, 100); assert.equal(s.snapshot()[0].message, '1'); assert.equal(s.snapshot().at(-1).message, '100');
    s.push({message: 'x'.repeat(20000)}); assert.ok(s.snapshot().at(-1).message.length <= 16384); assert.match(s.snapshot().at(-1).message, /truncated/);
    assert.equal(c.pending(), 1, 'one scheduler, not an unbounded timer per entry');
    s.push({message: ''}); assert.equal(s.snapshot().length, 100);
    s.dismiss(s.snapshot()[0].id); assert.equal(s.snapshot().length, 99); s.clear(); assert.equal(s.snapshot().length, 0); assert.equal(c.pending(), 0);
});
test('dispose stops publication and timers and ignores late pushes', () => {
    assert.ok(fs.existsSync(storePath), 'missing notification store');
    const c = clock(), s = require(storePath).createNotificationStore({clock: c}); let changes = 0;
    s.subscribe(() => changes++); s.push({message: 'a'}); s.dispose(); const count = changes;
    c.advance(100000); s.push({message: 'late'}); assert.equal(changes, count); assert.equal(c.pending(), 0); assert.equal(s.snapshot().length, 0);
});
test('messages added while paused receive a full remaining lifetime on resume', () => {
    const c = clock(), s = require(storePath).createNotificationStore({clock: c});
    s.push({message: 'older'}); c.advance(3000); s.pause('reading', true); c.advance(20000);
    s.push({message: 'new while reading'}); c.advance(20000); s.pause('reading', false);
    c.advance(26999); assert.equal(s.snapshot().length, 2); c.advance(1); assert.deepEqual(s.snapshot().map(e => e.message), ['new while reading']);
    c.advance(2999); assert.equal(s.snapshot().length, 1); c.advance(1); assert.equal(s.snapshot().length, 0);
});
test('a failing notification subscriber cannot falsify a committed edit or throw from error reporting', async () => {
    const c = clock(), store = require(storePath).createNotificationStore({clock: c});
    store.subscribe(entries => { if (entries.length) throw Error('notification view unavailable'); });
    const {createSession} = require('../../app/big5/session'), {profile, rendering} = require('./helpers');
    const p = profile();
    const session = createSession({profile: p, rendering: rendering(), io: {},
        notify: value => { if (value.inputFeedback.length) store.push({message: 'Input substituted'}); },
        renderer: {glyphStatus: () => ({available: true}), async render(state) { return {state}; }}});
    const result = await session.dispatch({type: 'commitText', text: '😀', documentEpoch: 0});
    assert.equal(result.ok, true, 'Notification failure must not report a committed edit as rejected');
    assert.equal(result.changed, true); assert.deepEqual(session.snapshot().state.cells[0].bytes, [63]);
    assert.equal(session.snapshot().canUndo, true);
    assert.doesNotThrow(() => store.push({message: 'Queued operation failed'}));
    await session.dispatch({type: 'undo'}); assert.deepEqual(session.snapshot().state.cells[0].bytes, [32]);
    store.dispose();
});
