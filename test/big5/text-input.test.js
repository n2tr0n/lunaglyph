"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createProfile} = require("../../app/big5/profile");
const {prepareTextInput} = require("../../app/big5/text-input");
const {profileData} = require("./helpers");

test("exact encode chooses printable ASCII and bytewise-smallest exact pair", () => {
    const data = profileData(), reversed = profileData();
    reversed.pairs = Object.fromEntries(Object.entries(reversed.pairs).reverse());
    const p = createProfile(data), q = createProfile(reversed);
    assert.deepEqual(p.encodeExact("十"), [0xa2, 0xcc]);
    assert.deepEqual(p.encodeExact("A"), [65]);
    assert.deepEqual(q.encodeExact("十"), [0xa2, 0xcc]);
    assert.equal(p.fingerprint, q.fingerprint);
    assert.deepEqual(p.lookup([0xa4, 0x51]).bytes, [0xa4, 0x51]);
    assert(Object.isFrozen(p.encodeExact("十")));
});

test("adapter emits exact or annotated substitution tokens for each Unicode scalar", () => {
    const p = createProfile(profileData());
    assert.deepEqual(prepareTextInput("A😀十", p).tokens,
        [{bytes: [65]}, {bytes: [63], original: "😀", index: 1}, {bytes: [0xa2, 0xcc]}]);
    assert.deepEqual(prepareTextInput("", p), {ok: true, originalText: "", tokens: []});
    assert.deepEqual(prepareTextInput(" ?", p).tokens, [{bytes: [32]}, {bytes: [63]}]);
    assert.deepEqual(prepareTextInput("一", p).tokens, [{bytes: [0xa4, 0x40]}]);
    for (const value of ["\u0301", "\ufe0f", "e\u0301", "é", "\ud800", "\udc00"]) {
        const result = prepareTextInput(value, p);
        assert.equal(result.ok, true);
        assert.equal(result.tokens.length, Array.from(value).length);
        assert(result.tokens.every(token => Object.isFrozen(token) && Object.isFrozen(token.bytes)));
    }
    assert.throws(() => prepareTextInput(42, p), {code: "INVALID_TEXT_INPUT"});
});

test("retired private-use pairs stay in the mapping but are not authored by Unicode input", () => {
    const p = createProfile(require("../../app/big5/data/ruby-uao-v1.json"));
    const {decodeClipboard} = require("../../app/big5/clipboard-codec");
    const retired = "\ue4e3";
    assert.deepEqual(p.encodeExact(retired), [0x90, 0xfa]);
    assert.deepEqual(prepareTextInput(retired, p).tokens, [{bytes: [63], original: retired, index: 0}]);
    const paste = decodeClipboard({text: retired, html: ""}, p, {fg: 7, bg: 0});
    assert.deepEqual(paste.block.cells[0].bytes, [63]);
    assert.equal(paste.diagnostics[0].code, "UNSUPPORTED_TEXT_SCALAR");
});
test("adapter rejects every control before conversion and reports scalar positions in order", () => {
    const p = createProfile(profileData());
    for (const control of ["\0", "\x1f", "\x7f", "\x85", "\x9f", "\r\n", "\t"]) {
        assert.equal(prepareTextInput("A" + control + "B", p).ok, false);
    }
    assert.deepEqual(prepareTextInput("A\t\0\u0085B", p), {
        ok: false, originalText: "A\t\0\u0085B",
        diagnostics: [
            {code: "CONTROL_INPUT_REJECTED", tokenIndex: 1, original: "\t"},
            {code: "CONTROL_INPUT_REJECTED", tokenIndex: 2, original: "\0"},
            {code: "CONTROL_INPUT_REJECTED", tokenIndex: 3, original: "\u0085"}
        ]
    });
});
