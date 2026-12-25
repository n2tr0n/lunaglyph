const test = require('node:test');
const assert = require('node:assert/strict');
const file = '../../app/big5/personal-bank-lifecycle';
const gate = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return {promise, resolve}; };
function setup({phase = 'unsaved', decision = false, finishStroke = async () => {}, wait = async () => {}} = {}) {
    let current = true, prompts = 0, discards = 0, disposed = 0;
    const client = {snapshot: () => ({phase}), idle: wait, discard() { discards++; phase = 'ready'; }, dispose() { disposed++; }};
    const lifecycle = require(file).createPersonalBankLifecycle({client, finishStroke, isCurrent: () => current,
        confirmDiscard: async () => { prompts++; return typeof decision === 'function' ? decision() : decision; }});
    return {client, lifecycle, counts: () => ({prompts, discards, disposed}), activate: () => { current = false; }};
}
test('stay_prevents_open_close_and_resource_replace', async () => {
    for (const action of ['open', 'revert', 'close', 'resolveResources']) {
        const f = setup(); let dispatched = false;
        if (await f.lifecycle.beforeLeave()) dispatched = action;
        assert.equal(dispatched, false); assert.equal(f.client.snapshot().phase, 'unsaved'); assert.equal(f.counts().discards, 0);
    }
});
test('discard_precedes_artwork_save_prompt; canceled artwork close keeps client usable', async () => {
    const order = [], f = setup({decision: () => { order.push('personal'); return true; }});
    if (await f.lifecycle.beforeLeave()) { assert.equal(f.client.snapshot().phase, 'ready'); order.push('artwork'); }
    assert.deepEqual(order, ['personal', 'artwork']); assert.equal(f.counts().disposed, 0);
    assert.equal(await f.lifecycle.beforeLeave(), true); assert.equal(f.counts().prompts, 1);
});
test('gated_write_drains_before_close_ready and simultaneous leaves share one safe decision', async () => {
    const held = gate(), f = setup({wait: () => held.promise, decision: true}); let ready = false;
    const one = f.lifecycle.beforeLeave().then(allowed => { ready = allowed; });
    const two = f.lifecycle.beforeLeave(); await Promise.resolve(); assert.equal(ready, false); assert.equal(f.counts().prompts, 0);
    held.resolve(); await one; assert.equal(await two, true); assert.equal(ready, true); assert.equal(f.counts().prompts, 1);
});
test('canceled_leave_keeps_client_usable and listeners owned until retirement', async () => {
    const f = setup(); assert.equal(await f.lifecycle.beforeLeave(), false); assert.equal(await f.lifecycle.beforeLeave(), false);
    assert.equal(f.counts().prompts, 2); assert.equal(f.counts().disposed, 0);
    f.lifecycle.retire(); f.lifecycle.retire(); assert.equal(f.counts().disposed, 1); assert.equal(await f.lifecycle.beforeLeave(), false);
});
test('old_profile_callbacks_cannot_assign or discard after stroke drain/late confirmation', async () => {
    const held = gate(), f = setup({finishStroke: () => held.promise, decision: true});
    const leaving = f.lifecycle.beforeLeave(); f.activate(); held.resolve(); assert.equal(await leaving, false); assert.equal(f.counts().prompts, 0);
    const answer = gate(), late = setup({decision: () => answer.promise});
    const prompt = late.lifecycle.beforeLeave(); await new Promise(resolve => setImmediate(resolve)); late.activate(); answer.resolve(true);
    assert.equal(await prompt, false); assert.equal(late.counts().discards, 0);
});

test('uncertain transfer departure waits, defaults to Stay, and never discards', async () => {
    const held = gate(), late = gate();
    let decide = () => false, prompts = 0, discards = 0, disposed = 0;
    const client = {snapshot: () => ({phase: 'unsaved', uncertainTransfer: true}),
        idle: () => held.promise, discard: () => { discards++; }, dispose: () => { disposed++; }};
    const options = {client, finishStroke: async () => {}, isCurrent: () => true,
        confirmDiscard: () => assert.fail('uncertainty is not a failed write'),
        confirmLeaveUnresolved: () => { prompts++; return decide(); }};
    const create = require(file).createPersonalBankLifecycle, lifecycle = create(options);
    const leaving = lifecycle.beforeLeave();
    await Promise.resolve(); assert.equal(prompts, 0);
    held.resolve(); assert.equal(await leaving, false);
    decide = () => true;
    assert.equal(await lifecycle.beforeLeave(), true); assert.equal(discards, 0);
    decide = () => late.promise;
    const retiring = lifecycle.beforeLeave();
    await new Promise(resolve => setImmediate(resolve)); lifecycle.retire(); late.resolve(true);
    assert.equal(await retiring, false); assert.equal(disposed, 1); assert.equal(discards, 0);
    assert.equal(await create({...options, confirmLeaveUnresolved: undefined}).beforeLeave(), false);
});
