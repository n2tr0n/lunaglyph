const test = require("node:test"), assert = require("node:assert/strict");
const {encodeAnsi} = require("../../app/big5/ansi-write");
const {existsSync} = require("node:fs"), path = require("node:path");
const {profile, profileData, rendering} = require("./helpers");
const {createProfile} = require("../../app/big5/profile");
const {createBlank, validateState} = require("../../app/big5/model");
const {createEditorSnapshot, validateEditorSnapshot} = require("../../app/big5/edit-cursor");
const {planFill} = require("../../app/big5/fill-edit");
const {createSession} = require("../../app/big5/session");
const p = profile();
const point = (x = 0, y = 0) => ({x, y, pixelX: 5, pixelY: 5});
const blank = (columns, rows = 1, active = p) => structuredClone(createBlank({columns, rows, profile: active, rendering: rendering()}));
const request = (s, x = 0, y = 0, color = 10, documentEpoch = 0) => ({type: "fillColor", ...point(x, y), color, documentEpoch, profileHash: s.profileHash});
const snapshot = (s, x = 0, y = 0, active = p) => createEditorSnapshot(s, {x, y}, active);
function fill(s, x = 0, y = 0, color = 10, active = p) { return planFill(snapshot(s, 0, 0, active), request(s, x, y, color), active); }
function conversions(s, selected, active = p) {
    const api = existsSync(path.resolve("app/big5/fill-conversion.js")) ? require("../../app/big5/fill-conversion") : {};
    assert.equal(typeof api.planSpaceFillConversions, "function", "space/full-block conversion planner exists");
    return api.planSpaceFillConversions(s, {color: 2, writes: selected.map(index => ({index, channels: ["bg"]}))}, 10, active);
}
const text = (s, index) => { s.cells[index] = {owner: index, bytes: [65], fg: 7, bg: 0, blink: false}; };

// Break caught: blanket bright-BG refusal instead of exact foreground representation.
test("two green spaces become a split-capable full block with bright FG and original ordinary BG", () => {
    const s = blank(2); s.cells[0].bg = s.cells[1].bg = 2; s.cells[0].fg = 14; s.cells[1].fg = 9;
    s.source = {bytes: [32,32], note: "original bytes retained"};
    const before = snapshot(s), expected = structuredClone(before);
    expected.state.cells = [{owner: 0, bytes: [0xa2,0x69], fg: 10, bg: 2, blink: false}, {owner: 0, bytes: null, fg: 10, bg: 2, blink: false}];
    const r = planFill(before, request(s), p);
    assert.equal(r.refused, false); assert.deepEqual(r.snapshot, expected); assert.deepEqual(r.transaction.before, before);
    assert.deepEqual(s.cells.map(c => c.bytes), [[32],[32]], "input bytes are never mutated");
    assert.equal(Object.isFrozen(s), false, "caller state is not frozen by planning");
    validateEditorSnapshot(r.snapshot, p);
});

test("normal colour edits and same-colour clicks never convert or normalize spaces", () => {
    const s = blank(2); s.cells[0].bg = s.cells[1].bg = 2; s.cells[0].fg = 14;
    const expected = structuredClone(s); expected.cells[0].bg = expected.cells[1].bg = 1;
    assert.deepEqual(fill(s, 0, 0, 1).snapshot.state, expected);
    const r = fill(s, 0, 0, 2); assert.equal(r.transaction, null); assert.deepEqual(r.snapshot.state, s);
});

test("unselected blue helper retains every visible colour while its representation changes", () => {
    const s = blank(2); s.cells[0].bg = 2; s.cells[1].bg = 4;
    const expected = structuredClone(s);
    expected.cells = [{owner: 0, bytes: [0xa2,0x69], fg: 10, bg: 2, blink: false}, {owner: 0, bytes: null, fg: 4, bg: 4, blink: false}];
    assert.deepEqual(fill(s).snapshot.state, expected);
});

