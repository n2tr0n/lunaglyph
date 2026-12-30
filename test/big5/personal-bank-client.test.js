const test = require('node:test');
const assert = require('node:assert/strict');
const {emptyPersonalProfile, reducePersonalBanks} = require('../../app/big5/personal-banks');
const file = '../../app/big5/personal-bank-client';
const hash = 'a'.repeat(64), subscriptionId = 'b'.repeat(32), bankId = 'c'.repeat(32);
const gate = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return {promise, resolve}; };
function setup(initial = emptyPersonalProfile()) {
    let state = initial, listener, mode = null, calls = [], saved = new Map(), removed = 0;
    const transport = {
        subscribe: async () => ({ok: true, subscriptionId, profileHash: hash, state}),
        onChanged: fn => { listener = fn; return () => { listener = null; removed++; }; },
        unsubscribe: async () => ({ok: true}),
        async mutate(request) {
            calls.push(request);
            if (saved.has(request.requestId)) return saved.get(request.requestId);
            if (mode) return mode(request);
            if (request.expectedRevision !== state.revision) return {ok: false, error: {code: 'PERSONAL_BANK_CONFLICT', message: 'stale'}, state};
            state = reducePersonalBanks(state, request.operation, {createBankId: () => bankId}).state;
            const result = {ok: true, subscriptionId, profileHash: hash, requestId: request.requestId, state};
            saved.set(request.requestId, result); return result;
        }
    };
    const client = require(file).createPersonalBankClient({profileHash: hash, transport,
        lookupEntry: key => ['41', '42', 'a440'].includes(key) ? {available: true} : null, publish() {}});
    return {client, transport, calls, saved, setMode: fn => { mode = fn; }, state: () => state,
        peer(value) { state = value; listener?.({subscriptionId, profileHash: hash, state}); }, removed: () => removed};
}
test('newer_publication_cannot_replace_unsaved_proposal', async () => {
    const f = setup(); await f.client.start();
    f.setMode(async () => ({ok: false, error: {code: 'PERSONAL_BANK_SAVE_FAILED', message: 'disk full'}}));
    assert.equal((await f.client.submit({type: 'favouriteAdd', key: '41'})).ok, false);
    f.peer({...emptyPersonalProfile(), revision: 3, favourites: ['42']});
    assert.deepEqual(f.client.snapshot().canonical.favourites, ['42']);
    assert.deepEqual(f.client.snapshot().effective.favourites, ['41']);
    assert.match(f.client.snapshot().feedback, /disk full/);
    assert.equal((await f.client.submit({type: 'favouriteAdd', key: '42'})).ok, false);
    assert.equal(f.calls.length, 1);
    f.client.discard(); assert.deepEqual(f.client.snapshot().effective.favourites, ['42']);
});
test('initial_read_cannot_roll_back_new_revision', async () => {
    const f = setup(), read = gate(); f.transport.subscribe = () => read.promise;
    const starting = f.client.start();
    f.peer({...emptyPersonalProfile(), revision: 4, favourites: ['42']});
    read.resolve({ok: true, subscriptionId, profileHash: hash, state: emptyPersonalProfile()}); await starting;
    assert.equal(f.client.snapshot().canonical.revision, 4);
    assert.deepEqual(f.client.snapshot().effective.favourites, ['42']);
});
test('retry_recaptures_revision_not_target', async () => {
    const initial = reducePersonalBanks(emptyPersonalProfile(), {type: 'createBank', name: 'Lines'}, {createBankId: () => bankId}).state;
    const f = setup(initial); await f.client.start();
    const deleted = {...emptyPersonalProfile(), revision: 2};
    f.setMode(async () => ({ok: false, error: {code: 'PERSONAL_BANK_CONFLICT', message: 'stale'}, state: deleted}));
    await f.client.submit({type: 'assignSlot', bankId, slot: 2, key: '41'});
    const result = await f.client.retry();
    assert.equal(result.error.code, 'PERSONAL_BANK_TARGET_MISSING'); assert.equal(f.calls.length, 1);
    assert.equal(f.client.snapshot().effective.banks[0].slots[2], '41');
    f.client.discard(); assert.equal(f.client.snapshot().effective.banks.length, 0);
});
test('known failure retry uses new request and refreshed revision; captures input before waits', async () => {
    const f = setup(), held = gate(); await f.client.start(); f.setMode(() => held.promise);
    const op = {type: 'favouriteAdd', key: '41'}, submitting = f.client.submit(op); op.key = '42';
    await Promise.resolve();
    held.resolve({ok: false, error: {code: 'PERSONAL_BANK_CONFLICT', message: 'stale'}, state: {...emptyPersonalProfile(), revision: 2}});
    await submitting; f.peer({...emptyPersonalProfile(), revision: 3}); f.setMode(null);
    assert.equal((await f.client.retry()).ok, true);
    assert.notEqual(f.calls[0].requestId, f.calls[1].requestId); assert.equal(f.calls[1].expectedRevision, 3);
    assert.equal(f.calls[1].operation.key, '41'); assert.deepEqual(f.client.snapshot().effective.favourites, ['41']);
});
test('unknown_outcome_retransmits_same_request', async () => {
    const f = setup(); await f.client.start();
    f.setMode(async request => {
        const state = {...emptyPersonalProfile(), revision: 1, favourites: ['41']};
        f.saved.set(request.requestId, {ok: true, subscriptionId, profileHash: hash, requestId: request.requestId, state});
        f.peer(state); throw Error('reply lost');
    });
    await f.client.submit({type: 'favouriteAdd', key: '41'});
    assert.equal(f.client.snapshot().phase, 'unsaved');
    assert.equal((await f.client.retry()).ok, true);
    assert.deepEqual(f.calls[0], f.calls[1]); assert.equal(f.client.snapshot().canonical.revision, 1);
});
test('failed_create_uses_only_local_draft_id', async () => {
    const f = setup(); await f.client.start();
    f.setMode(async () => ({ok: false, error: {code: 'PERSONAL_BANK_SAVE_FAILED', message: 'disk'}}));
    await f.client.submit({type: 'createBank', name: 'My lines'});
    const draft = f.client.snapshot().effective.banks[0].id;
    await f.client.setLocalNavigation({kind: 'custom', bankId: draft, page: 0});
    assert.equal(f.calls.length, 1); assert.equal(f.client.snapshot().localNavigation.bankId, draft);
    f.setMode(null); await f.client.retry();
    assert.deepEqual(f.calls[1].operation, {type: 'createBank', name: 'My lines'});
    assert.equal(f.client.snapshot().localNavigation.bankId, bankId); assert.notEqual(draft, bankId);
});
test('navigation_publication_does_not_jump_peer; deletion fallback and pages clamp', async () => {
    const f = setup(); await f.client.start();
    await f.client.setLocalNavigation({kind: 'favourites', bankId: null, page: 0});
    f.peer({...emptyPersonalProfile(), revision: 3, navigation: {kind: 'fixed', bankId: null, page: 0}});
    assert.equal(f.client.snapshot().localNavigation.kind, 'favourites');
    await f.client.submit({type: 'createBank', name: 'Lines'});
    await f.client.setLocalNavigation({kind: 'custom', bankId, page: 0});
    f.peer({...emptyPersonalProfile(), revision: 6});
    assert.deepEqual(f.client.snapshot().localNavigation, {kind: 'favourites', bankId: null, page: 0});
});
test('rapid bank changes persist the latest selection after the in-flight save', async () => {
    const secondId = 'd'.repeat(32);
    const initial = {...emptyPersonalProfile(), banks: [
        {id: bankId, name: 'First', slots: Array(12).fill(null)},
        {id: secondId, name: 'Second', slots: Array(12).fill(null)}
    ]};
    const f = setup(initial), hold = gate();
    await f.client.start();
    const navigate = id => ({kind: 'custom', bankId: id, page: 0});
    f.setMode(async request => {
        await hold.promise;
        const state = {...initial, navigation: navigate(bankId), revision: 1};
        f.peer(state);
        return {ok: true, profileHash: hash, subscriptionId, requestId: request.requestId, state};
    });
    const saving = f.client.setLocalNavigation(navigate(bankId));
    await f.client.setLocalNavigation(navigate(secondId));
    assert.deepEqual(f.client.snapshot().localNavigation, navigate(secondId));
    f.setMode(null);
    hold.resolve();
    await saving;
    await f.client.idle();
    assert.deepEqual(f.state().navigation, navigate(secondId));
});
test('duplicate publication cannot clear another pending attempt; invalid state/ownership never admitted', async () => {
    const f = setup(); await f.client.start(); await f.client.submit({type: 'favouriteAdd', key: '41'});
    const held = gate(); f.setMode(() => held.promise);
    const pending = f.client.submit({type: 'favouriteAdd', key: '42'});
    f.peer(f.state()); assert.equal(f.client.snapshot().phase, 'saving');
    held.resolve({ok: true, subscriptionId: 'd'.repeat(32), profileHash: hash, requestId: f.calls.at(-1).requestId, state: {...f.state(), revision: 2}});
    assert.equal((await pending).ok, false); assert.equal(f.client.snapshot().phase, 'unsaved');
    const invalid = setup(); invalid.transport.subscribe = async () => ({ok: true, subscriptionId, profileHash: hash, state: {broken: true}});
    assert.equal((await invalid.client.start()).ok, false); assert.equal(invalid.client.snapshot().phase, 'invalid');
    assert.equal((await invalid.client.submit({type: 'createBank', name: 'repair'})).ok, false); assert.equal(invalid.calls.length, 0);
});
test('availability ingress and retirement preserve captured admitted write but silence publication', async () => {
    const f = setup(); await f.client.start();
    assert.equal((await f.client.submit({type: 'favouriteAdd', key: 'a441'})).ok, false); assert.equal(f.calls.length, 0);
    const held = gate(); f.setMode(() => held.promise);
    const saving = f.client.submit({type: 'favouriteAdd', key: '41'});
    f.client.dispose(); assert.equal(f.removed(), 1);
    held.resolve({ok: true, subscriptionId, profileHash: hash, requestId: f.calls[0].requestId, state: {...emptyPersonalProfile(), revision: 1, favourites: ['41']}});
    await saving; await f.client.idle();
    assert.equal((await f.client.submit({type: 'favouriteAdd', key: '42'})).ok, false);
});

