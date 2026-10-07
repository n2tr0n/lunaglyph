const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {createSession} = require("../../app/big5/session");
const {createProjectIO} = require("../../app/big5/project-io");
const {profile, rendering} = require("./helpers");
const p = profile(), r = rendering();
test("warning_survives_session_edit_save_reopen", async t => {
    for (const tail of [[27], [27, 91]]) {
        const {session: s, dir} = await setup(t);
        const raw = Buffer.from([0xa4, 0x40, ...tail]);
        const source = path.join(dir, "tail.ans"), destination = path.join(dir, "edited.mb5");
        await fs.writeFile(source, raw);
        assert.equal((await s.dispatch({type: "open", path: source, kind: "ansi"})).ok, true);
        const imported = s.snapshot().state;
        assert.deepEqual(imported.source.diagnostics, ["INCOMPLETE_ESCAPE_TAIL at byte offset 2: retained incomplete final escape; not rendered"]);
        assert.equal((await s.dispatch({type: "colors", x: 1, y: 0, target: "right", fg: 15, bg: 4})).changed, true);
        const edited = s.snapshot().state;
        assert.equal((await s.dispatch({type: "undo"})).ok, true);
        assert.deepEqual(s.snapshot().state, imported);
        assert.equal((await s.dispatch({type: "redo"})).ok, true);
        assert.deepEqual(s.snapshot().state, edited);
        assert.equal((await s.dispatch({type: "saveAs", destination})).ok, true);
        assert.equal(s.snapshot().dirty, false);
        const {session: reopened} = await setup(t);
        assert.equal((await reopened.dispatch({type: "open", path: destination, kind: "project"})).ok, true);
        assert.deepEqual(reopened.snapshot().state, edited);
        assert.equal((await reopened.dispatch({type: "replace", x: 1, y: 0, bytes: [0xa4, 0x51]})).changed, true);
        assert.deepEqual(reopened.snapshot().state.cells[0].bytes, [0xa4, 0x51]);
        assert.deepEqual(reopened.snapshot().state.source, imported.source);
        assert.equal((await reopened.dispatch({type: "save"})).ok, true);
        assert.equal((await reopened.dispatch({type: "revert"})).ok, true);
        assert.deepEqual(reopened.snapshot().state.source, imported.source);
        assert.deepEqual(Buffer.from(reopened.snapshot().state.source.bytesBase64, "base64"), raw);
        assert.deepEqual(await fs.readFile(source), raw);
    }
});
test("four-colour Apply is one atomic history entry", async t => {
    const {session: s} = await setup(t);
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [0xa2, 0x69]});
    const before = s.snapshot().state;
    assert.equal((await s.dispatch({type: "colors", x: 1, y: 0, target: "split", attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 2}]})).ok, true);
    assert.equal(s.snapshot().state.cells[0].fg, 9); assert.equal(s.snapshot().state.cells[1].bg, 2);
    await s.dispatch({type: "undo"}); assert.deepEqual(s.snapshot().state, before);
    assert.equal((await s.dispatch({type: "colors", x: 0, y: 0, target: "split", attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 8}]})).ok, false);
    assert.deepEqual(s.snapshot().state, before);
});
async function setup(t, extras = {}) {
    const dir = await fs.mkdtemp("/tmp/opencode/moeb5-session-");
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const notifications = [];
    const io = createProjectIO({fs, resolveResources: async () => ({profile: p, font: {fontHash: r.fontHash, faceIndex: 0}, runtimeFingerprint: r.runtimeFingerprint})});
    const renderer = {async render(state) { return {width: state.columns * 10, height: state.rows * 20, canvases: []}; }, async exportPng() { return Uint8Array.from([1, 2, 3]); }};
    const session = createSession({profile: p, rendering: r, renderer, io, notify: status => notifications.push(status), ...extras});
    return {session, dir, notifications, io};
}

test("allowlist, invalid edits and no-ops cannot mutate or publish dirty state", async t => {
    const {session: s, notifications} = await setup(t);
    const before = s.snapshot().state;
    for (const type of ["resize", "mirror", "clipboard", "backup", "font", "writeAnsi"]) assert.equal((await s.dispatch({type})).ok, false);
    assert.equal((await s.dispatch({type: "place", x: 79, y: 0, bytes: [0xa2, 0x69]})).ok, false);
    assert.equal((await s.dispatch({type: "colors", x: 0, y: 0, target: "whole", fg: 7})).changed, false);
    assert.deepEqual(s.snapshot().state, before); assert.equal(s.snapshot().dirty, false);
    assert.equal(notifications.some(status => status.dirty), false);
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [0xa2, 0x69], attrs: [{fg: 7, bg: 0}, {fg: 15, bg: 7}]});
    await s.dispatch({type: "select", x: 1, y: 0});
    assert.deepEqual(s.snapshot().selection, {x: 0, y: 0, half: 1});
    await s.dispatch({type: "undo"}); assert.equal(s.snapshot().dirty, false);
    await s.dispatch({type: "redo"}); assert.equal(s.snapshot().dirty, true);
});

