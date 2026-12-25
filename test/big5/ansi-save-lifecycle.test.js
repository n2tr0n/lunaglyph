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