const slots = ['41','42','43','44','45','46','47','48','49','4a','4b','4c'];
const cut = sourceSlots => ({type: 'transferFavourites', mode: 'cut', name: 'Lines', sourceSlots});
const owned = request => ({profileHash: hash, subscriptionId, requestId: request.requestId});
const savedCut = {revision: 1, favourites: ['4d'], banks: [{id: bankId, name: 'Lines', slots}], navigation: emptyPersonalProfile().navigation};

test('transfer never publishes a proposal or an early broadcast as confirmation', async () => {
    const before = {...emptyPersonalProfile(), favourites: [...slots, '4d']};
    const f = setup(before), held = gate(); await f.client.start(); f.setMode(() => held.promise);
    const response = f.client.submit(cut(slots));
    assert.deepEqual(f.client.snapshot().effective, before);
    f.peer(savedCut);
    assert.deepEqual(f.client.snapshot().effective, before);
    held.resolve({ok: true, ...owned(f.calls[0]), state: savedCut});
    assert.equal((await response).ok, true);
    assert.deepEqual(f.client.snapshot().effective, savedCut);
});

test('known transfer retry rechecks captured slots and carries forward peer changes only beyond them', async () => {
    for (const changed of [false, true]) {
        const source = changed ? ['41', ...Array(11).fill(null)] : slots;
        const before = {...emptyPersonalProfile(), favourites: changed ? ['41'] : [...slots, '4d']};
        const f = setup(before); await f.client.start();
        f.setMode(request => ({ok: false, ...owned(request), error: {code: 'PERSONAL_BANK_SAVE_FAILED', message: 'disk'}, state: before}));
        assert.equal((await f.client.submit(cut(source))).ok, false);
        assert.deepEqual(f.client.snapshot().effective, before);
        assert.equal(f.client.snapshot().uncertainTransfer, false);
        const peer = {...before, revision: 1, favourites: [...before.favourites, '4e']};
        f.peer(peer); f.setMode(null);
        const result = await f.client.retry();
        if (changed) {
            assert.equal(result.error.code, 'PERSONAL_BANK_CONFLICT'); assert.equal(f.calls.length, 1);
            f.client.discard(); assert.equal(f.client.snapshot().phase, 'ready');
            assert.deepEqual(f.client.snapshot().effective, peer);
        } else {
            assert.equal(result.ok, true); assert.notEqual(f.calls[1].requestId, f.calls[0].requestId);
            assert.equal(f.calls[1].expectedRevision, 1);
            assert.deepEqual(f.calls[1].operation, f.calls[0].operation);
            assert.deepEqual(result.state.favourites, ['4d', '4e']);
        }
    }
});

