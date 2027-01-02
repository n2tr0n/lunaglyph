const test = require("node:test");
const assert = require("node:assert/strict");
const {createSession} = require("../../app/big5/session");
const {profile, rendering} = require("./helpers");

function setup(isAvailable = () => true) {
    const p = profile();
    const s = createSession({profile: p, rendering: rendering(), renderer: {
        async render() { return {}; },
        glyphStatus: bytes => ({available: isAvailable(bytes)})
    }});
    const type = bytes => s.dispatch({type: "typeEncoded", bytes, profileHash: p.fingerprint, documentEpoch: 0});
    const apply = (target, attrs) => s.dispatch({type: "applySplitColours", revision: target.revision, attrs});
    return {s, type, apply};
}

test("Studio edits the just-placed glyph without moving the cursor or changing typing colours", async () => {
    const {s, type, apply} = setup();
    await s.dispatch({type: "setTypingColors", fg: 6, bg: 9});
    await type([164, 64]);
    const before = s.snapshot();
    assert.equal(before.cursor.x, 2);
    await s.dispatch({type: "moveCursor", action: {type: "up"}});
    const target = s.splitColourTarget();
    assert.equal(target.x, 0);
    assert.equal((await apply(target, [{fg: 1, bg: 6}, {fg: 7, bg: 2}])).changed, true);
    const after = s.snapshot();
    assert.deepEqual(after.state.cells.slice(0, 2).map(c => [c.bytes, c.fg, c.bg, c.blink]),
        [[[164, 64], 1, 6, true], [null, 7, 2, true]]);
    assert.equal(after.state.cells[2], before.state.cells[2]);
    assert.deepEqual(after.cursor, before.cursor);
    assert.deepEqual(after.typingColors, {fg: 6, bg: 9});
    assert.equal(s.splitColourTarget().x, 0);
    await s.dispatch({type: "undo"});
    assert.equal(s.snapshot().state, before.state);
    assert.equal(s.splitColourTarget().x, 0);
});

test("Studio resolves a clicked continuation and rejects a stale preview", async () => {
    const {s, type, apply} = setup();
    await type([164, 64]);
    await type([164, 81]);
    const last = s.splitColourTarget();
    assert.equal(last.x, 2);
    await s.dispatch({type: "select", x: 1, y: 0});
    assert.equal(s.splitColourTarget().x, 0);
    assert.equal((await apply(last, [{fg: 4, bg: 0}, {fg: 5, bg: 0}])).error?.code, "STALE_INPUT");
    const current = s.splitColourTarget();
    assert.equal((await apply(current, [{fg: 6, bg: 8}, {fg: 5, bg: 0}])).ok, false);
    const unchanged = s.snapshot().state;
    assert.equal((await apply(current, [{fg: 7, bg: 0}, {fg: 7, bg: 0}])).changed, false);
    assert.equal(s.snapshot().state, unchanged);
});

test("Studio uses the most recently selected glyph when the cursor is on a space", async () => {
    const {s, apply} = setup();
    await s.dispatch({type: "place", x: 2, y: 0, bytes: [164, 64]});
    await s.dispatch({type: "place", x: 6, y: 0, bytes: [164, 81]});
    await s.dispatch({type: "select", x: 7, y: 0});
    await s.dispatch({type: "select", x: 10, y: 0});
    const target = s.splitColourTarget();
    assert.equal(target?.x, 6);
    assert.equal(target?.fallback, "last selected");
    assert.equal((await apply(target, [{fg: 1, bg: 0}, {fg: 2, bg: 0}])).changed, true);
    assert.equal(s.snapshot().cursor.x, 10);
    assert.equal(s.snapshot().state.cells[2].fg, 7);
});

test("Studio scans from top left when no recent glyph is available, and never remembers another document", async () => {
    const {s} = setup();
    assert.equal(s.splitColourTarget(), null);
    await s.dispatch({type: "place", x: 1, y: 1, bytes: [65]});
    await s.dispatch({type: "place", x: 6, y: 0, bytes: [164, 81]});
    assert.equal(s.splitColourTarget()?.x, 6);
    assert.equal(s.splitColourTarget()?.y, 0);
    assert.equal(s.splitColourTarget()?.fallback, "first character");
    await s.dispatch({type: "select", x: 6, y: 0});
    await s.dispatch({type: "deleteText"});
    assert.equal(s.splitColourTarget()?.y, 1);
    await s.dispatch({type: "new", confirm: () => "discard"});
    assert.equal(s.splitColourTarget(), null);
});

test("Studio can recolour one fallback glyph without changing a settled block selection", async () => {
    const {s, apply} = setup();
    await s.dispatch({type: "place", x: 2, y: 0, bytes: [164, 64]});
    await s.dispatch({type: "selectRectangle", anchor: {x: 4, y: 0}, focus: {x: 5, y: 1}});
    const {rectangle} = s.snapshot();
    const target = s.splitColourTarget();
    assert.equal(target?.x, 2);
    assert.equal((await apply(target, [{fg: 1, bg: 0}, {fg: 2, bg: 0}])).changed, true);
    assert.deepEqual(s.snapshot().rectangle, rectangle);
});

test("Studio skips characters the active font cannot preview", async () => {
    const {s} = setup(bytes => bytes[0] !== 65);
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [65]});
    assert.equal(s.splitColourTarget(), null);
    await s.dispatch({type: "place", x: 3, y: 0, bytes: [66]});
    assert.deepEqual(s.splitColourTarget()?.bytes, [66]);
});
