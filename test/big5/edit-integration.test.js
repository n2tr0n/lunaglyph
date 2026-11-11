"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const {profile, rendering} = require("./helpers");
const {importAnsi} = require("../../app/big5/import");
const {applyOperation} = require("../../app/big5/operations");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {planTextEdit} = require("../../app/big5/text-edit");
const {createEditHistory} = require("../../app/big5/edit-history");
const {encodeProject, decodeProject} = require("../../app/big5/project");

// A, byte alias for 十 with inter-byte colour, B, retained escape tail.
const raw = Buffer.from([65, 0xa2, 27, 91, 51, 49, 109, 0xcc, 66, 27]);
const warning = ["INCOMPLETE_ESCAPE_TAIL at byte offset 9: retained incomplete final escape; not rendered"];

test("new edit/history survives existing project codec without alias, split colour or source loss", () => {
    // Catches row reindexing, alias canonicalization, lossy codec and undo regressions.
    const p = profile(), r = rendering(), original = importAnsi(raw, p, r);
    const initial = createEditorSnapshot(original, {x: 0, y: 0}, p);
    const h = createEditHistory(initial, p);
    h.commit(planTextEdit(h.snapshot(), {type: "type", mode: "insert", bytes: [63], fg: 15, bg: 4}, p));
    const edited = h.snapshot();
    assert.deepEqual(edited.state.cells.slice(0, 5), [
        {owner: 0, bytes: [63], fg: 15, bg: 4, blink: false},
        {owner: 1, bytes: [65], fg: 7, bg: 0, blink: false},
        {owner: 2, bytes: [0xa2, 0xcc], fg: 7, bg: 0, blink: false},
        {owner: 2, bytes: null, fg: 1, bg: 0, blink: false},
        {owner: 4, bytes: [66], fg: 1, bg: 0, blink: false}
    ]);
    assert.deepEqual(h.undo(), initial); assert.equal(h.isDirty(), false);
    assert.deepEqual(h.redo(), edited);
    const resources = {profile: p, font: {fontHash: r.fontHash, faceIndex: 0}, runtimeFingerprint: r.runtimeFingerprint};
    const encoded = encodeProject(h.snapshot().state, p);
    const reopened = decodeProject(encoded, () => resources);
    assert.deepEqual(reopened.blockedReasons, []);
    assert.deepEqual(reopened.state, edited.state);
    assert.deepEqual(reopened.state.rendering, r);
    assert.equal(reopened.state.profileHash, p.fingerprint);
    assert.deepEqual(reopened.state.source.diagnostics, warning);
    assert.equal(reopened.state.source.sha256, createHash("sha256").update(raw).digest("hex"));
    assert.deepEqual(Buffer.from(reopened.state.source.bytesBase64, "base64"), raw);
    assert.equal(Object.isFrozen(reopened.state.rendering.palette), true);
    assert.throws(() => { reopened.state.rendering.cellWidth = 99; }, TypeError);
    const continued = createEditHistory(createEditorSnapshot(reopened.state, {x: 2, y: 0}, p), p);
    assert.equal(continued.isDirty(), false);
    continued.commit(planTextEdit(continued.snapshot(), {type: "delete", fg: 9, bg: 2}, p));
    assert.deepEqual(continued.snapshot().state.cells[2], {owner: 2, bytes: [66], fg: 1, bg: 0, blink: false});
    assert.deepEqual(continued.snapshot().state.source, original.source);
    assert.deepEqual(continued.undo().state, edited.state);
    assert.equal(continued.isDirty(), false);
});

test("encoded batch is one undo unit across existing storage and continued editing", () => {
    const p = profile(), original = importAnsi(raw, p, rendering());
    const initial = createEditorSnapshot(original, {}, p), h = createEditHistory(initial, p);
    const result = planTextEdit(initial, {type: "paste", tokens: [{bytes: [67]}, {break: true}, {bytes: [0xa4, 0x40]}], fg: 10, bg: 1}, p);
    h.commit(result);
    assert.deepEqual(h.snapshot().state.cells[0], {owner: 0, bytes: [67], fg: 10, bg: 1, blink: false});
    assert.deepEqual(h.snapshot().state.cells.slice(80, 82), [
        {owner: 80, bytes: [0xa4, 0x40], fg: 10, bg: 1, blink: false}, {owner: 80, bytes: null, fg: 10, bg: 1, blink: false}
    ]);
    assert.deepEqual(h.undo(), initial); assert.equal(h.canUndo(), false);
    assert.deepEqual(h.redo(), result.snapshot);
    const decoded = decodeProject(encodeProject(h.snapshot().state, p), () => ({profile: p, font: {fontHash: "0".repeat(64), faceIndex: 0}, runtimeFingerprint: "synthetic"}));
    assert.deepEqual(decoded.state, result.snapshot.state); assert.deepEqual(decoded.blockedReasons, []);
    const next = planTextEdit(createEditorSnapshot(decoded.state, {}, p), {type: "type", bytes: [68], fg: 8, bg: 0}, p);
    assert.deepEqual(next.snapshot.state.cells[0].bytes, [68]);
    assert.deepEqual(next.snapshot.state.source, original.source);
});

test("existing applyOperation still rejects general deletion; new API alone provides it", () => {
    const p = profile(), original = importAnsi(raw, p, rendering());
    assert.throws(() => applyOperation(original, {type: "delete", x: 1, y: 0, fg: 7, bg: 0}, p), {code: "UNSUPPORTED_OPERATION"});
    const result = planTextEdit(createEditorSnapshot(original, {x: 1, y: 0}, p), {type: "delete", fg: 7, bg: 0}, p);
    assert.deepEqual(result.snapshot.state.cells[1], {owner: 1, bytes: [66], fg: 1, bg: 0, blink: false});
    assert.deepEqual(result.transaction.before.state, original);
});
