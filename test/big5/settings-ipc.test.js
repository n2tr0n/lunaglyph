const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), JSON5 = require("json5");
const {createBig5PreferenceStore} = require("../../app/big5/preference-store");
const settings = {version: 1, visible: false, color: "#123456"};
function setup({fault = false} = {}) {
    assert.ok(fs.existsSync(require("node:path").join(__dirname, "../../app/big5-settings-ipc.js")), "settings IPC contract missing");
    const {registerBig5SettingsIPC} = require("../../app/big5-settings-ipc");
    const handlers = {}, docs = new Map(), sent = [], states = []; let release, entered, disk;
    const reached = new Promise(r => { entered = r; }), gate = new Promise(r => { release = r; });
    for (const id of [1, 2, 3]) {
        const mainFrame = {send: (channel, snapshot) => { if (id === 2) throw Error("disappeared"); sent.push([id, channel, snapshot]); }};
        const webContents = {mainFrame, isDestroyed: () => false};
        docs.set(id, {backend: "big5", shellReady: true, closeRequested: false, destroyed: false, win: {id, isDestroyed: () => false, webContents}});
    }
    const store = createBig5PreferenceStore({file: "prefs", preferences: {}, io: {random: () => "test", createExclusive: async () => {}, write: async () => { entered(); await gate; }, commitSync: (from, to, data) => { if (fault) throw Error("disk fault"); disk = JSON5.parse(data); }, unlink: async () => {}}});
    const deps = {ipcMain: {handle: (channel, handler) => { assert.equal(handlers[channel], undefined); handlers[channel] = handler; }}, getDocument: id => docs.get(id), listDocuments: () => docs.values(), read: () => store.readGlyphBorderSettings(), remember: (...args) => store.rememberGlyphBorderSettings(...args), modalChanged: doc => states.push([doc.settingsOpen, doc.settingsSaving])};
    registerBig5SettingsIPC(deps); registerBig5SettingsIPC(deps);
    const event = id => ({sender: docs.get(id).win.webContents, senderFrame: docs.get(id).win.webContents.mainFrame});
    return {docs, sent, states, reached, release, store, event, call: (op, payload, e = event(1)) => handlers[`big5_settings_${op}`](e, payload), get disk() { return disk; }};
}
test("settings IPC authorizes exact live main frame and strict bounded records", async () => {
    const s = setup();
    for (const e of [s.event(2), {...s.event(1), senderFrame: null}, {...s.event(1), senderFrame: {} }]) assert.equal((await s.call("read", {id: 1}, e)).error.code, "UNAUTHORIZED");
    for (const payload of [null, {id: 1, extra: 1}, {id: "1"}, Object.create({id: 1}), Object.defineProperty({}, "id", {enumerable: true, get() { throw Error("getter invoked"); }})]) assert.equal((await s.call("read", payload)).error.code, "GLYPH_BORDER_INVALID");
    assert.equal((await s.call("write", {id: 1, expectedRevision: 0, settings: {...settings, color: "x".repeat(20000)}})).error.code, "GLYPH_BORDER_INVALID");
    const doc = s.docs.get(1); doc.closeRequested = true; assert.equal((await s.call("read", {id: 1})).error.code, "UNAUTHORIZED"); doc.closeRequested = false;
    doc.win.webContents.mainFrame.detached = true; assert.equal((await s.call("read", {id: 1})).error.code, "UNAUTHORIZED"); doc.win.webContents.mainFrame.detached = false;
    const e = s.event(1); doc.win.webContents.mainFrame = {}; assert.equal((await s.call("read", {id: 1}, e)).error.code, "UNAUTHORIZED");
});
test("read and modal support null-prototype data; invalid modal cannot change state", async () => {
    const s = setup(); assert.equal((await s.call("read", Object.assign(Object.create(null), {id: 1}))).snapshot.revision, 0);
    const doc = s.docs.get(1); assert.equal(doc.settingsOpen, false); assert.equal(doc.settingsSaving, false);
    assert.equal((await s.call("modal", {id: 1, open: "yes"})).error.code, "GLYPH_BORDER_INVALID"); assert.equal(doc.settingsOpen, false);
});
test("conflicts and no-ops do not broadcast and non-ready recipients are excluded", async () => {
    const s = setup(); s.docs.get(3).shellReady = false; s.release();
    assert.equal((await s.call("write", {id: 1, expectedRevision: 0, settings})).ok, true);
    assert.deepEqual(s.sent.map(x => x[0]), [1]);
    assert.equal((await s.call("write", {id: 1, expectedRevision: 1, settings})).ok, true);
    const conflict = await s.call("write", {id: 1, expectedRevision: 0, settings}); assert.equal(conflict.error.code, "GLYPH_BORDER_CONFLICT"); assert.equal(conflict.snapshot.revision, 1); assert.equal(s.sent.length, 1);
});
test("durable save failure clears saving flag without publishing", async () => {
    const s = setup({fault: true}), pending = s.call("write", {id: 1, expectedRevision: 0, settings});
    assert.equal(s.docs.get(1).settingsSaving, true); await s.reached; s.release();
    const result = await pending; assert.equal(result.error.code, "GLYPH_BORDER_SAVE_FAILED"); assert.equal(result.snapshot.revision, 0);
    assert.equal(s.docs.get(1).settingsSaving, false); assert.deepEqual(s.sent, []); assert.equal(s.disk, undefined);
});
test("burst writes from different windows retain one queue and ordered committed broadcasts", async () => {
    const s = setup();
    const first = s.call("write", {id: 1, expectedRevision: 0, settings});
    const second = s.call("write", {id: 3, expectedRevision: 1, settings: {...settings, visible: true}}, s.event(3));
    assert.equal(s.docs.get(1).settingsSaving, true); assert.equal(s.docs.get(3).settingsSaving, true);
    await s.reached; s.release();
    const replies = await Promise.all([first, second]); assert.deepEqual(replies.map(r => [r.ok, r.snapshot.revision]), [[true, 1], [true, 2]]);
    assert.deepEqual(s.sent.filter(x => x[0] === 3).map(x => x[2].revision), [1, 2]);
    assert.equal(s.disk.big5_glyph_borders.visible, true);
});
test("write reserves boolean saving before await, rejects duplicate/modal-close and broadcasts durable ordered snapshots", async () => {
    const s = setup(), doc = s.docs.get(1);
    assert.deepEqual(await s.call("modal", {id: 1, open: true}), {ok: true}); assert.equal(doc.settingsOpen, true);
    assert.equal((await s.call("modal", {id: 1, open: false}, s.event(2))).error.code, "UNAUTHORIZED");
    const pending = s.call("write", {id: 1, expectedRevision: 0, settings}); assert.equal(doc.settingsSaving, true);
    await s.reached; assert.equal(s.disk, undefined); assert.deepEqual(s.sent, []);
    assert.equal((await s.call("modal", {id: 1, open: false})).ok, false); assert.equal(doc.settingsOpen, true);
    assert.equal((await s.call("write", {id: 1, expectedRevision: 0, settings})).ok, false);
    s.release(); assert.equal((await pending).snapshot.revision, 1); assert.equal(doc.settingsSaving, false);
    assert.deepEqual(s.sent.map(x => [x[0], x[1], x[2].revision]), [[1, "big5_settings_changed", 1], [3, "big5_settings_changed", 1]]);
    assert.equal((await s.call("write", {id: 1, expectedRevision: 1, settings: {...settings, visible: true}})).snapshot.revision, 2);
    assert.deepEqual(s.sent.filter(x => x[0] === 3).map(x => x[2].revision), [1, 2]);
    assert.deepEqual(await s.call("modal", {id: 1, open: false}), {ok: true}); assert.equal(doc.settingsOpen, false);
});
for (const change of ["close", "replace", "frame", "destroy"]) test(`${change} during queued write fails authorization without broadcast`, async () => {
    const s = setup(), doc = s.docs.get(1), pending = s.call("write", {id: 1, expectedRevision: 0, settings});
    await s.reached;
    if (change === "close") doc.closeRequested = true;
    if (change === "replace") s.docs.set(1, {...doc});
    if (change === "frame") doc.win.webContents.mainFrame = {};
    if (change === "destroy") doc.destroyed = true;
    s.release(); assert.equal((await pending).error.code, "UNAUTHORIZED"); assert.equal(doc.settingsSaving, false); assert.equal(s.disk, undefined); assert.deepEqual(s.sent, []);
});
