const test = require("node:test"), assert = require("node:assert/strict"), {EventEmitter} = require("node:events");
const fs = require("node:fs"), path = require("node:path");
const file = path.resolve(__dirname, "../../app/big5-personal-bank-ipc.js");
const api = fs.existsSync(file) ? require(file) : {};
const {createBig5PreferenceStore} = require("../../app/big5/preference-store");
const hash = "a".repeat(64), otherHash = "b".repeat(64);
function setup(ioOptions = {}, serviceOptions = {}) {
    assert.equal(typeof api.registerPersonalBankIPC, "function", "Personal-bank main IPC must be implemented");
    const handlers = {}, docs = {}, preferences = {}, messages = [];
    const ipcMain = {handle: (name, fn) => { handlers[name] = fn; }, removeHandler: name => { delete handlers[name]; }};
    const store = createBig5PreferenceStore({file: "prefs", preferences, io: {random: () => "owned", createExclusive: async () => {}, write: async () => {}, commitSync() {}, unlink: async () => {}, ...ioOptions}});
    const service = api.registerPersonalBankIPC({ipcMain, getDocument: id => docs[id], read: store.readPersonalBanks, mutate: store.mutatePersonalBanks, lookupProfile: () => null, ...serviceOptions});
    function window(id) {
        const sender = new EventEmitter(); sender.mainFrame = {}; sender.send = (channel, data) => messages.push({id, channel, data});
        const win = new EventEmitter(); win.webContents = sender; win.isDestroyed = () => false;
        docs[id] = {backend: "big5", win}; return {sender, win, event: {sender, senderFrame: sender.mainFrame}, id};
    }
    const first = window(1), second = window(2), third = window(3);
    const call = (name, win, payload) => handlers[`big5_personal_banks_${name}`](win.event, {id: win.id, ...payload});
    return {handlers, docs, store, preferences, messages, first, second, third, call, service, ipcMain};
}
const request = (sub, key = "41", requestId = "c".repeat(32), expectedRevision = 0) => ({subscriptionId: sub.subscriptionId, requestId, expectedRevision, operation: {type: "favouriteAdd", key}});

test("owned same-profile subscriptions receive only canonical saved revisions", async () => {
    const s = setup();
    const a = await s.call("subscribe", s.first, {profileHash: hash});
    const b = await s.call("subscribe", s.second, {profileHash: hash});
    await s.call("subscribe", s.third, {profileHash: otherHash});
    assert.equal(a.ok, true); assert.match(a.subscriptionId, /^[0-9a-f]{32}$/); assert.notEqual(a.subscriptionId, b.subscriptionId);
    const result = await s.call("mutate", s.first, request(a));
    assert.equal(result.ok, true); assert.deepEqual(result.state.favourites, ["41"]);
    assert.deepEqual(s.messages.map(m => m.id).sort(), [1, 2]);
    assert.ok(s.messages.every(m => m.data.profileHash === hash && m.data.state.revision === 1));
    s.service.dispose(); assert.equal(Object.keys(s.handlers).length, 0);
});

test("clearing Favorites saves and publishes one empty collection", async () => {
    const s = setup();
    const sub = await s.call("subscribe", s.first, {profileHash: hash});
    await s.call("subscribe", s.second, {profileHash: hash});
    await s.call("mutate", s.first, request(sub, "41"));
    s.messages.length = 0;
    const result = await s.call("mutate", s.first, {...request(sub, "41", "d".repeat(32), 1),
        operation: {type: "clearFavourites", sourceFavourites: ["41"]}});
    assert.equal(result.ok, true, result.error?.message);
    assert.deepEqual(s.store.readPersonalBanks(hash).favourites, []);
    assert.deepEqual(s.messages.map(message => [message.id, message.data.state.revision, message.data.state.favourites]),
        [[1, 2, []], [2, 2, []]]);
    s.service.dispose();
});

test("named-bank slot moves persist and publish through the normal edit channel", async () => {
    const s = setup(), bankId = "1".repeat(32);
    await s.store.mutatePersonalBanks(hash, {expectedRevision: 0, operation: {type: "createBank", name: "Slots"}},
        {createBankId: () => bankId});
    await s.store.mutatePersonalBanks(hash, {expectedRevision: 1, operation: {type: "assignSlot", bankId, slot: 0, key: "41"}});
    const sub = await s.call("subscribe", s.first, {profileHash: hash});
    const value = {...request(sub, "41", "d".repeat(32), 2),
        operation: {type: "reorderSlots", bankId, fromSlot: 0, toSlot: 11, sourceSlots: [...sub.state.banks[0].slots]}};
    const result = await s.call("mutate", s.first, value);
    assert.equal(result.ok, true, result.error?.message);
    const slots = [...Array(11).fill(null), "41"];
    assert.deepEqual(s.store.readPersonalBanks(hash).banks[0].slots, slots);
    assert.deepEqual(s.messages.at(-1).data.state.banks[0].slots, slots);
    s.service.dispose();
});