test("failed staged open and cancellation keep current state, paths and unsaved work", async t => {
    const {session: s, dir} = await setup(t);
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]});
    const before = s.snapshot();
    let confirmations = 0;
    const confirm = async () => { confirmations++; return "cancel"; };
    assert.equal((await s.dispatch({type: "open", path: path.join(dir, "missing.mb5"), kind: "project", confirm})).ok, false);
    assert.equal(confirmations, 0);
    const ansi = path.join(dir, "raw.ans"); await fs.writeFile(ansi, Buffer.from([0xa2, 0x69]));
    const canceled = await s.dispatch({type: "open", path: ansi, kind: "ansi", confirm});
    assert.equal(canceled.canceled, true); assert.deepEqual(s.snapshot().state, before.state);
    assert.equal(s.snapshot().projectPath, before.projectPath); assert.equal(s.snapshot().dirty, true);
    await s.dispatch({type: "open", path: ansi, kind: "ansi", confirm: async () => "discard"});
    assert.equal(s.snapshot().sourcePath, ansi); assert.equal(s.snapshot().projectPath, null);
    assert.equal(s.snapshot().dirty, false);
});

test("save failure/cancel does not close or change project path; successful save-on-close is awaited", async t => {
    const {session: s, dir, io} = await setup(t);
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]});
    assert.equal((await s.dispatch({type: "close", confirm: async () => "save", chooseDestination: async () => null})).closed, false);
    assert.equal(s.snapshot().dirty, true);
    const failed = await s.dispatch({type: "saveAs", destination: path.join(dir, "missing", "work.mb5")});
    assert.equal(failed.ok, false); assert.equal(s.snapshot().projectPath, null);
    const file = path.join(dir, "work.mb5");
    const closed = await s.dispatch({type: "close", confirm: async () => "save", chooseDestination: async () => file});
    assert.equal(closed.closed, true);
    assert.equal((await io.open(file)).state.cells[0].bytes[0], 65);
});

test("open/revert/save lifecycle actions serialize; edits during a pending save stay dirty", async t => {
    let release, entered;
    const gate = new Promise(resolve => { release = resolve; });
    const started = new Promise(resolve => { entered = resolve; });
    const custom = {async save({state, destination}) { entered(); await gate; return {savedState: state, path: destination}; }, async open() { throw Error("Not reached"); }};
    const {session: s, dir} = await setup(t, {io: custom});
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]});
    const saving = s.dispatch({type: "saveAs", destination: path.join(dir, "saved.mb5")});
    await started;
    assert.equal(s.snapshot().saving, true);
    await s.dispatch({type: "place", x: 1, y: 0, bytes: [66]});
    const closing = s.dispatch({type: "close", confirm: async () => "cancel"});
    release(); await saving;
    assert.equal((await closing).closed, false); assert.equal(s.snapshot().dirty, true);
    assert.equal(s.snapshot().state.cells[1].bytes[0], 66);
});

test("blocked project can be inspected and closed, not mutated/rendered/exported/saved", async t => {
    const {session: s, dir, io} = await setup(t);
    const file = path.join(dir, "work.mb5");
    await io.save({state: s.snapshot().state, profile: p, destination: file});
    const unresolved = createProjectIO({fs, resolveResources: async () => null});
    const {session: blocked} = await setup(t, {io: unresolved});
    assert.equal((await blocked.dispatch({type: "open", path: file, kind: "project"})).ok, true);
    assert.ok(blocked.snapshot().blockedReasons.length);
    for (const type of ["place", "save", "exportPng", "undo"]) assert.equal((await blocked.dispatch({type})).ok, false);
    assert.equal((await blocked.dispatch({type: "close"})).closed, true);
});

