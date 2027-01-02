const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs/promises"), path = require("node:path"), JSON5 = require("json5");
const {createBig5PreferenceStore} = require("../../app/big5/preference-store");
const {emptyPersonalProfile} = require("../../app/big5/personal-banks");
const hash = "a".repeat(64), id = "b".repeat(32);
const nav = {group: "ascii", pages: require("./bank-page-fixture")({ascii:2})};
const add = key => ({expectedRevision: 0, operation: {type: "favouriteAdd", key}});
function ready(store) { assert.equal(typeof store.mutatePersonalBanks, "function", "Serialized personal-bank persistence must be implemented"); }
async function setup(t, initial = {}) {
    const dir = await fs.mkdtemp("/tmp/opencode/personal-prefs-"); t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const file = path.join(dir, "prefs.json"), preferences = initial;
    await fs.writeFile(file, JSON5.stringify(preferences));
    const store = createBig5PreferenceStore({file, preferences}); ready(store); return {file, preferences, store};
}
function gated(failure) {
    let enter, release, authorized = true, disk = "old", allocations = 0;
    const reached = new Promise(resolve => { enter = resolve; }), gate = new Promise(resolve => { release = resolve; });
    const preferences = {sentinel: 1};
    const io = {random: () => "owned", createExclusive: async () => {}, write: async () => { enter(); await gate; },
        commitSync: (from, to, contents) => { disk = contents; }, unlink: async () => {}};
    if (failure) io[failure] = () => { throw Error("disk fault"); };
    const store = createBig5PreferenceStore({file: "prefs", preferences, io}); ready(store);
    return {store, preferences, reached, release, revoke: () => { authorized = false; },
        options: {authorize: () => authorized, createBankId: () => { allocations++; return id; }},
        get disk() { return disk; }, get allocations() { return allocations; }};
}

test("personal and existing writes merge and reconstruct without losing unrelated settings", async t => {
    const s = await setup(t, {sentinel: {keep: true}});
    await Promise.all([s.store.mutatePersonalBanks(hash, add("41")), s.store.rememberBankNavigation(hash, nav), s.store.rememberBig5Config("/exact/config.json")]);
    const disk = JSON5.parse(await fs.readFile(s.file, "utf8"));
    assert.deepEqual(disk.sentinel, {keep: true}); assert.equal(disk.big5_default_config_path, "/exact/config.json");
    assert.deepEqual(disk.big5_character_banks.profiles[hash], nav);
    assert.deepEqual(disk.big5_personal_character_banks.profiles[hash].favourites, ["41"]);
    const restored = createBig5PreferenceStore({file: s.file, preferences: disk});
    assert.deepEqual(restored.readPersonalBanks(hash), s.store.readPersonalBanks(hash));
    assert.equal(restored.readPersonalBanks(hash).revision, 1);
});

test("same-revision competitors conflict without overwriting the first durable edit", async t => {
    const {store} = await setup(t);
    const results = await Promise.allSettled([store.mutatePersonalBanks(hash, add("41")), store.mutatePersonalBanks(hash, add("42"))]);
    assert.equal(results[0].status, "fulfilled"); assert.equal(results[1].reason.code, "PERSONAL_BANK_CONFLICT");
    assert.deepEqual(results[1].reason.state.favourites, ["41"]); assert.deepEqual(store.readPersonalBanks(hash).favourites, ["41"]);
});

test("named bank and glyph reorder survive reopening preferences", async t => {
    const second = "c".repeat(32);
    const profile = {...emptyPersonalProfile(), favourites: ["41", "42", "43"],
        banks: [{id, name: "First", slots: Array(12).fill(null)}, {id: second, name: "Second", slots: Array(12).fill(null)}]};
    const {store, file} = await setup(t, {big5_personal_character_banks: {version: 1, profiles: {[hash]: profile}}});
    await store.mutatePersonalBanks(hash, {expectedRevision: 0,
        operation: {type: "reorderBank", bankId: second, targetBankId: id, position: "before"}});
    await store.mutatePersonalBanks(hash, {expectedRevision: 1,
        operation: {type: "reorderFavourite", key: "41", targetKey: "43", position: "after"}});
    const reopened = createBig5PreferenceStore({file, preferences: JSON5.parse(await fs.readFile(file, "utf8"))});
    const saved = reopened.readPersonalBanks(hash);
    assert.deepEqual(saved.banks.map(bank => bank.id), [second, id]);
    assert.deepEqual(saved.favourites, ["42", "43", "41"]);
    assert.equal(saved.revision, 2);
});

test("captured input and one allocated create ID survive refreshed snapshots and legacy changes", async () => {
    const s = gated(), request = {expectedRevision: 0, operation: {type: "createBank", name: "Original"}};
    const pending = s.store.mutatePersonalBanks(hash, request, s.options); request.operation.name = "mutated";
    await s.reached; assert.equal(s.disk, "old"); s.preferences.sentinel = 2; s.preferences.legacy = true;
    s.release(); const result = await pending;
    assert.equal(s.allocations, 1); assert.deepEqual(result.banks.map(b => [b.id, b.name]), [[id, "Original"]]);
    const disk = JSON5.parse(s.disk); assert.equal(disk.sentinel, 2); assert.equal(disk.legacy, true);
    assert.deepEqual(disk.big5_personal_character_banks.profiles[hash], result);
});

