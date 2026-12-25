const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const test = require("node:test");
const {writePng} = require("../../app/big5/png-io");

async function scratch(t) {
    const dir = await fs.mkdtemp(path.join("/tmp/opencode", "png-io-"));
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    return dir;
}

function injected(overrides = {}) { return Object.assign(Object.create(fs), overrides); }

test("writes a snapshot of the supplied bytes and returns the selected path", async t => {
    const dir = await scratch(t);
    const destination = path.join(dir, "art.png");
    const bytes = new Uint8Array([137, 80, 78, 71]);
    const original = Buffer.from(bytes);
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    const filesystem = injected({realpath: async p => { await gate; return fs.realpath(p); }});
    const pending = writePng({bytes, destination}, {fs: filesystem});
    bytes.fill(0);
    release();
    assert.deepEqual(await pending, {path: destination});
    assert.deepEqual(await fs.readFile(destination), original);
});

test("accepts uppercase PNG extensions", async t => {
    const dir = await scratch(t);
    const destination = path.join(dir, "art.PNG");
    await writePng({bytes: new Uint8Array([137, 80, 78, 71]), destination});
    assert.deepEqual(await fs.readFile(destination), Buffer.from([137, 80, 78, 71]));
});

test("rejects invalid input and extension before filesystem operations", async () => {
    let calls = 0;
    const filesystem = injected({realpath: async () => { calls++; throw Error("unexpected"); }});
    await assert.rejects(writePng({bytes: [137, 80], destination: "/tmp/x.png"}, {fs: filesystem}), {code: "INVALID_PNG"});
    await assert.rejects(writePng({bytes: new Uint8Array(), destination: "/tmp/x.ans"}, {fs: filesystem}), {code: "INVALID_EXTENSION"});
    assert.equal(calls, 0);
});

test("never replaces existing files, links, or directories", async t => {
    const dir = await scratch(t);
    const file = path.join(dir, "file.png");
    const alias = path.join(dir, "hard.png");
    const sym = path.join(dir, "sym.png");
    const subdir = path.join(dir, "directory.png");
    await fs.writeFile(file, "original");
    await fs.link(file, alias);
    await fs.symlink(file, sym);
    await fs.mkdir(subdir);
    for (const destination of [file, alias, sym, subdir]) {
        await assert.rejects(writePng({bytes: new Uint8Array([1]), destination}));
    }
    assert.equal(await fs.readFile(file, "utf8"), "original");
    assert.equal(await fs.readlink(sym), file);
    assert.deepEqual((await fs.readdir(dir)).sort(), ["directory.png", "file.png", "hard.png", "sym.png"]);
});

test("prepublication failure preserves its error, cleans the temp, and permits retry", async t => {
    const dir = await scratch(t);
    const destination = path.join(dir, "retry.png");
    const unrelated = path.join(dir, "keep.txt");
    await fs.writeFile(unrelated, "leave me");
    const primary = Error("partial write");
    let failed = false;
    const filesystem = injected({open: async (...args) => {
        const handle = await fs.open(...args);
        if (failed) return handle;
        failed = true;
        return {writeFile: async data => { await handle.writeFile(data.subarray(0, 1)); throw primary; }, sync: () => handle.sync(), close: () => handle.close()};
    }});
    await assert.rejects(writePng({bytes: new Uint8Array([4, 5]), destination}, {fs: filesystem}), error => error === primary);
    assert.deepEqual(await fs.readFile(unrelated, "utf8"), "leave me");
    assert.deepEqual((await fs.readdir(dir)).sort(), ["keep.txt"]);
    await writePng({bytes: new Uint8Array([4, 5]), destination});
    assert.deepEqual(await fs.readFile(destination), Buffer.from([4, 5]));
    assert.deepEqual(await fs.readFile(unrelated, "utf8"), "leave me");
    assert.deepEqual((await fs.readdir(dir)).sort(), ["keep.txt", "retry.png"]);
});

test("write failure remains primary when closing the handle also fails", async t => {
    const dir = await scratch(t);
    const destination = path.join(dir, "write-close.png");
    const primary = Error("write failed");
    const closeError = Error("close failed");
    const filesystem = injected({open: async (...args) => {
        const handle = await fs.open(...args);
        return {writeFile: async () => { throw primary; }, sync: () => handle.sync(), close: async () => { await handle.close(); throw closeError; }};
    }});
    await assert.rejects(writePng({bytes: new Uint8Array([1]), destination}, {fs: filesystem}), error => error === primary && error.closeError === closeError);
    assert.deepEqual(await fs.readdir(dir), []);
});

