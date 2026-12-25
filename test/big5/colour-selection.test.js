const test = require("node:test");
const assert = require("node:assert/strict");
const {captureColourSelection, characterAttrs, colorizeAttrs, cleanupAttrs, previewColours} = require("../../app/big5/colour-selection");

test("raw bright palette intent resolves differently for creation, Colorize, cleanup and preview", () => {
    const selection = captureColourSelection({fg: 14, bg: 12});
    assert.deepEqual(characterAttrs(selection), {fg: 14, bg: 4, blink: true});
    assert.deepEqual(cleanupAttrs(selection), {fg: 14, bg: 4, blink: false});
    assert.deepEqual(colorizeAttrs(selection, false), {fg: 14, bg: 4, blink: true});
    assert.deepEqual(colorizeAttrs(selection, true), {fg: 14, bg: 4, blink: true});
    assert.deepEqual(previewColours({fg: 14, bg: 4, blink: true}), {fg: 14, bg: 4});
    assert.deepEqual(Object.keys(previewColours({fg: 14, bg: 4, blink: true})), ["fg", "bg"]);
    assert.deepEqual(characterAttrs(captureColourSelection({fg: 2, bg: 4})), {fg: 2, bg: 4, blink: false});
    assert.deepEqual(colorizeAttrs(captureColourSelection({fg: 2, bg: 4}), true), {fg: 2, bg: 4, blink: true});
    for (const result of [selection, characterAttrs(selection), cleanupAttrs(selection), colorizeAttrs(selection, false), previewColours({fg: 14, bg: 4, blink: true})]) {
        assert.equal(Object.isFrozen(result), true);
    }
});

test("all sixteen raw BG choices retain their explicit dark-base and Blink outcomes", () => {
    const expectedBlink = [false, false, false, false, false, false, false, false, true, true, true, true, true, true, true, true];
    const expectedBg = [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7];
    for (let bg = 0; bg < 16; bg++) {
        const selection = captureColourSelection({fg: 9, bg});
        assert.deepEqual(characterAttrs(selection), {fg: 9, bg: expectedBg[bg], blink: expectedBlink[bg]});
        assert.deepEqual(cleanupAttrs(selection), {fg: 9, bg: expectedBg[bg], blink: false});
        assert.deepEqual(colorizeAttrs(selection, false), {fg: 9, bg: expectedBg[bg], blink: expectedBlink[bg]});
        assert.deepEqual(colorizeAttrs(selection, true), {fg: 9, bg: expectedBg[bg], blink: true});
    }
});

test("capture detaches exact own data fields and rejects malformed values without evaluating traps", () => {
    const source = {fg: 14, bg: 12};
    const captured = captureColourSelection(source);
    source.fg = 1; source.bg = 0;
    assert.deepEqual(captured, {fg: 14, bg: 12});
    assert.equal(Object.isFrozen(captured), true);

    let touched = 0;
    const getter = {bg: 2}; Object.defineProperty(getter, "fg", {enumerable: true, get() { touched++; return 1; }});
    const proxy = new Proxy({fg: 1, bg: 2}, {ownKeys() { touched++; return ["fg", "bg"]; }});
    const symbol = {[Symbol("extra")]: 1, fg: 1, bg: 2};
    const extra = {fg: 1, bg: 2, other: 3};
    for (const value of [getter, proxy, symbol, extra, {fg: -1, bg: 0}, {fg: 16, bg: 0}, {fg: 1.5, bg: 0}, {fg: 1, bg: 16}, null]) {
        assert.throws(() => captureColourSelection(value), {code: "INVALID_COMMAND"});
    }
    assert.equal(touched, 0);
});

test("derived helpers reject invalid prior Blink and malformed canonical preview records", () => {
    const selection = captureColourSelection({fg: 1, bg: 4});
    for (const blink of [0, 1, null, "false"]) assert.throws(() => colorizeAttrs(selection, blink), {code: "INVALID_COMMAND"});
    for (const attrs of [
        {fg: 1, bg: 8, blink: false}, {fg: -1, bg: 0, blink: false}, {fg: 1, bg: 0, blink: 0},
        {fg: 1, bg: 0}, {fg: 1, bg: 0, blink: false, other: true},
        {fg: 1, bg: 0, get blink() { throw new Error("must not run"); }},
        new Proxy({fg: 1, bg: 0, blink: false}, {getOwnPropertyDescriptor() { throw new Error("must not run"); }})
    ]) assert.throws(() => previewColours(attrs), {code: "INVALID_COMMAND"});
});