test("closed cleanup never reads destroyed BrowserWindow webContents and removes both observers", async () => {
    const s = setup(); await s.call("subscribe", s.first, {profileHash: hash});
    Object.defineProperty(s.first.win, "webContents", {get() { throw Error("Object has been destroyed"); }});
    assert.doesNotThrow(() => s.first.win.emit("closed"));
    assert.equal(s.first.sender.listenerCount("destroyed"), 0);
    assert.equal(s.first.win.listenerCount("closed"), 0);
    s.service.dispose();
});

test("wire size includes untrimmed names and refuses oversized valid operations before persistence", async () => {
    let writes = 0;
    const s = setup({write: async () => { writes++; }}), sub = await s.call('subscribe', s.first, {profileHash: hash});
    const result = await s.call('mutate', s.first, {...request(sub), operation: {type: 'createBank', name: ' '.repeat(20000) + 'X'}});
    assert.equal(result.error?.code, 'PERSONAL_BANK_LIMIT');
    assert.equal(writes, 0); assert.equal(s.messages.length, 0); assert.equal(s.store.readPersonalBanks(hash).revision, 0);
    let reads = 0;
    const navigation = {kind: 'fixed', bankId: null, page: 0};
    Object.defineProperty(navigation, 'page', {enumerable: true, get() { reads++; return 0; }});
    assert.equal((await s.call('mutate', s.first, {...request(sub), operation: {type: 'navigate', navigation}})).error.code, 'PERSONAL_BANK_INVALID');
    assert.equal(reads, 0); assert.equal(writes, 0);
});

test("duplicate request IDs return their prior result without replay; altered payload is refused", async () => {
    const s = setup(), a = await s.call("subscribe", s.first, {profileHash: hash});
    const original = request(a), first = await s.call("mutate", s.first, original);
    assert.deepEqual(await s.call("mutate", s.first, original), first);
    const changed = await s.call("mutate", s.first, {...original, operation: {type: "favouriteAdd", key: "42"}});
    assert.equal(changed.error.code, "PERSONAL_BANK_INVALID");
    assert.deepEqual(s.store.readPersonalBanks(hash).favourites, ["41"]); assert.equal(s.messages.length, 1);
});

test("stale competitor includes latest canonical data rather than overwriting it", async () => {
    const s = setup(), a = await s.call("subscribe", s.first, {profileHash: hash}), b = await s.call("subscribe", s.second, {profileHash: hash});
    await s.call("mutate", s.first, request(a));
    const conflict = await s.call("mutate", s.second, request(b, "42"));
    assert.equal(conflict.error.code, "PERSONAL_BANK_CONFLICT"); assert.deepEqual(conflict.state.favourites, ["41"]);
});

test("wrong frame, hidden/accessor fields and cross-window subscriptions never persist", async () => {
    const s = setup(), a = await s.call("subscribe", s.first, {profileHash: hash}); let reads = 0;
    const original = {id: 1, ...request(a)}, hidden = {...original}; Object.defineProperty(hidden, "extra", {value: true});
    const accessor = {...original}; Object.defineProperty(accessor, "operation", {enumerable: true, get() { reads++; return original.operation; }});
    for (const value of [hidden, accessor, {...original, extra: true}, {...original, expectedRevision: -1}, {...original, requestId: "x".repeat(32)},
        {...original, operation: {type: "createBank", name: "a".repeat(17000)}}]) assert.equal((await s.handlers.big5_personal_banks_mutate(s.first.event, value)).ok, false);
    assert.equal((await s.call("mutate", s.second, original)).error.code, "UNAUTHORIZED");
    s.first.event.senderFrame = {}; assert.equal((await s.call("mutate", s.first, original)).error.code, "UNAUTHORIZED");
    delete s.first.event.senderFrame; assert.equal((await s.call("subscribe", s.first, {profileHash: hash})).error.code, "UNAUTHORIZED");
    assert.equal(reads, 0); assert.deepEqual(s.store.readPersonalBanks(hash).favourites, []);
});

