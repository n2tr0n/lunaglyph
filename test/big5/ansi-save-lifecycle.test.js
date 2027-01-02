const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {execFileSync, spawnSync} = require("node:child_process");
const {createAnsiIO} = require("../../app/big5/ansi-io");
const {createSession} = require("../../app/big5/session");
const {importAnsi} = require("../../app/big5/import");
const {profile, rendering} = require("./helpers");
const {assertAnsiGrid} = require("../ansi-grid.cjs");

const defaults = {profile: profile(), rendering: rendering()};
const open = path => ({type: "open", kind: "ansi", path});
const edit = (value, x = 0) => ({type: "replace", x, y: 0, bytes: [value]});
async function fixture(t, filesystem = fs) {
    const dir = await fs.mkdtemp("/tmp/opencode/lunaglyph-ansi-save-");
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const options = {...defaults, ansiDefaults: defaults, io: createAnsiIO({fs: filesystem}),
        renderer: {async render() { return {}; }}};
    const session = createSession(options);
    const run = async command => {
        const result = await session.dispatch(command);
        assert.equal(result.ok, true, JSON.stringify(result.error));
        return result;
    };
    return {dir, session, options, run};
}
async function read(file) {
    return importAnsi(await fs.readFile(file), defaults.profile, defaults.rendering);
}

test("first Save and Save As adopt the new ANSI only after writing, and reopened Save needs no chooser", async t => {
    const {dir, session, options, run} = await fixture(t);
    const first = path.join(dir, "first.ans"), second = path.join(dir, "second.ans");
    await run(edit(65));
    assert.equal((await run({type: "save", chooseDestination: async () => null})).canceled, true);
    assert.equal(session.snapshot().savePath, null);
    assert.equal(session.snapshot().dirty, true);
    await run({type: "save", chooseDestination: async () => first});
    assert.equal(session.snapshot().savePath, first);
    assert.equal(session.snapshot().dirty, false);
    await run(edit(66));
    assert.equal((await session.dispatch({type: "saveAs", destination: first})).error.code, "EEXIST");
    assert.equal(session.snapshot().dirty, true);
    await run({type: "saveAs", destination: second});
    assert.equal(session.snapshot().savePath, second);
    assert.deepEqual((await read(first)).cells[0].bytes, [65]);
    const reopened = createSession(options);
    assert.ok((await reopened.dispatch(open(second))).ok);
    assertAnsiGrid(session.snapshot().state.cells, reopened.snapshot().state.cells);
    assert.ok((await reopened.dispatch(edit(67))).changed);
    const saved = await reopened.dispatch({type: "save", chooseDestination: async () => assert.fail("unexpected chooser")});
    assert.equal(saved.path, second, JSON.stringify(saved.error));
    assert.deepEqual((await read(second)).cells[0].bytes, [67]);
});

for (const type of ["save", "close"]) {
    test(`first Save via ${type} still refuses an existing file`, async t => {
        const {dir, session, run} = await fixture(t);
        const target = path.join(dir, "target.ans");
        await fs.writeFile(target, "A");
        await run(edit(66));
        const result = await session.dispatch({type, confirm: async () => "save",
            chooseDestination: async () => target,
            confirmOverwrite: async () => assert.fail("Only Save As should offer to overwrite")});
        assert.equal(result.error?.code, "EEXIST");
        assert.equal(session.snapshot().savePath, null);
        assert.equal(session.snapshot().dirty, true);
        assert.equal(await fs.readFile(target, "utf8"), "A");
    });
}

