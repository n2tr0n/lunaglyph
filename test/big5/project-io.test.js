"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {createProjectIO} = require("../../app/big5/project-io");
const {createBlank} = require("../../app/big5/model");
const {applyOperation} = require("../../app/big5/operations");
const {createHistory} = require("../../app/big5/history");
const {encodeProject} = require("../../app/big5/project");
const {profile, rendering} = require("./helpers");
const p = profile(), r = rendering();
const blank = () => createBlank({columns: 4, rows: 1, profile: p, rendering: r});
test("per-open resolver validates structure first and resolves exactly once", async t => {
    const dir = await directory(t), file = path.join(dir, "exact.mb5"); let calls = 0;
    const io = createProjectIO({fs, resolveResources: async () => { throw Error("global resolver must not run"); }});
    await io.save({state: blank(), profile: p, destination: file});
    const resolver = async state => { calls++; assert.equal(state.profileHash, p.fingerprint); return resolveResources(); };
    assert.deepEqual((await io.open(file, {resolveResources: resolver})).blockedReasons, []); assert.equal(calls, 1);
    await fs.writeFile(file, '{"format":"bad"}');
    await assert.rejects(io.open(file, {resolveResources: resolver})); assert.equal(calls, 1);
});
const resolveResources = async () => ({profile: p, font: {fontHash: r.fontHash, faceIndex: 0}, runtimeFingerprint: r.runtimeFingerprint});
async function directory(t) {
    const dir = await fs.mkdtemp("/tmp/opencode/moeb5-io-");
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    return dir;
}

test("atomic save/open preserves exact immutable snapshot and fresh continued editing", async t => {
    const dir = await directory(t), file = path.join(dir, "work.mb5");
    const io = createProjectIO({fs, resolveResources});
    const input = structuredClone(blank());
    const pending = io.save({state: input, profile: p, destination: file});
    input.cells[0].fg = 1;
    const saved = await pending;
    assert.equal(saved.path, file); assert.equal(saved.savedState.cells[0].fg, 7);
    assert.throws(() => { saved.savedState.cells[0].fg = 2; }, TypeError);
    const reopened = await io.open(file);
    assert.deepEqual(reopened.state, saved.savedState); assert.deepEqual(reopened.blockedReasons, []);
    const h = createHistory(saved.savedState);
    h.commit(applyOperation(h.snapshot(), {type: "place", x: 0, y: 0, bytes: [65]}, p));
    h.markSaved(saved.savedState); assert.equal(h.isDirty(), true);
    h.undo(); assert.equal(h.isDirty(), false);
});

test("a maximum-size project saves and reopens with exact split attributes and source metadata", async t => {
    const dir = await directory(t), file = path.join(dir, "large.mb5");
    const io = createProjectIO({fs, resolveResources});
    const cells = Array.from({length: 300_000}, (_, owner) => ({owner, bytes: [126], fg: 15, bg: 7, blink: false}));
    cells[299_998] = {owner: 299_998, bytes: [0xa4, 0x51], fg: 9, bg: 4, blink: true};
    cells[299_999] = {owner: 299_998, bytes: null, fg: 10, bg: 2, blink: false};
    const sourceBytes = Buffer.alloc(5 * 1024 * 1024, 65);
    const source = {bytesBase64: sourceBytes.toString("base64"), sha256: require("../../app/big5/util").hash(sourceBytes),
        importProfileId: p.id, diagnostics: Array(100).fill("\u0000".repeat(1024))};
    const state = {...blank(), columns: 300, rows: 1000, cells, source};
    await io.save({state, profile: p, destination: file});
    const {size} = await fs.stat(file);
    assert.ok(size > 21 * 1024 * 1024 && size < 26 * 1024 * 1024);
    const reopened = await io.open(file);
    assert.deepEqual(reopened.blockedReasons, []);
    assert.deepEqual([reopened.state.columns, reopened.state.rows, reopened.state.cells.length], [300, 1000, 300_000]);
    assert.deepEqual(reopened.state.cells.slice(-2), cells.slice(-2));
    assert.deepEqual(reopened.state.source, source);
});

