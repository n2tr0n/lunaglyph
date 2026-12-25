const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {createBlank} = require("../../app/big5/model");
const {importAnsi} = require("../../app/big5/import");
const {profile, rendering} = require("./helpers");
const {createAnsiIO} = require("../../app/big5/ansi-io");
const {createSession} = require("../../app/big5/session");
const {hash} = require("../../app/big5/util");
const {readAnsiDimensions, withAnsiDimensions} = require("../../app/big5/ansi-sauce");
const {assertAnsiGrid} = require("../ansi-grid.cjs");
const {resizeState} = require("../../app/big5/resize-edit");
const {applyOperation} = require("../../app/big5/operations");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {planBlockEdit} = require("../../app/big5/block-edit");
const {decodeClipboard} = require("../../app/big5/clipboard-codec");
const {editRow} = require("../../app/big5/row-edit");
const {planFreehandBatch} = require("../../app/big5/stroke-edit");
const {planTextEdit} = require("../../app/big5/text-edit");

const defaults = {profile: profile(), rendering: rendering()};
const blank = (columns = 80, rows = 24) =>
    structuredClone(createBlank({columns, rows, ...defaults}));
const encode = state => require("../../app/big5/ansi-write").encodeAnsi(state, defaults);

test("Save on a recovered ANSI requires a new destination and later Save updates that copy", async t => {
    const dir = await directory(t);
    const original = path.join(dir, "original.ans"), copy = path.join(dir, "copy.ans");
    const raw = Buffer.from("A\xa4\r\nB\xa4\x1b[", "latin1");
    await fs.writeFile(original, raw);
    const io = createAnsiIO();
    const session = createSession({...defaults, ansiDefaults: defaults, io, renderer: {async render() { return {}; }}});
    const opened = await session.dispatch({type: "open", kind: "ansi", path: original});
    assert.equal(opened.ok, true, opened.error?.message);
    assert.equal(session.snapshot().savePath, null);
    assert.equal((await session.dispatch({type: "replace", x: 0, y: 0, bytes: [67]})).ok, true);
    let prompts = 0;
    const canceled = await session.dispatch({type: "save", chooseDestination: () => { prompts++; return null; }});
    assert.equal(canceled.canceled, true);
    assert.equal(prompts, 1);
    assert.equal(session.snapshot().dirty, true);
    assert.equal((await session.dispatch({type: "save", chooseDestination: () => original})).error.code, "EEXIST");
    assert.deepEqual(await fs.readFile(original), raw);
    const saved = await session.dispatch({type: "save", chooseDestination: () => copy});
    assert.equal(saved.ok, true, saved.error?.message);
    const copied = await fs.readFile(copy);
    assert.ok(readAnsiDimensions(copied).artwork.toString("latin1").endsWith("\x1b[0m\x1b["));
    assertAnsiGrid(session.snapshot().state.cells, importAnsi(copied, defaults.profile, defaults.rendering).cells);
    assert.equal((await session.dispatch({type: "replace", x: 0, y: 0, bytes: [68]})).ok, true);
    const updated = await session.dispatch({type: "save"});
    assert.equal(updated.ok, true, updated.error?.message);
    assert.equal(updated.path, copy);
    assert.deepEqual(Buffer.from(session.snapshot().state.source.bytesBase64, "base64"), raw);
    assert.deepEqual(await fs.readFile(original), raw);
});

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
    assertAnsiGrid(state.cells, reopened.cells);
});

test("a queued ANSI save captures the requested path before a prior save releases", async t => {
    const dir = await directory(t);
    const checkpoint = path.join(dir, "checkpoint.ans");
    await fs.writeFile(checkpoint, "A");
    const destination = path.join(dir, "copy.ans");
    const unexpected = path.join(dir, "other.ans");
    let release, entered;
    const gate = new Promise(resolve => { release = resolve; });
    const started = new Promise(resolve => { entered = resolve; });
    const io = createAnsiIO({fs: {...fs, async rename(...args) {
        entered();
        await gate;
        return fs.rename(...args);
    }}});
    const session = createSession({...defaults, ansiDefaults: defaults, io, renderer: {async render() { return {}; }}});
    assert.ok((await session.dispatch({type: "open", path: checkpoint, kind: "ansi"})).ok);
    assert.ok((await session.dispatch({type: "replace", x: 0, y: 0, bytes: [66]})).ok);
    const pendingSave = session.dispatch({type: "save"});
    await started;
    const command = {type: "saveAs", destination};
    const saving = session.dispatch(command);
    command.destination = unexpected;
    release();
    assert.equal((await pendingSave).ok, true);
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
        assertAnsiGrid(state.cells, reopened.cells);
        assert.deepEqual(Buffer.from(reopened.source.bytesBase64, "base64"), bytes);
    }
});

