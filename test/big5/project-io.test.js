"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {createProjectIO} = require("../../app/big5/project-io");
const {createBlank} = require("../../app/big5/model");
const {applyOperation} = require("../../app/big5/operations");
const {createHistory} = require("../../app/big5/history");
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
    const injected = {...fs, async open() { return {stat: async () => ({isFile: () => true, size: 16 * 1024 * 1024 + 1}),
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
