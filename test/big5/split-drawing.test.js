const test = require("node:test");
const {encodeAnsi} = require("../../app/big5/ansi-write");
const assert = require("node:assert/strict");
const {profile, rendering} = require("./helpers");
const {createBlank} = require("../../app/big5/model");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {planFreehandBatch} = require("../../app/big5/stroke-edit");
const {createSession} = require("../../app/big5/session");
const attrs = () => [{fg: 12, bg: 1}, {fg: 3, bg: 6}];
const context = s => { const {state, cursor, selection, rectangle} = s.snapshot(); return {state, cursor, selection, rectangle}; };
function setup() {
    const p = profile(), options = {};
    const s = createSession({profile: p, rendering: rendering(), ansiDefaults: {profile: p, rendering: rendering()}, io: {async openAnsi(file) { return {bytes: encodeAnsi(options.openState, {profile: p, rendering: rendering()}), canonicalPath: file}; }},
        renderer: {glyphStatus() { return {available: true}; }, async render() {
            if (options.gate) { options.started(); await options.gate; }
            if (options.fail) throw Error("injected render failure");
            return {canvases: []};
        }}});
    const token = id => ({strokeId: id, documentEpoch: s.snapshot().documentEpoch, profileHash: p.fingerprint});
    const stamp = (bytes = [162, 204], x = 10, a = attrs()) => ({type: "stampEncoded", bytes, attrs: a, x, y: 0, documentEpoch: s.snapshot().documentEpoch, profileHash: p.fingerprint});
    const begin = (id = 1, bytes = [162, 204], a = attrs()) => ({type: "beginFreehand", ...token(id), bytes, attrs: a, origin: {x: 3, y: 0}});
    return {s, p, options, token, stamp, begin};
}

// Catches per-half flattening and accidental changes to collateral owner cleanup.
test("split Freehand overwrites two owners without recolouring collateral halves", () => {
    const p = profile(), state = structuredClone(createBlank({columns: 8, rows: 1, profile: p, rendering: rendering()}));
    for (const i of [2, 4]) {
        state.cells[i] = {owner: i, bytes: [164, 64], fg: 9, bg: 4, blink: false};
        state.cells[i + 1] = {owner: i, bytes: null, fg: 14, bg: 2, blink: false};
    }
    const before = createEditorSnapshot(state, {x: 4, y: 0}, p);
    const result = planFreehandBatch(before, {brush: {bytes: [162, 204], attrs: attrs()}, targets: [{x: -1, y: 0}, {x: 3, y: 0}, {x: 7, y: 0}]}, p);
    const want = structuredClone(before);
    want.state.cells.splice(2, 4, {owner: 2, bytes: [32], fg: 9, bg: 4, blink: false}, {owner: 3, bytes: [162, 204], fg: 12, bg: 1, blink: false},
        {owner: 3, bytes: null, fg: 3, bg: 6, blink: false}, {owner: 5, bytes: [32], fg: 14, bg: 2, blink: false});
    want.cursor.x = want.selection.x = 3; want.selection.half = 0;
    assert.deepEqual(result.snapshot, want); assert.deepEqual(result.skipped, [{x: -1, y: 0}, {x: 7, y: 0}]);
    assert.equal(planFreehandBatch(result.snapshot, {brush: {bytes: [162, 204], attrs: attrs()}, targets: [{x: 3, y: 0}]}, p).transaction, null);
    const alias = planFreehandBatch(result.snapshot, {brush: {bytes: [164, 81], attrs: attrs()}, targets: [{x: 3, y: 0}]}, p);
    assert.deepEqual(alias.snapshot.state.cells[3].bytes, [164, 81]); assert.notEqual(alias.transaction, null);
});

test("split Stamp retains exact aliases and complete-context Undo/Redo, refuses occupied and edge targets", async () => {
    const {s, stamp} = setup();
    await s.dispatch({type: "moveCursor", action: {type: "point", x: 30, y: 2}});
    const before = context(s); assert.equal((await s.dispatch(stamp())).ok, true);
    const want = structuredClone(before);
    want.state.cells[10] = {owner: 10, bytes: [162, 204], fg: 12, bg: 1, blink: false};
    want.state.cells[11] = {owner: 10, bytes: null, fg: 3, bg: 6, blink: false};
    assert.deepEqual(context(s), want);
    assert.equal((await s.dispatch(stamp([65], 11, [{fg: 12, bg: 1}]))).error?.code, "OCCUPIED_CELL");
    assert.equal((await s.dispatch(stamp(undefined, 79))).error?.code, "OUT_OF_BOUNDS");
    assert.deepEqual(context(s), want);
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before); assert.equal(s.snapshot().canRedo, true);
    assert.equal((await s.dispatch(stamp([32], 10, [{fg: 7, bg: 0}]))).changed, false); assert.equal(s.snapshot().canRedo, true);
    await s.dispatch({type: "redo"}); assert.deepEqual(context(s), want);
});