for (const choice of ["overwrite", "saveAs", "cancel"]) {
    test(`Save As existing file: ${choice}`, async t => {
        const {dir, session, run} = await fixture(t);
        const source = path.join(dir, "source.ans");
        const target = path.join(dir, "target.ans");
        const fresh = path.join(dir, "fresh.ans");
        await fs.writeFile(source, "A");
        await fs.writeFile(target, "C");
        await run(open(source));
        await run(edit(66));
        const result = await run({type: "saveAs", destination: target, confirmOverwrite: async (file, mode) => {
            assert.equal(file, target);
            assert.equal(mode, "saveAs");
            return choice;
        }, chooseDestination: async previous => {
            assert.equal(previous, target);
            return fresh;
        }});
        const active = {overwrite: target, saveAs: fresh, cancel: source}[choice];
        assert.equal(session.snapshot().savePath, active);
        assert.equal(session.snapshot().dirty, choice === "cancel");
        assert.equal(await fs.readFile(source, "utf8"), "A");
        if (choice !== "overwrite") assert.equal(await fs.readFile(target, "utf8"), "C");
        if (choice !== "cancel") assert.deepEqual((await read(active)).cells[0].bytes, [66]);
        else assert.equal(result.canceled, true);
    });
}

test("Save As asks again if the overwrite target changes while the prompt is open", async t => {
    const {dir, run, session} = await fixture(t);
    const target = path.join(dir, "target.ans");
    await fs.writeFile(target, "A");
    await run(edit(66));
    let prompts = 0;
    const result = await run({type: "saveAs", destination: target, confirmOverwrite: async () => {
        if (++prompts === 1) {
            await fs.writeFile(target, "C");
            return "overwrite";
        }
        return "cancel";
    }});
    assert.equal(prompts, 2);
    assert.equal(result.canceled, true);
    assert.equal(session.snapshot().savePath, null);
    assert.equal(await fs.readFile(target, "utf8"), "C");
});

test("Save As keeps the active file and destination intact when replacement fails", async t => {
    const {dir, run, session} = await fixture(t, {...fs, async rename() {
        throw Object.assign(new Error("replacement failed"), {code: "EIO"});
    }});
    const source = path.join(dir, "source.ans");
    const target = path.join(dir, "target.ans");
    await fs.writeFile(source, "A");
    await fs.writeFile(target, "C");
    await run(open(source));
    await run(edit(66));
    const before = session.snapshot();
    const result = await session.dispatch({type: "saveAs", destination: target, confirmOverwrite: async () => "overwrite"});
    assert.equal(result.error?.code, "EIO");
    assert.deepEqual(session.snapshot(), before);
    assert.equal(await fs.readFile(target, "utf8"), "C");
    assert.deepEqual(await fs.readdir(dir), ["source.ans", "target.ans"]);
});

test("failed ANSI Save on Close preserves bytes, unsaved state and Undo/Redo for retry", async t => {
    let fail = true;
    const {dir, session, run} = await fixture(t, {...fs, async rename(...args) {
        if (fail) throw Object.assign(Error("injected rename failure"), {code: "EIO"});
        return fs.rename(...args);
    }});
    const destination = path.join(dir, "active.ans");
    const good = Buffer.from("A");
    await fs.writeFile(destination, good);
    await run(open(destination));
    await run(edit(66));
    await run(edit(67, 1));
    await run({type: "undo"});
    const pending = session.snapshot();
    const close = {type: "close", confirm: async () => "save"};
    const failed = await session.dispatch(close);
    assert.equal(failed.error?.code, "EIO");
    assert.deepEqual(await fs.readFile(destination), good);
    assert.deepEqual(session.snapshot(), pending);
    assert.equal(pending.savePath, destination);
    assert.equal(pending.dirty, true);
    await run({type: "redo"});
    assert.deepEqual(session.snapshot().state.cells[1].bytes, [67]);
    await run({type: "undo"});
    assert.deepEqual(session.snapshot(), pending);
    await run({type: "undo"});
    assert.equal(session.snapshot().dirty, false);
    await run({type: "redo"});
    fail = false;
    assert.equal((await run(close)).closed, true);
    assertAnsiGrid(pending.state.cells, (await read(destination)).cells);
});

