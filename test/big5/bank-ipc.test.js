const test = require("node:test");
const assert = require("node:assert/strict");
const {createBig5PreferenceStore} = require("../../app/big5/preference-store");
const nav = () => ({group: "all", pages: {blocks: 0, lines: 0, triangles: 0, symbols: 0, punctuation: 0, ascii: 0, all: 5}});
const profileHash = "a".repeat(64);
function setup(options = {}) {
    let register;
    try { register = require("../../app/big5-bank-ipc").registerBig5BankIPC; } catch (error) { if (error.code !== "MODULE_NOT_FOUND") throw error; }
    assert.equal(typeof register, "function", "Strict bank IPC registration must be implemented");
    const handlers = {}, sender = {mainFrame: {}}, win = {webContents: sender, isDestroyed: () => false};
    let doc = {backend: "big5", win}, writes = 0;
    register({ipcMain: {handle: (name, fn) => { handlers[name] = fn; }}, getDocument: id => id === 1 ? doc : null,
        read: options.read || (() => null), remember: options.remember || (async (hash, navigation, authorized) => {
            assert.equal(hash, profileHash); if (!authorized()) throw Object.assign(Error("unauthorized"), {code: "UNAUTHORIZED"});
            writes++; return navigation;
        })});
    const event = {sender, senderFrame: sender.mainFrame};
    return {handlers, event, sender, win, get doc() { return doc; }, replace: () => { doc = {...doc}; }, get writes() { return writes; }};
}

test("main-frame bank read/write return bounded navigation", async () => {
    const s = setup();
    assert.deepEqual(await s.handlers.big5_bank_navigation_read(s.event, {id: 1, profileHash}), {ok: true, navigation: null});
    assert.deepEqual(await s.handlers.big5_bank_navigation_write(s.event, {id: 1, profileHash, navigation: nav()}), {ok: true, navigation: nav()});
    assert.equal(s.writes, 1);
});

test("malformed payloads, accessors, non-main frames and other windows never write", async () => {
    const s = setup(), valid = {id: 1, profileHash, navigation: nav()};
    const hidden = {...valid}; Object.defineProperty(hidden, "extra", {value: true});
    const getter = {...valid}; Object.defineProperty(getter, "navigation", {get() { throw Error("must not read getter"); }, enumerable: true});
    const cases = [[s.event, {...valid, extra: true}], [s.event, hidden], [s.event, getter], [s.event, {...valid, id: 2}],
        [s.event, {...valid, profileHash: profileHash.toUpperCase()}], [s.event, {...valid, navigation: {...nav(), group: "drawing"}}],
        [{...s.event, senderFrame: {}}, valid], [{sender: {mainFrame: {}}, senderFrame: s.sender.mainFrame}, valid], [{sender: s.sender}, valid]];
    for (const [event, payload] of cases) assert.equal((await s.handlers.big5_bank_navigation_write(event, payload)).ok, false);
    assert.equal(s.writes, 0);
});

for (const change of ["destroy", "replace", "frame", "backend"]) test(`authorization is rechecked during queued persistence: ${change}`, async () => {
    let release, entered, durableWrites = 0;
    const gate = new Promise(resolve => { release = resolve; }), reached = new Promise(resolve => { entered = resolve; });
    const preferences = {};
    const store = createBig5PreferenceStore({file: "prefs", preferences, io: {
        random: () => "unique", createExclusive: async () => {}, write: async () => { entered(); await gate; },
        commitSync: () => { durableWrites++; }, unlink: async () => {}
    }});
    const s = setup({remember: store.rememberBankNavigation});
    const pending = s.handlers.big5_bank_navigation_write(s.event, {id: 1, profileHash, navigation: nav()}); await reached;
    if (change === "destroy") s.doc.destroyed = true;
    if (change === "replace") s.replace();
    if (change === "frame") s.sender.mainFrame = {};
    if (change === "backend") s.doc.backend = "sbcs";
    release(); assert.equal((await pending).error.code, "UNAUTHORIZED");
    assert.equal(durableWrites, 0); assert.deepEqual(preferences, {});
});

test("read response is not published to replaced documents", async () => {
    let release, entered;
    const reached = new Promise(resolve => { entered = resolve; });
    const s = setup({read: async () => { entered(); return new Promise(resolve => { release = resolve; }); }});
    const pending = s.handlers.big5_bank_navigation_read(s.event, {id: 1, profileHash}); await reached;
    s.replace(); release(nav()); assert.equal((await pending).error.code, "UNAUTHORIZED");
});
