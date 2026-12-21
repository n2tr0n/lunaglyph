const test = require("node:test"), assert = require("node:assert/strict");
const {createSession} = require("../../app/big5/session");
const {profile, rendering} = require("./helpers");
const {encodeAnsi} = require("../../app/big5/ansi-write");
const {createBlank} = require("../../app/big5/model");
function setup() {
    const p = profile(), options = {}, notifications = [], saved = [], exported = [], defaults = {profile:p,rendering:rendering()};
    const s = createSession({...defaults, ansiDefaults: defaults, notify: n => notifications.push(n),
        io: {async openAnsi(file) { return {bytes: encodeAnsi(options.openState, defaults), canonicalPath: file}; },
            async saveAnsi({state, destination}) { saved.push(state); return {path: destination, canonicalPath: destination}; }},
        renderer: {glyphStatus() { throw Error("Colorize must not check a brush glyph"); }, async render(state) {
            if (options.gate) { options.started(); await options.gate; }
            if (options.fail) throw Error("injected render failure");
            return {state, canvases: []};
        }, async exportPng(state) { exported.push(state); return Buffer.from("PNG"); }}});
    const token = (id = 1) => ({strokeId: id, documentEpoch: s.snapshot().documentEpoch, profileHash: p.fingerprint});
    const begin = (overrides = {}, id = 1) => ({type: "beginColorize", ...token(id), paintFg: true, paintBg: false, fg: 6, bg: 3, origin: {x: 3, y: 0}, ...overrides});
    const extend = (targets, id = 1) => ({type: "extendColorize", ...token(id), targets});
    const end = (id = 1) => ({type: "endColorize", ...token(id)});
    return {s, p, options, notifications, saved, exported, begin, extend, end, token};
}
const context = s => { const {state, cursor, selection, rectangle} = s.snapshot(); return {state, cursor, selection, rectangle}; };
test("split stroke captures Right colours behind render and commits one exact owner-aware Undo", async t => {
    const {s,options,begin,extend,end}=setup();
    await s.dispatch({type:'place',x:2,y:0,bytes:[162,204],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});
    const before=context(s);
    let release;options.gate=new Promise(r=>{release=r;});t.after(()=>release());
    const reached=new Promise(r=>{options.started=r;});
    const cmd=begin({right:{fg:12,bg:5},paintBg:true}),b=s.dispatch(cmd);await reached;
    cmd.right.fg=1;cmd.right.bg=0;
    const e=s.dispatch(extend([{x:2,y:0},{x:4,y:0}])),ending=s.dispatch(end());
    options.gate=null;release();for(const work of [b,e,ending])assert.equal((await work).ok,true);
    const want=structuredClone(before);
    want.state.cells[2]={owner:2,bytes:[162,204],fg:6,bg:3, blink: false};want.state.cells[3]={owner:2,bytes:null,fg:12,bg:5, blink: false};
    want.state.cells[4].fg=6;want.state.cells[4].bg=3;
    assert.deepEqual(context(s),want);
    await s.dispatch({type:'undo'});assert.deepEqual(context(s),before);
    await s.dispatch({type:'redo'});assert.deepEqual(context(s),want);
});
test("live continuation painting retains literal bytes/halves/context with one complete Undo/Redo", async () => {
    const {s, begin, extend, end} = setup();
    await s.dispatch({type: "place", x: 2, y: 0, bytes: [162, 98], attrs: [{fg: 9, bg: 4, blink: false}, {fg: 14, bg: 2, blink: false}]});
    await s.dispatch({type: "select", x: 3, y: 0}); const before = context(s);
    assert.equal((await s.dispatch(begin())).ok, true);
    assert.equal((await s.dispatch(extend([{x: 4, y: 0}, {x: 5, y: 0}]))).ok, true);
    const want = structuredClone(before);
    want.state.cells[3] = {owner: 2, bytes: null, fg: 6, bg: 2, blink: false};
    for (const x of [4, 5]) want.state.cells[x].fg = 6;
    assert.deepEqual(context(s), want); assert.equal(s.snapshot().dirty, true); assert.equal(s.snapshot().freehand.changed, true);
    await s.dispatch(end()); assert.equal(s.snapshot().freehand, null);
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before);
    await s.dispatch({type: "redo"}); assert.deepEqual(context(s), want);
});
test("both-off and equal strokes keep checkpoint and Redo; disabled channels are still validated", async () => {
    const {s, begin, end} = setup();
    await s.dispatch({type: "place", x: 20, y: 0, bytes: [66]}); await s.dispatch({type: "undo"});
    const before = context(s);
    for (const [i, settings] of [{paintFg: false, paintBg: false}, {fg: 7}].entries()) {
        assert.equal((await s.dispatch(begin(settings, i + 1))).ok, true);
        assert.equal(s.snapshot().dirty, false); assert.equal(s.snapshot().canRedo, true);
        await s.dispatch(end(i + 1)); assert.deepEqual(context(s), before); assert.equal(s.snapshot().canRedo, true);
    }
    assert.equal((await s.dispatch(begin({paintFg: false, paintBg: false, bg: 16}, 3))).ok, false);
});
test("mixed families/stale identities/second begin cannot steal or end legitimate admission", async () => {
    const {s, begin, extend, end, token} = setup();
    assert.equal((await s.dispatch(begin())).ok, true); const before = context(s);
    for (const cmd of [{type: "extendFreehand", ...token(), targets: [{x: 5, y: 0}]}, {type: "endFreehand", ...token()},
        begin({}, 2), {...extend([{x: 5, y: 0}]), documentEpoch: 99}, {...end(), profileHash: "0".repeat(64)}, extend([{x: 80, y: 0}])]) {
        assert.equal((await s.dispatch(cmd)).ok, false); assert.deepEqual(context(s), before); assert.ok(s.snapshot().freehand);
    }
    assert.equal((await s.dispatch(extend([{x: 5, y: 0}]))).ok, true); await s.dispatch(end());
    assert.equal((await s.dispatch(begin())).ok, false); assert.equal((await s.dispatch(extend([{x: 6, y: 0}]))).ok, false);
    assert.equal((await s.dispatch(end())).ok, true);
});
test("captured settings/points freeze behind render; duplicate receipt settles immediately", async t => {
    const {s, options, begin, extend, end, notifications} = setup();
    let release; options.gate = new Promise(r => { release = r; }); t.after(() => release());
    const reached = new Promise(r => { options.started = r; }), cmd = begin(), b = s.dispatch(cmd); await reached;
    const duplicate = s.dispatch(extend([{x: 3, y: 0}])); let settled = false; duplicate.then(() => { settled = true; });
    await new Promise(r => setImmediate(r)); assert.equal(settled, true);
    const targets = [{x: 5, y: 0}], e = s.dispatch(extend(targets)), ending = s.dispatch(end());
    cmd.fg = 1; cmd.paintBg = true; cmd.origin.x = 50; targets[0].x = 60;
    assert.equal(s.snapshot().state.cells[3].fg, 7); assert.equal(notifications.some(n => n.state.cells[3].fg === 6), false);
    options.gate = null; release();
    for (const pending of [b, e, ending]) assert.equal((await pending).ok, true);
    for (const x of [3, 5]) assert.deepEqual(s.snapshot().state.cells[x], {owner: x, bytes: [32], fg: 6, bg: 0, blink: false});
});
test("render failure retains only displayed prefix and discards later admitted work, including begin failure", async t => {
    const {s, options, begin, extend, end} = setup(), before = context(s);
    options.fail = true; assert.equal((await s.dispatch(begin())).ok, false); assert.deepEqual(context(s), before); assert.equal(s.snapshot().dirty, false);
    options.fail = false; await s.dispatch(begin({}, 2));
    let release; options.gate = new Promise(r => { release = r; }); t.after(() => release());
    const reached = new Promise(r => { options.started = r; }), e = s.dispatch(extend([{x: 5, y: 0}], 2)); await reached;
    const later = s.dispatch(extend([{x: 7, y: 0}], 2)); options.fail = true; options.gate = null; release();
    assert.equal((await e).ok, false); assert.equal((await later).ok, false);
    assert.equal(s.snapshot().state.cells[3].fg, 6); assert.equal(s.snapshot().state.cells[5].fg, 7); assert.equal(s.snapshot().state.cells[7].fg, 7);
    assert.equal(s.snapshot().inputFeedback.at(-1).diagnostics[0].code, "COLORIZE_FAILED");
    options.fail = false; await s.dispatch(end(2)); await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before);
});
for (const type of ["save", "saveAs", "exportPng", "undo", "redo", "open", "revert", "close", "prepareOpen"]) test(`queued ${type} drains every admitted Colorize point`, async t => {
    const {s, options, begin, extend, saved, exported} = setup();
    await s.dispatch({type: "save", destination: "/work.ans"}); options.openState = s.snapshot().state;
    const before = context(s); let release;
    options.gate = new Promise(r => { release = r; }); t.after(() => release());
    const reached = new Promise(r => { options.started = r; }), b = s.dispatch(begin()); await reached;
    const e = s.dispatch(extend([{x: 4, y: 0}, {x: 4, y: 1}, {x: 5, y: 1}]));
    const cmd = {type, destination: "/next.ans", path: "/work.ans", kind: "ansi", confirm: () => "cancel"};
    const action = type === "prepareOpen" ? s.prepareOpen(cmd.path, cmd.kind) : s.dispatch(cmd);
    assert.equal((await s.dispatch(extend([{x: 7, y: 0}]))).ok, false);
    options.gate = null; release(); await b; await e; const result = await action;
    if (type !== "prepareOpen") assert.equal(result.ok, true);
    const want = structuredClone(before);
    for (const i of [3, 4, 84, 85]) want.state.cells[i].fg = 6;
    assert.equal(s.snapshot().freehand, null);
    assert.deepEqual(context(s), type === "undo" ? before : want);
    if (["save", "saveAs"].includes(type)) assert.deepEqual(saved.at(-1), want.state);
    if (type === "exportPng") assert.deepEqual(exported.at(-1), want.state);
    if (["open", "revert", "close"].includes(type)) { assert.equal(result.canceled, true); assert.equal(s.snapshot().documentEpoch, 0); }
});
test("physical target admission covers the full fixture grid and direct activation rejects active strokes", async () => {
    const {s, p, options, begin, extend, end} = setup();
    options.openState = createBlank({columns: 80, rows: 300, profile: p, rendering: rendering()});
    await s.dispatch({type: "open", path: "/large.ans", kind: "ansi"}); const candidate = await s.prepareOpen("/large.ans", "ansi");
    await s.dispatch(begin()); await assert.rejects(s.activate(candidate), {code: "INVALID_LIFECYCLE"});
    const targets = Array.from({length: 24000}, (_, i) => ({x: i % 80, y: Math.floor(i / 80)}));
    for (let i = 0; i < targets.length; i += 128) assert.equal((await s.dispatch(extend(targets.slice(i, i + 128)))).ok, true);
    await s.dispatch(end()); assert.equal(s.snapshot().state.cells.every(c => c.fg === 6), true);
});