test('uncertain transfer keeps the same receipt and does not roll back newer peer state', async () => {
    for (const reply of [
        () => { throw Error('lost'); }, () => undefined,
        () => { throw Object.assign(Error('transport rejection is not a receipt'), {known: true}); },
        () => ({ok: false, error: {code: 'PERSONAL_BANK_SAVE_FAILED', message: 'uncorrelated'}}),
        request => ({ok: false, ...owned(request), error: Object.assign([], {code: 'PERSONAL_BANK_SAVE_FAILED', message: 'not a record'})}),
        request => ({ok: false, ...owned(request), error: {code: 'PERSONAL_BANK_SAVE_FAILED', message: 'unexpected fields'}, extra: true}),
        request => ({ok: true, ...owned(request), state: {bad: true}})
    ]) {
        const before = {...emptyPersonalProfile(), favourites: [...slots, '4d']};
        const f = setup(before); await f.client.start();
        const newer = {...savedCut, revision: 2, favourites: ['4d', '4e']};
        f.setMode(request => {
            f.saved.set(request.requestId, {ok: true, ...owned(request), state: savedCut});
            f.peer(savedCut); f.peer(newer); return reply(request);
        });
        assert.equal((await f.client.submit(cut(slots))).ok, false);
        assert.equal(f.client.snapshot().uncertainTransfer, true);
        assert.deepEqual(f.client.snapshot().effective, before);
        f.client.discard();
        assert.equal(f.client.snapshot().phase, 'unsaved');
        assert.equal((await f.client.submit(cut(slots))).ok, false);
        assert.equal((await f.client.retry()).ok, true);
        assert.deepEqual(f.calls[1], f.calls[0]);
        assert.deepEqual(f.client.snapshot().effective, newer);
    }
});

test('uncertain delivery can become a confirmed noncommit before a fresh retry', async () => {
    const before = {...emptyPersonalProfile(), favourites: ['41']}, f = setup(before); await f.client.start();
    f.setMode(() => { throw Error('not delivered'); });
    await f.client.submit(cut(['41', ...Array(11).fill(null)]));
    f.setMode(request => ({ok: false, ...owned(request), error: {code: 'PERSONAL_BANK_SAVE_FAILED', message: 'disk'}, state: before}));
    await f.client.retry();
    assert.deepEqual(f.calls[0], f.calls[1]); assert.equal(f.client.snapshot().uncertainTransfer, false);
    f.setMode(null);
    assert.equal((await f.client.retry()).ok, true); assert.notEqual(f.calls[1].requestId, f.calls[2].requestId);
});
