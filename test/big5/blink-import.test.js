"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const {profileData, rendering} = require("./helpers");
const {createProfile} = require("../../app/big5/profile");
const {importAnsi} = require("../../app/big5/import");
const {hash} = require("../../app/big5/util");
const p = createProfile({...profileData(), pairs: {...profileData().pairs, a4a4: "中"}}), r = rendering();
const sgr = text => [...Buffer.from(`\x1b[${text}m`)];
for (const [prefix, between, flags] of [
    ["0;37;44;5", "", [true, true]],
    ["0;37;44", "5", [false, true]],
    ["0;37;44;5", "0;37;44", [true, false]],
    ["0;37;44;5", "25", [true, false]],
    ["0;37;44;5", ";37;44", [true, false]]
]) test(`literal inter-byte blink ${prefix}/${between || "none"}`, () => {
    assert.equal(p.lookup([0xa4, 0xa4]).unicode, "中");
    const bytes = Buffer.from([...sgr(prefix), 0xa4, ...(between ? sgr(between) : []), 0xa4]);
    const state = importAnsi(bytes, p, r);
    assert.deepEqual(state.cells.slice(0, 2).map(cell => cell.blink), flags);
    assert.deepEqual(state.cells.slice(0, 2).map(({fg, bg}) => [fg, bg]), [[7, 4], [7, 4]]);
    assert.deepEqual(Buffer.from(state.source.bytesBase64, "base64"), bytes);
    assert.equal(state.source.sha256, hash(bytes));
});
test("sequential blink reset and intensity parameters keep lead attributes and exact aliases", () => {
    const bytes = Buffer.from([...sgr("0;1;31;44;5"), 0xa2, ...sgr("25;32;47"), 0xcc,
        ...sgr("5;25;5;;5;25;5"), 65, ...sgr(""), 66]);
    const state = importAnsi(bytes, p, r);
    assert.deepEqual(state.cells.slice(0, 4).map(({fg,bg,blink}) => [fg,bg,blink]), [[9,4,true],[10,7,false],[7,0,true],[7,0,false]]);
    assert.deepEqual(state.cells[0].bytes, [0xa2, 0xcc]);
    assert.deepEqual(Buffer.from(state.source.bytesBase64,"base64"), bytes);
});
test("blink keeps unsupported controls strict while recovering orphan leads", () => {
    for (const [bytes, code] of [
        [[...sgr("5"),...sgr("6"),65], "UNSUPPORTED_SGR"],
        [[0xa4,...sgr("5"),27,91,51], "INCOMPLETE_ESCAPE"],
        [[0xa4,...sgr("25"),32], "MALFORMED_PAIR"]
    ]) {
        const input = Buffer.from(bytes), before = Buffer.from(input);
        assert.throws(() => importAnsi(input,p,r), {code}); assert.deepEqual(input,before);
    }
    const recovered = Buffer.from([0xa4, ...sgr("5"), 13, 10, 65]);
    const recoveredState = importAnsi(recovered, p, r);
    assert.equal(recoveredState.cells[80].blink, true);
    assert.equal(recoveredState.source.diagnostics.length, 1);
    assert.deepEqual(Buffer.from(recoveredState.source.bytesBase64, "base64"), recovered);
    const raw = Buffer.from([...sgr("5"),65,27]);
    const state = importAnsi(raw,p,r);
    assert.equal(state.cells[0].blink,true); assert.equal(state.source.diagnostics.length,1);
    assert.deepEqual(Buffer.from(state.source.bytesBase64,"base64"),raw);
});
