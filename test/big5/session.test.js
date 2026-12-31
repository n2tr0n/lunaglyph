const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {createSession} = require("../../app/big5/session");
const {createAnsiIO} = require("../../app/big5/ansi-io");
const {importAnsi} = require("../../app/big5/import");
const {profile, rendering} = require("./helpers");
const {assertAnsiGrid} = require("../ansi-grid.cjs");

const defaults = {profile: profile(), rendering: rendering()};
const open = (path, confirm) => ({type: "open", kind: "ansi", path, confirm});
const edit = {type: "replace", x: 0, y: 0, bytes: [65]};
const byteAt = (s, index = 0) => s.snapshot().state.cells[index].bytes[0];
const read = async file => importAnsi(await fs.readFile(file), defaults.profile, defaults.rendering);
const ok = async pending => {
    const result = await pending;
    assert.equal(result.ok, true, JSON.stringify(result.error));
    return result;
};

async function setup(t) {
    const dir = await fs.mkdtemp("/tmp/opencode/lunaglyph-ansi-session-");
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const active = path.join(dir, "active.ans");
    const alternate = path.join(dir, "alternate.ans");
    await fs.writeFile(active, "B");
    await fs.writeFile(alternate, "C");
    const hooks = {}, paint = [], notices = [];
    const actual = createAnsiIO({fs});
    const io = {
        async openAnsi(file) { await hooks.beforeRead?.(file); return actual.openAnsi(file); },
        async saveAnsi(command) {
            await hooks.beforeSave?.();
            const saved = await actual.saveAnsi(command);
            await hooks.afterSave?.();
            return saved;
        }
    };
    const renderer = {
        async render(state) {
            paint.push(state);
            assert.equal(state.profileHash, defaults.profile.fingerprint);
            assert.deepEqual(state.rendering, defaults.rendering);
            await hooks.beforePaint?.(state);
            return {canvases: []};
        },
        async exportPng() { return Buffer.from("image"); }
    };
    const s = createSession({...defaults, ansiDefaults: defaults, io, renderer, notify: n => notices.push(n)});
    return {s, dir, active, alternate, hooks, paint, notices};
}

function gate(t) {
    let release, entered;
    const blocked = new Promise(resolve => { release = resolve; });
    const started = new Promise(resolve => { entered = resolve; });
    t.after(release);
    return {started, release, wait() { entered(); return blocked; }};
}

for (const mode of ["revert", "current-open", "parent-alias", "symlink-open"]) {
    test(`Save confirmation refreshes the prepared ANSI candidate: ${mode}`, async t => {
        const {s, dir, active} = await setup(t);
        let candidate = active;
        await ok(s.dispatch(open(active)));
        if (mode === "parent-alias") {
            const alias = path.join(dir, "alias");
            await fs.symlink(dir, alias);
            candidate = path.join(alias, path.basename(active));
        } else if (mode === "symlink-open") {
            candidate = path.join(dir, "link.ans");
            await fs.symlink(active, candidate);
        }
        await ok(s.dispatch(edit));
        const edited = s.snapshot().state;
        const command = {...open(candidate, async () => "save"), chooseDestination: async () => active};
        if (mode === "revert") command.type = "revert";
        await ok(s.dispatch(command));
        assertAnsiGrid(edited.cells, s.snapshot().state.cells);
        assertAnsiGrid(edited.cells, (await read(active)).cells);
        assert.equal(s.snapshot().savePath, candidate);
        assert.equal(s.snapshot().dirty, false);
        assert.equal(s.snapshot().canUndo, false);
    });
}

for (const failure of ["read", "render"]) {
    test(`post-save ANSI candidate ${failure} failure keeps the saved active checkpoint`, async t => {
        const {s, active, alternate, hooks} = await setup(t);
        await ok(s.dispatch(open(active)));
        await ok(s.dispatch(edit));
        await ok(s.dispatch({type: "select", x: 5, y: 0}));
        const before = s.snapshot(), resources = s.activeResources();
        const result = await s.dispatch(open(alternate, async () => {
            if (failure === "render") {
                hooks.beforePaint = state => {
                    if (state.cells[0].bytes[0] === 67) throw Error("paint failed");
                };
            } else {
                hooks.afterSave = () => fs.unlink(alternate);
            }
            return "save";
        }));
        assert.equal(result.ok, false);
        assert.deepEqual(s.snapshot(), {...before, dirty: false});
        assert.equal(s.activeResources(), resources);
        assertAnsiGrid(before.state.cells, (await read(active)).cells);
        await ok(s.dispatch({type: "undo"}));
        assert.equal(s.snapshot().dirty, true);
        await ok(s.dispatch({type: "redo"}));
        assert.equal(s.snapshot().dirty, false);
        assert.deepEqual(s.snapshot().state, before.state);
    });
}