test("subscription replacement during a gated write revokes old commit ownership", async () => {
    let entered, release; const reached = new Promise(resolve => { entered = resolve; }), gate = new Promise(resolve => { release = resolve; });
    const s = setup({write: async () => { entered(); await gate; }}), a = await s.call("subscribe", s.first, {profileHash: hash});
    const pending = s.call("mutate", s.first, request(a)); await reached;
    const replacement = await s.call("subscribe", s.first, {profileHash: otherHash});
    release(); assert.equal((await pending).error.code, "UNAUTHORIZED");
    assert.deepEqual(s.store.readPersonalBanks(hash).favourites, []);
    await s.call("unsubscribe", s.first, {subscriptionId: a.subscriptionId});
    assert.equal((await s.call("mutate", s.first, request(replacement))).ok, true, "Late old unsubscribe cannot retire a newer subscription");
});

test("replaced document cannot receive read result or commit and destruction removes listeners", async () => {
    const s = setup(), a = await s.call("subscribe", s.first, {profileHash: hash});
    s.docs[1] = {...s.docs[1]};
    assert.equal((await s.call("mutate", s.first, request(a))).error.code, "UNAUTHORIZED");
    s.first.win.emit("closed"); assert.equal(s.first.win.listenerCount("closed"), 0);
    s.second.sender.emit("destroyed"); assert.equal(s.second.sender.listenerCount("destroyed"), 0);
    s.service.dispose();
});

test("changing the window on an otherwise identical document revokes queued commit", async () => {
    let entered, release; const reached = new Promise(resolve => { entered = resolve; }), gate = new Promise(resolve => { release = resolve; });
    const s = setup({write: async () => { entered(); await gate; }}), a = await s.call("subscribe", s.first, {profileHash: hash});
    const pending = s.call("mutate", s.first, request(a)); await reached;
    s.docs[1].win = s.second.win; release();
    const result = await pending; assert.equal(result.ok, false, "Replacing the owning window must revoke persistence");
    assert.equal(result.error.code, "UNAUTHORIZED"); assert.deepEqual(s.store.readPersonalBanks(hash).favourites, []);
});

test("duplicate in-flight attempt shares one commit and does not change captured operation", async () => {
    let entered, release, commits = 0; const reached = new Promise(resolve => { entered = resolve; }), gate = new Promise(resolve => { release = resolve; });
    const s = setup({write: async () => { entered(); await gate; }, commitSync: () => { commits++; }});
    const a = await s.call("subscribe", s.first, {profileHash: hash}), value = request(a);
    const first = s.call("mutate", s.first, value); await reached;
    const duplicate = s.call("mutate", s.first, request(a)); value.operation.key = "42";
    release(); assert.deepEqual(await first, await duplicate); assert.equal(commits, 1);
    assert.deepEqual(s.store.readPersonalBanks(hash).favourites, ["41"]);
});

test("trusted profile rejects new undeclared identities while retained entries can be removed", async () => {
    const s = setup({}, {lookupProfile: () => require("./helpers").profile()});
    const a = await s.call("subscribe", s.first, {profileHash: hash});
    assert.equal((await s.call("mutate", s.first, request(a, "8140"))).error.code, "PERSONAL_BANK_INVALID");
    assert.deepEqual(s.store.readPersonalBanks(hash).favourites, []);
    const accepted = await s.call("mutate", s.first, request(a, "a451", "d".repeat(32)));
    assert.equal(accepted.ok, true); assert.deepEqual(accepted.state.favourites, ["a451"]);
});

test("post-commit lost ownership refuses acknowledgement but still publishes durable state to peers", async () => {
    let s;
    s = setup({commitSync: () => { s.docs[1] = {...s.docs[1]}; }});
    const a = await s.call("subscribe", s.first, {profileHash: hash});
    await s.call("subscribe", s.second, {profileHash: hash});
    const result = await s.call("mutate", s.first, request(a));
    assert.equal(result.error.code, "UNAUTHORIZED");
    assert.deepEqual(s.store.readPersonalBanks(hash).favourites, ["41"]);
    assert.deepEqual(s.messages.map(m => m.id), [2]);
});

