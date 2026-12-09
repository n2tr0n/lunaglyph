const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {createBlank} = require("../../app/big5/model");
const {importAnsi} = require("../../app/big5/import");
const {profile, rendering} = require("./helpers");
const {createProjectIO} = require("../../app/big5/project-io");
const {createSession} = require("../../app/big5/session");

const defaults = {profile: profile(), rendering: rendering()};
const blank = (columns = 80, rows = 24) =>
    structuredClone(createBlank({columns, rows, ...defaults}));
const encode = state => require("../../app/big5/ansi-write").encodeAnsi(state, defaults);

test("writes the stored aliases, per-half colours and blink through the right edge", () => {
    const state = blank();
    state.cells[0].bytes = [0xa2, 0xcc];
    state.cells[1] = {owner: 0, bytes: null, fg: 7, bg: 0, blink: false};
    state.cells[78] = {owner: 78, bytes: [0xa4, 0x51], fg: 9, bg: 4, blink: true};
    state.cells[79] = {owner: 78, bytes: null, fg: 2, bg: 1, blink: false};
    state.cells[80].bytes = [65];
    const bytes = encode(state);
    assert.ok(Buffer.isBuffer(bytes));
    const first = Buffer.from("\x1b[0m\xa2\xcc", "latin1");
    const right = Buffer.from("\x1b[0;1;5;31;44m\xa4\x1b[0;32;41m\x51\r\n\x1b[0mA", "latin1");
    assert.deepEqual(bytes.subarray(0, first.length), first);
    assert.ok(bytes.includes(right));
    assert.equal(bytes.subarray(-4).toString("latin1"), "\x1b[0m");
    assert.equal(bytes.toString("latin1").split("\r\n").length, 24);
    const reopened = importAnsi(bytes, defaults.profile, defaults.rendering);
    assert.deepEqual([reopened.columns, reopened.rows], [80, 24]);
    assert.deepEqual(reopened.cells, state.cells);
});

test("a queued ANSI save captures the requested path before a prior save releases", async t => {
    const dir = await directory(t);
    const projectPath = path.join(dir, "checkpoint.mb5");
    const destination = path.join(dir, "copy.ans");
    const unexpected = path.join(dir, "other.ans");
    let release, entered;
    const gate = new Promise(resolve => { release = resolve; });
    const started = new Promise(resolve => { entered = resolve; });
    const io = createProjectIO({fs: {...fs, async rename(...args) {
        entered();
        await gate;
        return fs.rename(...args);
    }}});
    const session = createSession({...defaults, ansiDefaults: defaults, io, renderer: {async render() { return {}; }}});
    const projectSave = session.dispatch({type: "saveAs", destination: projectPath});
    await started;
    const command = {type: "saveAnsi", destination};
    const saving = session.dispatch(command);
    command.destination = unexpected;
    release();
    assert.equal((await projectSave).ok, true);
    assert.equal((await saving).path, destination);
    await assert.rejects(fs.stat(unexpected), {code: "ENOENT"});
});

test("exact canvas size survives ANSI save, with metadata only below the import minimum", () => {
    for (const [columns, rows] of [[1, 1], [40, 10], [80, 23], [120, 10], [120, 40], [80, 266]]) {
        const state = blank(columns, rows);
        state.cells[0].bytes = [65];
        if (columns > 1) {
            state.cells[columns - 2] = {owner: columns - 2, bytes: [0xa2, 0xcc], fg: 9, bg: 4, blink: true};
            state.cells[columns - 1] = {owner: columns - 2, bytes: null, fg: 2, bg: 1, blink: false};
        }
        const bytes = encode(state);
        assert.equal(bytes.subarray(-128, -121).toString() === "SAUCE00", columns < 80 || rows < 23);
        if (columns < 80 || rows < 23) assert.equal(bytes.subarray(-46, -38).toString(), "        ");
        const reopened = importAnsi(bytes, defaults.profile, defaults.rendering);
        assert.deepEqual([reopened.columns, reopened.rows], [columns, rows]);
        assert.deepEqual(reopened.cells, state.cells);
        assert.deepEqual(Buffer.from(reopened.source.bytesBase64, "base64"), bytes);
    }
});