test("failed refresh after first Save keeps the new valid ANSI destination", async t => {
    const {s, dir, alternate, hooks} = await setup(t);
    const destination = path.join(dir, "new.ans");
    await ok(s.dispatch(edit));
    const before = s.snapshot(), resources = s.activeResources();
    hooks.afterSave = () => fs.unlink(alternate);
    const result = await s.dispatch({...open(alternate, async () => "save"), chooseDestination: () => destination});
    assert.equal(result.error.code, "ENOENT");
    assert.deepEqual(s.snapshot(), {...before, dirty: false, savePath: destination});
    assertAnsiGrid(before.state.cells, (await read(destination)).cells);
    assert.equal(s.activeResources(), resources);
});

test("cancel, discard and failed Save do not refresh prepared ANSI candidates", async t => {
    for (const choice of ["cancel", "discard", "save-cancel", "save-failure"]) {
        const {s, active, paint} = await setup(t);
        await ok(s.dispatch(edit));
        const before = s.snapshot(), resources = s.activeResources();
        const oldPaint = paint.length;
        const result = await s.dispatch({...open(active, async () => choice.startsWith("save-") ? "save" : choice),
            chooseDestination: async () => choice === "save-failure" ? path.join(active, "bad.ans") : null});
        assert.equal(paint.length, oldPaint + 1);
        assert.equal(s.activeResources(), resources);
        if (choice === "discard") {
            assert.equal(result.ok, true);
            assert.equal(s.snapshot().dirty, false);
        } else {
            assert.deepEqual(s.snapshot(), before);
            if (choice === "save-failure") assert.equal(result.ok, false);
            else assert.equal(result.canceled, true);
        }
    }
});

test("failed staged Open or Save leaves existing artwork, context and history intact", async t => {
    const {s, active, alternate, hooks} = await setup(t);
    await ok(s.dispatch(open(active)));
    await ok(s.dispatch(edit));
    await ok(s.dispatch({type: "select", x: 5, y: 0}));
    const before = s.snapshot(), resources = s.activeResources();
    hooks.beforePaint = () => { throw Error("paint failed"); };
    assert.equal((await s.dispatch(open(alternate))).ok, false);
    hooks.beforePaint = null;
    await fs.writeFile(active, "External change");
    assert.equal((await s.dispatch(open(alternate, async () => "save"))).error.code, "ANSI_DESTINATION_CHANGED");
    assert.equal((await s.dispatch(open(alternate, async () => "cancel"))).canceled, true);
    assert.deepEqual(s.snapshot(), before);
    assert.equal(s.activeResources(), resources);
    await ok(s.dispatch({type: "undo"}));
    assert.equal(byteAt(s), 66);
});

for (const stage of ["beforeRead", "beforePaint"]) {
    test(`pending ANSI Open at ${stage} retains the active document and orders Close`, async t => {
        const {s, active, hooks} = await setup(t);
        const g = gate(t), before = s.snapshot(), resources = s.activeResources();
        hooks[stage] = g.wait;
        const opening = s.dispatch(open(active));
        await g.started;
        assert.deepEqual(s.snapshot(), before);
        assert.equal(s.activeResources(), resources);
        assert.equal((await s.dispatch(edit)).error.code, "SESSION_BUSY");
        const closing = s.dispatch({type: "close"});
        g.release();
        await ok(opening);
        assert.equal((await ok(closing)).closed, true);
        assert.equal(byteAt(s), 66);
    });
}

test("prepared ANSI candidates cannot discard intervening edits, activation or Close", async t => {
    const {s, dir, active, alternate, hooks} = await setup(t);
    const original = await s.prepareOpen(active, "ansi");
    await ok(s.dispatch(edit));
    await ok(s.dispatch({type: "undo"}));
    await assert.rejects(s.activate(original), {code: "INVALID_LIFECYCLE"});
    const superseded = await s.prepareOpen(active, "ansi");
    await ok(s.dispatch(open(alternate)));
    await assert.rejects(s.activate(superseded), {code: "INVALID_LIFECYCLE"});
    const g = gate(t);
    hooks.beforeRead = g.wait;
    const pending = s.prepareOpen(active, "ansi");
    await g.started;
    await ok(s.dispatch(edit));
    await ok(s.dispatch({type: "saveAs", destination: path.join(dir, "edited.ans")}));
    const before = s.snapshot();
    g.release();
    await assert.rejects(s.activate(await pending), {code: "INVALID_LIFECYCLE"});
    assert.deepEqual(s.snapshot(), before);
    const unused = await s.prepareOpen(active, "ansi");
    await ok(s.dispatch({type: "close"}));
    await assert.rejects(s.activate(unused), {code: "INVALID_LIFECYCLE"});
});

