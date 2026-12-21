"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {profile, rendering} = require("./helpers");
const {importAnsi} = require("../../app/big5/import");
const {applyOperation} = require("../../app/big5/operations");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {planTextEdit} = require("../../app/big5/text-edit");
const {createEditHistory} = require("../../app/big5/edit-history");
const {encodeAnsi} = require("../../app/big5/ansi-write");

// A, byte alias for 十 with inter-byte colour, B, retained escape tail.
const raw = Buffer.from([65, 0xa2, 27, 91, 51, 49, 109, 0xcc, 66, 27]);
const warning = ["INCOMPLETE_ESCAPE_TAIL at byte offset 9: retained incomplete final escape; not rendered"];

test("new edit/history survives ANSI encode/import without alias, split colour or source loss", () => {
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
    const bytes = encodeAnsi(edited.state, {profile: p, rendering: r});
    const reopened = importAnsi(bytes, p, r);
    assert.deepEqual(reopened.cells.slice(0, 5), edited.state.cells.slice(0, 5));
    assert.deepEqual(reopened.cells.slice(2, 4).map(cell => ({fg: cell.fg, bg: cell.bg})),
        [{fg: 7, bg: 0}, {fg: 1, bg: 0}], "inter-byte colour survives");
    const continued = createEditHistory(createEditorSnapshot(reopened, {x: 2, y: 0}, p), p);
    assert.equal(continued.isDirty(), false);
    continued.commit(planTextEdit(continued.snapshot(), {type: "delete", fg: 9, bg: 2}, p));
    assert.deepEqual(continued.snapshot().state.cells[2], {owner: 2, bytes: [66], fg: 1, bg: 0, blink: false});
    assert.deepEqual(continued.undo().state.cells, edited.state.cells);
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
    const decoded = importAnsi(encodeAnsi(result.snapshot.state, {profile: p, rendering: rendering()}), p, rendering());
    assert.deepEqual(decoded.cells.slice(0, 81), result.snapshot.state.cells.slice(0, 81));
    const next = planTextEdit(createEditorSnapshot(decoded, {}, p), {type: "type", bytes: [68], fg: 8, bg: 0}, p);
    assert.deepEqual(next.snapshot.state.cells[0].bytes, [68]);
});

test("existing applyOperation still rejects general deletion; new API alone provides it", () => {
    const p = profile(), original = importAnsi(raw, p, rendering());
    assert.throws(() => applyOperation(original, {type: "delete", x: 1, y: 0, fg: 7, bg: 0}, p), {code: "UNSUPPORTED_OPERATION"});
    const result = planTextEdit(createEditorSnapshot(original, {x: 1, y: 0}, p), {type: "delete", fg: 7, bg: 0}, p);
    assert.deepEqual(result.snapshot.state.cells[1], {owner: 1, bytes: [66], fg: 1, bg: 0, blink: false});
    assert.deepEqual(result.transaction.before.state, original);
});
