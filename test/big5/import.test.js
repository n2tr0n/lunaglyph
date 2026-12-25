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

test("recovers orphan leads at row breaks and artwork EOF without consuming a cell", () => {
    for (const delimiter of ["\n", "\r\n", "\r\r\n"]) {
        const raw = Buffer.from(`A\xa4\x1b[31m${delimiter}B\xa4\x1b[m\x1b[`, "latin1");
        const state = parse(raw);
        const expected = parse(Buffer.from(`A\x1b[31m${delimiter}B\x1b[m\x1b[`, "latin1"));
        assert.deepEqual(state.cells, expected.cells);
        assert.deepEqual(Buffer.from(state.source.bytesBase64, "base64"), raw);
        assert.match(state.source.diagnostics[0], /Skipped 2 incomplete Big5 characters.*row 1.*byte offset 1.*original bytes were kept/i);
        assert.match(state.source.diagnostics[1], /^INCOMPLETE_ESCAPE_TAIL/);
    }
    assert.deepEqual(parse([0xa4]).cells, parse([]).cells);
    assert.deepEqual(parse([0xa4, 27]).cells, parse([27]).cells);
    assert.throws(() => parse([0xa4, 13, 65]), {code: "UNSUPPORTED_CONTROL", offset: 1});
    assert.throws(() => parse([0xa4, 27, 91, 51]), {code: "INCOMPLETE_ESCAPE", offset: 1});
    assert.throws(() => parse([0xa4, 0]), {code: "MALFORMED_PAIR", offset: 1});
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
            const maximum = Buffer.from(delimiter.repeat(999));
            assert.equal(parse(Buffer.concat([maximum, Buffer.from(tail)])).rows, 1000);
            assert.throws(() => parse(Buffer.concat([maximum, Buffer.from(delimiter), Buffer.from(tail)])), {code: "ROW_LIMIT", offset: delimiter.length * 1000 - 1});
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

test("CR CR LF is one row transition and retains source bytes, attributes, and hash", () => {
    const bytes = Buffer.concat([sgr("31;44"), Buffer.from("A\r\r\n"), sgr("32;45"), Buffer.from("B")]);
    const state = parse(bytes);
    assert.deepEqual(unitAt(state, 0, 0), {x: 0, y: 0, width: 1, bytes: [65], attrs: [{fg: 1, bg: 4, blink: false}]});
    assert.deepEqual(unitAt(state, 0, 1), {x: 0, y: 1, width: 1, bytes: [66], attrs: [{fg: 2, bg: 5, blink: false}]});
    assert.deepEqual(Buffer.from(state.source.bytesBase64, "base64"), bytes);
    assert.equal(state.source.sha256, crypto.createHash("sha256").update(bytes).digest("hex"));
});

test("standalone CR and repeated CR delimiters other than CR CR LF reject", () => {
    for (const bytes of [
        Buffer.from("\r"), Buffer.from("A\rB"), Buffer.from("\r\r"),
        Buffer.from("\r\r\r\n"), Buffer.from("A\r\r\r\nB")
    ]) {
        assert.throws(() => parse(bytes), {code: "UNSUPPORTED_CONTROL"});
    }
});

test("unsupported bytes and controls fail with source offsets instead of substitution", () => {
    const cases = [
        [[0xa4, 0x3f], "MALFORMED_PAIR", 1],
        [[0x81, 0x40], "UNMAPPED_PAIR", 0],
        [[13], "UNSUPPORTED_CONTROL", 0], [[9], "UNSUPPORTED_CONTROL", 0],
        [Buffer.from("\x1b[2H"), "UNSUPPORTED_CONTROL", 0],
        [sgr("6"), "UNSUPPORTED_SGR", 0], [sgr("22"), "UNSUPPORTED_SGR", 0], [sgr("90"), "UNSUPPORTED_SGR", 0],
        [Buffer.from("A".repeat(301)), "ROW_OVERFLOW", 300],
        [Buffer.concat([Buffer.from("A".repeat(299)), Buffer.from([0xa2, 0x69])]), "ROW_OVERFLOW", 299],
        [Buffer.alloc(5 * 1024 * 1024 + 1, 32), "RESOURCE_LIMIT", 5 * 1024 * 1024],
        [Buffer.from("\n".repeat(1000)), "ROW_LIMIT", 999]
    ];
    for (const [bytes, code, offset] of cases) assert.throws(() => parse(bytes), {code, offset});
});

test("SAUCE dimensions are bounded and the artwork boundary cannot hide invalid cells", () => {
    function sample(data, {width = 40, height = 10, length = data.length, eof = 26} = {}) {
        const record = Buffer.alloc(128);
        record.write("SAUCE00");
        record.writeUInt32LE(length, 90);
        record[94] = 1;
        record[95] = 1;
        record.writeUInt16LE(width, 96);
        record.writeUInt16LE(height, 98);
        return Buffer.concat([Buffer.from(data), Buffer.of(eof), record]);
    }
    const raw = sample("AB");
    const state = parse(raw);
    assert.deepEqual([state.columns, state.rows], [40, 10]);
    assert.equal(state.cells[1].bytes[0], 66);
    assert.deepEqual(Buffer.from(state.source.bytesBase64, "base64"), raw);
    const unspecified = parse(sample("AB", {width: 0, height: 0, length: 0}));
    assert.deepEqual([unspecified.columns, unspecified.rows], [80, 23]);
    assert.throws(() => parse(sample("AB", {width: 1})), {code: "ROW_OVERFLOW", offset: 1});
    assert.throws(() => parse(sample("A\r\nB", {height: 1})), {code: "ROW_LIMIT"});
    for (const fields of [{width: 301}, {height: 1001}, {length: 1}, {eof: 32}]) {
        assert.throws(() => parse(sample("AB", fields)), {code: "INVALID_ANSI_SAUCE"});
    }
    assert.deepEqual(parse(sample([0xa4])).cells, parse(sample([])).cells);
});

test("a literal SAUCE00 in the artwork is not a metadata record", () => {
    const raw = Buffer.from("SAUCE00" + "X".repeat(121));
    const state = parse(raw);
    assert.equal(state.columns, 128);
    assert.equal(state.cells.slice(0, 8).map(cell => String.fromCharCode(cell.bytes[0])).join(""), "SAUCE00X");
});

test("SAUCE comment boundaries preserve all original bytes and reject a bad marker or count", () => {
    const raw = Buffer.alloc(2 + 1 + 5 + 64 + 128, 32);
    raw.write("AB\x1aCOMNT");
    const record = raw.subarray(-128);
    record.fill(0);
    record.write("SAUCE00");
    record.writeUInt32LE(2, 90);
    record[94] = record[95] = record[104] = 1;
    const state = parse(raw);
    assert.deepEqual(Buffer.from(state.source.bytesBase64, "base64"), raw);
    const badMarker = Buffer.from(raw);
    badMarker[3] = 88;
    assert.throws(() => parse(badMarker), {code: "INVALID_ANSI_SAUCE"});
    record[104] = 2;
    assert.throws(() => parse(raw), {code: "INVALID_ANSI_SAUCE"});
});

test("one physical-EOF NUL is ignored for the grid but retained in source", () => {
    for (const prefix of [Buffer.from("A"), Buffer.from([0xa4, 0x40]), sgr("31")]) {
        const raw = Buffer.concat([prefix, Buffer.of(0)]);
        const state = parse(raw), withoutNul = parse(prefix);
        assert.deepEqual(state.cells, withoutNul.cells);
        assert.deepEqual([state.columns, state.rows], [withoutNul.columns, withoutNul.rows]);
        assert.equal(state.source.bytesBase64, raw.toString("base64"));
        assert.equal(state.source.sha256, crypto.createHash("sha256").update(raw).digest("hex"));
    }
});

test("NUL cannot complete a pending Big5 pair or ANSI control", () => {
    assert.throws(() => parse([0xa4, 0]), {code: "MALFORMED_PAIR", offset: 1});
    assert.throws(() => parse([27, 91, 51, 0]));
});

test("embedded and repeated trailing NUL bytes reject", () => {
    for (const bytes of [[0, 65, 0], [65, 0, 0]]) {
        assert.throws(() => parse(bytes), {code: "UNSUPPORTED_CONTROL"});
    }
});

test("NUL before a SAUCE footer is not accepted as a physical-EOF terminator", () => {
    const record = Buffer.alloc(128);
    record.write("SAUCE00");
    record[94] = record[95] = 1;
    record.writeUInt16LE(40, 96);
    record.writeUInt16LE(10, 98);
    const bytes = Buffer.concat([Buffer.from("A\0"), Buffer.of(26), record]);
    assert.throws(() => parse(bytes), {code: "UNSUPPORTED_CONTROL", offset: 1});
});