test("direct activation owns its lifecycle slot ahead of Close", async t => {
    const {s, active} = await setup(t);
    const candidate = await s.prepareOpen(active, "ansi");
    const activation = s.activate(candidate), closing = s.dispatch({type: "close"});
    await ok(activation);
    assert.equal((await ok(closing)).closed, true);
    assert.equal(byteAt(s), 66);
});

test("pending edit cannot be discarded by direct activation", async t => {
    const {s, active} = await setup(t);
    const candidate = await s.prepareOpen(active, "ansi");
    const editing = s.dispatch(edit), switching = s.activate(candidate);
    await ok(editing);
    await assert.rejects(switching, {code: "INVALID_LIFECYCLE"});
    assert.equal(byteAt(s), 65);
    assert.equal(s.snapshot().dirty, true);
});

test("editing, saving and reopening preserves incomplete escape tails and split colours", async t => {
    const {s, active, alternate, dir} = await setup(t);
    const source = Buffer.from([0xa4, 0x40, 27, 91]);
    await fs.writeFile(active, source);
    await ok(s.dispatch(open(active)));
    const imported = s.snapshot().state;
    await ok(s.dispatch({type: "colors", x: 1, y: 0, target: "right", fg: 15, bg: 4}));
    const edited = s.snapshot().state;
    await ok(s.dispatch({type: "undo"}));
    assert.deepEqual(s.snapshot().state, imported);
    await ok(s.dispatch({type: "redo"}));
    assert.deepEqual(s.snapshot().state, edited);
    const destination = path.join(dir, "tail.ans");
    await ok(s.dispatch({type: "saveAs", destination}));
    await ok(s.dispatch(open(alternate)));
    await ok(s.dispatch(open(destination)));
    const reopened = s.snapshot().state;
    assertAnsiGrid(edited.cells, reopened.cells);
    assert.match(reopened.source.diagnostics[0], /INCOMPLETE_ESCAPE_TAIL/);
    await ok(s.dispatch({type: "replace", x: 1, y: 0, bytes: [0xa4, 0x51]}));
    await ok(s.dispatch({type: "save"}));
    await ok(s.dispatch({type: "revert"}));
    assert.deepEqual(s.snapshot().state.cells[0].bytes, [0xa4, 0x51]);
    assert.deepEqual((await fs.readFile(destination)).subarray(-2), source.subarray(-2));
    assert.deepEqual(await fs.readFile(active), source);
});

test("unsupported commands and invalid or no-op edits leave the document unchanged", async t => {
    const {s, notices} = await setup(t);
    const before = s.snapshot();
    for (const type of ["resize", "mirror", "clipboard", "backup", "font", "writeAnsi", "saveAsProject", "resolveResources"]) {
        assert.equal((await s.dispatch({type})).ok, false);
    }
    assert.equal((await s.dispatch({...edit, type: "place", x: 79, bytes: [0xa2, 0x69]})).ok, false);
    assert.equal((await ok(s.dispatch({type: "colors", x: 0, y: 0, target: "whole", fg: 7}))).changed, false);
    assert.deepEqual(s.snapshot(), before);
    assert.equal(notices.some(status => status.dirty), false);
});

test("four-colour Apply is one atomic history entry", async t => {
    const {s} = await setup(t);
    await ok(s.dispatch({...edit, type: "place", bytes: [0xa2, 0x69]}));
    const before = s.snapshot().state;
    await ok(s.dispatch({type: "colors", x: 1, y: 0, target: "split", attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 2}]}));
    assert.equal(s.snapshot().state.cells[0].fg, 9);
    assert.equal(s.snapshot().state.cells[1].bg, 2);
    await ok(s.dispatch({type: "undo"}));
    assert.deepEqual(s.snapshot().state, before);
    assert.equal((await s.dispatch({type: "colors", x: 0, y: 0, target: "split", attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 8}]})).ok, false);
    assert.deepEqual(s.snapshot().state, before);
});

test("failed ANSI import retains its zero-based byte offset and does not prompt", async t => {
    const {s, active} = await setup(t);
    await fs.writeFile(active, Buffer.from([32, 32, 32, 0x7f]));
    await ok(s.dispatch(edit));
    const before = s.snapshot();
    const result = await s.dispatch(open(active, () => assert.fail("invalid file must not reach confirmation")));
    assert.equal(result.error.offset, 3);
    assert.deepEqual(s.snapshot(), before);
});

test("pending Undo painting never exposes an uncommitted artwork state", async t => {
    const {s, hooks} = await setup(t);
    await ok(s.dispatch(edit));
    const before = s.snapshot(), g = gate(t);
    hooks.beforePaint = g.wait;
    const undo = s.dispatch({type: "undo"});
    await g.started;
    assert.deepEqual(s.snapshot(), before);
    g.release();
    await ok(undo);
    assert.equal(byteAt(s), 32);
});
