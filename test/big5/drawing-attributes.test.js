const test = require("node:test");
const assert = require("node:assert/strict");
const {captureStampInput} = require("../../app/big5/stamp-input");
const {captureFreehandCommand} = require("../../app/big5/freehand-command");
const attrs = () => [{fg: 12, bg: 1}, {fg: 3, bg: 6}];
const stamp = a => ({type: "stampEncoded", bytes: [162, 204], attrs: a, profileHash: "a".repeat(64), documentEpoch: 0, x: 3, y: 0});
const begin = a => ({type: "beginFreehand", bytes: [162, 204], attrs: a, profileHash: "a".repeat(64), documentEpoch: 0, strokeId: 1, origin: {x: 3, y: 0}});

// Catches uniform flattening, retained caller arrays and wrong colour-count validation.
test("drawing ingress captures independent colour pairs and one-cell brushes immutably", () => {
    for (const [capture, command] of [[captureStampInput, stamp], [captureFreehandCommand, begin]]) {
        const original = attrs(), value = command(original), captured = capture(value);
        original[0].fg = 2; original[1].bg = 0; original.push({fg: 0, bg: 0}); value.bytes[0] = 164;
        assert.deepEqual(captured.attrs, [{fg: 12, bg: 1, blink:false}, {fg: 3, bg: 6, blink:false}]);
        assert.deepEqual(captured.bytes, [162, 204]);
        assert.equal(Object.isFrozen(captured.attrs), true); assert.equal(Object.isFrozen(captured.attrs[0]), true);
        assert.deepEqual(capture({...command([{fg: 15, bg: 7}]), bytes: [65]}).attrs, [{fg: 15, bg: 7, blink:false}]);
    }
});

// Catches getters, ambiguous alternatives, extra/named/sparse fields and proxy traps.
test("drawing ingress rejects malformed nested colours without running accessors or proxy traps", () => {
    let reads = 0;
    const getterPair = {bg: 0}; Object.defineProperty(getterPair, "fg", {enumerable: true, get() { reads++; return 7; }});
    const getterArray = [{fg: 7, bg: 0}, {fg: 7, bg: 0}]; Object.defineProperty(getterArray, "0", {enumerable: true, get() { reads++; return {fg: 7, bg: 0}; }});
    const named = attrs(); named.extra = true;
    const pairProxy = new Proxy({fg: 7, bg: 0}, {getPrototypeOf() { reads++; return Object.prototype; }});
    const arrayProxy = new Proxy(attrs(), {getPrototypeOf() { reads++; return Array.prototype; }});
    const getterCommand = stamp(attrs()); Object.defineProperty(getterCommand, "attrs", {enumerable: true, get() { reads++; return attrs(); }});
    for (const [capture, command] of [[captureStampInput, stamp], [captureFreehandCommand, begin]]) {
        for (const a of [[], [attrs()[0]], [...attrs(), attrs()[0]], new Array(2), named, getterArray,
            [getterPair, attrs()[1]], [pairProxy, attrs()[1]], arrayProxy,
            [{fg: 16, bg: 0}, attrs()[1]], [{fg: 7, bg: 8}, attrs()[1]], [{fg: 7, bg: 0, extra: 1}, attrs()[1]],
            [{fg: 7}, attrs()[1]], [{fg: 7.5, bg: 0}, attrs()[1]]]) {
            assert.throws(() => capture(command(a)), {code: "INVALID_COMMAND"});
        }
        assert.throws(() => capture({...command(attrs()), fg: 7, bg: 0}), {code: "INVALID_COMMAND"});
    }
    assert.throws(() => captureStampInput(getterCommand), {code: "INVALID_COMMAND"});
    assert.equal(reads, 0);
});

test("drawing attribute helper expands uniform choices and rejects invalid widths", () => {
    const {captureDrawingAttrs, uniformDrawingAttrs} = require("../../app/big5/drawing-attributes");
    assert.deepEqual(uniformDrawingAttrs(9, 4, 2), [{fg: 9, bg: 4, blink:false}, {fg: 9, bg: 4, blink:false}]);
    for (const width of [0, 3, 1.5]) assert.throws(() => captureDrawingAttrs(attrs(), width), {code: "INVALID_COMMAND"});
});
