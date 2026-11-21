const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const {importAnsi} = require("../../app/big5/import");
const {unitAt} = require("../../app/big5/model");
const {profile, rendering} = require("./helpers");
const sgr = text => Buffer.from(`\x1b[${text}m`, "ascii");
const parse = bytes => importAnsi(Buffer.from(bytes), profile(), rendering());

test("final_esc_and_esc_bracket_warn_without_rendering", () => {
    for (const tail of [[27], [27, 91]]) {
        for (const prefix of [Buffer.alloc(0), Buffer.from("A"), Buffer.concat([sgr("1;31;44"), Buffer.from([0xa4, 0x40])])]) {
            const raw = Buffer.concat([prefix, Buffer.from(tail)]);
            const state = importAnsi(raw, profile(), rendering()), withoutTail = parse(prefix);
            assert.deepEqual(state.cells, withoutTail.cells);
            assert.equal(state.columns, withoutTail.columns);
            assert.equal(state.rows, withoutTail.rows);
            assert.deepEqual(state.source.diagnostics, [`INCOMPLETE_ESCAPE_TAIL at byte offset ${prefix.length}: retained incomplete final escape; not rendered`]);
            assert.deepEqual(Buffer.from(state.source.bytesBase64, "base64"), raw);
            assert.equal(state.source.sha256, crypto.createHash("sha256").update(raw).digest("hex"));
            assert.equal(Object.isFrozen(state.source.diagnostics), true);
            raw.fill(0);
            assert.equal(state.source.bytesBase64, Buffer.concat([prefix, Buffer.from(tail)]).toString("base64"));
        }
    }
});

test("pending_pair_tail_rejects", () => {
    for (const tail of [[27], [27, 91]]) {
        assert.throws(() => parse([0xa4, ...tail]), {code: "INCOMPLETE_ESCAPE", offset: 1});
        assert.throws(() => parse(Buffer.concat([Buffer.from([0xa4]), sgr("31"), Buffer.from(tail)])), {code: "INCOMPLETE_ESCAPE", offset: 6});
    }
});

test("other_truncated_controls_reject", () => {
    for (const [tail, code] of [
        [[27, 91, 51], "INCOMPLETE_ESCAPE"], [[27, 91, 59], "INCOMPLETE_ESCAPE"],
        [[27, 93], "UNSUPPORTED_CONTROL"], [[27, 91, 63], "UNSUPPORTED_CONTROL"],
        [[27, 27], "UNSUPPORTED_CONTROL"], [[27, 91, 27], "UNSUPPORTED_CONTROL"]
    ]) {
        assert.throws(() => parse([65, ...tail]), {code, offset: 1});
    }
});

test("tail_warnings_preserve_physical_rows_and_limits", () => {
    for (const delimiter of ["\n", "\r\n"]) {
        for (const tail of [[27], [27, 91]]) {
            const prefix = Buffer.concat([Buffer.from("A".repeat(78)), Buffer.from([0xa4]), sgr("31"), sgr("44"), Buffer.from([0x40]), Buffer.from(delimiter.repeat(23))]);
            const state = parse(Buffer.concat([prefix, Buffer.from(tail)]));
            assert.equal(state.columns, 80); assert.equal(state.rows, 24);
            assert.equal(state.cells.length, 80 * 24);
            assert.deepEqual(unitAt(state, 79, 0), {x: 78, y: 0, width: 2, bytes: [0xa4, 0x40], attrs: [{fg: 7, bg: 0, blink: false}, {fg: 1, bg: 4, blink: false}]});
            assert.deepEqual(state.cells, parse(prefix).cells);
            const maximum = Buffer.from(delimiter.repeat(299));
            assert.equal(parse(Buffer.concat([maximum, Buffer.from(tail)])).rows, 300);
            assert.throws(() => parse(Buffer.concat([maximum, Buffer.from(delimiter), Buffer.from(tail)])), {code: "ROW_LIMIT", offset: delimiter.length * 300 - 1});
        }
    }
});

test("SGR between bytes preserves lead/trail attributes and exact original stream", () => {
    const bytes = Buffer.concat([Buffer.from([0xa4]), sgr("31;44"), Buffer.from([0x40])]);
    const state = parse(bytes);
    assert.deepEqual(unitAt(state, 1, 0), {x: 0, y: 0, width: 2, bytes: [0xa4, 0x40], attrs: [{fg: 7, bg: 0, blink: false}, {fg: 1, bg: 4, blink: false}]});
    assert.equal(state.source.bytesBase64, bytes.toString("base64"));
    assert.equal(state.source.sha256, crypto.createHash("sha256").update(bytes).digest("hex"));
    assert.equal(Object.isFrozen(state.source), true);
});

test("multiple interbyte SGR preserve original lead attrs; reset and brightness are explicit", () => {
    const state = parse(Buffer.concat([sgr("1;32;41"), Buffer.from([0xa2]), sgr("31"), sgr(";34;47"), Buffer.from([0x69]), sgr(""), Buffer.from("A")]));
    assert.deepEqual(unitAt(state, 0, 0).attrs, [{fg: 10, bg: 1, blink: false}, {fg: 4, bg: 7, blink: false}]);
    assert.deepEqual(unitAt(state, 2, 0).attrs, [{fg: 7, bg: 0, blink: false}]);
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
        [Buffer.from("\x1b[2H"), "UNSUPPORTED_CONTROL", 0],
        [sgr("6"), "UNSUPPORTED_SGR", 0], [sgr("22"), "UNSUPPORTED_SGR", 0], [sgr("90"), "UNSUPPORTED_SGR", 0],
        [Buffer.from("A".repeat(81)), "ROW_OVERFLOW", 80],
        [Buffer.concat([Buffer.from("A".repeat(79)), Buffer.from([0xa2, 0x69])]), "ROW_OVERFLOW", 79],
        [Buffer.alloc(2 * 1024 * 1024 + 1, 32), "RESOURCE_LIMIT", 2 * 1024 * 1024],
        [Buffer.from("\n".repeat(300)), "ROW_LIMIT", 299]
    ];
    for (const [bytes, code, offset] of cases) assert.throws(() => parse(bytes), {code, offset});
});
