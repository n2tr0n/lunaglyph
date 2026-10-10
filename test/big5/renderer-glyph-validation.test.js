const test = require("node:test");
const assert = require("node:assert/strict");
const {createRenderer} = require("../../app/big5/renderer");
const {profile, rendering} = require("./helpers");
const renderer = createRenderer({profile: profile(), font: {fontHash: "0".repeat(64), faceIndex: 0, family: "test", hasGlyph: () => true},
    canvasFactory: () => { throw Error("Invalid request reached canvas painting"); }});

test("preview refuses backgrounds artwork cannot represent before attempting to paint", async () => {
    for (const bg of [8, 15]) await assert.rejects(renderer.renderGlyph({bytes: [65], rendering: rendering(), attrs: [{fg: 1, bg}]}), {code: "INVALID_INPUT"});
});

test("preview validates original attribute fields before clone can hide extras or invoke accessors", async () => {
    const hidden = {fg: 1, bg: 0}; Object.defineProperty(hidden, "extra", {value: true});
    let read = false;
    const getter = {bg: 0}; Object.defineProperty(getter, "fg", {enumerable: true, get() { read = true; return 1; }});
    for (const attrs of [[hidden], [getter], new Array(1)]) {
        await assert.rejects(renderer.renderGlyph({bytes: [65], rendering: rendering(), attrs}), {code: "INVALID_INPUT"});
    }
    assert.equal(read, false);
});
