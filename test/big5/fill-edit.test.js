const test = require("node:test"), assert = require("node:assert/strict");
const {profile, rendering} = require("./helpers");
const {createBlank} = require("../../app/big5/model");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const p = profile();
function before(rows) {
    const state = structuredClone(createBlank({columns: rows[0].length, rows: rows.length, profile: p, rendering: rendering()}));
    for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
        const cell = state.cells[y * state.columns + x], c = rows[y][x];
        if (c === '#') cell.bytes = [35];
        if (c === 'x') { cell.bytes = [65]; cell.fg = 0; }
        if (c === '2') cell.bg = 2;
    }
    return createEditorSnapshot(state, {}, p);
}
function fill(snapshot, x, y, bg = 3) {
    const api = require("node:fs").existsSync(require("node:path").resolve("app/big5/fill-edit.js")) ? require("../../app/big5/fill-edit") : {};
    assert.equal(typeof api.planFill, "function", "Pure first colour Fill planner exists");
    return api.planFill(snapshot, {type: "fillColor", x, y, pixelX: 5, pixelY: 5, color: bg, documentEpoch: 0, profileHash: p.fingerprint}, p);
}
// Break caught: diagonal/wrapped traversal, matching changed state, or filling through visible/different colour cells.
test("literal four-way region retains holes, barriers, diagonal islands and different colours", () => {
    const b = before(["  #  ", " x#2 ", "###  ", " #   ", "# ###"]), w = structuredClone(b);
    for (const i of [0, 1, 5]) w.state.cells[i].bg = 3;
    const r = fill(b, 0, 0); assert.deepEqual(r.snapshot, w); assert.deepEqual(r.transaction.before, b);
    assert.deepEqual(b.state.cells[6], {owner: 6, bytes: [65], fg: 0, bg: 0, blink: false});
    const edge = before(["## ", " ##"]), expected = structuredClone(edge); expected.state.cells[2].bg = 3;
    assert.deepEqual(fill(edge, 2, 0).snapshot, expected);
    const ring = before(["     ", " ### ", " # # ", " ### ", "     "]), rw = structuredClone(ring);
    for (const i of [0,1,2,3,4,5,9,10,14,15,19,20,21,22,23,24]) rw.state.cells[i].bg = 3;
    assert.deepEqual(fill(ring, 0, 0).snapshot, rw);
});
// Break caught: invisible aliases becoming a fill bridge or losing byte/context identity.
test("hidden alias Big5 is a whole-unit barrier from either half and never connects neighbouring spaces", () => {
    const b = structuredClone(before(["# ##", "#  #", "## #"]));
    b.state.cells[5] = {owner: 5, bytes: [162,204], fg: 0, bg: 0, blink: false};
    b.state.cells[6] = {owner: 5, bytes: null, fg: 0, bg: 0, blink: false};
    b.cursor = {x:1,y:1,preferredX:2}; b.selection = {x:1,y:1,half:1};
    b.state.source = {rawBytes: [162,204,27,91], diagnostics: ["retained source"]};
    for (const attrs of [[0,0,0,0],[2,2,4,4],[0,0,7,0],[7,0,0,0],[7,0,7,0]]) {
        const barrier = structuredClone(b); [barrier.state.cells[5].fg,barrier.state.cells[5].bg,barrier.state.cells[6].fg,barrier.state.cells[6].bg]=attrs;
        for (const x of [1,2]) { const r=fill(barrier,x,1); assert.equal(r.transaction,null); assert.equal(r.refused,true); assert.deepEqual(r.snapshot,barrier); }
        const ew=structuredClone(barrier);ew.state.cells[1].bg=3; assert.deepEqual(fill(barrier,1,0).snapshot,ew);
    }
});
test("space FG retained, invisible nonspace protected, destination equality noops, maximum grid bounded", () => {
    const b = before([" x"]), w=structuredClone(b);w.state.cells[0].fg=7;w.state.cells[0].bg=3;
    assert.deepEqual(fill(b,0,0).snapshot,w);assert.equal(fill(b,0,0,0).transaction,null);
    const max=createEditorSnapshot(createBlank({columns:300,rows:1000,profile:p,rendering:rendering()}),{},p);
    const r=fill(max,299,999);assert.equal(r.snapshot.state.cells.length,300000);assert.ok(r.snapshot.state.cells.every(c=>c.bg===3&&c.fg===7));assert.ok(Object.isFrozen(r.snapshot.state.cells));
});
test("nonzero space seed matches BG while hidden ASCII identities and Big5 aliases remain barriers", () => {
    const b=structuredClone(before(["   ","###"]));b.state.cells[0].fg=15;b.state.cells[0].bg=2;b.state.cells[1]={owner:1,bytes:[126],fg:2,bg:2, blink: false};b.state.cells[2].bg=0;
    const w=structuredClone(b);w.state.cells[0].bg=6;assert.deepEqual(fill(b,0,0,6).snapshot,w);
    const blocked=fill(b,1,0,6);assert.equal(blocked.refused,true);assert.equal(blocked.transaction,null);assert.deepEqual(blocked.snapshot,b);
    const pair=structuredClone(before(["  "]));pair.state.cells[0]={owner:0,bytes:[162,204],fg:7,bg:0, blink: false};pair.state.cells[1]={owner:0,bytes:null,fg:7,bg:0, blink: false};assert.equal(fill(pair,0,0).refused,true);assert.equal(fill(pair,1,0).refused,true,"A2CC is not a Unicode/fullwidth-space exception");
});
test("pure planner rejects invalid model/context, selection and strict malformed request",()=>{
    const b=before(["  "]),api=require("../../app/big5/fill-edit"),request={type:"fillColor",x:0,y:0,pixelX:5,pixelY:5,color:3,documentEpoch:0,profileHash:p.fingerprint};
    const bad=structuredClone(b);bad.state.cells[1].owner=0;assert.throws(()=>api.planFill(bad,request,p),e=>e.code==="INVALID_STATE");
    assert.throws(()=>api.planFill(b,{...request,x:2},p),e=>e.code==="OUT_OF_BOUNDS");
    assert.throws(()=>api.planFill(b,{...request,extra:[]},p),e=>e.code==="INVALID_COMMAND");
    const captured=api.captureFillInput(request);request.color=7;assert.equal(captured.color,3);assert.ok(Object.isFrozen(captured));
});
