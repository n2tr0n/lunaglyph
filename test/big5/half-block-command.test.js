"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
let api = {};
try { api = require("../../app/big5/half-block-command"); }
catch (e) { if (e.code !== "MODULE_NOT_FOUND" || !e.message.includes("../../app/big5/half-block-command")) throw e; }
const token = {strokeId: 1, documentEpoch: 0, profileHash: "a".repeat(64)};
const begin = () => ({type: "beginHalfBlock", ...token, color: 14, origin: {x: 79, hy: 599}});
test("strict Half Block commands capture immutable data and reject ambiguous colour/glyph fields", () => {
    assert.equal(typeof api.captureHalfBlockCommand, "function", "Half Block command API absent");
    const input = begin(), result = api.captureHalfBlockCommand(input); input.origin.x = 0;
    assert.equal(result.origin.x, 79); assert.equal(Object.isFrozen(result.origin), true);
    for (const key of ["bytes", "fg", "bg", "button", "mask", "allowed"]) assert.throws(() => api.captureHalfBlockCommand({...begin(), [key]: 1}));
    for (const value of [-1, 0, 1.2, "1", NaN]) assert.throws(() => api.captureHalfBlockCommand({...begin(), strokeId: value}));
    for (const color of [-1, 16, NaN, "1"]) assert.throws(() => api.captureHalfBlockCommand({...begin(), color}));
    for (const origin of [{x: -1, hy: 0}, {x: 300, hy: 0}, {x: 0, hy: 1600}, {x: 0, y: 0}]) assert.throws(() => api.captureHalfBlockCommand({...begin(), origin}));
    assert.deepEqual(api.captureHalfBlockCommand({...begin(), origin: {x: 199, hy: 1599}}).origin, {x: 199, hy: 1599});
    for (const type of ["endHalfBlock", "interruptHalfBlock"]) assert.deepEqual(api.captureHalfBlockCommand({type, ...token}), {type, ...token});
});
test("bounded dense batches and preview reject getters and proxies without invoking them", () => {
    assert.equal(typeof api.captureHalfBlockCommand, "function", "Half Block command API absent");
    let traps = 0; const proxy = new Proxy({}, {get() { traps++; }, ownKeys() { traps++; }, getPrototypeOf() { traps++; }});
    const accessor = {...begin()}; Object.defineProperty(accessor, "color", {enumerable: true, get() { traps++; }});
    const extend = targets => ({type: "extendHalfBlock", ...token, targets});
    for (const value of [proxy, accessor, {...begin(), origin: proxy}, extend(proxy)]) assert.throws(() => api.captureHalfBlockCommand(value));
    const named = [{x: 0, hy: 0}]; named.foo = 1;
    for (const value of [[], Array(1), named, Array.from({length: 129}, () => ({x: 0, hy: 0}))]) assert.throws(() => api.captureHalfBlockCommand(extend(value)));
    for (const n of [1, 128]) assert.equal(api.captureHalfBlockCommand(extend(Array.from({length: n}, () => ({x: 0, hy: 0})))).targets.length, n);
    const preview = {x: 79, hy: 599, color: 8, documentEpoch: 0, profileHash: token.profileHash};
    assert.deepEqual(api.captureHalfBlockPreview(preview), preview);
    assert.throws(() => api.captureHalfBlockPreview({...preview, allowed: () => true}));
    assert.throws(() => api.captureHalfBlockPreview(proxy)); assert.equal(traps, 0);
});