test("an edit made while an ANSI snapshot is writing remains dirty", async t => {
    let release, entered;
    const gate = new Promise(resolve => { release = resolve; });
    const started = new Promise(resolve => { entered = resolve; });
    const {dir, session, run} = await fixture(t, {...fs, async rename(...args) {
        entered();
        await gate;
        return fs.rename(...args);
    }});
    t.after(release);
    const destination = path.join(dir, "active.ans");
    await fs.writeFile(destination, "A");
    await run(open(destination));
    await run(edit(66));
    const saving = session.dispatch({type: "save"});
    const first = await Promise.race([started.then(() => "writing"), saving]);
    assert.equal(first, "writing");
    await run(edit(67, 1));
    release();
    assert.equal((await saving).ok, true);
    assert.deepEqual((await read(destination)).cells[1].bytes, [32]);
    assert.deepEqual(session.snapshot().state.cells[1].bytes, [67]);
    assert.equal(session.snapshot().dirty, true);
    await run({type: "save"});
    assert.equal(session.snapshot().dirty, false);
    assert.deepEqual((await read(destination)).cells[1].bytes, [67]);
});

test("save-on-Revert reads the just-saved ANSI and a queued Save cannot follow Open", async t => {
    const {dir, session, run} = await fixture(t);
    const active = path.join(dir, "active.ans"), alternate = path.join(dir, "alternate.ans");
    await fs.writeFile(active, "A");
    await fs.writeFile(alternate, "C");
    await run(open(active));
    await run(edit(66));
    await run({type: "revert", confirm: async () => "save"});
    assert.equal(session.snapshot().dirty, false);
    assert.deepEqual(session.snapshot().state.cells[0].bytes, [66]);
    const opening = run(open(alternate));
    const saving = session.dispatch({type: "save", destination: path.join(dir, "wrong.ans")});
    await opening;
    assert.equal((await saving).error.code, "INVALID_LIFECYCLE");
    assert.deepEqual(await fs.readdir(dir), ["active.ans", "alternate.ans"]);
});

test("an opened ANSI cannot overwrite a byte-identical file through a redirected parent", async t => {
    const {dir, session, run} = await fixture(t);
    const first = path.join(dir, "first"), second = path.join(dir, "second"), alias = path.join(dir, "alias");
    await fs.mkdir(first);
    await fs.mkdir(second);
    await fs.symlink(first, alias);
    for (const folder of [first, second]) await fs.writeFile(path.join(folder, "art.ans"), "A");
    await run(open(path.join(alias, "art.ans")));
    await run(edit(66));
    await fs.unlink(alias);
    await fs.symlink(second, alias);
    assert.equal((await session.dispatch({type: "save"})).error?.code, "ANSI_DESTINATION_CHANGED");
    assert.equal(session.snapshot().dirty, true);
    for (const folder of [first, second]) assert.equal(await fs.readFile(path.join(folder, "art.ans"), "utf8"), "A");
});

test("Save recreates a missing ANSI in its original folder", async t => {
    const {dir, run} = await fixture(t);
    const destination = path.join(dir, "art.ans");
    await fs.writeFile(destination, "A");
    await run(open(destination));
    await run(edit(66));
    await fs.unlink(destination);
    await run({type: "save", confirmOverwrite: () => assert.fail("unexpected conflict")});
    assert.deepEqual((await read(destination)).cells[0].bytes, [66]);
});

test("explicit Save recreates a missing ANSI even without unsaved edits", async t => {
    const {dir, run} = await fixture(t);
    const destination = path.join(dir, "art.ans");
    await fs.writeFile(destination, "A");
    await run(open(destination));
    await fs.unlink(destination);
    await run({type: "save"});
    assert.deepEqual((await read(destination)).cells[0].bytes, [65]);
});

for (const appeared of ["A", "C"]) {
    test(`Save prompts if a new file containing ${appeared} appears while recreating a missing ANSI`, async t => {
        let destination;
        const {dir, run} = await fixture(t, {...fs, async link(...args) {
            await fs.writeFile(destination, appeared, {flag: "wx"});
            return fs.link(...args);
        }});
        destination = path.join(dir, "art.ans");
        await fs.writeFile(destination, "A");
        await run(open(destination));
        await run(edit(66));
        await fs.unlink(destination);
        const result = await run({type: "save", confirmOverwrite: async () => "cancel"});
        assert.equal(result.canceled, true);
        assert.equal(await fs.readFile(destination, "utf8"), appeared);
        assert.deepEqual(await fs.readdir(dir), ["art.ans"]);
    });
}