test("row matching minimizes helpers before lexicographic tie breaks and considers both sides", () => {
    for (const [columns, selected, blocked, want] of [
        [4,[1,2],[],[1]], // no helpers beats two pairs consuming outer helpers
        [4,[1],[],[0]], // equal cost: leftmost starting column
        [4,[1],[0],[1]], // only right partner
        [4,[2],[3],[1]], // only left partner
        [4,[0,1,2],[],[0,2]], // odd target run needs exactly one helper
        [5,[2],[],[1]],
        [4,[0,1,2,3],[],[0,2]]
    ]) {
        const s = blank(columns); for (const i of selected) s.cells[i].bg = 2; for (const i of blocked) text(s, i);
        const b = structuredClone(s), r = conversions(s, selected);
        assert.equal(r.refused, null); assert.deepEqual(r.pairs.map(pair => pair.owner), want);
        assert.deepEqual(s, b); assert.equal(Object.isFrozen(s), false); assert.ok(Object.isFrozen(r));
        for (const pair of r.pairs) for (let half = 0; half < 2; half++) {
            const i = pair.owner + half;
            assert.deepEqual(pair.bytes, [0xa2,0x69]);
            assert.deepEqual(pair.attrs[half], {fg: selected.includes(i) ? 10 : s.cells[i].bg, bg: s.cells[i].bg, blink: false});
        }
    }
});

test("matching never overlaps, crosses row boundaries or consumes existing non-space units", () => {
    const overlap = blank(3); overlap.cells[0].bg = overlap.cells[2].bg = 2;
    assert.deepEqual(conversions(overlap, [0,2]), {pairs: [{owner:0,bytes:[0xa2,0x69],attrs:[{fg:10,bg:2, blink: false},{fg:0,bg:0, blink: false}]}], refused:null, skipped:[2]});
    const rows = blank(3,2); for (const i of [2,3]) rows.cells[i].bg = 2;
    text(rows,1);text(rows,4);
    assert.deepEqual(conversions(rows,[2,3]), {pairs: [], refused:null, skipped:[2,3]}, "row-adjacent flat indices are not partners");
    for (const bytes of [[65],[0xa2,0x69],[0xa4,0x40]]) {
        const s = blank(bytes.length + 1); s.cells[0].bg = 2;
        for (let half = 0; half < bytes.length; half++) s.cells[1 + half] = {owner: 1, bytes: half ? null : bytes, fg: 0, bg: 0, blink: false};
        assert.deepEqual(conversions(s,[0]), {pairs: [], refused:null, skipped:[0]});
    }
});

test("conversion covers first and last columns on the last row without touching another row", () => {
    const s = blank(80, 2); s.cells[80].bg = s.cells[159].bg = 2;
    const r = conversions(s,[80,159]); assert.equal(r.refused,null); assert.deepEqual(r.pairs.map(pair => pair.owner),[80,158]);
    const after = structuredClone(s);
    for (const pair of r.pairs) for (let half = 0; half < 2; half++) after.cells[pair.owner + half] = {owner: pair.owner, bytes: half ? null : pair.bytes, ...pair.attrs[half]};
    validateState(after,p); assert.deepEqual(after.cells.slice(0,80), s.cells.slice(0,80));
});

test("context inside either converted cell or helper snaps owner and preserves physical selected half", () => {
    for (const colors of [[2,2],[4,2]]) for (const x of [0,1]) {
        const s = blank(2); s.cells.forEach((c,i) => {c.bg=colors[i];});
        const before = snapshot(s,x), r = planFill(before,request(s,colors[0] === 2 ? 0 : 1),p);
        assert.equal(r.refused,false); assert.deepEqual(r.snapshot.cursor,{x:0,y:0,preferredX:x});
        assert.deepEqual(r.snapshot.selection,{x:0,y:0,half:x}); assert.deepEqual(r.transaction.before,before);
        validateEditorSnapshot(r.snapshot,p);
    }
});

