const assert = require("node:assert/strict");
const test = require("node:test");
const JSON5 = require("json5");
const {createBig5PreferenceStore} = require("../../app/big5/preference-store");

function memoryIO(initial) {
    const files = new Map([["preferences.json", initial]]), temporary = new Map();
    return {files, temporary, io: {
        read: async file => files.get(file),
        createExclusive: async file => { if (files.has(file) || temporary.has(file)) { const e = Error("exists"); e.code = "EEXIST"; throw e; } temporary.set(file, ""); },
        write: async (file, value) => { if (!temporary.has(file)) throw Error("missing temp"); temporary.set(file, value); },
        rename: async (from, to) => { if (files.has(to)) files.set(to, temporary.get(from)); else files.set(to, temporary.get(from)); temporary.delete(from); },
        commitSync: (from, to, contents) => { temporary.set(from, contents); files.set(to, contents); temporary.delete(from); },
        unlink: async file => temporary.delete(file),
        random: () => "unique"
    }};
}

test("remember_preserves_unknown_keys", async () => {
    const state = memoryIO('{"sentinel":{"keep":true},"legacy_pref":17}');
    const store = createBig5PreferenceStore({file: "preferences.json", preferences: JSON.parse(state.files.get("preferences.json")), io: state.io});
    assert.equal(await store.rememberBig5Config("/canonical/config.json"), "/canonical/config.json");
    assert.deepEqual(JSON5.parse(state.files.get("preferences.json")), {sentinel: {keep: true}, legacy_pref: 17, big5_default_config_path: "/canonical/config.json"});
    assert.equal(store.peek("sentinel").keep, true);
});

test("write_failure_keeps_old_memory_and_disk", async () => {
    const state = memoryIO('{"big5_default_config_path":"/old","sentinel":true}');
    state.io.rename = async () => { throw Error("disk full"); };
    state.io.commitSync = () => { throw Error("disk full"); };
    const store = createBig5PreferenceStore({file: "preferences.json", preferences: JSON.parse(state.files.get("preferences.json")), io: state.io});
    await assert.rejects(store.rememberBig5Config("/new"), /disk full/);
    assert.equal(store.peek("big5_default_config_path"), "/old");
    assert.equal(state.files.get("preferences.json"), '{"big5_default_config_path":"/old","sentinel":true}');
    assert.equal(state.temporary.size, 0);
});

function deferred() {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return {promise, resolve};
}

test("remember_merges_successful_legacy_writes_during_async_io", async () => {
    const preferences = {legacy_pref: 17, sentinel: true};
    const state = memoryIO(JSON5.stringify(preferences));
    const entered = deferred(), release = deferred(), write = state.io.write;
    state.io.write = async (...args) => { entered.resolve(); await release.promise; return write(...args); };
    const store = createBig5PreferenceStore({file: "preferences.json", preferences, io: state.io});
    const pending = store.rememberBig5Config("/new");
    await entered.promise;
    // The legacy synchronous API mutates the shared object and writes it immediately.
    preferences.legacy_pref = 99; preferences.new_unknown_key = {keep: true};
    state.files.set("preferences.json", JSON5.stringify(preferences));
    release.resolve(); await pending;
    const expected = {legacy_pref: 99, sentinel: true, new_unknown_key: {keep: true}, big5_default_config_path: "/new"};
    assert.deepEqual(preferences, expected);
    assert.deepEqual(JSON5.parse(state.files.get("preferences.json")), expected);
});

test("overlapping_remembers_are_ordered_and_preserve_fresh_state", async () => {
    const preferences = {legacy_pref: 17};
    const state = memoryIO(JSON5.stringify(preferences));
    const entered = deferred(), release = deferred(), write = state.io.write;
    let calls = 0;
    state.io.write = async (...args) => { if (++calls === 1) { entered.resolve(); await release.promise; } return write(...args); };
    const store = createBig5PreferenceStore({file: "preferences.json", preferences, io: state.io});
    const first = store.rememberBig5Config("/first");
    await entered.promise;
    const second = store.rememberBig5Config("/second");
    const outcomes = Promise.allSettled([first, second]);
    preferences.newkey = "retained";
    state.files.set("preferences.json", JSON5.stringify(preferences));
    release.resolve();
    assert.deepEqual((await outcomes).map(result => result.status), ["fulfilled", "fulfilled"]);
    assert.deepEqual(preferences, {legacy_pref: 17, newkey: "retained", big5_default_config_path: "/second"});
    assert.deepEqual(JSON5.parse(state.files.get("preferences.json")), preferences);
    assert.equal(state.temporary.size, 0);
});

test("cleanup_failure_preserves_primary_write_error", async () => {
    const preferences = {big5_default_config_path: "/old"};
    const state = memoryIO(JSON5.stringify(preferences));
    const primary = Object.assign(Error("write failed"), {code: "ENOSPC"});
    state.io.write = async () => { throw primary; };
    state.io.unlink = async () => { throw Object.assign(Error("cleanup failed"), {code: "EACCES"}); };
    const store = createBig5PreferenceStore({file: "preferences.json", preferences, io: state.io});
    await assert.rejects(store.rememberBig5Config("/new"), error => error === primary && error.cleanupError.code === "EACCES");
    assert.equal(preferences.big5_default_config_path, "/old");
    assert.deepEqual(JSON5.parse(state.files.get("preferences.json")), preferences);
});

test("exclusive_temp_collision_never_cleans_another_owners_file", async () => {
    const state = memoryIO('{}');
    const temporary = `preferences.json.${process.pid}.unique.tmp`;
    state.temporary.set(temporary, "other owner");
    const store = createBig5PreferenceStore({file: "preferences.json", preferences: {}, io: state.io});
    await assert.rejects(store.rememberBig5Config("/new"), {code: "EEXIST"});
    assert.equal(state.temporary.get(temporary), "other owner");
    assert.equal(state.files.get("preferences.json"), '{}');
});