test("failed create/write/fsync/rename leaves old file and only cleans its own temp", async t => {
    const dir = await directory(t), file = path.join(dir, "work.mb5");
    await fs.writeFile(file, "old bytes");
    for (const stage of ["create", "write", "sync", "rename"]) {
        const error = Object.assign(new Error(stage), {code: "INJECTED"});
        const injected = {...fs, async open(name, flags, mode) {
            if (flags === "wx" && stage === "create") throw error;
            const handle = await fs.open(name, flags, mode);
            if (flags !== "wx") return handle;
            return {writeFile: data => stage === "write" ? Promise.reject(error) : handle.writeFile(data),
                sync: () => stage === "sync" ? Promise.reject(error) : handle.sync(), close: () => handle.close()};
        }, rename: (a, b) => stage === "rename" ? Promise.reject(error) : fs.rename(a, b)};
        const io = createProjectIO({fs: injected, resolveResources});
        await assert.rejects(io.save({state: blank(), profile: p, destination: file}), {code: "INJECTED"});
        assert.equal(await fs.readFile(file, "utf8"), "old bytes");
        assert.deepEqual(await fs.readdir(dir), ["work.mb5"]);
    }
});

test("source paths and aliases plus symbolic destinations cannot be overwritten", async t => {
    const dir = await directory(t), source = path.join(dir, "source.mb5");
    await fs.writeFile(source, "original raw bytes");
    const symlink = path.join(dir, "symlink.mb5"), hardlink = path.join(dir, "hardlink.mb5");
    await fs.symlink(source, symlink); await fs.link(source, hardlink);
    const io = createProjectIO({fs, resolveResources});
    for (const destination of [source, symlink, hardlink]) await assert.rejects(io.save({state: blank(), profile: p, sourcePath: source, destination}), e => ["SOURCE_OVERWRITE", "SYMLINK_DESTINATION"].includes(e.code));
    await assert.rejects(io.save({state: blank(), profile: p, destination: path.join(dir, "file.ans")}), {code: "INVALID_EXTENSION"});
    assert.equal(await fs.readFile(source, "utf8"), "original raw bytes");
    await io.save({state: blank(), profile: p, destination: path.join(dir, "safe.mb5"), sourcePath: source});
    assert.equal(await fs.readFile(source, "utf8"), "original raw bytes");
});

test("concurrent writes commit in invocation order and a failed write cannot poison the queue", async t => {
    const dir = await directory(t), file = path.join(dir, "work.mb5");
    const writes = [];
    const injected = {...fs, async rename(a, b) { writes.push(JSON.parse(await fs.readFile(a, "utf8")).state.cells[0].bytes[0]); await fs.rename(a, b); }};
    const io = createProjectIO({fs: injected, resolveResources});
    const first = applyOperation(blank(), {type: "place", x: 0, y: 0, bytes: [65]}, p).state;
    const second = applyOperation(blank(), {type: "place", x: 0, y: 0, bytes: [66]}, p).state;
    await Promise.all([io.save({state: first, profile: p, destination: file}), io.save({state: second, profile: p, destination: file})]);
    assert.deepEqual(writes, [65, 66]); assert.equal((await io.open(file)).state.cells[0].bytes[0], 66);
    await assert.rejects(io.save({state: blank(), profile: p, destination: path.join(dir, "missing", "file.mb5")}));
    await io.save({state: first, profile: p, destination: file});
    assert.equal((await io.open(file)).state.cells[0].bytes[0], 65);
});

test("oversized projects reject after stat without a read allocation", async t => {
    let read = false, closed = false;
    const injected = {...fs, async open() { return {stat: async () => ({isFile: () => true, size: 26 * 1024 * 1024 + 1}),
        read: async () => { read = true; throw Error("Must not read"); }, close: async () => { closed = true; }}; }};
    await assert.rejects(createProjectIO({fs: injected, resolveResources}).open("huge.mb5"), {code: "RESOURCE_LIMIT"});
    assert.equal(read, false); assert.equal(closed, true);
});

test("edits made while fsync waits remain dirty after the older snapshot finishes saving", async t => {
    const dir = await directory(t), file = path.join(dir, "work.mb5");
    let release, reached;
    const gate = new Promise(resolve => { release = resolve; });
    const started = new Promise(resolve => { reached = resolve; });
    const injected = {...fs, async open(name, flags, mode) {
        const handle = await fs.open(name, flags, mode);
        if (flags !== "wx") return handle;
        return {writeFile: bytes => handle.writeFile(bytes), async sync() { reached(); await gate; await handle.sync(); }, close: () => handle.close()};
    }};
    const io = createProjectIO({fs: injected, resolveResources}), h = createHistory(blank());
    h.commit(applyOperation(h.snapshot(), {type: "place", x: 0, y: 0, bytes: [65]}, p));
    const pending = io.save({state: h.snapshot(), profile: p, destination: file});
    await started;
    h.commit(applyOperation(h.snapshot(), {type: "place", x: 1, y: 0, bytes: [66]}, p));
    release();
    const saved = await pending; h.markSaved(saved.savedState);
    assert.equal(h.isDirty(), true);
    assert.equal((await io.open(file)).state.cells[1].bytes[0], 32);
    h.undo(); assert.equal(h.isDirty(), false);
});