test("blocked resource resolution requires exact identities before enabling the same retained state", async t => {
    const {session: s, dir, io} = await setup(t);
    const file = path.join(dir, "resources.mb5"); await io.save({state: s.snapshot().state, profile: p, destination: file});
    const unresolved = createProjectIO({fs, resolveResources: async () => null});
    const {session: blocked} = await setup(t, {io: unresolved});
    await blocked.dispatch({type: "open", path: file, kind: "project"});
    const before = blocked.snapshot().state;
    const renderer = {async render() { return {canvases: []}; }};
    const resources = {profile: p, font: {fontHash: r.fontHash, faceIndex: 0}, runtimeFingerprint: r.runtimeFingerprint};
    assert.equal((await blocked.dispatch({type: "resolveResources", resources: {...resources, runtimeFingerprint: "wrong"}, renderer, io})).ok, false);
    assert.deepEqual(blocked.snapshot().state, before); assert.ok(blocked.snapshot().blockedReasons.length);
    assert.equal((await blocked.dispatch({type: "resolveResources", resources, renderer, io})).ok, true);
    assert.deepEqual(blocked.snapshot().state, before); assert.deepEqual(blocked.snapshot().blockedReasons, []);
    assert.equal((await blocked.dispatch({type: "place", x: 0, y: 0, bytes: [65]})).ok, true);
});

test("restored exact resources also govern subsequent ANSI imports", async t => {
    const {session: s, dir, io} = await setup(t);
    const expected = structuredClone(s.snapshot().state); expected.rendering.fontHash = "e".repeat(64);
    const file = path.join(dir, "different-font.mb5"); await io.save({state: expected, profile: p, destination: file});
    const {session: retained} = await setup(t, {io: createProjectIO({fs, resolveResources: async () => null})});
    await retained.dispatch({type: "open", path: file, kind: "project"});
    const renderer = {async render(state) { assert.equal(state.rendering.fontHash, expected.rendering.fontHash); return {canvases: []}; }};
    assert.equal((await retained.dispatch({type: "resolveResources", renderer, io,
        resources: {profile: p, font: {fontHash: expected.rendering.fontHash, faceIndex: 0}, runtimeFingerprint: r.runtimeFingerprint}})).ok, true);
    const raw = path.join(dir, "next.ans"); await fs.writeFile(raw, "A");
    assert.equal((await retained.dispatch({type: "open", path: raw, kind: "ansi"})).ok, true);
    assert.equal(retained.snapshot().state.rendering.fontHash, expected.rendering.fontHash);
});

test("failed ANSI import retains its zero-based byte offset across the session boundary", async t => {
    const {session: s, dir} = await setup(t);
    const raw = path.join(dir, "malformed.ans"); await fs.writeFile(raw, Buffer.from([32, 32, 32, 0x7f]));
    const before = s.snapshot().state;
    const result = await s.dispatch({type: "open", path: raw, kind: "ansi"});
    assert.equal(result.ok, false); assert.equal(result.error.offset, 3);
    assert.deepEqual(s.snapshot().state, before);
});

test("direct activation cannot discard an edit already queued before activation", async t => {
    const {session: s, dir} = await setup(t);
    const raw = path.join(dir, "raw.ans"); await fs.writeFile(raw, "B");
    const candidate = await s.prepareOpen(raw, "ansi");
    const edit = s.dispatch({type: "place", x: 0, y: 0, bytes: [65]});
    const switching = s.activate(candidate);
    await edit;
    await assert.rejects(switching, {code: "INVALID_LIFECYCLE"});
    assert.equal(s.snapshot().state.cells[0].bytes[0], 65); assert.equal(s.snapshot().dirty, true);
});

test("cancelled Save As never falls back to overwriting the current project", async t => {
    const {session: s, dir, io} = await setup(t);
    const file = path.join(dir, "work.mb5");
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]});
    await s.dispatch({type: "saveAs", destination: file});
    await s.dispatch({type: "place", x: 1, y: 0, bytes: [66]});
    const result = await s.dispatch({type: "saveAs", chooseDestination: async () => null});
    assert.equal(result.canceled, true); assert.equal(s.snapshot().dirty, true);
    assert.equal((await io.open(file)).state.cells[1].bytes[0], 32);
});

test("pending undo rendering never exposes an uncommitted document snapshot", async t => {
    let wait = false, reached, release;
    const started = new Promise(resolve => { reached = resolve; });
    const gate = new Promise(resolve => { release = resolve; });
    t.after(() => release());
    const renderer = {async render() { if (wait) { reached(); await gate; } return {canvases: []}; }};
    const {session: s} = await setup(t, {renderer});
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]});
    const before = s.snapshot().state;
    wait = true;
    const pending = s.dispatch({type: "undo"});
    await started;
    assert.deepEqual(s.snapshot().state, before);
    release(); await pending;
    assert.equal(s.snapshot().state.cells[0].bytes[0], 32);
});