test("sync failure rejects with the sync error and removes the staged file", async t => {
    const dir = await scratch(t);
    const destination = path.join(dir, "sync.png");
    const primary = Error("sync failed");
    const filesystem = injected({open: async (...args) => {
        const handle = await fs.open(...args);
        return {writeFile: data => handle.writeFile(data), sync: async () => { throw primary; }, close: () => handle.close()};
    }});
    await assert.rejects(writePng({bytes: new Uint8Array([1]), destination}, {fs: filesystem}), error => error === primary);
    assert.deepEqual(await fs.readdir(dir), []);
});

test("concurrent saves have exactly one no-clobber winner", async t => {
    const dir = await scratch(t);
    const destination = path.join(dir, "race.png");
    const results = await Promise.allSettled([
        writePng({bytes: new Uint8Array([1]), destination}),
        writePng({bytes: new Uint8Array([2]), destination})
    ]);
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(results.filter(r => r.status === "rejected").length, 1);
    const delivered = await fs.readFile(destination);
    assert.ok([[1], [2]].some(value => Buffer.from(value).equals(delivered)));
    assert.deepEqual((await fs.readdir(dir)).sort(), ["race.png"]);
});

test("postpublication temp cleanup failure reports delivery and leaves bytes intact", async t => {
    const dir = await scratch(t);
    const destination = path.join(dir, "delivered.png");
    const cleanupError = Error("cannot unlink temp");
    const filesystem = injected({unlink: async p => {
        if (p !== destination) throw cleanupError;
        return fs.unlink(p);
    }});
    const result = await writePng({bytes: new Uint8Array([7, 8]), destination}, {fs: filesystem});
    assert.equal(result.path, destination);
    assert.equal(result.cleanupError, cleanupError);
    assert.deepEqual(await fs.readFile(destination), Buffer.from([7, 8]));
});

test("a failed publication preserves the primary error and records cleanup failure", async t => {
    const dir = await scratch(t);
    const destination = path.join(dir, "failed.png");
    const primary = Error("sync failed");
    const cleanupError = Error("unlink failed");
    const filesystem = injected({open: async (...args) => {
        if (args[1] === "r") return fs.open(...args);
        const handle = await fs.open(...args);
        return {writeFile: data => handle.writeFile(data), sync: async () => { throw primary; }, close: () => handle.close()};
    }, unlink: async p => { if (p !== destination) throw cleanupError; return fs.unlink(p); }});
    await assert.rejects(writePng({bytes: new Uint8Array([9]), destination}, {fs: filesystem}), error => error === primary && error.cleanupError === cleanupError);
    assert.equal(await fs.stat(destination).then(() => true, () => false), false);
});

test("create, close, and link failures leave no partial destination and retain the primary error", async t => {
    const dir = await scratch(t);
    for (const stage of ["create", "close", "link"]) {
        const destination = path.join(dir, `${stage}.png`);
        const primary = Error(`${stage} failed`);
        let filesystem;
        if (stage === "create") filesystem = injected({open: async () => { throw primary; }});
        else if (stage === "close") filesystem = injected({open: async (...args) => {
            const handle = await fs.open(...args);
            return {writeFile: data => handle.writeFile(data), sync: () => handle.sync(), close: async () => { await handle.close(); throw primary; }};
        }});
        else filesystem = injected({link: async () => { throw primary; }});
        await assert.rejects(writePng({bytes: new Uint8Array([3]), destination}, {fs: filesystem}), error => error === primary);
        assert.equal(await fs.stat(destination).then(() => true, () => false), false);
        assert.deepEqual(await fs.readdir(dir), []);
    }
});

test("a file appearing at publication is preserved and the temp is removed", async t => {
    const dir = await scratch(t);
    const destination = path.join(dir, "appeared.png");
    const filesystem = injected({link: async (temporary, target) => {
        await fs.writeFile(target, "racer", {flag: "wx"});
        return fs.link(temporary, target);
    }});
    await assert.rejects(writePng({bytes: new Uint8Array([1]), destination}, {fs: filesystem}));
    assert.equal(await fs.readFile(destination, "utf8"), "racer");
    assert.deepEqual(await fs.readdir(dir), ["appeared.png"]);
});