test("rejects source or rendering state the writer cannot preserve", () => {
    const diagnostic = importAnsi(Buffer.from("A\x1b["), defaults.profile, defaults.rendering);
    assert.throws(() => encode(diagnostic), {code: "ANSI_SOURCE_DIAGNOSTICS"});
    const alternate = blank();
    alternate.rendering.palette[1] = "ff1000";
    assert.throws(() => encode(alternate), {code: "ANSI_RESOURCES"});
});

test("maximum colour-heavy ANSI reopens and retains its source through .mb5", async t => {
    const state = blank(200, 800);
    for (const [i, cell] of state.cells.entries()) {
        Object.assign(cell, {fg: 9 + i % 2, bg: 7, blink: true});
    }
    const bytes = encode(state);
    assert.equal(bytes.length, 2_401_602);
    const reopened = importAnsi(bytes, defaults.profile, defaults.rendering);
    assert.deepEqual(reopened.cells, state.cells);
    const destination = path.join(await directory(t), "wide.mb5");
    const io = createProjectIO();
    await io.save({state: reopened, profile: defaults.profile, destination});
    assert.deepEqual((await io.open(destination)).state.source, reopened.source);
});

async function directory(t) {
    const dir = await fs.mkdtemp("/tmp/opencode/lunaglyph-ansi-");
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    return dir;
}

test("atomic ANSI save publishes no file on write failure and never replaces an existing path", async t => {
    const dir = await directory(t);
    const source = path.join(dir, "source.ans");
    const alias = path.join(dir, "alias.ans");
    const output = path.join(dir, "new.ans");
    await fs.writeFile(source, "original");
    await fs.link(source, alias);
    const request = {state: blank(), defaults};
    const io = createProjectIO();
    for (const destination of [source, alias]) {
        await assert.rejects(() => io.saveAnsi({...request, destination}), {code: "EEXIST"});
    }
    assert.equal(await fs.readFile(source, "utf8"), "original");
    const failing = createProjectIO({fs: {...fs, async open(...args) {
        const handle = await fs.open(...args);
        return {
            async writeFile() { throw Object.assign(Error("injected write failure"), {code: "EIO"}); },
            close: () => handle.close()
        };
    }}});
    await assert.rejects(() => failing.saveAnsi({...request, destination: output}), {code: "EIO"});
    assert.deepEqual((await fs.readdir(dir)).sort(), ["alias.ans", "source.ans"]);
    const race = await Promise.allSettled([io.saveAnsi({...request, destination: output}),
        io.saveAnsi({...request, destination: output})]);
    assert.deepEqual(race.map(result => result.status).sort(), ["fulfilled", "rejected"]);
    assert.equal(race.find(result => result.status === "rejected").reason.code, "EEXIST");
    assert.deepEqual(await fs.readFile(output), encode(request.state));
});

test("session saves a new ANSI copy, leaves the project checkpoint alone, and reopens the copy", async t => {
    const dir = await directory(t);
    const source = path.join(dir, "source.ans");
    const destination = path.join(dir, "copy.ANS");
    const bytes = Buffer.from("A\xa4\x51", "latin1");
    await fs.writeFile(source, bytes);
    const config = {...defaults, ansiDefaults: defaults, io: createProjectIO(), renderer: {async render() { return {}; }}};
    const session = createSession(config);
    const open = value => ({type: "open", path: value, kind: "ansi"});
    assert.equal((await session.dispatch(open(source))).ok, true);
    const edit = await session.dispatch({type: "replace", x: 0, y: 0, bytes: [66]});
    assert.equal(edit.ok, true, edit.error?.message);
    const before = session.snapshot();
    assert.equal(before.dirty, true);
    assert.equal((await session.dispatch({type: "saveAnsi", destination: null})).canceled, true);
    assert.equal((await session.dispatch({type: "saveAnsi", destination: source})).error.code, "EEXIST");
    const saved = await session.dispatch({type: "saveAnsi", destination});
    assert.equal(saved.ok, true, saved.error?.message);
    assert.equal(saved.path, destination);
    assert.deepEqual(session.snapshot(), before);
    assert.deepEqual(await fs.readFile(source), bytes);
    const reopened = createSession(config);
    assert.equal((await reopened.dispatch(open(destination))).ok, true);
    assert.deepEqual(reopened.snapshot().state.cells, before.state.cells);
});