test("a close error after closing the temp preserves the old project and the queue can retry", async t => {
    const dir = await directory(t), file = path.join(dir, "work.mb5"), sentinel = path.join(dir, "keep.txt");
    const oldState = blank(), nextState = applyOperation(blank(), {type: "place", x: 0, y: 0, bytes: [65]}, p).state;
    await fs.writeFile(file, encodeProject(oldState, p)); await fs.writeFile(sentinel, "keep");
    const originalBytes = await fs.readFile(file); const closeError = Object.assign(Error("close reported failure"), {code: "CLOSE_FAILED"});
    let inject = true;
    const injected = {...fs, async open(name, flags, mode) {
        const handle = await fs.open(name, flags, mode);
        if (flags !== "wx") return handle;
        return {writeFile: data => handle.writeFile(data), sync: () => handle.sync(), async close() {
            await handle.close(); if (inject) { inject = false; throw closeError; }
        }};
    }};
    const io = createProjectIO({fs: injected, resolveResources});
    await assert.rejects(io.save({state: nextState, profile: p, destination: file}), error => error === closeError);
    assert.deepEqual(await fs.readFile(file), originalBytes);
    assert.deepEqual(await fs.readdir(dir), ["keep.txt", "work.mb5"]);
    const saved = await io.save({state: nextState, profile: p, destination: file});
    assert.deepEqual((await io.open(file)).state, saved.savedState);
    assert.deepEqual((await fs.readFile(file)), encodeProject(nextState, p));
    assert.equal(await fs.readFile(sentinel, "utf8"), "keep");
});

test("primary write error retains identity with close and cleanup errors and retry leaves failed temp alone", async t => {
    const dir = await directory(t), file = path.join(dir, "work.mb5"), sentinel = path.join(dir, "keep.txt");
    const oldState = blank(), nextState = applyOperation(blank(), {type: "place", x: 0, y: 0, bytes: [66]}, p).state;
    await fs.writeFile(file, encodeProject(oldState, p)); await fs.writeFile(sentinel, "keep");
    const originalBytes = await fs.readFile(file);
    const primary = Object.assign(Error("partial write"), {code: "WRITE_FAILED"});
    const closeError = Error("close failed"), cleanupError = Error("unlink failed");
    let inject = true, failedTemporary;
    const injected = {...fs, async open(name, flags, mode) {
        const handle = await fs.open(name, flags, mode);
        if (flags !== "wx" || !inject) return handle;
        failedTemporary = name;
        return {async writeFile(data) { await handle.writeFile(data.subarray(0, 12)); throw primary; },
            sync: () => handle.sync(), async close() { await handle.close(); throw closeError; }};
    }, async unlink(name) { if (inject && name === failedTemporary) throw cleanupError; return fs.unlink(name); }};
    const io = createProjectIO({fs: injected, resolveResources});
    await assert.rejects(io.save({state: nextState, profile: p, destination: file}), error => {
        assert.equal(error, primary); assert.equal(error.code, "WRITE_FAILED");
        assert.equal(error.closeError, closeError); assert.equal(error.cleanupError, cleanupError); return true;
    });
    assert.deepEqual(await fs.readFile(file), originalBytes);
    assert.deepEqual((await fs.readdir(dir)).sort(), [path.basename(failedTemporary), "keep.txt", "work.mb5"].sort());
    assert.equal(await fs.readFile(sentinel, "utf8"), "keep");
    inject = false;
    const saved = await io.save({state: nextState, profile: p, destination: file});
    assert.deepEqual((await io.open(file)).state, saved.savedState);
    assert.deepEqual(await fs.readFile(file), encodeProject(nextState, p));
    assert.equal(await fs.readFile(failedTemporary, "utf8").then(() => true, () => false), true);
    assert.equal(await fs.readFile(sentinel, "utf8"), "keep");
});

