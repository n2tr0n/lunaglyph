const test = require("node:test"), assert = require("node:assert/strict");
const {captureColorizeCommand} = require("../../app/big5/colorize-command");
const {captureStrokeCommand, strokeCommands, captureFreehandCommand} = require("../../app/big5/freehand-command");
const identity = {strokeId: 1, documentEpoch: 0, profileHash: "a".repeat(64)};
const begin = () => ({type: "beginColorize", ...identity, origin: {x: 3, y: 2}, paintFg: true, paintBg: false, fg: 6, bg: 3});
test("captures optional split Right pair without accepting unsafe optional fields", () => {
    const command = {...begin(), right: {fg: 12, bg: 5}}, captured = captureColorizeCommand(command);
    command.right.fg = 1;
    assert.deepEqual(captured.right, {fg: 12, bg: 5});
    const accessor = begin(); Object.defineProperty(accessor, 'right', {enumerable: true, get() { throw Error('getter ran'); }});
    for (const bad of [accessor, {...begin(), right: undefined}, {...begin(), right: {fg: 16, bg: 0}}, {...begin(), right: {fg: 1, bg: 16}}, {...begin(), right: {fg: 1, bg: 0, extra: 0}}])
        assert.throws(() => captureColorizeCommand(bad), e => e.code === 'INVALID_COMMAND');
});
test("Colorize capture freezes physical coordinates and both enabled and disabled settings", () => {
    const value = begin(), captured = captureColorizeCommand(value);
    value.origin.x = 40; value.paintFg = false; value.bg = 7;
    assert.deepEqual(captured, begin()); assert.equal(Object.isFrozen(captured.origin), true);
    const targets = [{x: 79, y: 299}], extension = captureColorizeCommand({type: "extendColorize", ...identity, targets});
    targets[0].x = 0; assert.deepEqual(extension.targets, [{x: 79, y: 299}]);
    assert.equal(Object.isFrozen(extension.targets[0]), true);
});
test("Colorize strict ingress refuses accessor, named, sparse, extra and invalid disabled channels", () => {
    const named = [{x: 0, y: 0}]; named.extra = true;
    const getter = {y: 0}; Object.defineProperty(getter, "x", {enumerable: true, get() { throw Error("getter ran"); }});
    const typeGetter = {...begin()}; Object.defineProperty(typeGetter, "type", {enumerable: true, get() { throw Error("getter ran"); }});
    for (const command of [typeGetter, {...begin(), extra: true}, {...begin(), paintFg: 1}, {...begin(), paintFg: false, fg: 16},
        {...begin(), bg: 16}, {...begin(), strokeId: 0}, {...begin(), documentEpoch: -1}, {...begin(), profileHash: "A".repeat(64)},
        {...begin(), origin: {x: -1, y: 0}}, {...begin(), origin: {x: 300, y: 0}},
        ...[named, new Array(1), [getter], [{x: 0, y: 1000}], [{x: 0, y: 0, extra: true}], [], Array.from({length: 129}, () => ({x: 0, y: 0}))].map(targets => ({type: "extendColorize", ...identity, targets}))]) {
        assert.throws(() => captureColorizeCommand(command), e => e.code === "INVALID_COMMAND");
    }
});
test("stroke union captures both families without broadening Freehand's public capture", () => {
    for (const type of ["beginColorize", "extendColorize", "endColorize", "beginFreehand", "extendFreehand", "endFreehand"]) assert.ok(strokeCommands.includes(type));
    assert.deepEqual(captureStrokeCommand(begin()), begin());
    const old = {type: "beginFreehand", ...identity, origin: {x: 0, y: 0}, bytes: [65], fg: 6, bg: 3};
    assert.deepEqual(captureStrokeCommand(old), captureFreehandCommand(old));
    assert.throws(() => captureFreehandCommand(begin()), e => e.code === "INVALID_COMMAND");
});