test("revoked ownership during persistence prevents durable commit and memory publication", async () => {
    const s = gated(), pending = s.store.mutatePersonalBanks(hash, add("41"), s.options);
    await s.reached; s.revoke(); s.release(); await assert.rejects(pending, {code: "UNAUTHORIZED"});
    assert.equal(s.disk, "old"); assert.equal(s.preferences.big5_personal_character_banks, undefined);
});

for (const fault of ["createExclusive", "write", "commitSync"]) test(`personal ${fault} failure keeps last durable choices`, async () => {
    const s = gated(fault); s.release();
    await assert.rejects(s.store.mutatePersonalBanks(hash, add("41"), s.options), error => error.code === "PERSONAL_BANK_SAVE_FAILED" && error.state.revision === 0);
    assert.equal(s.disk, "old"); assert.deepEqual(s.store.readPersonalBanks(hash).favourites, []);
});

test("malformed roots and profile limit are preserved without silent repair or eviction", async t => {
    const s = await setup(t, {big5_personal_character_banks: {version: 7, profiles: {}}, sentinel: 1});
    const before = await fs.readFile(s.file, "utf8");
    assert.throws(() => s.store.readPersonalBanks(hash), {code: "PERSONAL_BANK_INVALID"});
    await assert.rejects(s.store.mutatePersonalBanks(hash, add("41")), {code: "PERSONAL_BANK_INVALID"});
    assert.equal(await fs.readFile(s.file, "utf8"), before);
    s.preferences.big5_personal_character_banks = {version: 1, profiles: Object.fromEntries(Array.from({length: 32}, (_, i) => [i.toString(16).padStart(64, "0"), emptyPersonalProfile()]))};
    await assert.rejects(s.store.mutatePersonalBanks(hash, add("41")), {code: "PERSONAL_BANK_LIMIT"});
    assert.equal(Object.keys(s.preferences.big5_personal_character_banks.profiles).length, 32);
});

test("deleted target retries do not recreate banks and idempotent changes do not write", async t => {
    const {store} = await setup(t);
    await store.mutatePersonalBanks(hash, {expectedRevision: 0, operation: {type: "createBank", name: "X"}}, {createBankId: () => id});
    await store.mutatePersonalBanks(hash, {expectedRevision: 1, operation: {type: "deleteBank", bankId: id}});
    await assert.rejects(store.mutatePersonalBanks(hash, {expectedRevision: 2, operation: {type: "assignSlot", bankId: id, slot: 0, key: "41"}}), {code: "PERSONAL_BANK_TARGET_MISSING"});
    assert.deepEqual(store.readPersonalBanks(hash).banks, []);
    assert.equal((await store.mutatePersonalBanks(hash, {expectedRevision: 2, operation: {type: "favouriteRemove", key: "41"}})).revision, 2);
});

test("transfer publishes both changes in one replacement with one allocated ID", async t => {
    const sync = require("node:fs");
    const before = {...emptyPersonalProfile(), favourites: ["41", "8140"]};
    const preferences = {big5_personal_character_banks: {version: 1, profiles: {[hash]: before}}};
    const {file} = await setup(t, preferences);
    let entered, release, replacements = 0, allocations = 0, fail = true;
    const reached = new Promise(r => { entered = r; }), gate = new Promise(r => { release = r; });
    const store = createBig5PreferenceStore({file, preferences, io: {
        random: () => "owned", createExclusive: tmp => fs.open(tmp, "wx"), unlink: fs.unlink,
        async write(tmp, contents) { await fs.writeFile(tmp, contents); entered(); await gate; if (fail) throw Error("before rename"); },
        commitSync(tmp, dest, contents) {
            sync.writeFileSync(tmp, contents); sync.renameSync(tmp, dest); replacements++;
        }
    }});
    const sourceSlots = ["41", "8140", ...Array(10).fill(null)];
    const op = {expectedRevision: 0, operation: {type: "transferFavourites", mode: "cut", name: "Saved", sourceSlots}};
    const options = {createBankId: () => { allocations++; return id; }};
    const disk = () => JSON5.parse(sync.readFileSync(file, "utf8")).big5_personal_character_banks.profiles[hash];
    const pending = store.mutatePersonalBanks(hash, op, options);
    const rejected = assert.rejects(pending, {code: "PERSONAL_BANK_SAVE_FAILED"});
    await Promise.race([reached, rejected]);
    assert.equal(allocations, 1, "The transfer starts and allocates before entering the write");
    assert.deepEqual(store.readPersonalBanks(hash), before); assert.deepEqual(disk(), before);
    release(); await rejected;
    assert.equal(replacements, 0); assert.deepEqual(disk(), before); assert.deepEqual(store.readPersonalBanks(hash), before);
    fail = false;
    const saved = await store.mutatePersonalBanks(hash, op, options);
    assert.equal(allocations, 2); assert.equal(replacements, 1);
    assert.deepEqual(saved, {...before, revision: 1, favourites: [], banks: [{id, name: "Saved", slots: sourceSlots}]});
    assert.deepEqual(disk(), saved);
});
