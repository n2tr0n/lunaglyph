const test = require("node:test");
const assert = require("node:assert/strict");
const {createSession} = require("../../app/big5/session");
const {profile, rendering} = require("./helpers");
const {encodeAnsi} = require("../../app/big5/ansi-write");
function setup() {
    const p = profile(), options = {}, notifications = [], saved = [], exported = [], defaults = {profile:p,rendering:rendering()};
    const s = createSession({...defaults, ansiDefaults: defaults, notify: n => notifications.push(n),
        io: {async openAnsi(file) { return {bytes: encodeAnsi(options.openState, defaults), canonicalPath: file}; },
            async saveAnsi({state, destination}) { saved.push(state); return {path: destination, canonicalPath: destination}; }},
        renderer: {glyphStatus() { return {available: !options.missing}; }, async render(state) {
            if (options.gate) { options.started(); await options.gate; }
            if (options.fail) throw Error("injected render failure");
            return {state, canvases: []};
        }, async exportPng(state) { exported.push(state); return Buffer.from("PNG"); }}});
    const token = (id = 1) => ({strokeId: id, documentEpoch: s.snapshot().documentEpoch, profileHash: p.fingerprint});
    const begin = (bytes = [65], x = 3, id = 1) => ({type: "beginFreehand", ...token(id), bytes, fg: 6, bg: 3, origin: {x, y: 0}});
    const extend = (targets, id = 1) => ({type: "extendFreehand", ...token(id), targets});
    const end = (id = 1) => ({type: "endFreehand", ...token(id)});
    return {s, p, options, notifications, saved, exported, begin, extend, end};
}
const context = s => { const {state, cursor, selection, rectangle} = s.snapshot(); return {state, cursor, selection, rectangle}; };
test("duplicate session movements settle without queuing behind a gated renderer", async t => {
    const {s, options, begin, extend, end} = setup();
    let release; options.gate = new Promise(r => { release = r; }); t.after(() => release());
    const reached = new Promise(r => { options.started = r; });
    const b = s.dispatch(begin()); await reached;
    const duplicate = s.dispatch(extend(Array.from({length: 128}, () => ({x: 3, y: 0}))));
    let settled = false; duplicate.then(() => { settled = true; });
    await new Promise(r => setImmediate(r));
    assert.equal(settled, true, "Duplicate admission must not retain targets/promises behind renderer");
    assert.equal((await duplicate).changed, false);
    const unique = s.dispatch(extend([{x: 5, y: 0}, {x: 5, y: 0}]));
    options.gate = null; release(); await b; await unique; await s.dispatch(end());
    assert.deepEqual(s.snapshot().state.cells[5].bytes, [65]);
});
test("held overwrite is live and dirty, keeps cursor context, and one Undo/Redo covers the whole stroke", async () => {
    const {s, begin, extend, end} = setup();
    await s.dispatch({type: "place", x: 2, y: 0, bytes: [164, 64], attrs: [{fg: 9, bg: 4, blink: false}, {fg: 14, bg: 2, blink: false}]});
    const before = context(s);
    assert.equal((await s.dispatch(begin())).ok, true);
    assert.equal((await s.dispatch(extend([{x: 5, y: 0}]))).ok, true);
    const want = structuredClone(before);
    want.state.cells[2] = {owner: 2, bytes: [32], fg: 9, bg: 4, blink: false};
    for (const x of [3, 5]) want.state.cells[x] = {owner: x, bytes: [65], fg: 6, bg: 3, blink: false};
    assert.deepEqual(context(s), want);
    assert.equal(s.snapshot().freehand.changed, true); assert.equal(s.snapshot().dirty, true); assert.equal(s.snapshot().canUndo, true);
    assert.equal((await s.dispatch(end())).ok, true); assert.equal(s.snapshot().freehand, null);
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before);
    await s.dispatch({type: "redo"}); assert.deepEqual(context(s), want);
    assert.equal((await s.dispatch(end())).ok, true); assert.deepEqual(context(s), want);
});
test("no-op stroke preserves clean checkpoint and Redo, changed active stroke suppresses Redo", async () => {
    const {s, begin, end} = setup();
    await s.dispatch({type: "place", x: 20, y: 0, bytes: [66]}); await s.dispatch({type: "undo"});
    const before = context(s);
    await s.dispatch({...begin([32]), fg: 7, bg: 0});
    assert.equal(s.snapshot().dirty, false); assert.equal(s.snapshot().canRedo, true);
    await s.dispatch(end()); assert.deepEqual(context(s), before); assert.equal(s.snapshot().canRedo, true);
    await s.dispatch(begin([65], 3, 2)); assert.equal(s.snapshot().canRedo, false);
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before);
    assert.equal(s.snapshot().canRedo, true);
});
test("mutable queued commands freeze at ingress and no unrendered state publishes", async t => {
    const {s, options, begin, extend, end, notifications} = setup();
    let release; options.gate = new Promise(r => { release = r; }); t.after(() => release());
    const reached = new Promise(r => { options.started = r; });
    const cmd = begin(), opening = s.dispatch(cmd); await reached;
    const points = [{x: 5, y: 0}], moving = s.dispatch(extend(points)), ending = s.dispatch(end());
    cmd.bytes[0] = 66; cmd.fg = 1; cmd.origin.x = 40; points[0].x = 60;
    assert.deepEqual(s.snapshot().state.cells[3].bytes, [32]);
    assert.equal(notifications.some(n => n.state.cells[3].bytes[0] === 65), false);
    options.gate = null; release();
    for (const pending of [opening, moving, ending]) assert.equal((await pending).ok, true);
    for (const x of [3, 5]) assert.deepEqual(s.snapshot().state.cells[x], {owner: x, bytes: [65], fg: 6, bg: 3, blink: false});
});
test("a failed live batch retains only the rendered prefix as one undoable stroke", async () => {
    const {s, options, begin, extend, end} = setup(), before = context(s);
    await s.dispatch(begin()); options.fail = true;
    const result = await s.dispatch(extend([{x: 5, y: 0}]));
    assert.equal(result.ok, false); assert.equal(s.snapshot().freehand, null);
    assert.deepEqual(s.snapshot().state.cells[3].bytes, [65]); assert.deepEqual(s.snapshot().state.cells[5].bytes, [32]);
    assert.equal(s.snapshot().inputFeedback.at(-1).diagnostics[0].code, "FREEHAND_FAILED");
    assert.equal((await s.dispatch(extend([{x: 7, y: 0}]))).ok, false);
    options.fail = false; await s.dispatch(end()); await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before);
});
test("admitted pending points finalize before save/export and cancelled replacement", async t => {
    const {s, options, begin, extend, saved, exported} = setup();
    let release; options.gate = new Promise(r => { release = r; }); t.after(() => release());
    const reached = new Promise(r => { options.started = r; });
    const b = s.dispatch(begin()); await reached;
    const e = s.dispatch(extend([{x: 5, y: 0}])), save = s.dispatch({type: "save", destination: "/work.ans"});
    assert.equal((await s.dispatch(extend([{x: 7, y: 0}]))).ok, false);
    options.gate = null; release();
    for (const pending of [b, e, save]) assert.equal((await pending).ok, true);
    assert.deepEqual(saved[0], s.snapshot().state); assert.equal(s.snapshot().dirty, false);
    await s.dispatch(begin([66], 7, 2)); await s.dispatch({type: "exportPng"});
    assert.deepEqual(exported[0], s.snapshot().state); assert.equal(s.snapshot().freehand, null);
    options.openState = saved[0];
    await s.dispatch(begin([67], 9, 3));
    const before = context(s), opening = await s.dispatch({type: "open", path: "/work.ans", kind: "ansi", confirm: () => "cancel"});
    assert.equal(opening.canceled, true); assert.deepEqual(context(s), before); assert.equal(s.snapshot().freehand, null);
});
test("direct preparation drains active edits, direct activation refuses active strokes, close keeps interrupted work", async () => {
    const {s, options, begin} = setup(); options.openState = s.snapshot().state;
    const candidate = await s.prepareOpen("/work.ans", "ansi");
    await s.dispatch(begin());
    await assert.rejects(s.activate(candidate), {code: "INVALID_LIFECYCLE"});
    const next = await s.prepareOpen("/work.ans", "ansi");
    assert.equal(s.snapshot().freehand, null); assert.notEqual(next, candidate);
    await s.dispatch(begin([66], 5, 2));
    const closing = await s.dispatch({type: "close", confirm: () => "cancel"});
    assert.equal(closing.canceled, true); assert.equal(s.snapshot().freehand, null); assert.deepEqual(s.snapshot().state.cells[5].bytes, [66]);
});
test("phase, epoch, resources and rectangle guards belong to receipt; duplicate begins cannot steal a stroke", async () => {
    const {s, begin, extend, end} = setup();
    await s.dispatch({type: "selectAll"});
    const deselect = s.dispatch({type: "deselect"}), bad = s.dispatch(begin()); await deselect;
    assert.equal((await bad).error.code, "RECTANGLE_ACTIVE");
    await s.dispatch(begin([162, 98]));
    assert.equal((await s.dispatch(begin([65], 10, 2))).ok, false);
    const before = context(s);
    for (const cmd of [extend([{x: 4, y: 0}]), {...extend([{x: 5, y: 0}]), documentEpoch: 99},
        {...extend([{x: 5, y: 0}]), profileHash: "0".repeat(64)}, extend([{x: 5, y: 0}], 3)]) {
        assert.equal((await s.dispatch(cmd)).ok, false); assert.deepEqual(context(s), before);
    }
    await s.dispatch(end());
});
test("ASCII admission cannot create nonphysical left-edge anchors beyond the document bound", async () => {
    const {s, begin, extend} = setup();
    await s.dispatch(begin());
    assert.equal((await s.dispatch(extend([{x: -1, y: 0}]))).error?.code, "INVALID_COMMAND");
});