test("late read cannot subscribe a replaced document and invalidation removes its observers", async () => {
    let release;
    const s = setup({}, {read: () => new Promise(resolve => { release = resolve; })});
    const pending = s.call("subscribe", s.first, {profileHash: hash});
    s.docs[1] = {...s.docs[1]}; release(require("../../app/big5/personal-banks").emptyPersonalProfile());
    assert.equal((await pending).error.code, "UNAUTHORIZED");
    assert.equal(s.first.win.listenerCount("closed"), 0); assert.equal(s.first.sender.listenerCount("destroyed"), 0);
});

const transfer = sub => ({...request(sub), operation: {type: "transferFavourites", mode: "cut", name: "Cut row", sourceSlots: Array(12).fill(null)}});
test("transfer receipt is owned, cached and joins the in-flight request once", async () => {
    let entered, release, commits = 0;
    const reached = new Promise(r => { entered = r; }), gate = new Promise(r => { release = r; });
    const s = setup({write: async () => { entered(); await gate; }, commitSync: () => { commits++; }});
    const a = await s.call("subscribe", s.first, {profileHash: hash}), original = transfer(a);
    const sending = s.call("mutate", s.first, original);
    await Promise.race([reached, sending.then(result => assert.equal(result.ok, true, result.error?.message))]);
    const duplicate = s.call("mutate", s.first, transfer(a));
    for (const changed of [{expectedRevision: 1}, {operation: {...original.operation, mode: "copy"}},
        {operation: {...original.operation, sourceSlots: ["41", ...Array(11).fill(null)]}}]) {
        const refusal = await s.call("mutate", s.first, {...original, ...changed});
        assert.equal(refusal.error.code, "PERSONAL_BANK_INVALID"); assert.equal(refusal.requestId, undefined);
    }
    const unowned = await s.call("mutate", s.second, transfer(a));
    assert.equal(unowned.error.code, "UNAUTHORIZED"); assert.equal(unowned.requestId, undefined);
    original.operation.sourceSlots[0] = "8140";
    release();
    const result = await sending;
    assert.equal(result.ok, true); assert.deepEqual(await duplicate, result);
    assert.deepEqual(result.state.banks[0].slots, Array(12).fill(null));
    assert.deepEqual(await s.call("mutate", s.first, transfer(a)), result);
    assert.equal(commits, 1); assert.equal(s.messages.length, 1);
});

test("transfer distinguishes a confirmed refusal from loss of ownership after commit", async () => {
    let s;
    s = setup({commitSync: () => { s.docs[1] = {...s.docs[1]}; }});
    const a = await s.call("subscribe", s.first, {profileHash: hash});
    const peer = await s.call("subscribe", s.second, {profileHash: hash});
    const invalidSlots = transfer(peer);
    let reads = 0;
    Object.defineProperty(invalidSlots.operation.sourceSlots, "0", {get() { reads++; return null; }});
    assert.equal((await s.call("mutate", s.second, invalidSlots)).error.code, "PERSONAL_BANK_INVALID");
    assert.equal(reads, 0);
    const oversized = transfer(peer); oversized.operation.name = " ".repeat(17 * 1024) + "Cut";
    assert.equal((await s.call("mutate", s.second, oversized)).error.code, "PERSONAL_BANK_LIMIT");
    const forged = transfer(peer); forged.operation.sourceSlots[0] = "8140";
    const rejected = await s.call("mutate", s.second, forged);
    assert.equal(rejected.error.code, "PERSONAL_BANK_CONFLICT");
    assert.equal(rejected.requestId, forged.requestId);
    assert.equal(rejected.subscriptionId, peer.subscriptionId); assert.equal(rejected.profileHash, hash);
    assert.deepEqual(await s.call("mutate", s.second, forged), rejected);
    const lost = await s.call("mutate", s.first, transfer(a));
    assert.equal(lost.error.code, "UNAUTHORIZED"); assert.equal(lost.requestId, undefined);
    assert.equal(s.store.readPersonalBanks(hash).banks.length, 1);
    assert.deepEqual(s.messages.map(message => message.id), [2]);
});

test("transfer never claims noncommit when a replacement adapter throws after writing", async () => {
    let disk;
    const s = setup({commitSync: (_from, _to, contents) => { disk = require("json5").parse(contents); throw Error("replacement acknowledgement lost"); }});
    const sub = await s.call("subscribe", s.first, {profileHash: hash});
    const value = transfer(sub), response = await s.call("mutate", s.first, value);
    assert.equal(response.ok, false); assert.equal(response.requestId, undefined);
    assert.equal(disk.big5_personal_character_banks.profiles[hash].banks[0].name, "Cut row");
    assert.deepEqual(await s.call("mutate", s.first, value), response);
});
