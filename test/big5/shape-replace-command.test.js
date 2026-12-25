const test = require("node:test"), assert = require("node:assert/strict");
const {captureCandidateCommand} = require("../../app/big5/line-command");
function begin(family, from = 0, to = 15) {
    return {type: `begin${family}`, lineId: 1, documentEpoch: 0, profileHash: "a".repeat(64),
        mode: "replace", origin: {x: 3, y: 1}, from, to, ...(family === "Line" ? {} : {fill: "outline"})};
}
for (const family of ["Line", "Rectangle", "Ellipse"]) {
    test(`${family} Replace captures exact colours and immutable own data`, () => {
        for (const [from, to] of [[0, 15], [15, 0], [4, 12]]) {
            const input = begin(family, from, to), captured = captureCandidateCommand(input);
            assert.deepEqual(captured, input);
            input.origin.x = 9; input.from = 7;
            assert.equal(captured.origin.x, 3); assert.equal(captured.from, from);
            assert.ok(Object.isFrozen(captured.origin));
        }
        if (family !== "Line") assert.equal(captureCandidateCommand({...begin(family), fill: "filled"}).fill, "filled");
    });
    test(`${family} Replace rejects mixed, malformed, accessor and proxy commands`, () => {
        const b = begin(family), invalid = [
            ...[-1, 16, NaN, 0.5, "1"].flatMap(value => [{...b, from: value}, {...b, to: value}]),
            ...["bytes", "attrs", "right", "paintFg", "paintBg", "blink", "color", "extra"].map(k => ({...b, [k]: true})),
            {...b, origin: {x: 300, y: 0}}, {...b, origin: {x: 3, y: 1, extra: 1}},
            {...b, origin: {x: 3, hy: 1}}, {...b, fill: "wrong"}, Object.create(b),
            new Proxy(b, {get() { throw Error("proxy read"); }}),
            Object.defineProperty({...b}, "from", {enumerable: true, get() { throw Error("getter read"); }}),
            {...b, origin: Object.defineProperty({y: 1}, "x", {enumerable: true, get() { throw Error("nested getter read"); }})}
        ];
        for (const key of ["from", "to"]) { const missing = {...b}; delete missing[key]; invalid.push(missing); }
        for (const value of invalid) assert.throws(() => captureCandidateCommand(value), {code: "INVALID_COMMAND"});
    });
}
