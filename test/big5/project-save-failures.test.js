"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {createProjectIO} = require("../../app/big5/project-io");
const {createSession} = require("../../app/big5/session");
const {profile, rendering} = require("./helpers");
const raw = Buffer.from([0xa2, 27, 91, 51, 49, 109, 0xcc, 65, 27]);
const ok = async pending => {
    const result = await pending;
    assert.equal(result.ok, true, JSON.stringify(result.error));
    return result;
};

// Real project files/queues/history; only the OS failure boundary is injected.
// Source bytes include an encoded alias, an interbyte colour change and a
// retained incomplete escape tail, so full-state assertions cover preservation.
async function fixture(t) {
    const dir = await fs.mkdtemp("/tmp/opencode/p3b-session-");
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const source = path.join(dir, "source.ans"), movedSource = path.join(dir, "moved.ans");
    const current = path.join(dir, "current.mb5"), alternate = path.join(dir, "alternate.mb5");
    const sentinel = path.join(dir, "unrelated.tmp");
    await fs.writeFile(source, raw); await fs.writeFile(sentinel, "not our temporary file");
    const p = profile(), r = rendering(), fault = {stage: null, checks: 0};
    const io = createProjectIO({resolveResources: async () => ({profile: p,
        font: {fontHash: r.fontHash, faceIndex: r.faceIndex}, runtimeFingerprint: r.runtimeFingerprint}), fs: {
        ...fs,
        async lstat(file) {
            if (fault.stage === "recheck" && ++fault.checks === 2) {
                throw Object.assign(Error("Destination recheck failed"), {code: "P3B_RECHECK"});
            }
            return fs.lstat(file);
        },
        async open(file, flags, mode) {
            const handle = await fs.open(file, flags, mode);
            if (flags !== "wx") return handle;
            let closed = false;
            return {writeFile: bytes => handle.writeFile(bytes), async sync() {
                if (fault.stage === "cleanup") throw Object.assign(Error("Sync failed"), {code: "P3B_SYNC"});
                await handle.sync();
                if (fault.stage === "source-late") await fs.rename(source, movedSource);
            }, async close() {
                if (!closed) { await handle.close(); closed = true; }
                if (fault.stage === "close") throw Object.assign(Error("Close failed"), {code: "P3B_CLOSE"});
            }};
        },
        async unlink(file) {
            if (fault.stage === "cleanup") throw Object.assign(Error("Cleanup failed"), {code: "P3B_CLEANUP"});
            return fs.unlink(file);
        }
    }});
    // Pixels are covered by existing native/authentic suites. This renderer keeps
    // pure lifecycle tests focused on exact persisted state and history targets.
    const renderer = {async render() { return {canvases: []}; }};
    const s = createSession({profile: p, rendering: r, renderer, io});
    await ok(s.dispatch({type: "open", kind: "ansi", path: source}));
    await ok(s.dispatch({type: "saveAs", destination: current}));
    await ok(s.dispatch({type: "select", x: 1, y: 0}));
    const undoTarget = s.snapshot();
    await ok(s.dispatch({type: "colors", x: 1, y: 0, target: "right", fg: 14, bg: 4}));
    await ok(s.dispatch({type: "replace", x: 2, y: 0, bytes: [66]}));
    const secondTarget = s.snapshot();
    await ok(s.dispatch({type: "undo"}));
    assert.equal(s.snapshot().canUndo, true); assert.equal(s.snapshot().canRedo, true);
    assert.equal(s.snapshot().dirty, true);
    return {s, io, p, r, dir, source, movedSource, current, alternate, sentinel, fault,
        originalProject: await fs.readFile(current), undoTarget, secondTarget};
}

async function assertRetained(f, before, expectedTemps = 0) {
    assert.deepEqual(f.s.snapshot(), before, "Failure retains full editing context, paths, dirty state and history flags");
    assert.deepEqual(await fs.readFile(f.current), f.originalProject, "Prior valid project stays byte-exact");
    await assert.rejects(fs.stat(f.alternate), {code: "ENOENT"});
    assert.equal(await fs.readFile(f.sentinel, "utf8"), "not our temporary file");
    const temps = (await fs.readdir(f.dir)).filter(name => name.startsWith(".") && name.endsWith(".tmp"));
    assert.equal(temps.length, expectedTemps, "Only failed cleanup may leave this operation's private sibling");
    assert.deepEqual(before.state.cells[0].bytes, [0xa2, 0xcc]);
    assert.deepEqual(Buffer.from(before.state.source.bytesBase64, "base64"), raw);
    assert.equal(before.state.cells[0].fg, 7); assert.equal(before.state.cells[1].fg, 14);
    assert.equal(before.state.cells[1].bg, 4);
    return temps;
}

async function assertHistory(f, before) {
    await ok(f.s.dispatch({type: "redo"}));
    assert.deepEqual(f.s.snapshot(), f.secondTarget, "Failure must not change the pending Redo target");
    await ok(f.s.dispatch({type: "undo"})); assert.deepEqual(f.s.snapshot(), before);
    await ok(f.s.dispatch({type: "undo"}));
    assert.deepEqual(f.s.snapshot(), {...f.undoTarget, canRedo: true}, "Failure must not change the earlier Undo target or saved checkpoint");
    await ok(f.s.dispatch({type: "redo"})); assert.deepEqual(f.s.snapshot(), before);
}

