const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {createSession} = require("../../app/big5/session");
const {createProjectIO} = require("../../app/big5/project-io");
const {profile, rendering} = require("./helpers");
const p = profile(), r = rendering();
const {createBlank} = require("../../app/big5/model");
const {createProfile} = require("../../app/big5/profile");
const {profileData} = require("./helpers");
async function multi(t, options = {}) {
    const calls = [], resolutions = [];
    function bundle(id, hash) {
        const profile = createProfile({...profileData(), id});
        const rendering = {...r, fontHash: hash.repeat(64)};
        return {profile, rendering, font: {fontHash: rendering.fontHash, faceIndex: 0}, renderer: {
            async render(state) { calls.push([id, state]); assert.equal(state.profileHash, profile.fingerprint); assert.deepEqual(state.rendering, rendering); if (options.failRender === id) throw Error("paint failed"); if (options.renderGate) { options.onRender?.(); await options.renderGate; } return {id}; },
            async exportPng(state) { calls.push([id, state]); return Buffer.from(id); }
        }};
    }
    const old = bundle("old", "1"), fresh = bundle("new", "2");
    const resolveBundle = async state => { resolutions.push(state); options.onResolve?.(); if (options.gate) await options.gate; return options.blocked ? null : [old, fresh].find(b => b.profile.fingerprint === state.profileHash) || null; };
    const codec = b => b && ({profile: b.profile, font: b.font, runtimeFingerprint: b.rendering.runtimeFingerprint});
    const realIO = createProjectIO({fs, resolveResources: async state => codec(await resolveBundle(state))});
    const io = {...realIO, async save(command) { const saved = await realIO.save(command); await options.afterSave?.(saved); return saved; }};
    const {session: s, dir} = await setup(t, {profile: fresh.profile, rendering: fresh.rendering, renderer: fresh.renderer, defaultBundle: fresh, resolveBundle, io});
    const files = {};
    for (const b of [old, fresh]) {
        files[b.profile.id] = path.join(dir, `${b.profile.id}.mb5`);
        await io.save({state: createBlank({columns: 80, rows: 23, profile: b.profile, rendering: b.rendering}), profile: b.profile, destination: files[b.profile.id]});
    }
    return {s, dir, files, old, fresh, calls, resolutions, options};
}
test("old_new_old_switch_owns_correct_bundle", async t => {
    const {s, dir, files, old, fresh, calls, resolutions} = await multi(t);
    for (const b of [old, fresh, old]) {
        assert.equal((await s.dispatch({type: "open", kind: "project", path: files[b.profile.id], confirm: async () => "discard"})).ok, true);
        assert.equal(s.activeResources().profile, b.profile);
        assert.equal((await s.dispatch({type: "place", x: 0, y: 0, bytes: [0xa2, 0x69]})).ok, true);
        const saved = path.join(dir, "saved.mb5");
        assert.equal((await s.dispatch({type: "saveAs", destination: saved})).ok, true);
        const state = JSON.parse(await fs.readFile(saved, "utf8")).state;
        assert.equal(state.profileHash, b.profile.fingerprint); assert.deepEqual(state.rendering, b.rendering); assert.deepEqual(state.cells[0].bytes, [0xa2, 0x69]);
        const reopened = await createProjectIO({fs, resolveResources: async () => ({profile: b.profile, font: b.font, runtimeFingerprint: b.rendering.runtimeFingerprint})}).open(saved);
        assert.deepEqual(reopened.state, s.snapshot().state); assert.deepEqual(reopened.blockedReasons, []);
        assert.deepEqual((await s.dispatch({type: "exportPng"})).bytes, Buffer.from(b.profile.id));
    }
    assert.equal(resolutions.length, 3); assert.deepEqual(calls.map(c => c[0]), ["old", "old", "old", "new", "new", "new", "old", "old", "old"]);
});
test("ansi_open_uses_default_after_old_project", async t => {
    const {s, dir, files, fresh} = await multi(t);
    await s.dispatch({type: "open", kind: "project", path: files.old});
    const raw = path.join(dir, "default.ans"); await fs.writeFile(raw, Buffer.from([0xa4, 0x40]));
    assert.equal((await s.dispatch({type: "open", kind: "ansi", path: raw})).ok, true);
    assert.equal(s.activeResources().profile, fresh.profile); assert.equal(s.snapshot().state.profileHash, fresh.profile.fingerprint);
    assert.deepEqual(s.snapshot().state.cells[0].bytes, [0xa4, 0x40]);
});
test("save_before_open_uses_active_old_profile", async t => {
    const {s, dir, files, old, fresh} = await multi(t);
    await s.dispatch({type: "open", kind: "project", path: files.old});
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]});
    assert.equal((await s.dispatch({type: "open", kind: "project", path: files.new, confirm: async () => "save"})).ok, true);
    const saved = JSON.parse(await fs.readFile(files.old, "utf8")).state;
    assert.equal(saved.profileHash, old.profile.fingerprint); assert.deepEqual(saved.rendering, old.rendering); assert.deepEqual(saved.cells[0].bytes, [65]);
    assert.equal(s.activeResources().profile, fresh.profile);
});
for (const mode of ["revert", "current-open", "parent-alias", "symlink-open", "ansi-save-as-overlap"]) {
    test(`post_confirmation_save_refreshes_project_candidate_${mode}`, async t => {
        const {s, dir, files, old, fresh} = await multi(t);
        let candidatePath = files.old;
        if (mode === "ansi-save-as-overlap") {
            const raw = path.join(dir, "source.ans"); await fs.writeFile(raw, "B");
            assert.equal((await s.dispatch({type: "open", kind: "ansi", path: raw})).ok, true);
        } else assert.equal((await s.dispatch({type: "open", kind: "project", path: files.old})).ok, true);
        if (mode === "parent-alias") {
            const alias = path.join(dir, "alias"); await fs.symlink(dir, alias);
            candidatePath = path.join(alias, "old.mb5");
        }
        if (mode === "symlink-open") {
            candidatePath = path.join(dir, "link.mb5"); await fs.symlink(files.old, candidatePath);
        }
        assert.equal((await s.dispatch({type: mode === "ansi-save-as-overlap" ? "replace" : "place", x: 0, y: 0, bytes: [65]})).ok, true);
        const edited = s.snapshot().state;
        const result = await s.dispatch({type: mode === "revert" ? "revert" : "open", kind: "project", path: candidatePath,
            confirm: async () => "save", chooseDestination: async () => files.old});
        assert.equal(result.ok, true);
        assert.deepEqual(s.snapshot().state, edited, 'Never activate the pre-save file as a clean checkpoint');
        assert.deepEqual(JSON.parse(await fs.readFile(files.old, "utf8")).state, edited);
        assert.equal(s.snapshot().dirty, false); assert.equal(s.snapshot().canUndo, false);
        assert.equal(s.activeResources().profile, mode === "ansi-save-as-overlap" ? fresh.profile : old.profile);
        assert.equal(s.snapshot().projectPath, candidatePath);
    });
}
for (const failure of ["read", "render"]) {
    test(`post_save_candidate_${failure}_failure_keeps_saved_active_checkpoint_and_resources`, async t => {
        const {s, files, options, old} = await multi(t);
        await s.dispatch({type: "open", kind: "project", path: files.old});
        await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]}); await s.dispatch({type: "select", x: 5, y: 0});
        const before = s.snapshot(), resources = s.activeResources();
        const result = await s.dispatch({type: "open", kind: "project", path: files.new, confirm: async () => {
            if (failure === "render") options.failRender = "new";
            else options.afterSave = async () => fs.writeFile(files.new, "invalid project");
            return "save";
        }});
        assert.equal(result.ok, false, 'A post-save candidate failure must prevent activation');
        assert.deepEqual(s.snapshot(), {...before, dirty: false});
        assert.equal(s.activeResources(), resources); assert.equal(resources.profile, old.profile);
        assert.deepEqual(JSON.parse(await fs.readFile(files.old, "utf8")).state, before.state);
        assert.equal((await s.dispatch({type: "undo"})).ok, true); assert.equal(s.snapshot().dirty, true);
        assert.equal((await s.dispatch({type: "redo"})).ok, true); assert.equal(s.snapshot().dirty, false);
        assert.deepEqual(s.snapshot().state, before.state);
    });
}
test("post_save_refresh_failure_retains_new_Save_As_path_and_default_resources", async t => {
    const {s, dir, files, options, fresh} = await multi(t);
    const raw = path.join(dir, "source.ans"), savedPath = path.join(dir, "legitimate.mb5"); await fs.writeFile(raw, "B");
    assert.equal((await s.dispatch({type: "open", kind: "ansi", path: raw})).ok, true);
    assert.equal((await s.dispatch({type: "replace", x: 0, y: 0, bytes: [65]})).ok, true);
    const before = s.snapshot(), resources = s.activeResources();
    const result = await s.dispatch({type: "open", kind: "project", path: files.old, chooseDestination: async () => savedPath,
        confirm: async () => { options.failRender = "old"; return "save"; }});
    assert.equal(result.ok, false); assert.deepEqual(s.snapshot(), {...before, dirty: false, projectPath: savedPath});
    assert.equal(s.activeResources(), resources); assert.equal(resources.profile, fresh.profile);
    assert.deepEqual(JSON.parse(await fs.readFile(savedPath, "utf8")).state, before.state);
});
test("no-save confirmation outcomes do not refresh prepared project candidates", async t => {
    for (const choice of ["cancel", "discard", "save-cancel", "save-failure"]) {
        const {s, files, resolutions, old} = await multi(t);
        await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]}); const before = s.snapshot(), resources = s.activeResources();
        const result = await s.dispatch({type: "open", kind: "project", path: files.old,
            confirm: async () => choice.startsWith("save-") ? "save" : choice,
            chooseDestination: async () => choice === "save-failure" ? path.join(files.old, "bad.mb5") : null});
        assert.equal(resolutions.length, 1, 'No successful save means only the original preparation');
        if (choice === "discard") { assert.equal(result.ok, true); assert.equal(s.activeResources().profile, old.profile); assert.equal(s.snapshot().dirty, false); }
        else { assert.deepEqual(s.snapshot(), before); assert.equal(s.activeResources(), resources); assert.equal(choice === "save-failure" ? result.ok : result.canceled, choice === "save-failure" ? false : true); }
    }
});
test("failed_save_or_cancel_keeps_active_work", async t => {
    const {s, files, old} = await multi(t);
    await s.dispatch({type: "open", kind: "project", path: files.old});
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]}); await s.dispatch({type: "select", x: 3, y: 0});
    const before = s.snapshot(); await fs.unlink(files.old); await fs.mkdir(files.old);
    assert.equal((await s.dispatch({type: "open", kind: "project", path: files.new, confirm: async () => "save"})).ok, false);
    assert.deepEqual(s.snapshot(), before); assert.equal(s.activeResources().profile, old.profile);
    assert.equal((await s.dispatch({type: "open", kind: "project", path: files.new, confirm: async () => "cancel"})).canceled, true);
    assert.deepEqual(s.snapshot(), before);
});
test("candidate_render_failure_preserves_state_history_resources", async t => {
    const f = await multi(t); const {s, files, old, options} = f;
    await s.dispatch({type: "open", kind: "project", path: files.old});
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]}); await s.dispatch({type: "select", x: 5, y: 0});
    const before = s.snapshot(); options.failRender = "new";
    assert.equal((await s.dispatch({type: "open", kind: "project", path: files.new})).ok, false);
    assert.deepEqual(s.snapshot(), before); assert.equal(s.activeResources().profile, old.profile);
    assert.equal((await s.dispatch({type: "undo"})).ok, true); assert.deepEqual(s.snapshot().state.cells[0].bytes, [32]);
});
test("delayed_open_blocks_intervening_edit", async t => {
    let release, reached; const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const entered = new Promise(resolve => { reached = resolve; });
    const {s, files, options, old} = await multi(t);
    options.gate = gate; options.onResolve = reached;
    const pending = s.dispatch({type: "open", kind: "project", path: files.old});
    await entered;
    assert.equal((await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]})).error.code, "SESSION_BUSY");
    release(); assert.equal((await pending).ok, true); assert.equal(s.activeResources().profile, old.profile);
});
test("queued_close_during_resolution_is_safe", async t => {
    let release, reached; const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const entered = new Promise(resolve => { reached = resolve; });
    const {s, files, options, old} = await multi(t); options.gate = gate; options.onResolve = reached;
    const open = s.dispatch({type: "open", kind: "project", path: files.old}); await entered;
    const close = s.dispatch({type: "close"});
    release(); assert.equal((await open).ok, true); assert.equal((await close).closed, true);
    assert.equal(s.snapshot().state.profileHash, old.profile.fingerprint); assert.equal(s.activeResources().profile, old.profile);
});
test("delayed candidate painting retains the active snapshot and resources until activation", async t => {
    let release, reached; const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const entered = new Promise(resolve => { reached = resolve; });
    const {s, files, options, fresh, old} = await multi(t); const before = s.snapshot();
    options.renderGate = gate; options.onRender = reached;
    const opening = s.dispatch({type: "open", kind: "project", path: files.old}); await entered;
    assert.deepEqual(s.snapshot(), before); assert.equal(s.activeResources().profile, fresh.profile);
    assert.equal((await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]})).error.code, "SESSION_BUSY");
    release(); assert.equal((await opening).ok, true); assert.equal(s.activeResources().profile, old.profile);
});
test("blocked_recovery_is_exact_and_not_dirty", async t => {
    const {s, dir, files, options, old, fresh} = await multi(t); options.blocked = true;
    assert.equal((await s.dispatch({type: "open", kind: "project", path: files.old})).ok, true);
    assert.equal(s.activeResources(), null); const before = s.snapshot();
    assert.equal((await s.dispatch({type: "resolveResources", bundle: fresh})).ok, false); assert.deepEqual(s.snapshot(), before);
    options.failRender = "old";
    assert.equal((await s.dispatch({type: "resolveResources", bundle: old})).ok, false); assert.deepEqual(s.snapshot(), before);
    options.failRender = null;
    assert.equal((await s.dispatch({type: "resolveResources", bundle: old})).ok, true);
    assert.deepEqual(s.snapshot().state, before.state); assert.equal(s.snapshot().dirty, false); assert.equal(s.snapshot().canUndo, false); assert.deepEqual(s.snapshot().selection, before.selection); assert.equal(s.snapshot().projectPath, before.projectPath);
    const raw = path.join(dir, "next.ans"); await fs.writeFile(raw, "A");
    assert.equal((await s.dispatch({type: "open", kind: "ansi", path: raw})).ok, true); assert.equal(s.activeResources().profile, fresh.profile);
});
test("legacy session can open a usable project after a blocked project without recovery", async t => {
    const dir = await fs.mkdtemp("/tmp/opencode/moeb5-session-"); t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const state = createBlank({columns: 80, rows: 23, profile: p, rendering: r});
    let blocked = false;
    const io = {async open(file) { return {state, blockedReasons: blocked ? ["unavailable"] : []}; }};
    const renderer = {async render(value) { return {profileHash: value.profileHash}; }, async exportPng() { return Buffer.from("legacy"); }};
    const s = createSession({profile: p, rendering: r, renderer, io});
    blocked = true;
    assert.equal((await s.dispatch({type: "open", kind: "project", path: path.join(dir, "blocked.mb5")})).ok, true);
    assert.equal(s.activeResources(), null);
    blocked = false;
    const opened = await s.dispatch({type: "open", kind: "project", path: path.join(dir, "usable.mb5")} );
    assert.equal(opened.ok, true); assert.deepEqual(opened.render, {profileHash: state.profileHash});
    assert.equal(s.activeResources().profile, p); assert.equal(s.snapshot().blockedReasons.length, 0);
    assert.equal(s.snapshot().projectPath, path.join(dir, "usable.mb5"));
});
test("recovery rejects a bundle whose profile changes during painting without publishing", async t => {
    let release, reached; const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const entered = new Promise(resolve => { reached = resolve; });
    const {s, files, options, old} = await multi(t); options.blocked = true;
    await s.dispatch({type: "open", kind: "project", path: files.old});
    const before = s.snapshot(), bundle = {...old, renderer: {async render() { reached(); await gate; return {painted: true}; }}};
    const recovery = s.dispatch({type: "resolveResources", bundle}); await entered;
    bundle.profile = createProfile({...profileData(), id: "replacement"});
    release();
    assert.equal((await recovery).ok, false); assert.deepEqual(s.snapshot(), before); assert.equal(s.activeResources(), null);
});
test("direct candidate is invalid after edit and undo or another activation", async t => {
    const {s, files} = await multi(t);
    const candidate = await s.prepareOpen(files.old, "project");
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]}); await s.dispatch({type: "undo"});
    await assert.rejects(s.activate(candidate), {code: "INVALID_LIFECYCLE"});
    const next = await s.prepareOpen(files.old, "project"); await s.dispatch({type: "open", kind: "project", path: files.new});
    await assert.rejects(s.activate(next), {code: "INVALID_LIFECYCLE"});
});
test("delayed direct preparation cannot activate over intervening saved edits or close", async t => {
    const {s, files, options, dir} = await multi(t);
    let release, reached;
    const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const started = new Promise(resolve => { reached = resolve; });
    options.gate = {then(resolve) { reached(); return gate.then(resolve); }};
    const preparing = s.prepareOpen(files.old, "project"); await started;
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]});
    await s.dispatch({type: "saveAs", destination: path.join(dir, "current.mb5")});
    const before = s.snapshot(); release(); const candidate = await preparing;
    await assert.rejects(s.activate(candidate), {code: "INVALID_LIFECYCLE"}); assert.deepEqual(s.snapshot(), before);
    options.gate = null; const next = await s.prepareOpen(files.old, "project"); await s.dispatch({type: "close"});
    await assert.rejects(s.activate(next), {code: "INVALID_LIFECYCLE"});
});
test("session independently rejects a codec-selected mismatched bundle", async t => {
    const {files, old, fresh} = await multi(t);
    const real = createProjectIO({fs, resolveResources: async () => ({profile: old.profile, font: old.font, runtimeFingerprint: old.rendering.runtimeFingerprint})});
    const session = createSession({defaultBundle: fresh, resolveBundle: async () => fresh,
        io: {...real, async open(file, options) {
            const opened = await real.open(file); await options.resolveResources(opened.state); return opened;
        }}});
    const before = session.snapshot();
    assert.equal((await session.dispatch({type: "open", path: files.old, kind: "project"})).error.code, "RESOURCE_MISMATCH");
    assert.deepEqual(session.snapshot(), before); assert.equal(session.activeResources().profile, fresh.profile);
});
test("direct activation rechecks retained resource identities without resolving again", async t => {
    const {s, files, old, resolutions} = await multi(t);
    const candidate = await s.prepareOpen(files.old, "project"); const before = s.snapshot();
    old.rendering.fontHash = "9".repeat(64);
    await assert.rejects(s.activate(candidate), {code: "RESOURCE_MISMATCH"});
    assert.deepEqual(s.snapshot(), before); assert.equal(resolutions.length, 1);
});
test("direct activation owns its lifecycle queue slot before a following close", async t => {
    const {s, files, old} = await multi(t);
    const candidate = await s.prepareOpen(files.old, "project");
    const activation = s.activate(candidate), closing = s.dispatch({type: "close"});
    assert.equal((await activation).ok, true); assert.equal((await closing).closed, true);
    assert.equal(s.snapshot().state.profileHash, old.profile.fingerprint);
});
test("legacy-shaped recovery in a bundle session retains registry I/O and default", async t => {
    const {s, dir, files, options, old, fresh} = await multi(t); options.blocked = true;
    await s.dispatch({type: "open", kind: "project", path: files.old});
    assert.equal((await s.dispatch({type: "resolveResources", resources: {profile: old.profile, font: old.font, runtimeFingerprint: old.rendering.runtimeFingerprint},
        renderer: old.renderer, io: {async save() { throw Error("selected-profile I/O must not replace registry"); }}})).ok, true);
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]});
    assert.equal((await s.dispatch({type: "save"})).ok, true);
    assert.equal(JSON.parse(await fs.readFile(files.old, "utf8")).state.profileHash, old.profile.fingerprint);
    const raw = path.join(dir, "default.ans"); await fs.writeFile(raw, "B");
    assert.equal((await s.dispatch({type: "open", kind: "ansi", path: raw})).ok, true); assert.equal(s.activeResources().profile, fresh.profile);
});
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
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [0xa2, 0x69], attrs: [{fg: 7, bg: 0, blink: false}, {fg: 15, bg: 7, blink: false}]});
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
