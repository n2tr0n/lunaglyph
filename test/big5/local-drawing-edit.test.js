const assert = require("node:assert/strict");
const {test} = require("node:test");
const {createSession} = require("../../app/big5/session");
const {profile, rendering} = require("./helpers");

test("block runs repair a cursor on a new continuation cell and undo restores it", async () => {
    const session = createSession({profile: profile(), rendering: rendering(),
        renderer: {glyphStatus: () => ({available: true}), async render() { return {}; }}});
    await session.dispatch({type: "moveCursor", action: {type: "point", x: 1, y: 0}});
    const command = {type: "blockRuns", runs: [{x: 0, y: 0, count: 1, block: "full", attrs: {fg: 9, bg: 0}}]};
    assert.equal((await session.dispatch({...command, preview: true})).cells, 2);
    assert.equal(session.snapshot().cursor.x, 1);
    const result = await session.dispatch(command);
    assert.equal(result.changed, true, JSON.stringify(result));
    assert.equal(session.snapshot().cursor.x, 0);
    await session.dispatch({type: "undo"});
    assert.equal(session.snapshot().cursor.x, 1);
});