function ansiRows(bytes) {
    return readAnsiDimensions(bytes).artwork.toString("latin1").replace(/\x1b\[[0-9;]*m/g, "").split("\r\n");
}

test("ANSI saves omit only automatic padding on the final row", () => {
    const original = Buffer.from(`${"A\r\n".repeat(22)}${"B".repeat(76)}  `);
    const state = importAnsi(original, defaults.profile, defaults.rendering);
    const bytes = encode(state);
    const rows = ansiRows(bytes);
    assert.equal(rows.length, 23);
    assert.equal(rows[21], `A${" ".repeat(79)}`);
    assert.equal(rows[22], `${"B".repeat(76)}  `);
    const reopened = importAnsi(bytes, defaults.profile, defaults.rendering);
    assert.deepEqual([reopened.columns, reopened.rows], [80, 23]);
    assert.deepEqual(encode(reopened), bytes);
});

test("typing a default space at the end of a row can be saved, undone, and redone", async t => {
    const dir = await directory(t);
    const destination = path.join(dir, "art.ans");
    const io = createAnsiIO();
    const session = createSession({...defaults, ansiDefaults: defaults, io,
        renderer: {async render() { return {}; }}});
    assert.equal((await session.dispatch({type: "replace", x: 0, y: 22, bytes: [65]})).ok, true);
    assert.equal((await session.dispatch({type: "moveCursor", action: {type: "point", x: 1, y: 22}})).ok, true);
    const typed = await session.dispatch({type: "commitText", text: " ", documentEpoch: session.snapshot().documentEpoch});
    assert.equal(typed.ok && typed.changed, true, JSON.stringify(typed));
    assert.equal((await session.dispatch({type: "save", chooseDestination: () => destination})).ok, true);
    assert.equal(ansiRows(await fs.readFile(destination)).at(-1), "A ");
    assert.equal((await session.dispatch({type: "undo"})).ok, true);
    assert.equal((await session.dispatch({type: "save"})).ok, true);
    assert.equal(ansiRows(await fs.readFile(destination)).at(-1), "A");
    assert.equal((await session.dispatch({type: "redo"})).ok, true);
    assert.equal((await session.dispatch({type: "save"})).ok, true);
    assert.equal(ansiRows(await fs.readFile(destination)).at(-1), "A ");

    const reopened = importAnsi((await io.openAnsi(destination)).bytes, defaults.profile, defaults.rendering);
    assertAnsiGrid(session.snapshot().state.cells, reopened.cells);
    assert.equal(ansiRows(encode(reopened)).at(-1), "A ");
});

test("the final ANSI row retains black-on-black artwork and complete split Big5 characters", () => {
    const source = withAnsiDimensions(Buffer.from("A\x1b[30mX\x1b[0m\xa4\x1b[31m\x51", "latin1"), 80, 1);
    const state = importAnsi(source, defaults.profile, defaults.rendering);
    const saved = encode(state);
    assert.deepEqual(ansiRows(saved), ["AX\xa4\x51"]);
    const reopened = importAnsi(saved, defaults.profile, defaults.rendering);
    assert.deepEqual([reopened.columns, reopened.rows], [80, 1]);
    assert.deepEqual(reopened.cells, state.cells);
});

test("an explicit space created by an edit survives when its row becomes the last row", () => {
    const state = blank(80, 24);
    state.cells[0].bytes = [65];
    state.cells[1].bytes = [88];
    const {profile} = defaults;
    const snapshot = createEditorSnapshot(state, {x: 1, y: 0}, profile);
    const edits = [
        applyOperation(state, {type: "replace", x: 1, y: 0, bytes: [32]}, profile).state,
        editRow(state, {type: "overwrite", x: 1, y: 0, bytes: [32], fg: 7, bg: 0}, profile).state,
        planFreehandBatch(snapshot, {brush: {bytes: [32], fg: 7, bg: 0}, targets: [{x: 1, y: 0}]}, profile).snapshot.state
    ];
    for (const edited of edits) {
        assert.deepEqual(ansiRows(encode(resizeState(edited, 80, 1, profile))), ["A "]);
    }
});

test("ANSI export keeps explicit trailing spaces on a wide last row after reopening", () => {
    const source = withAnsiDimensions(Buffer.from("A  "), 86, 1);
    const state = importAnsi(source, defaults.profile, defaults.rendering);
    const saved = encode(state);
    assert.deepEqual(ansiRows(saved), ["A  "]);
    const reopened = importAnsi(saved, defaults.profile, defaults.rendering);
    assert.deepEqual(ansiRows(encode(reopened)), ["A  "]);
    const edited = applyOperation(reopened, {type: "place", x: 3, y: 0, bytes: [32]}, defaults.profile).state;
    const reopenedEdit = importAnsi(encode(edited), defaults.profile, defaults.rendering);
    assert.deepEqual(ansiRows(encode(reopenedEdit)), ["A   "]);
});

test("a newly written space on a short row survives a wide ANSI save", () => {
    const source = withAnsiDimensions(Buffer.from("A\r\nB"), 86, 2);
    const state = importAnsi(source, defaults.profile, defaults.rendering);
    const snapshot = createEditorSnapshot(state, {x: 1, y: 0}, defaults.profile);
    const edited = planTextEdit(snapshot, {type: "paste", tokens: [{bytes: [67]}, {bytes: [32]}],
        fg: 7, bg: 0}, defaults.profile).snapshot.state;
    assert.equal(edited.cells[2].explicitSpace, true);
    const saved = encode(edited);
    assert.equal(ansiRows(saved)[0], "AC ");
    assert.equal(importAnsi(saved, defaults.profile, defaults.rendering).cells[2].explicitSpace, true);
});

test("a paste keeps all its literal spaces when its edited row becomes the last row", () => {
    const state = blank(80, 24);
    const snapshot = createEditorSnapshot(state, {x: 0, y: 0}, defaults.profile);
    const {profile} = defaults;
    const colors = {fg: 7, bg: 0};
    const clipboard = text => decodeClipboard({text, html: ""}, profile, colors).block;
    const paste = block => planBlockEdit(snapshot, {type: "placeBlock", block, x: 0, y: 0}, profile);
    const type = text => planTextEdit(snapshot, {
        type: "paste", tokens: [...text].map(char => ({bytes: [char.charCodeAt(0)]})), ...colors
    }, profile);
    for (const edited of [paste(clipboard("A ")), type("A ")]) {
        assert.ok(edited.transaction);
        assert.deepEqual(ansiRows(encode(resizeState(edited.snapshot.state, 80, 1, profile))), ["A "]);
    }
    assert.equal(paste(clipboard(" ")).transaction, null);
    assert.equal(type(" ").transaction, null);
});

test("an imported wide canvas keeps source spaces and only extends a short row to the current artwork", () => {
    const original = Buffer.from(`A${" ".repeat(80)}\r\r\nB  \r\n\r\nC`);
    const state = structuredClone(importAnsi(original, defaults.profile, defaults.rendering));
    assert.deepEqual(ansiRows(encode(state)).slice(0, 5), [`A${" ".repeat(80)}`, "B  ", "", "C", ""]);

    const coloredSpace = 81 + 9;
    state.cells[coloredSpace].bg = 1;
    const lead = 2 * 81 + 79;
    state.cells[lead].bytes = [0xa2, 0xcc];
    state.cells[lead + 1] = {owner: lead, bytes: null, fg: 4, bg: 2, blink: true};
    const bytes = encode(state);
    const rows = ansiRows(bytes);
    assert.deepEqual(rows.slice(0, 5), [
        `A${" ".repeat(80)}`, `B${" ".repeat(9)}`, `${" ".repeat(79)}\xa2\xcc`, "C", ""
    ]);
    const reopened = importAnsi(bytes, defaults.profile, defaults.rendering);
    assert.deepEqual([reopened.columns, reopened.rows], [81, 23]);
    assertAnsiGrid(state.cells, reopened.cells);
    assert.deepEqual(Buffer.from(state.source.bytesBase64, "base64"), original);
});

test("short rows preserve a declared wide width, while resized imports retain full-width save", () => {
    const original = withAnsiDimensions(Buffer.from("A\r\nB"), 86, 23);
    const state = importAnsi(original, defaults.profile, defaults.rendering);
    const bytes = encode(state);
    assert.deepEqual(ansiRows(bytes).slice(0, 3), ["A", "B", ""]);
    assert.equal(readAnsiDimensions(bytes).columns, 86);
    assertAnsiGrid(state.cells, importAnsi(bytes, defaults.profile, defaults.rendering).cells);

    const changed = blank(86, 24);
    changed.source = state.source;
    assert.equal(ansiRows(encode(changed))[0].length, 86);
});

test("writes retained ESC and ESC-bracket once after the edited artwork, including with a SAUCE footer", () => {
    for (const suffix of ["\x1b", "\x1b["]) {
        for (const withFooter of [false, true]) {
            const artwork = Buffer.from(`A\nB${suffix}`, "latin1");
            const source = withFooter ? withAnsiDimensions(artwork, 40, 10) : artwork;
            const state = structuredClone(importAnsi(source, defaults.profile, defaults.rendering));
            state.cells[0].bytes = [67];
            const bytes = encode(state);
            const savedArtwork = readAnsiDimensions(bytes).artwork;
            assert.ok(savedArtwork.toString("latin1").endsWith(`\x1b[0m${suffix}`));
            assert.deepEqual(Buffer.from(state.source.bytesBase64, "base64"), source);
            const reopened = importAnsi(bytes, defaults.profile, defaults.rendering);
            assert.deepEqual([reopened.columns, reopened.rows], [state.columns, state.rows]);
            assertAnsiGrid(state.cells, reopened.cells);
            assert.deepEqual(reopened.source.diagnostics, [
                `INCOMPLETE_ESCAPE_TAIL at byte offset ${savedArtwork.length - suffix.length}: retained incomplete final escape; not rendered`
            ]);
            assert.deepEqual(encode(reopened), bytes);
        }
    }
});

test("rejects missing, altered, or unverified source diagnostics and incompatible rendering", () => {
    const source = importAnsi(Buffer.from("A\x1b["), defaults.profile, defaults.rendering).source;
    for (const metadata of [
        {...source, sha256: "0".repeat(64)},
        {...source, diagnostics: ["Other retained bytes"]},
        {...source, diagnostics: [...source.diagnostics, "Other retained bytes"]},
        {...source, bytesBase64: Buffer.from("A").toString("base64"), sha256: hash(Buffer.from("A"))}
    ]) {
        assert.throws(() => encode({...blank(), source: metadata}), {code: "ANSI_SOURCE_DIAGNOSTICS"});
    }
    for (const [columns, sourceBytes] of [
        [80, Buffer.from("A\x1b[")],
        [80, Buffer.from("A\xa4\nB", "latin1")],
        [81, withAnsiDimensions(Buffer.from("A\x1b["), 81, 23)]
    ]) {
        const imported = importAnsi(sourceBytes, defaults.profile, defaults.rendering);
        assert.equal(imported.columns, columns);
        assert.throws(() => encode({...imported, source: {...imported.source, diagnostics: []}}),
            {code: "ANSI_SOURCE_DIAGNOSTICS"});
    }
    const alternate = blank();
    alternate.rendering.palette[1] = "ff1000";
    assert.throws(() => encode(alternate), {code: "ANSI_RESOURCES"});
});

test("a wide import with an unfinished ending keeps short physical rows on save", () => {
    const first = "A".repeat(81);
    const source = Buffer.from(`${first}\r\r\nB  \x1b[`);
    const state = importAnsi(source, defaults.profile, defaults.rendering);
    const bytes = encode(state);
    assert.deepEqual(ansiRows(bytes).slice(0, 3), [first, "B  ", ""]);
    assert.equal(bytes.toString("latin1").split("\r\n").length, 23);
    assert.equal(bytes.subarray(-6).toString("latin1"), "\x1b[0m\x1b[");
    const reopened = importAnsi(bytes, defaults.profile, defaults.rendering);
    assert.deepEqual([reopened.columns, reopened.rows], [81, 23]);
    assertAnsiGrid(state.cells, reopened.cells);
    assert.deepEqual(encode(reopened), bytes);
});

test("maximum colour-heavy ANSI saves to disk, reopens and saves in place", async t => {
    const state = blank(300, 1000);
    for (const [i, cell] of state.cells.entries()) {
        Object.assign(cell, {fg: 9 + i % 2, bg: 7, blink: true});
    }
    const dir = await directory(t);
    const ansi = path.join(dir, "wide.ans");
    const io = createAnsiIO();
    await io.saveAnsi({state, defaults, destination: ansi});
    const bytes = await fs.readFile(ansi);
    assert.equal(bytes.length, 4_502_002);

    const session = createSession({...defaults, ansiDefaults: defaults, io, renderer: {async render() { return {}; }}});
    const open = {type: "open", path: ansi, kind: "ansi"};
    let result = await session.dispatch(open);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    assertAnsiGrid(state.cells, session.snapshot().state.cells);

    result = await session.dispatch({type: "colors", x: 0, y: 0, target: "whole", fg: 11});
    assert.equal(result.ok && result.changed, true, JSON.stringify(result.error));
    const edited = session.snapshot().state;
    result = await session.dispatch({type: "save"});
    assert.equal(result.ok, true, JSON.stringify(result.error));
    assert.notDeepEqual(await fs.readFile(ansi), bytes);
    result = await session.dispatch(open);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    const reopened = session.snapshot().state;
    assert.deepEqual([reopened.columns, reopened.rows], [300, 1000]);
    assertAnsiGrid(edited.cells, reopened.cells);
    assert.deepEqual(Buffer.from(reopened.source.bytesBase64, "base64"), await fs.readFile(ansi));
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
    const io = createAnsiIO();
    for (const destination of [source, alias]) {
        await assert.rejects(() => io.saveAnsi({...request, destination}), {code: "EEXIST"});
    }
    assert.equal(await fs.readFile(source, "utf8"), "original");
    const failing = createAnsiIO({fs: {...fs, async open(...args) {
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

test("ANSI replacement saves edited cells and returns the new backing digest", async t => {
    const destination = path.join(await directory(t), "small.ans");
    const state = blank(2, 1);
    const original = encode(state);
    await fs.writeFile(destination, original);
    state.cells[0].bytes = [66];
    const saved = await createAnsiIO().saveAnsi({state, defaults, destination, expectedSha256: hash(original)});
    const bytes = await fs.readFile(destination);
    assert.equal(saved.sha256, hash(bytes));
    assert.notDeepEqual(bytes, original);
    assertAnsiGrid(state.cells, importAnsi(bytes, defaults.profile, defaults.rendering).cells);
});

for (const stage of ["writeFile", "sync", "close", "rename", "changed during sync", "changed during recheck"]) {
    test(`ANSI replacement retains the good file on ${stage}`, async t => {
        const dir = await directory(t);
        const destination = path.join(dir, "art.ans");
        const original = Buffer.from("A");
        const external = Buffer.from("C");
        const state = blank();
        state.cells[0].bytes = [66];
        await fs.writeFile(destination, original);
        const failure = Object.assign(Error(`injected ${stage} failure`), {code: "EIO"});
        let reads = 0;
        const io = createAnsiIO({fs: {...fs, async open(file, flags, mode) {
            const handle = await fs.open(file, flags, mode);
            if (flags !== "wx") {
                if (stage !== "changed during recheck" || ++reads !== 2) return handle;
                return {
                    stat: () => handle.stat(),
                    read: (...args) => handle.read(...args),
                    async close() {
                        await handle.close();
                        // Same inode, but a different size, after the bytes have been read.
                        await fs.writeFile(destination, "CC");
                    }
                };
            }
            return {
                writeFile: bytes => { if (stage === "writeFile") throw failure; return handle.writeFile(bytes); },
                async sync() {
                    if (stage === "sync") throw failure;
                    await handle.sync();
                    if (stage === "changed during sync") await fs.writeFile(destination, external);
                },
                async close() { await handle.close(); if (stage === "close") throw failure; }
            };
        }, async rename(...args) {
            if (stage === "rename") throw failure;
            return fs.rename(...args);
        }}});
        const request = {state, defaults, destination, expectedSha256: hash(original)};
        const changed = stage.startsWith("changed");
        await assert.rejects(io.saveAnsi(request), {code: changed ? "ANSI_DESTINATION_CHANGED" : "EIO"});
        assert.deepEqual(await fs.readFile(destination), stage === "changed during recheck" ? Buffer.from("CC") : changed ? external : original);
        assert.deepEqual(await fs.readdir(dir), ["art.ans"]);
        if (changed) await fs.writeFile(destination, original);
        await createAnsiIO().saveAnsi(request);
        assertAnsiGrid(state.cells, importAnsi(await fs.readFile(destination), defaults.profile, defaults.rendering).cells);
    });
}

test("ANSI replacement refuses missing, stale, symlink and external SAUCE destinations", async t => {
    const dir = await directory(t);
    const destination = path.join(dir, "art.ans");
    const target = path.join(dir, "target.ans");
    const state = blank(2, 1);
    const original = encode(state);
    const request = {state, defaults, destination, expectedSha256: hash(original)};
    const io = createAnsiIO();
    await assert.rejects(io.saveAnsi(request), {code: "ANSI_DESTINATION_CHANGED"});
    await fs.writeFile(destination, "stale");
    await assert.rejects(io.saveAnsi(request), {code: "ANSI_DESTINATION_CHANGED"});
    assert.equal(await fs.readFile(destination, "utf8"), "stale");
    await fs.unlink(destination);
    await fs.writeFile(target, original);
    await fs.symlink(target, destination);
    await assert.rejects(io.saveAnsi(request), {code: "SYMLINK_DESTINATION"});
    assert.ok((await fs.lstat(destination)).isSymbolicLink());
    assert.deepEqual(await fs.readFile(target), original);
    await fs.unlink(destination);
    const titled = Buffer.from(original);
    titled.write("Keep this title", titled.length - 128 + 7);
    await fs.writeFile(destination, titled);
    await assert.rejects(io.saveAnsi({...request, expectedSha256: hash(titled)}), {code: "ANSI_EXTERNAL_METADATA"});
    assert.deepEqual(await fs.readFile(destination), titled);
});

test("Save As adopts a new ANSI file, and the retired copy command cannot write it", async t => {
    const dir = await directory(t);
    const source = path.join(dir, "source.ans");
    const destination = path.join(dir, "copy.ANS");
    const bytes = Buffer.from("A\xa4\x51", "latin1");
    await fs.writeFile(source, bytes);
    const config = {...defaults, ansiDefaults: defaults, io: createAnsiIO(), renderer: {async render() { return {}; }}};
    const session = createSession(config);
    const open = value => ({type: "open", path: value, kind: "ansi"});
    assert.equal((await session.dispatch(open(source))).ok, true);
    const edit = await session.dispatch({type: "replace", x: 0, y: 0, bytes: [66]});
    assert.equal(edit.ok, true, edit.error?.message);
    const before = session.snapshot();
    assert.equal(before.dirty, true);
    assert.equal((await session.dispatch({type: "saveAnsi", destination})).error?.code, "UNSUPPORTED_COMMAND");
    assert.equal((await session.dispatch({type: "saveAs", destination: null})).canceled, true);
    assert.equal((await session.dispatch({type: "saveAs", destination: source})).error.code, "EEXIST");
    assert.deepEqual(session.snapshot(), before);
    await assert.rejects(fs.stat(destination), {code: "ENOENT"});
    const saved = await session.dispatch({type: "saveAs", destination});
    assert.equal(saved.ok, true, saved.error?.message);
    assert.equal(saved.path, destination);
    assert.deepEqual(session.snapshot(), {...before, dirty: false, savePath: destination});
    assert.deepEqual(await fs.readFile(source), bytes);
    const reopened = createSession(config);
    assert.equal((await reopened.dispatch(open(destination))).ok, true);
    assertAnsiGrid(before.state.cells, reopened.snapshot().state.cells);
});