test("split Freehand holds captured halves across batches and one full-context Undo/Redo", async () => {
    const {s, token, begin} = setup(), before = context(s);
    assert.equal((await s.dispatch(begin())).ok, true);
    assert.equal((await s.dispatch({type: "extendFreehand", ...token(1), targets: [{x: 5, y: 0}, {x: 79, y: 0}]})).ok, true);
    await s.dispatch({type: "endFreehand", ...token(1)});
    const want = structuredClone(before);
    for (const x of [3, 5]) {
        want.state.cells[x] = {owner: x, bytes: [162, 204], fg: 12, bg: 1, blink: false};
        want.state.cells[x + 1] = {owner: x, bytes: null, fg: 3, bg: 6, blink: false};
    }
    assert.deepEqual(context(s), want);
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before); assert.equal(s.snapshot().canUndo, false);
    await s.dispatch({type: "redo"}); assert.deepEqual(context(s), want);
    await s.dispatch(begin(2)); await s.dispatch({type: "endFreehand", ...token(2)});
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before, "no-op stroke adds no history");
});

test("ASCII split commands use their single pair and preserve old uniform brush results", async () => {
    const {s, token, stamp, begin} = setup();
    assert.equal((await s.dispatch(stamp([65], 10, [{fg: 12, bg: 1}]))).ok, true);
    assert.equal((await s.dispatch(begin(1, [66], [{fg: 3, bg: 6}]))).ok, true);
    await s.dispatch({type: "endFreehand", ...token(1)});
    assert.deepEqual(s.snapshot().state.cells[10], {owner: 10, bytes: [65], fg: 12, bg: 1, blink: false});
    assert.deepEqual(s.snapshot().state.cells[3], {owner: 3, bytes: [66], fg: 3, bg: 6, blink: false});
    const p = profile(), before = createEditorSnapshot(createBlank({columns: 8, rows: 1, profile: p, rendering: rendering()}), {}, p);
    const targets = [{x: 0, y: 0}];
    assert.deepEqual(planFreehandBatch(before, {brush: {bytes: [164, 64], attrs: [{fg: 9, bg: 4}, {fg: 9, bg: 4}]}, targets}, p),
        planFreehandBatch(before, {brush: {bytes: [164, 64], fg: 9, bg: 4}, targets}, p));
});

test("queued split colours freeze at receipt and no unrendered Stamp commits", async t => {
    const {s, options, stamp} = setup();
    let release; options.gate = new Promise(r => { release = r; }); t.after(() => release());
    const reached = new Promise(r => { options.started = r; });
    const blocking = s.dispatch({type: "place", x: 1, y: 0, bytes: [65]}); await reached;
    const cmd = stamp(), queued = s.dispatch(cmd); cmd.attrs[0].fg = 1; cmd.attrs[1].bg = 0; cmd.bytes[0] = 164;
    options.gate = null; release(); await blocking;
    assert.equal((await queued).ok, true);
    assert.deepEqual(s.snapshot().state.cells.slice(10, 12), [{owner: 10, bytes: [162, 204], fg: 12, bg: 1, blink: false}, {owner: 10, bytes: null, fg: 3, bg: 6, blink: false}]);
    options.fail = true; const before = s.snapshot();
    assert.equal((await s.dispatch(stamp(undefined, 20))).ok, false); assert.deepEqual(s.snapshot(), before);
});

test("split Freehand render failure keeps only the rendered prefix, frozen through queued mutation", async t => {
    const {s, options, token, begin} = setup(), before = context(s);
    let release; options.gate = new Promise(r => { release = r; }); t.after(() => release());
    const reached = new Promise(r => { options.started = r; });
    const cmd = begin(), pending = s.dispatch(cmd);
    assert.equal(await Promise.race([reached.then(() => true), pending.then(result => { assert.equal(result.ok, true); return false; })]), true);
    cmd.attrs[0].fg = 1; cmd.attrs[1].bg = 0;
    assert.deepEqual(context(s), before);
    options.gate = null; release(); assert.equal((await pending).ok, true);
    options.fail = true;
    assert.equal((await s.dispatch({type: "extendFreehand", ...token(1), targets: [{x: 5, y: 0}]})).ok, false);
    assert.deepEqual(s.snapshot().state.cells.slice(3, 5), [{owner: 3, bytes: [162, 204], fg: 12, bg: 1, blink: false}, {owner: 3, bytes: null, fg: 3, bg: 6, blink: false}]);
    assert.deepEqual(s.snapshot().state.cells[5], before.state.cells[5]);
    options.fail = false; await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before); assert.equal(s.snapshot().canUndo, false);
});

test("split commands captured for an old activation cannot mutate the reopened document", async () => {
    const {s, options, stamp, begin} = setup();
    const oldStamp = stamp(), oldBegin = begin(); options.openState = s.snapshot().state;
    await s.dispatch({type: "open", path: "/injected.ans", kind: "ansi"});
    const before = context(s);
    for (const cmd of [oldStamp, oldBegin]) assert.equal((await s.dispatch(cmd)).error?.code, "STALE_INPUT");
    assert.deepEqual(context(s), before);
});
