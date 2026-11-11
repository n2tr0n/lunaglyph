const test = require("node:test");
const assert = require("node:assert/strict");
const {createSession} = require("../../app/big5/session");
const {profile, rendering} = require("./helpers");

function setup() {
    const p = profile(), options = {};
    const s = createSession({profile: p, rendering: rendering(), io: {async open() {
        return {state: options.openState, blockedReasons: options.blockedReasons || []};
    }}, renderer: {glyphStatus() { return {available: !options.missing}; }, async render() {
        if (options.fail) throw Error("injected render failure");
        if (options.gate) { options.started(); await options.gate; }
        return {canvases: []};
    }}});
    const stamp = (bytes = [162, 204], x = 10, y = 0) => ({type: "stampEncoded", bytes, x, y, fg: 6, bg: 3,
        profileHash: p.fingerprint, documentEpoch: s.snapshot().documentEpoch});
    return {s, p, options, stamp};
}
const context = s => { const {state, cursor, selection, rectangle} = s.snapshot(); return {state, cursor, selection, rectangle}; };

// Catches cursor-first placement, alias canonicalization and shared/sampled attrs.
test("stamp uses physical coloured spaces, exact aliases and uniform captured colours with complete-context history", async () => {
    const {s, stamp} = setup();
    await s.dispatch({type: "colors", x: 10, y: 0, target: "whole", fg: 2, bg: 5});
    await s.dispatch({type: "moveCursor", action: {type: "point", x: 30, y: 2}});
    const before = context(s);
    assert.equal((await s.dispatch(stamp())).changed, true);
    const want = structuredClone(before);
    want.state.cells[10] = {owner: 10, bytes: [162, 204], fg: 6, bg: 3, blink: false};
    want.state.cells[11] = {owner: 10, bytes: null, fg: 6, bg: 3, blink: false};
    assert.deepEqual(context(s), want);
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before);
    await s.dispatch({type: "redo"}); assert.deepEqual(context(s), want);
});

// Catches snapping off continuations, overwrite/wrap, no-op clearing redo, and commit before rendering.
test("occupied continuation, no fit, no-op, missing glyph and render failure retain exact snapshot and redo", async () => {
    const {s, options, stamp} = setup();
    await s.dispatch({type: "place", x: 4, y: 0, bytes: [164, 64], attrs: [{fg: 9, bg: 4, blink: false}, {fg: 14, bg: 2, blink: false}]});
    await s.dispatch({type: "place", x: 20, y: 0, bytes: [65]}); await s.dispatch({type: "undo"});
    for (const [cmd, code] of [[stamp([65], 5), "OCCUPIED_CELL"], [stamp(undefined, 79), "OUT_OF_BOUNDS"],
        [{...stamp([32]), fg: 7, bg: 0}, null]]) {
        const before = s.snapshot(), result = await s.dispatch(cmd);
        assert.equal(result.changed, false);
        assert.equal(code ? result.error.code : result.ok, code || true);
        assert.deepEqual(s.snapshot(), before); assert.equal(s.snapshot().canRedo, true);
    }
    for (const flag of ["missing", "fail"]) {
        options[flag] = true; const before = s.snapshot();
        assert.equal((await s.dispatch(stamp())).ok, false); assert.deepEqual(s.snapshot(), before);
        options[flag] = false;
    }
    assert.equal((await s.dispatch(stamp([65]))).ok, true);
    assert.deepEqual(s.snapshot().state.cells[10], {owner: 10, bytes: [65], fg: 6, bg: 3, blink: false});
    assert.deepEqual(s.snapshot().state.cells[11], {owner: 11, bytes: [32], fg: 7, bg: 0, blink: false});
});