test("a second destination check failure cleans only its temp and allows queue retry", async t => {
    const dir = await directory(t), file = path.join(dir, "work.mb5"), sentinel = path.join(dir, "keep.txt");
    const oldState = blank(), nextState = applyOperation(blank(), {type: "place", x: 0, y: 0, bytes: [67]}, p).state;
    await fs.writeFile(file, encodeProject(oldState, p)); await fs.writeFile(sentinel, "keep");
    const originalBytes = await fs.readFile(file), checkError = Object.assign(Error("second lstat failed"), {code: "CHECK_FAILED"});
    let checks = 0, inject = true;
    const injected = {...fs, async lstat(name) {
        if (inject && path.resolve(name) === file && ++checks === 2) throw checkError;
        return fs.lstat(name);
    }};
    const io = createProjectIO({fs: injected, resolveResources});
    await assert.rejects(io.save({state: nextState, profile: p, destination: file}), error => error === checkError);
    assert.deepEqual(await fs.readFile(file), originalBytes);
    assert.deepEqual((await fs.readdir(dir)).sort(), ["keep.txt", "work.mb5"]);
    inject = false;
    const saved = await io.save({state: nextState, profile: p, destination: file});
    assert.deepEqual((await io.open(file)).state, saved.savedState);
    assert.equal(await fs.readFile(sentinel, "utf8"), "keep");
});

test("missing ANSI sources block new and existing project saves without affecting files", async t => {
    const dir = await directory(t), source = path.join(dir, "drawing.ans"), moved = path.join(dir, "moved.ans");
    const existing = path.join(dir, "existing.mb5"), fresh = path.join(dir, "fresh.mb5"), sentinel = path.join(dir, "keep.txt");
    const oldState = blank(), nextState = applyOperation(blank(), {type: "place", x: 0, y: 0, bytes: [68]}, p).state;
    await fs.writeFile(existing, encodeProject(oldState, p)); await fs.writeFile(sentinel, "keep");
    const originalBytes = await fs.readFile(existing), sourceBytes = Buffer.from([0x81, 0x40, 0x41, 0x0d, 0x0a]);
    await fs.writeFile(source, sourceBytes); await fs.rename(source, moved);
    const io = createProjectIO({fs, resolveResources});
    for (const destination of [fresh, existing]) {
        await assert.rejects(io.save({state: nextState, profile: p, sourcePath: source, destination}), {code: "ENOENT"});
        assert.deepEqual(await fs.readdir(dir), ["existing.mb5", "keep.txt", "moved.ans"]);
    }
    assert.deepEqual(await fs.readFile(existing), originalBytes);
    assert.deepEqual(await fs.readFile(moved), sourceBytes);
    await fs.rename(moved, source);
    const saved = await io.save({state: nextState, profile: p, sourcePath: source, destination: existing});
    assert.deepEqual((await io.open(existing)).state, saved.savedState);
    assert.deepEqual(await fs.readFile(source), sourceBytes);
    assert.equal(await fs.readFile(sentinel, "utf8"), "keep");
});

test("source disappearance after staging fails without replacing the project and retry works", async t => {
    const dir = await directory(t), file = path.join(dir, "work.mb5"), source = path.join(dir, "drawing.ans");
    const moved = path.join(dir, "moved.ans"), sentinel = path.join(dir, "keep.txt");
    const oldState = blank(), nextState = applyOperation(blank(), {type: "place", x: 0, y: 0, bytes: [69]}, p).state;
    await fs.writeFile(file, encodeProject(oldState, p)); await fs.writeFile(source, Buffer.from([0x81, 0x40, 0x45]));
    await fs.writeFile(sentinel, "keep");
    const originalBytes = await fs.readFile(file), sourceBytes = await fs.readFile(source);
    let destinationChecks = 0, movedDuringCheck = false;
    const injected = {...fs, async lstat(name) {
        const result = await fs.lstat(name);
        if (!movedDuringCheck && path.resolve(name) === file && ++destinationChecks === 2) {
            movedDuringCheck = true; await fs.rename(source, moved);
        }
        return result;
    }};
    const io = createProjectIO({fs: injected, resolveResources});
    await assert.rejects(io.save({state: nextState, profile: p, sourcePath: source, destination: file}), {code: "ENOENT"});
    assert.deepEqual(await fs.readFile(file), originalBytes);
    assert.deepEqual(await fs.readFile(moved), sourceBytes);
    assert.deepEqual((await fs.readdir(dir)).sort(), ["keep.txt", "moved.ans", "work.mb5"]);
    await fs.rename(moved, source);
    const saved = await io.save({state: nextState, profile: p, sourcePath: source, destination: file});
    assert.deepEqual((await io.open(file)).state, saved.savedState);
    assert.deepEqual(await fs.readFile(source), sourceBytes);
    assert.equal(await fs.readFile(sentinel, "utf8"), "keep");
});