test("Save does not stage a missing ANSI in a newly redirected folder", async t => {
    let alias, second, resolving = 0;
    const stages = [];
    const {dir, run, session} = await fixture(t, {...fs, async realpath(directory) {
        if (directory === alias && ++resolving === 3) {
            await fs.unlink(alias);
            await fs.symlink(second, alias);
        }
        return fs.realpath(directory);
    }, async open(file, flags, mode) {
        if (flags === "wx") stages.push(path.dirname(file));
        return fs.open(file, flags, mode);
    }});
    const first = path.join(dir, "first");
    second = path.join(dir, "second");
    alias = path.join(dir, "alias");
    await fs.mkdir(first);
    await fs.mkdir(second);
    await fs.symlink(first, alias);
    await fs.writeFile(path.join(first, "art.ans"), "A");
    await run(open(path.join(alias, "art.ans")));
    await run(edit(66));
    await fs.unlink(path.join(first, "art.ans"));
    assert.equal((await session.dispatch({type: "save"})).error?.code, "ANSI_DESTINATION_CHANGED");
    assert.deepEqual(stages, []);
});

test("Save accepts an identical sync replacement during the destination read", async t => {
    let destination, identical, reads = 0;
    const {dir, run} = await fixture(t, {...fs, async lstat(file) {
        if (file === destination && ++reads === 2) await fs.rename(identical, destination);
        return fs.lstat(file);
    }});
    destination = path.join(dir, "art.ans");
    identical = path.join(dir, "synced.ans");
    await fs.writeFile(destination, "A");
    await fs.writeFile(identical, "A");
    await run(open(destination));
    await run(edit(66));
    await run({type: "save", confirmOverwrite: () => assert.fail("unexpected conflict")});
    assert.deepEqual((await read(destination)).cells[0].bytes, [66]);
});

test("Save accepts a byte-identical replacement while the new artwork is being staged", async t => {
    let destination, identical;
    const {dir, run} = await fixture(t, {...fs, async open(file, flags, mode) {
        const handle = await fs.open(file, flags, mode);
        if (flags !== "wx") return handle;
        return {
            writeFile: bytes => handle.writeFile(bytes),
            close: () => handle.close(),
            async sync() {
                await handle.sync();
                await fs.rename(identical, destination);
            }
        };
    }});
    destination = path.join(dir, "art.ans");
    identical = path.join(dir, "synced.ans");
    await fs.writeFile(destination, "A");
    await fs.writeFile(identical, "A");
    await run(open(destination));
    await run(edit(66));
    await run({type: "save", confirmOverwrite: () => assert.fail("unexpected conflict")});
    assert.deepEqual((await read(destination)).cells[0].bytes, [66]);
});

test("canceling a save conflict during Close leaves the artwork open and dirty", async t => {
    const {dir, run, session} = await fixture(t);
    const destination = path.join(dir, "art.ans");
    await fs.writeFile(destination, "A");
    await run(open(destination));
    await run(edit(66));
    await fs.writeFile(destination, "C");
    const result = await run({type: "close", confirm: async () => "save", confirmOverwrite: async () => "cancel"});
    assert.equal(result.closed, false);
    assert.equal(session.snapshot().dirty, true);
    assert.equal(await fs.readFile(destination, "utf8"), "C");
});

for (const choice of ["overwrite", "saveAs", "cancel"]) {
    test(`Save conflict: ${choice}`, async t => {
        const {dir, run, session} = await fixture(t);
        const destination = path.join(dir, "art.ans");
        const copy = path.join(dir, "copy.ans");
        await fs.writeFile(destination, "A");
        await run(open(destination));
        await run(edit(66));
        await fs.writeFile(destination, "C");
        const result = await run({type: "save", confirmOverwrite: async () => choice,
            chooseDestination: async () => copy});
        assert.equal(session.snapshot().dirty, choice === "cancel");
        if (choice === "cancel") assert.equal(result.canceled, true);
        if (choice === "saveAs") assert.equal(session.snapshot().savePath, copy);
        if (choice !== "overwrite") assert.equal(await fs.readFile(destination, "utf8"), "C");
        if (choice !== "cancel") assert.deepEqual((await read(result.path)).cells[0].bytes, [66]);
    });
}