// Catches late reads of caller data, accessor invocation and forged identities.
test("stamp ingress captures mutable queued bytes, coordinates, colours and identities; rejects malformed payloads", async t => {
    const {s, options, stamp} = setup();
    let release; options.gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const reached = new Promise(resolve => { options.started = resolve; });
    const first = s.dispatch({type: "place", x: 1, y: 0, bytes: [65]}); await reached;
    const cmd = stamp(), next = s.dispatch(cmd);
    cmd.bytes[0] = 164; cmd.bytes[1] = 81; cmd.x = 40; cmd.fg = 1; cmd.bg = 0; cmd.documentEpoch = 99; cmd.profileHash = "0".repeat(64);
    release(); options.gate = null;
    assert.equal((await first).ok, true); assert.equal((await next).ok, true);
    assert.deepEqual(s.snapshot().state.cells[10], {owner: 10, bytes: [162, 204], fg: 6, bg: 3, blink: false});
    const named = [65]; named.extra = true;
    const sparse = new Array(2); sparse[0] = 164;
    const getter = stamp(); Object.defineProperty(getter, "x", {enumerable: true, get() { throw Error("getter ran"); }});
    for (const bad of [getter, {...stamp(), extra: true}, stamp(named), stamp(sparse), stamp([0]), stamp([164, 32]),
        {...stamp(), x: -1}, {...stamp(), y: 23}, {...stamp(), fg: 16}, {...stamp(), bg: 8},
        {...stamp(), documentEpoch: 1}, {...stamp(), profileHash: "0".repeat(64)}]) {
        const before = s.snapshot(), result = await s.dispatch(bad);
        assert.equal(result.ok, false); assert.notEqual(result.error.message, "getter ran"); assert.deepEqual(s.snapshot(), before);
    }
});

// Catches receipt/execution selection guards and lifecycle admission bypass.
test("rectangle, preview, blocked, pending replacement and closed refuse stamp without mutation", async t => {
    const {s, options, stamp} = setup();
    await s.dispatch({type: "selectAll"});
    let before = s.snapshot(); assert.equal((await s.dispatch(stamp())).error.code, "RECTANGLE_ACTIVE"); assert.deepEqual(s.snapshot(), before);
    await s.dispatch({type: "beginCopyBlock"});
    before = s.snapshot(); assert.equal((await s.dispatch(stamp())).error.code, "PREVIEW_ACTIVE"); assert.deepEqual(s.snapshot(), before);
    await s.dispatch({type: "cancelPreview"}); await s.dispatch({type: "deselect"});
    options.openState = s.snapshot().state;
    let release; options.gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const reached = new Promise(resolve => { options.started = resolve; });
    const opening = s.dispatch({type: "open", path: "/injected.mb5", kind: "project"}); await reached;
    before = s.snapshot(); assert.equal((await s.dispatch(stamp())).error.code, "SESSION_BUSY"); assert.deepEqual(s.snapshot(), before);
    release(); options.gate = null; await opening;
    const stale = {...stamp(), documentEpoch: 0}; before = s.snapshot();
    assert.equal((await s.dispatch(stale)).error.code, "STALE_INPUT"); assert.deepEqual(s.snapshot(), before);
    options.blockedReasons = ["PROFILE_MISMATCH"];
    await s.dispatch({type: "open", path: "/injected.mb5", kind: "project"});
    before = s.snapshot(); assert.equal((await s.dispatch(stamp())).error.code, "SESSION_BLOCKED"); assert.deepEqual(s.snapshot(), before);
    await s.dispatch({type: "close"}); before = s.snapshot();
    assert.equal((await s.dispatch(stamp())).error.code, "SESSION_CLOSED"); assert.deepEqual(s.snapshot(), before);
});

test("stamp received while rectangle is active cannot gain authorization from queued deselection", async () => {
    const {s, stamp} = setup();
    await s.dispatch({type: "selectAll"});
    const before = s.snapshot().state;
    const deselecting = s.dispatch({type: "deselect"}), stamping = s.dispatch(stamp());
    await deselecting;
    assert.equal((await stamping).error?.code, "RECTANGLE_ACTIVE");
    assert.deepEqual(s.snapshot().state, before); assert.equal(s.snapshot().canUndo, false);
});
