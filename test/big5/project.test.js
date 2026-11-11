"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {encodeProject, decodeProject} = require("../../app/big5/project");
const {importAnsi} = require("../../app/big5/import");
const {applyOperation} = require("../../app/big5/operations");
const {createHistory} = require("../../app/big5/history");
const {profile, rendering} = require("./helpers");
const p = profile(), r = rendering();
const state = () => importAnsi(Buffer.from([0xa2, 0xcc, 27, 91, 51, 49, 109, 65]), p, r);
const resources = () => ({profile: p, font: {fontHash: r.fontHash, faceIndex: 0}, runtimeFingerprint: r.runtimeFingerprint});
const serialized = value => Buffer.from(JSON.stringify(value));

test("warning_survives_edit_save_reopen", () => {
    for (const tail of [[27], [27, 91]]) {
        const raw = Buffer.from([0xa4, 0x40, ...tail]);
        const imported = importAnsi(raw, p, r);
        const expected = ["INCOMPLETE_ESCAPE_TAIL at byte offset 2: retained incomplete final escape; not rendered"];
        const h = createHistory(imported);
        h.commit(applyOperation(h.snapshot(), {type: "colors", x: 1, y: 0, target: "right", fg: 15, bg: 4}, p));
        const edited = h.snapshot();
        assert.deepEqual(edited.source.diagnostics, expected);
        h.undo(); assert.deepEqual(h.snapshot(), imported);
        h.redo(); assert.deepEqual(h.snapshot(), edited);
        const encoded = encodeProject(edited, p);
        assert.equal(JSON.parse(encoded).version, 2);
        const reopened = decodeProject(encoded, resources);
        assert.deepEqual(reopened.blockedReasons, []);
        assert.deepEqual(reopened.state, edited);
        const continued = applyOperation(reopened.state, {type: "replace", x: 1, y: 0, bytes: [0xa4, 0x51]}, p).state;
        assert.deepEqual(continued.cells[0].bytes, [0xa4, 0x51]);
        assert.deepEqual(continued.source.diagnostics, expected);
        assert.deepEqual(continued.source, imported.source);
        assert.deepEqual(Buffer.from(continued.source.bytesBase64, "base64"), raw);
        assert.equal(Object.isFrozen(reopened.state.source.diagnostics), true);
    }
});

test("editable project preserves aliases, split attrs, source and rendering across continued edit/undo", () => {
    const original = applyOperation(state(), {type: "colors", x: 1, y: 0, target: "right", fg: 15, bg: 7}, p).state;
    const encoded = encodeProject(original, p);
    const decoded = decodeProject(encoded, resources);
    assert.deepEqual(decoded.state, original); assert.deepEqual(decoded.blockedReasons, []);
    assert.throws(() => { decoded.state.cells[0].bytes[0] = 0; }, TypeError);
    const h = createHistory(decoded.state);
    assert.equal(h.canUndo(), false); assert.equal(h.isDirty(), false);
    h.commit(applyOperation(h.snapshot(), {type: "replace", x: 1, y: 0, bytes: [0xa4, 0x51]}, p));
    assert.deepEqual(h.snapshot().cells[0].bytes, [0xa4, 0x51]);
    h.undo(); assert.deepEqual(h.snapshot(), original);
    assert.equal(JSON.parse(encoded).version, 2);
});

test("invalid envelope, encoding, source, cell and rendering schema reject without resource resolution", () => {
    const original = JSON.parse(encodeProject(state(), p));
    for (const corrupt of [
        s => { s.version = 99; }, s => { s.format = "ansi"; }, s => { s.state.rows = 301; },
        s => { s.state.cells[0].owner = 1; }, s => { s.state.cells[0].bytes = [0x80, 0x40]; },
        s => { s.state.cells[0].fg = 16; }, s => { s.state.source.bytesBase64 = "%%%"; },
        s => { s.state.source.bytesBase64 = "YQ"; }, s => { s.state.source.sha256 = "f".repeat(64); },
        s => { s.state.source.importProfileId = "wrong"; }, s => { s.state.profileHash = "not-a-hash"; },
        s => { s.state.rendering.palette[0] = "BAD"; }, s => { s.state.rendering.cellWidth = 0; },
        s => { s.state.rendering.faceIndex = -1; }, s => { s.state.rendering.fontHash = "bad"; },
        s => { s.state.rendering.baselinePx = null; }, s => { s.state.history = []; }
    ]) {
        const value = structuredClone(original); corrupt(value);
        assert.throws(() => decodeProject(serialized(value), () => { throw Error("Resolver must not run"); }), e => ["INVALID_PROJECT", "INVALID_STATE", "UNSUPPORTED_VERSION"].includes(e.code));
    }
    assert.throws(() => decodeProject(Buffer.alloc(16 * 1024 * 1024 + 1), resources), {code: "RESOURCE_LIMIT"});
    assert.throws(() => decodeProject(Buffer.from('{"version":1,"version":2}'), resources), {code: "INVALID_JSON"});
    assert.throws(() => decodeProject(Buffer.from('{"__proto__":{}}'), resources), {code: "INVALID_JSON"});
    assert.throws(() => decodeProject(Buffer.from([0xff]), resources), {code: "INVALID_JSON"});
});

test("unavailable or incompatible resources retain valid state but explicitly block use", () => {
    const original = state(), encoded = encodeProject(original, p);
    const missing = decodeProject(encoded, () => null);
    assert.deepEqual(missing.state, original);
    assert.deepEqual(missing.blockedReasons, ["PROFILE_UNAVAILABLE", "FONT_UNAVAILABLE", "RUNTIME_UNAVAILABLE"]);
    assert.deepEqual(decodeProject(encoded, () => ({...resources(), font: null})).blockedReasons, ["FONT_UNAVAILABLE"]);
    assert.deepEqual(decodeProject(encoded, () => ({...resources(), runtimeFingerprint: "other"})).blockedReasons, ["RUNTIME_MISMATCH"]);
    const wrong = {...p, fingerprint: "f".repeat(64)};
    assert.deepEqual(decodeProject(encoded, () => ({...resources(), profile: wrong})).blockedReasons, ["PROFILE_MISMATCH"]);
    const unmapped = {...p, lookup: () => null};
    assert.throws(() => decodeProject(encoded, () => ({...resources(), profile: unmapped})), {code: "INVALID_STATE"});
});

test("encoding cannot write a project that sparse fields or missing mapping make unreopenable", () => {
    assert.throws(() => encodeProject(state()), {code: "INVALID_PROJECT"});
    for (const field of ["palette", "diagnostics"]) {
        const input = structuredClone(state());
        if (field === "palette") input.rendering.palette = new Array(16);
        else input.source.diagnostics = new Array(1);
        assert.throws(() => encodeProject(input, p), {code: "INVALID_PROJECT"});
    }
});