test("hidden nonspace stays outside the region while safe spaces and foregrounds fill", () => {
    for (const bytes of [[0xa4,0x40]]) {
        const s=blank(5);s.cells[0].bg=s.cells[1].bg=2;
        s.cells[2]={owner:2,bytes:[0xa2,0x69],fg:2,bg:0, blink: false};s.cells[3]={owner:2,bytes:null,fg:2,bg:0, blink: false};
        // Put the unrepresentable cell on another row, touching the same green component.
        const tall=blank(5,2);tall.cells.splice(0,5,...s.cells);
        tall.cells[5]={owner:5,bytes,fg:2,bg:2,blink:false};tall.cells[6]={owner:5,bytes:null,fg:2,bg:2, blink: false};
        const b=structuredClone(tall),r=fill(tall);
        const expected=structuredClone(b);expected.cells[0]={owner:0,bytes:[0xa2,0x69],fg:10,bg:2, blink: false};expected.cells[1]={owner:0,bytes:null,fg:10,bg:2, blink: false};expected.cells[2].fg=expected.cells[3].fg=10;
        assert.equal(r.refused,false);assert.deepEqual(r.snapshot.state,expected);assert.deepEqual(r.transaction.before.state,b);
        assert.deepEqual(r.diagnostics,[]);assert.deepEqual(tall,b);
    }
});

test("missing full block is explicit, while existing full-block alias FG edits keep original bytes", () => {
    const d=profileData();delete d.pairs.a269;d.picker=d.picker.map(k=>k==="a269"?"a440":k);const missing=createProfile(d);
    const s=blank(2,1,missing);s.cells[0].bg=s.cells[1].bg=2;
    const r=fill(s,0,0,10,missing);assert.equal(r.refused,true);assert.deepEqual(r.diagnostics,[{code:"FILL_BLOCK_UNAVAILABLE",x:0,y:0}]);
    const aliasData=profileData();aliasData.pairs.a140="█";const aliases=createProfile(aliasData),b=blank(2,1,aliases);
    b.cells[0]={owner:0,bytes:[0xa2,0x69],fg:2,bg:0, blink: false};b.cells[1]={owner:0,bytes:null,fg:2,bg:4, blink: false};
    const w=structuredClone(b);w.cells[0].fg=w.cells[1].fg=10;
    assert.deepEqual(fill(b,0,0,10,aliases).snapshot.state,w,"do not canonicalize existing A269 to new-placement A140");
});

test("one conversion transaction restores exact helper metadata and selected-half context through Undo Redo", async () => {
    const state=blank(2);state.cells[0].bg=4;state.cells[0].fg=15;state.cells[1].bg=2;state.cells[1].fg=9;
    const s=createSession({profile:p,rendering:rendering(),ansiDefaults:{profile:p,rendering:rendering()},io:{async openAnsi(file){return {bytes:encodeAnsi(state,{profile:p,rendering:rendering()}),canonicalPath:file};}},renderer:{async render(state){return {state};},glyphStatus:()=>({available:true})}});
    assert.equal((await s.dispatch({type:"open",kind:"ansi",path:"/test.ans"})).ok,true);
    await s.dispatch({type:"moveCursor",action:{type:"point",x:1,y:0}});await s.dispatch({type:"select",x:1,y:0});
    const context=()=>{const {state,cursor,selection,rectangle}=s.snapshot();return {state,cursor,selection,rectangle};},before=context();
    const r=await s.fillArtwork(request(state,1,0,10,s.snapshot().documentEpoch),()=>true);
    assert.equal(r.changed,true);const after=context();assert.deepEqual(after.selection,{x:0,y:0,half:1});
    await s.dispatch({type:"undo"});assert.deepEqual(context(),before);assert.equal(s.snapshot().dirty,false);
    await s.dispatch({type:"redo"});assert.deepEqual(context(),after);assert.equal(s.snapshot().dirty,true);
});
