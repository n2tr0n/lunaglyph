const test = require("node:test");
const assert = require("node:assert/strict");
const {captureFreehandCommand} = require("../../app/big5/freehand-command");
const begin = () => ({type: "beginFreehand", strokeId: 1, documentEpoch: 0, profileHash: "a".repeat(64), bytes: [65], fg: 6, bg: 3, origin: {x: 3, y: 0}});
test("freehand ingress captures brush, token and points without retaining caller-owned data", () => {
    const command = begin(), captured = captureFreehandCommand(command);
    command.bytes[0] = 66; command.origin.x = 5;
    assert.deepEqual(captured.bytes, [65]); assert.deepEqual(captured.origin, {x: 3, y: 0});
    assert.equal(Object.isFrozen(captured.origin), true);
    const targets = [{x: -1, y: 0}];
    const extension = captureFreehandCommand({type: "extendFreehand", strokeId: 1, documentEpoch: 0, profileHash: "a".repeat(64), targets});
    targets[0].x = 3; assert.deepEqual(extension.targets, [{x: -1, y: 0}]);
});
test("freehand ingress refuses accessors, extra fields, sparse/named arrays, forged identities and oversized transport", () => {
    const getter = begin(); Object.defineProperty(getter, "origin", {enumerable: true, get() { throw Error("getter ran"); }});
    const named = [65]; named.extra = true;
    const token = {type: "extendFreehand", strokeId: 1, documentEpoch: 0, profileHash: "a".repeat(64)};
    for (const command of [getter, {...begin(), extra: true}, {...begin(), strokeId: 0}, {...begin(), profileHash: "x"},
        {...begin(), bytes: named}, {...begin(), fg: 16}, {...begin(), bg: 8}, {...begin(), origin: {x: -1, y: 0}},
        {...token, targets: new Array(1)}, {...token, targets: []},
        {...token, targets: Array.from({length: 129}, () => ({x: 0, y: 0}))}, {...token, targets: [{x: 0, y: 0, extra: true}]}])
        assert.throws(() => captureFreehandCommand(command), error => error.code === "INVALID_COMMAND");
});
