const assert = require("node:assert/strict");
const test = require("node:test");
const {createToolState} = require("../../app/big5/tool-state");
const nonDrawTools = ["fill", "eyedropper", "line-character", "line-colorize",
    "rectangle-character", "rectangle-colorize", "ellipse-character", "ellipse-colorize"];
test("Draw Colorize never replaces the remembered character mode", () => {
    const state = createToolState(); state.selectTool('stamp'); state.selectTool('draw-colorize');
    assert.deepEqual(state.snapshot(), {tool:'draw-colorize', drawMode:'stamp'});
    assert.deepEqual(state.selectDraw(), {tool:'stamp', drawMode:'stamp'});
});
test("standalone Colorize is rejected without mutating remembered Draw state", () => {
    const state = createToolState(); state.selectTool('stamp'); state.selectTool('draw-colorize');
    const before = state.snapshot();
    assert.throws(() => state.selectTool('colorize'), TypeError);
    assert.deepEqual(state.snapshot(), before);
});

test("starts with select and freehand draw mode", () => {
    const state = createToolState();
    assert.deepEqual(state.snapshot(), {tool: "select", drawMode: "freehand"});
});
test("selectDraw activates the remembered draw mode", () => {
    const state = createToolState();
    state.selectTool("stamp"); state.selectTool("select");
    assert.deepEqual(state.selectDraw(), {tool: "stamp", drawMode: "stamp"});
});
test("every non-draw tool selects without changing remembered draw mode", () => {
    for (const tool of nonDrawTools) {
        const state = createToolState(); state.selectTool("stamp");
        assert.deepEqual(state.selectTool(tool), {tool, drawMode: "stamp"});
        assert.deepEqual(state.selectDraw(), {tool: "stamp", drawMode: "stamp"});
    }
});
test("freehand and stamp selections update the remembered draw mode", () => {
    const state = createToolState(); state.selectTool("stamp");
    assert.deepEqual(state.selectTool("freehand"), {tool: "freehand", drawMode: "freehand"});
    assert.deepEqual(state.selectDraw(), {tool: "freehand", drawMode: "freehand"});
    assert.deepEqual(state.selectTool("stamp"), {tool: "stamp", drawMode: "stamp"});
});
test("reset restores select with freehand remembered", () => {
    const state = createToolState(); state.selectTool("stamp");
    assert.deepEqual(state.reset(), {tool: "select", drawMode: "freehand"});
    assert.deepEqual(state.selectDraw(), {tool: "freehand", drawMode: "freehand"});
});
test("snapshots are frozen detached values", () => {
    const state = createToolState(), before = state.snapshot();
    assert.equal(Object.isFrozen(before), true);
    before.tool = "stamp"; assert.equal(before.tool, "select");
    state.selectTool("stamp");
    assert.deepEqual(before, {tool: "select", drawMode: "freehand"});
    assert.deepEqual(state.snapshot(), {tool: "stamp", drawMode: "stamp"});
});
test("invalid primitive and object values throw without mutating state", () => {
    const state = createToolState();
    for (const value of ["bogus", "", 1, null, undefined, {}, ["select"]]) {
        assert.throws(() => state.selectTool(value), TypeError);
        assert.deepEqual(state.snapshot(), {tool: "select", drawMode: "freehand"});
    }
});