test("Save asks again if another version appears while the overwrite dialog is open", async t => {
    const {dir, run, session} = await fixture(t);
    const destination = path.join(dir, "art.ans");
    await fs.writeFile(destination, "A");
    await run(open(destination));
    await run(edit(66));
    await fs.writeFile(destination, "C");
    let prompts = 0;
    const result = await run({type: "save", confirmOverwrite: async () => {
        if (++prompts === 1) {
            await fs.writeFile(destination, "D");
            return "overwrite";
        }
        return "cancel";
    }});
    assert.equal(prompts, 2);
    assert.equal(result.canceled, true);
    assert.equal(session.snapshot().dirty, true);
    assert.equal(await fs.readFile(destination, "utf8"), "D");
});

test("Save As adopts the ANSI actually written even if the selected parent alias moves", async t => {
    let alias, second;
    const {dir, session, run} = await fixture(t, {...fs, async link(...args) {
        await fs.unlink(alias);
        await fs.symlink(second, alias);
        return fs.link(...args);
    }});
    const first = path.join(dir, "first");
    alias = path.join(dir, "alias");
    second = path.join(dir, "second");
    await fs.mkdir(first);
    await fs.mkdir(second);
    await fs.symlink(first, alias);
    await run(edit(65));
    await run({type: "saveAs", destination: path.join(alias, "art.ans")});
    assert.equal(session.snapshot().savePath, path.join(first, "art.ans"));
    assert.deepEqual((await read(session.snapshot().savePath)).cells[0].bytes, [65]);
    assert.deepEqual(await fs.readdir(second), []);
});

test("the session rejects the retired artwork format without changing the document", async t => {
    const {dir, session, run} = await fixture(t);
    const project = path.join(dir, "work.mb5");
    await run(edit(65));
    const before = session.snapshot();
    assert.equal((await session.dispatch({type: "saveAs", destination: project})).error?.code, "INVALID_EXTENSION");
    assert.equal((await session.dispatch(open(project))).error?.code, "UNSUPPORTED_FORMAT");
    assert.deepEqual(session.snapshot(), before);
    assert.deepEqual(await fs.readdir(dir), []);
});

test("a named pipe cannot block ANSI Open", {skip: process.platform !== "linux"}, async t => {
    const {dir} = await fixture(t);
    const pipe = path.join(dir, "pipe.ans");
    execFileSync("mkfifo", [pipe]);
    // Run the actual reader in a child so a blocking regression cannot hang the suite.
    const reader = require.resolve("../../app/big5/ansi-io");
    const child = spawnSync(process.execPath, ["-e", `
        const {createAnsiIO} = require(process.argv[1]);
        createAnsiIO().openAnsi(process.argv[2]).then(
            () => { process.exitCode = 1; },
            error => { console.log(error.code); }
        );
    `, reader, pipe], {encoding: "utf8", timeout: 5000, killSignal: "SIGKILL"});
    assert.ifError(child.error);
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stdout.trim(), "INVALID_RESOURCE");
});

test("Save As can retain a supported incomplete escape tail after the source vanishes", async t => {
    const {dir, session, run} = await fixture(t);
    const source = path.join(dir, "incomplete.ans"), target = path.join(dir, "recovered.ans");
    const original = Buffer.from("A\x1b[");
    await fs.writeFile(source, original);
    await run(open(source));
    await run(edit(66));
    await fs.unlink(source);
    const state = session.snapshot().state;
    await run({type: "saveAs", destination: target});
    assert.equal(session.snapshot().savePath, target);
    assert.equal(session.snapshot().dirty, false);
    const saved = await read(target);
    assertAnsiGrid(saved.cells, state.cells);
    assert.deepEqual((await fs.readFile(target)).subarray(-2), original.subarray(-2));
    await run(edit(67));
    await run({type: "save"});
    assert.deepEqual((await read(target)).cells[0].bytes, [67]);
});