for (const [stage, action, code] of [
    ["close", "saveAs", "P3B_CLOSE"], ["close", "close", "P3B_CLOSE"],
    ["cleanup", "saveAs", "P3B_SYNC"], ["cleanup", "close", "P3B_SYNC"],
    ["recheck", "save", "P3B_RECHECK"], ["recheck", "close", "P3B_RECHECK"]
]) test(`${stage} failure during ${action} retains work and history and allows same-session retry`, async t => {
    const f = await fixture(t), before = f.s.snapshot();
    const command = action === "close" ? {type: "close", confirm: async () => "save"} :
        action === "saveAs" ? {type: "saveAs", destination: f.alternate} : {type: "save"};
    f.fault.stage = stage;
    const failed = await f.s.dispatch(command);
    assert.equal(failed.ok, false); assert.equal(failed.closed, false); assert.equal(failed.error.code, code);
    const remaining = await assertRetained(f, before, stage === "cleanup" ? 1 : 0);
    assert.deepEqual(await fs.readFile(f.source), raw);
    await assertHistory(f, before);
    f.fault.stage = null;
    await ok(f.s.dispatch(command));
    assert.equal(f.s.snapshot().dirty, false); assert.equal(f.s.snapshot().closed, action === "close");
    const destination = action === "saveAs" ? f.alternate : f.current;
    assert.equal(f.s.snapshot().projectPath, destination);
    assert.deepEqual((await f.io.open(destination)).state, before.state, "Retry writes the exact retained edited state");
    for (const name of remaining) assert.equal((await fs.stat(path.join(f.dir, name))).isFile(), true,
        "Successful retry must not sweep another operation's failed-cleanup sibling");
});

test("moved imported source blocks Save, Save As and save-on-close without losing work; restoration permits retry", async t => {
    const f = await fixture(t), before = f.s.snapshot();
    await fs.rename(f.source, f.movedSource);
    for (const command of [{type: "save"}, {type: "saveAs", destination: f.alternate},
        {type: "close", confirm: async () => "save"}]) {
        const result = await f.s.dispatch(command);
        assert.equal(result.ok, false); assert.equal(result.closed, false); assert.equal(result.error.code, "ENOENT");
        await assertRetained(f, before);
        assert.deepEqual(await fs.readFile(f.movedSource), raw);
    }
    await assertHistory(f, before);
    await fs.rename(f.movedSource, f.source);
    await ok(f.s.dispatch({type: "save"}));
    assert.equal(f.s.snapshot().dirty, false);
    assert.deepEqual((await f.io.open(f.current)).state, before.state);
});

test("source disappearing during staging prevents save-on-close and preserves exact work for retry", async t => {
    const f = await fixture(t), before = f.s.snapshot();
    f.fault.stage = "source-late";
    const result = await f.s.dispatch({type: "close", confirm: async () => "save"});
    assert.equal(result.ok, false); assert.equal(result.closed, false); assert.equal(result.error.code, "ENOENT");
    await assertRetained(f, before); await assertHistory(f, before);
    assert.deepEqual(await fs.readFile(f.movedSource), raw);
    f.fault.stage = null; await fs.rename(f.movedSource, f.source);
    await ok(f.s.dispatch({type: "close", confirm: async () => "save"}));
    assert.equal(f.s.snapshot().closed, true);
    assert.deepEqual((await f.io.open(f.current)).state, before.state);
});

test("reopened project retains original source bytes and remains editable when the old ANSI path is gone", async t => {
    const f = await fixture(t), activeUnsaved = f.s.snapshot();
    await fs.rename(f.source, f.movedSource);
    const reopened = createSession({profile: f.p, rendering: f.r, io: f.io,
        renderer: {async render() { return {canvases: []}; }}});
    await ok(reopened.dispatch({type: "open", kind: "project", path: f.current}));
    assert.deepEqual(reopened.snapshot().state, f.undoTarget.state);
    assert.equal(reopened.snapshot().sourcePath, null);
    assert.equal(reopened.snapshot().dirty, false);
    await ok(reopened.dispatch({type: "colors", x: 1, y: 0, target: "right", fg: 11, bg: 2}));
    const edited = reopened.snapshot().state;
    await ok(reopened.dispatch({type: "save"}));
    assert.equal(reopened.snapshot().dirty, false);
    assert.deepEqual((await f.io.open(f.current)).state, edited);
    assert.deepEqual(edited.cells[0].bytes, [0xa2, 0xcc]);
    assert.equal(edited.cells[0].fg, 7); assert.equal(edited.cells[1].fg, 11); assert.equal(edited.cells[1].bg, 2);
    assert.deepEqual(Buffer.from(edited.source.bytesBase64, "base64"), raw);
    assert.deepEqual(await fs.readFile(f.movedSource), raw);
    assert.deepEqual(f.s.snapshot(), activeUnsaved, "A separate reopened project must not discard the live imported session's unsaved edits");
});
