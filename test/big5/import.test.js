const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const {importAnsi} = require("../../app/big5/import");
const {unitAt} = require("../../app/big5/model");
const {profile, rendering} = require("./helpers");
const sgr = text => Buffer.from(`\x1b[${text}m`, "ascii");
const parse = bytes => importAnsi(Buffer.from(bytes), profile(), rendering());

test("SGR between bytes preserves lead/trail attributes and exact original stream", () => {
    const bytes = Buffer.concat([Buffer.from([0xa4]), sgr("31;44"), Buffer.from([0x40])]);
    const state = parse(bytes);
    assert.deepEqual(unitAt(state, 1, 0), {x: 0, y: 0, width: 2, bytes: [0xa4, 0x40], attrs: [{fg: 7, bg: 0}, {fg: 1, bg: 4}]});
    assert.equal(state.source.bytesBase64, bytes.toString("base64"));
    assert.equal(state.source.sha256, crypto.createHash("sha256").update(bytes).digest("hex"));
    assert.equal(Object.isFrozen(state.source), true);
});

test("multiple interbyte SGR preserve original lead attrs; reset and brightness are explicit", () => {
    const state = parse(Buffer.concat([sgr("1;32;41"), Buffer.from([0xa2]), sgr("31"), sgr(";34;47"), Buffer.from([0x69]), sgr(""), Buffer.from("A")]));
    assert.deepEqual(unitAt(state, 0, 0).attrs, [{fg: 10, bg: 1}, {fg: 4, bg: 7}]);
    assert.deepEqual(unitAt(state, 2, 0).attrs, [{fg: 7, bg: 0}]);
});

test("physical rows own advance, including exact-width rows and trailing empty rows", () => {
    const state = parse(Buffer.from("A".repeat(80) + "\r\nB\n"));
    assert.equal(state.columns, 80);
    assert.equal(state.rows, 23);
    assert.equal(unitAt(state, 0, 1).bytes[0], 66);
    assert.equal(unitAt(state, 0, 2).bytes[0], 32);
    assert.equal(parse(Buffer.from("\n".repeat(23))).rows, 24);
    const end = parse(Buffer.concat([Buffer.from(" ".repeat(78)), Buffer.from([0xa2, 0x69]), Buffer.from("\nB")]));
    assert.equal(unitAt(end, 79, 0).x, 78);
    assert.equal(unitAt(end, 0, 1).bytes[0], 66);
});

test("unsupported bytes and controls fail with source offsets instead of substitution", () => {
    const cases = [
        [[0xa4], "INCOMPLETE_PAIR", 0], [[0xa4, 0x3f], "MALFORMED_PAIR", 1],
        [[0x81, 0x40], "UNMAPPED_PAIR", 0], [[0xa4, 10], "INCOMPLETE_PAIR", 0],
        [[13], "UNSUPPORTED_CONTROL", 0], [[9], "UNSUPPORTED_CONTROL", 0],
        [[27], "INCOMPLETE_ESCAPE", 0], [[27, 91], "INCOMPLETE_ESCAPE", 0],
        [Buffer.from("\x1b[2H"), "UNSUPPORTED_CONTROL", 0],
        [sgr("5"), "UNSUPPORTED_SGR", 0], [sgr("22"), "UNSUPPORTED_SGR", 0], [sgr("90"), "UNSUPPORTED_SGR", 0],
        [Buffer.from("A".repeat(81)), "ROW_OVERFLOW", 80],
        [Buffer.concat([Buffer.from("A".repeat(79)), Buffer.from([0xa2, 0x69])]), "ROW_OVERFLOW", 79],
        [Buffer.alloc(2 * 1024 * 1024 + 1, 32), "RESOURCE_LIMIT", 2 * 1024 * 1024],
        [Buffer.from("\n".repeat(300)), "ROW_LIMIT", 299]
    ];
    for (const [bytes, code, offset] of cases) assert.throws(() => parse(bytes), {code, offset});
});
