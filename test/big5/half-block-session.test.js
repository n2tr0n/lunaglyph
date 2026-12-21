"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const crypto = require("node:crypto");
const {createSession} = require("../../app/big5/session");
const {profile, rendering} = require("./helpers");
const {encodeAnsi} = require("../../app/big5/ansi-write");
const {assertAnsiGrid} = require("../ansi-grid.cjs");
function setup() {
    const p = profile(), options = {allowed: true}, saved = [], exported = [], defaults = {profile:p,rendering:rendering()};
    const s = createSession({ ...defaults, ansiDefaults: defaults, halfBlockInputAllowed: () => options.allowed,
        io: {async openAnsi(file) { return {bytes: encodeAnsi(options.openState, defaults), canonicalPath: file}; }, async saveAnsi({state, destination}) {
            if (options.saveFail) throw Error("save failed");
            if (options.saveGate) { options.saveStarted(); await options.saveGate; }
            saved.push(state); return {path: destination, canonicalPath: destination}; }},
        renderer: {glyphStatus: () => ({available: true}), async render(state) {
            if (options.gate) { options.started(); await options.gate; }
            if (options.fail) throw Error("render failed"); return {state, canvases: []};
        }, async exportPng(state) { exported.push(state); return Buffer.from("PNG"); }}});
    const token = (id = 1) => ({strokeId: id, documentEpoch: s.snapshot().documentEpoch, profileHash: p.fingerprint});
    const begin = (color = 14, x = 0, hy = 0, id = 1) => ({type: "beginHalfBlock", ...token(id), color, origin: {x, hy}});
    const extend = (x = 0, hy = 1, id = 1) => ({type: "extendHalfBlock", ...token(id), targets: [{x, hy}]});
    const end = (id = 1) => ({type: "endHalfBlock", ...token(id)}), interrupt = (id = 1) => ({type: "interruptHalfBlock", ...token(id)});
    return {s, p, options, saved, exported, begin, extend, end, interrupt};
}
const context = s => { const {state, cursor, selection, rectangle} = s.snapshot(); return {state, cursor, selection, rectangle}; };
function gate(options) {
    let release; const reached = new Promise(r => { options.started = r; }); options.gate = new Promise(r => { release = r; });
    return {reached, release() { options.gate = null; release(); }};
}
test("live cumulative intent publishes one exact full-context Undo and Redo", async () => {
    const {s, begin, extend, end} = setup(); await s.dispatch({type: "select", x: 1, y: 0}); const base = context(s);
    const b = await s.dispatch(begin()); assert.equal(b.ok, true, JSON.stringify(b));
    assert.equal(s.snapshot().state.cells[0].bg, 6); assert.equal(s.snapshot().cursor.x, 0);
    await s.dispatch(extend()); assert.equal(s.snapshot().state.cells[0].fg, 14);
    assert.equal(s.snapshot().halfBlock.changed, true); assert.equal(s.snapshot().canUndo, true);
    const painted = context(s); await s.dispatch(end()); assert.equal(s.snapshot().halfBlock, null);
    assert.equal(s.snapshot().inputFeedback.some(r=>r.diagnostics.some(d=>d.code==='HALF_BLOCK_APPROXIMATED')),false,'summary reflects improved final intent, not an obsolete approximation');
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), base);
    await s.dispatch({type: "redo"}); assert.deepEqual(context(s), painted);
    assert.equal((await s.dispatch(end())).ok, true); assert.equal((await s.dispatch(extend())).ok, false);
});
test("live Half Block dirty status does not serialize artwork for hashing", async t => {
    const {s, begin, extend} = setup();
    // The first gray half is invisible; the second can represent exact gray.
    assert.equal((await s.dispatch(begin(8))).ok, true);
    const hashing = t.mock.method(crypto, "createHash");
    for (let i = 0; i < 5; i++) assert.equal(s.snapshot().dirty, false);
    assert.equal(hashing.mock.callCount(), 0);

    assert.equal((await s.dispatch(extend())).ok, true);
    assert.equal(s.snapshot().state.cells[0].fg, 8);
    for (let i = 0; i < 5; i++) assert.equal(s.snapshot().dirty, true);
    assert.equal(hashing.mock.callCount(), 0);
});
test("Half Block reuses published status and refreshes feedback even without an artwork change", async () => {
    const {s, begin, extend, end} = setup();
    const base = s.snapshot().state;
    assert.equal((await s.dispatch(begin(8))).ok, true);
    const first = s.snapshot().halfBlock;
    assert.equal(first.changed, false);
    assert.equal(first.feedback.length, 1);
    assert.equal(s.snapshot().halfBlock, first);

    assert.equal((await s.dispatch(extend(2, 0))).ok, true);
    const second = s.snapshot().halfBlock;
    assert.equal(second.changed, false);
    assert.equal(second.feedback.length, 2);
    assert.equal(first.feedback.length, 1);
    assert.equal(s.snapshot().halfBlock, second);

    assert.equal((await s.dispatch(extend())).ok, true);
    const painted = s.snapshot();
    assert.equal(painted.halfBlock.changed, true);
    assert.equal(painted.halfBlock.feedback.length, 3);
    assert.equal(s.snapshot().halfBlock, painted.halfBlock);
    assert.equal((await s.dispatch(end())).ok, true);
    assert.equal((await s.dispatch({type: "undo"})).ok, true);
    assert.deepEqual(s.snapshot().state, base);
    assert.equal(s.snapshot().canUndo, false);
    assert.equal((await s.dispatch({type: "redo"})).ok, true);
    assert.deepEqual(s.snapshot().state, painted.state);
});
test("a pending save updates dirty status during a later Half Block stroke", async t => {
    const {s, options, begin, end} = setup();
    assert.equal((await s.dispatch(begin())).ok, true);
    assert.equal((await s.dispatch(end())).ok, true);
    const entered = new Promise(resolve => { options.saveStarted = resolve; });
    let releaseSave;
    options.saveGate = new Promise(resolve => { releaseSave = resolve; });
    t.after(() => releaseSave());
    const saving = s.dispatch({type: "save", destination: "/work.ans"});
    const reachedSave = await Promise.race([entered.then(() => true), saving]);
    assert.equal(reachedSave, true, JSON.stringify(reachedSave));

    assert.equal((await s.dispatch({type: "undo"})).ok, true);
    assert.equal((await s.dispatch(begin(14, 0, 0, 2))).ok, true);
    const working = s.snapshot().state;
    assert.equal(s.snapshot().dirty, true);
    releaseSave();
    assert.equal((await saving).ok, true);
    assert.equal(s.snapshot().state, working);
    assert.equal(s.snapshot().dirty, false);

    assert.equal((await s.dispatch(end(2))).ok, true);
    assert.equal((await s.dispatch({type: "undo"})).ok, true);
    assert.equal(s.snapshot().dirty, true);
    assert.equal((await s.dispatch({type: "redo"})).ok, true);
    assert.equal(s.snapshot().dirty, false);
});
test("invisible gray preserves Redo/checkpoint but retained same-stroke intent can become visible", async () => {
    const {s, begin, extend, end} = setup();
    await s.dispatch({type: "place", x: 20, y: 0, bytes: [65]}); await s.dispatch({type: "undo"}); const base = context(s);
    assert.equal((await s.dispatch(begin(8))).ok, true); assert.deepEqual(context(s), base);
    assert.equal(s.snapshot().canRedo, true); assert.equal(s.snapshot().dirty, false);
    assert.equal(s.previewHalfBlock({x: 0, hy: 0, color: 8, documentEpoch: 0, profileHash: base.state.profileHash}).status, "approximate");
    await s.dispatch(end()); assert.equal(s.snapshot().canRedo, true);
    await s.dispatch(begin(8, 0, 0, 2)); await s.dispatch(extend(0, 1, 2)); await s.dispatch(end(2));
    assert.equal(s.snapshot().state.cells[0].fg, 8); assert.equal(s.snapshot().canRedo, false);
});
test("normal end before first render drains once; interruption discards unpublished work", async t => {
    for (const interrupted of [false, true]) {
        const {s, options, begin, end, interrupt, extend} = setup(), base = context(s), g = gate(options); t.after(g.release);
        const starting = s.dispatch(begin());
        // Missing feature must fail rather than leave the test waiting on a nonexistent render.
        const reached = await Promise.race([g.reached.then(() => true), starting.then(r => r.ok ? true : r)]);
        assert.equal(reached, true, JSON.stringify(reached));
        const ending = s.dispatch(interrupted ? interrupt() : end());
        assert.equal((await s.dispatch(extend())).ok, false); g.release(); await starting; await ending;
        if (interrupted) { assert.deepEqual(context(s), base); assert.equal(s.snapshot().canUndo, false); }
        else { assert.equal(s.snapshot().state.cells[0].bg, 6); await s.dispatch({type: "undo"}); assert.deepEqual(context(s), base); }
    }
});
test("interrupt while released drain is rendering keeps only last published prefix", async t => {
    const {s, options, begin, extend, end, interrupt} = setup(), base = context(s);
    assert.equal((await s.dispatch(begin())).ok, true); const prefix = context(s), g = gate(options); t.after(g.release);
    const moving = s.dispatch(extend()); await g.reached;
    const ending = s.dispatch(end()), stopping = s.dispatch(interrupt()); g.release();
    await Promise.all([moving, ending, stopping]); assert.deepEqual(context(s), prefix);
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), base);
});
test("loss of local permission during await retires safe work; matching interrupt bypasses blocker", async t => {
    const {s, options, begin, extend, interrupt} = setup(), base = context(s);
    assert.equal((await s.dispatch(begin())).ok, true); const prefix = context(s), g = gate(options); t.after(g.release);
    const moving = s.dispatch(extend()); await g.reached; options.allowed = false;
    const stopping = s.dispatch(interrupt()); g.release(); await moving; assert.equal((await stopping).ok, true);
    assert.deepEqual(context(s), prefix); assert.equal(s.snapshot().halfBlock, null);
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), base);
});
test("normal released Save/Undo waits; held Save discards pending batch and failed save keeps prefix", async t => {
    for (const released of [true, false]) {
        const {s, options, saved, begin, extend, end} = setup(); assert.equal((await s.dispatch(begin())).ok, true);
        const prefix = context(s), g = gate(options); t.after(g.release);
        const moving = s.dispatch(extend()); await g.reached;
        const ending = released ? s.dispatch(end()) : Promise.resolve(); const saving = s.dispatch({type: "save", destination: "/work.ans"});
        g.release(); await Promise.all([moving, ending, saving]);
        assert.deepEqual(saved[0], s.snapshot().state);
        assert.equal(saved[0].cells[0].fg, released ? 14 : prefix.state.cells[0].fg);
        assert.equal(s.snapshot().dirty, false);
    }
});
test("changed admission source, stale tokens, text/selection guards and render failure do not steal artwork", async () => {
    const {s, options, begin, extend, end} = setup();
    const queued = s.dispatch({type: "place", x: 20, y: 0, bytes: [65]}), starting = s.dispatch(begin());
    await queued; assert.equal((await starting).ok, false); assert.deepEqual(s.snapshot().state.cells[0].bytes, [32]);
    assert.equal((await s.dispatch(begin(1, 0, 0, 2))).ok, true); const prefix = context(s);
    assert.equal((await s.dispatch({...extend(0, 1, 2), documentEpoch: 99})).ok, false); assert.deepEqual(context(s), prefix);
    options.fail = true; assert.equal((await s.dispatch(extend(0, 1, 2))).ok, false); assert.deepEqual(context(s), prefix);
    assert.equal(s.snapshot().halfBlock, null); options.fail = false;
    await s.dispatch(end(2)); await s.dispatch({type: "selectAll"});
    assert.equal((await s.dispatch(begin(1, 0, 0, 3))).error.code, "RECTANGLE_ACTIVE");
});
test("export after normal release drains admitted painting before entering lifecycle", async t => {
    const {s, options, exported, begin, end} = setup(), g = gate(options); t.after(g.release);
    const starting = s.dispatch(begin()); await g.reached;
    const ending = s.dispatch(end()), exporting = s.dispatch({type: "exportPng"}); g.release();
    await Promise.all([starting, ending, exporting]); assert.equal(exported[0].cells[0].bg, 6);
});
test("interruption before queued begin executes is idempotent and cannot leave a busy owner", async () => {
    const {s,begin,interrupt,end,extend}=setup(),base=context(s);
    const starting=s.dispatch(begin()),stopping=s.dispatch(interrupt());
    await Promise.all([starting,stopping]);assert.deepEqual(context(s),base);assert.equal(s.snapshot().halfBlock,null);
    assert.equal((await s.dispatch(interrupt())).ok,true);assert.equal((await s.dispatch(end())).ok,true);assert.equal((await s.dispatch(extend())).ok,false);
});
test("failed save and canceled close preserve exact safe prefix; new gesture remains available", async () => {
    const {s,options,begin,extend,end}=setup();assert.equal((await s.dispatch(begin())).ok,true);const prefix=context(s);
    options.saveFail=true;assert.equal((await s.dispatch({type:'save',destination:'/failed.ans'})).ok,false);assert.deepEqual(context(s),prefix);assert.equal(s.snapshot().halfBlock,null);
    const close=await s.dispatch({type:'close',confirm:async()=> 'cancel'});assert.equal(close.canceled,true);assert.deepEqual(context(s),prefix);
    assert.equal((await s.dispatch(extend())).ok,false);assert.equal((await s.dispatch(begin(2,2,1,2))).ok,true);await s.dispatch(end(2));
    assert.equal(s.snapshot().state.cells[2].fg,2);
});
test("replacement retires a normally released pending render and old token cannot interrupt new epoch", async t => {
    const {s,options,begin,end,interrupt}=setup(),base=context(s);options.openState=base.state;
    const g=gate(options);t.after(g.release);const starting=s.dispatch(begin());await g.reached;
    const ending=s.dispatch(end()),oldInterrupt=interrupt(),opening=s.dispatch({type:'open',kind:'ansi',path:'/open.ans',confirm:async()=> 'discard'});
    g.release();await Promise.all([starting,ending,opening]);assertAnsiGrid(base.state.cells,s.snapshot().state.cells);assert.equal(s.snapshot().documentEpoch,1);assert.equal(s.snapshot().canUndo,false);
    assert.equal((await s.dispatch(oldInterrupt)).error.code,'STALE_INPUT');
});
test("no-op preview and pending edits preserve physical Blink, source metadata and immutable caller commands", async t => {
    const {s,p,options,begin,extend,end}=setup();
    await s.dispatch({type:'place',x:0,y:0,bytes:[0xa2,0x65],attrs:[{fg:1,bg:4,blink:true},{fg:2,bg:3,blink:false}]});
    const blinkToken={strokeId:1,documentEpoch:0,profileHash:p.fingerprint};
    await s.dispatch({type:'beginBlink',...blinkToken,blink:true,origin:{x:0,y:0}});await s.dispatch({type:'endBlink',...blinkToken});
    const before=context(s),request={x:0,hy:0,color:6,documentEpoch:0,profileHash:p.fingerprint};
    const hover=s.previewHalfBlock(request);assert.equal(hover.status,'refused');assert.deepEqual(context(s),before);
    assert.equal((await s.dispatch(begin(6))).ok,true);assert.deepEqual(context(s),before);await s.dispatch(end());
    assert.equal((await s.dispatch(begin(6,0,1,2))).ok,true);assert.equal(s.snapshot().state.cells[0].blink,true);const prefix=context(s);
    const g=gate(options);t.after(g.release);const cmd=extend(1,1,2),moving=s.dispatch(cmd);await g.reached;cmd.targets[0].x=30;g.release();await moving;await s.dispatch(end(2));
    assert.deepEqual(s.snapshot().state.cells[30],before.state.cells[30]);assert.deepEqual(s.snapshot().state.source,before.state.source);
    assert.equal(s.snapshot().state.cells[0].blink,true);assert.equal(s.snapshot().state.cells[1].blink,false);
});
