const test = require("node:test"), assert = require("node:assert/strict");
const {profileData, rendering} = require("./helpers");
const {createProfile} = require("../../app/big5/profile");
const {createBlank} = require("../../app/big5/model");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {planFill} = require("../../app/big5/fill-edit");
const {createSession} = require("../../app/big5/session");
const data = profileData();
Array.from("▁▂▃▄▅▆▇█▏▎▍▌▋▊▉").forEach((unicode, i) => { data.pairs[(0xa262 + i).toString(16)] = unicode; });
Object.assign(data.pairs, {a1a2: "▔", a1a3: "▕"});
const p = createProfile(data), trails = [0x62,0x63,0x64,0x65,0x66,0x67,0x68,0x6a,0x6b,0x6c,0x6d,0x6e,0x6f,0x70];
const blank = (columns, active = p) => structuredClone(createBlank({columns, rows: 1, profile: active, rendering: rendering()}));
function glyph(s, owner, trail) {
    s.cells[owner] = {owner, bytes: [0xa2,trail], fg: 2, bg: 0};
    s.cells[owner+1] = {owner, bytes: null, fg: 4, bg: 5}; return s;
}
const request = (s, x = 0, pixelY = 0, color = 10, pixelX = 5) => ({type:"fillColor", x, y:0, pixelX, pixelY, color, documentEpoch:0, profileHash:s.profileHash});
const fill = (s, req = request(s), active = p) => planFill(createEditorSnapshot(s, {}, active), req, active);

// Break caught: preserving partial masks/other colours, or converting only the clicked cell.
test("all 14 partial blocks become whole two-cell full blocks from either FG or BG, normal or bright", () => {
    for (const trail of trails) for (const color of [1,10]) for (const x of [0,1]) for (const pixelY of [0,19]) for (const pixelX of [0,9]) {
        const s = glyph(blank(2),0,trail), before = structuredClone(s), r = fill(s,request(s,x,pixelY,color,pixelX));
        const expected = structuredClone(s);
        expected.cells = [{owner:0,bytes:[0xa2,0x69],fg:color,bg:0},{owner:0,bytes:null,fg:color,bg:5}];
        assert.equal(r.refused,false); assert.deepEqual(r.snapshot.state,expected,`A2${trail.toString(16)} cell${x} y${pixelY} colour${color}`);
        assert.deepEqual(r.transaction.before.state,before); assert.deepEqual(s,before);
    }
});

// Break caught: traversing the overwritten right half instead of the original mask.
test("whole partial replacement cannot connect to an originally separated same-colour island", () => {
    const s = glyph(blank(4),1,0x6d); s.cells[0].bg = s.cells[3].bg = 2;
    s.cells[2].bg = 0;
    const expected = structuredClone(s); expected.cells[0].bg = 1;
    expected.cells[1].bytes = [0xa2,0x69]; expected.cells[1].fg = expected.cells[2].fg = 1;
    assert.deepEqual(fill(s,request(s,0,5,1)).snapshot.state,expected);
});

test("same source colour stays a no-op and thin edges, text, lines and triangles stay barriers", () => {
    const s = glyph(blank(2),0,0x65);
    assert.equal(fill(s,request(s,0,19,2)).transaction,null);
    for (const bytes of [[0xa1,0xa2],[0xa1,0xa3],[65],[0xa2,0xab]]) {
        const b = blank(bytes.length); for (let half=0;half<bytes.length;half++) b.cells[half]={owner:0,bytes:half?null:bytes,fg:2,bg:0};
        const r = fill(b); assert.equal(r.refused,true); assert.deepEqual(r.snapshot.state,b);
    }
});

test("partial conversion preflights full-block availability even for normal colours", () => {
    const d = structuredClone(data); delete d.pairs.a269; d.picker = d.picker.map(k=>k==="a269"?"a440":k);
    const missing = createProfile(d), s = glyph(blank(2,missing),0,0x65);
    const r = fill(s,request(s,0,19,1),missing);
    assert.equal(r.transaction,null); assert.deepEqual(r.snapshot.state,s);
    assert.deepEqual(r.diagnostics,[{code:"FILL_BLOCK_UNAVAILABLE",x:0,y:0}]);
});

test("an isolated bright space stays unchanged while a connected partial is wholly replaced", () => {
    const s = glyph(blank(4),0,0x65); s.cells[0].bg=s.cells[1].bg=s.cells[2].bg=0;
    s.cells[3]={owner:3,bytes:[65],fg:7,bg:0};
    const expected=structuredClone(s);expected.cells[0].bytes=[0xa2,0x69];expected.cells[0].fg=expected.cells[1].fg=10;
    const r = fill(s); assert.equal(r.refused,false);assert.deepEqual(r.snapshot.state,expected);assert.deepEqual(r.transaction.before.state,s);
    assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x:0,y:0,count:1}]);
});

test("partial conversion Undo Redo restores encoded identity, split attributes and selected-half context exactly", async () => {
    const state = glyph(blank(2),0,0x65);
    const s = createSession({profile:p,rendering:rendering(),io:{async open(){return {state,blockedReasons:[]};}},renderer:{async render(state){return {state};},glyphStatus:()=>({available:true})}});
    await s.dispatch({type:"open",kind:"project",path:"/partial.mb5"});
    await s.dispatch({type:"select",x:1,y:0});
    const context = () => {const {state,cursor,selection,rectangle}=s.snapshot();return {state,cursor,selection,rectangle};}, before=context();
    const req = {...request(state,1,19),documentEpoch:s.snapshot().documentEpoch};
    assert.equal((await s.fillArtwork(req,()=>true)).changed,true);
    const after = context(); assert.deepEqual(after.state.cells,[{owner:0,bytes:[0xa2,0x69],fg:10,bg:0},{owner:0,bytes:null,fg:10,bg:5}]);
    assert.deepEqual(after.selection,before.selection);
    await s.dispatch({type:"undo"}); assert.deepEqual(context(),before); assert.equal(s.snapshot().dirty,false);
    await s.dispatch({type:"redo"}); assert.deepEqual(context(),after); assert.equal(s.snapshot().dirty,true);
});

// Break caught: treating a selected partial's old owner as a hard pairing wall.
test("bright background pairs across all14 converted partials at odd and even columns including row edges", () => {
    for (const trail of trails) for (const x of [0,1,4,5,77,78]) {
        const s = structuredClone(createBlank({columns:80,rows:3,profile:p,rendering:rendering()}));
        glyph(s,80+x,trail); s.cells[81+x].bg=0;
        const expected = structuredClone(s);
        for (let owner=0;owner<240;owner+=2) {
            expected.cells[owner]={owner,bytes:[0xa2,0x69],fg:10,bg:s.cells[owner].bg};
            expected.cells[owner+1]={owner,bytes:null,fg:10,bg:s.cells[owner+1].bg};
        }
        const r=fill(s); assert.equal(r.refused,false,`A2${trail.toString(16)} column${x}`);
        assert.deepEqual(r.snapshot.state,expected); assert.deepEqual(r.transaction.before.state,s);
    }
});

test("cross-boundary pairs cover adjacent partials wholly and preserve a necessary blank helper colour", () => {
    const s=glyph(glyph(blank(6),1,0x65),3,0x65);s.cells[0].bg=4;
    // Select the connected upper backgrounds through both lower-half blocks.
    s.cells[2].bg=s.cells[4].bg=0;
    const expected=structuredClone(s);
    expected.cells=[{owner:0,bytes:[0xa2,0x69],fg:4,bg:4},{owner:0,bytes:null,fg:10,bg:0},
        {owner:2,bytes:[0xa2,0x69],fg:10,bg:0},{owner:2,bytes:null,fg:10,bg:0},
        {owner:4,bytes:[0xa2,0x69],fg:10,bg:0},{owner:4,bytes:null,fg:10,bg:0}];
    assert.deepEqual(fill(s,request(s,1)).snapshot.state,expected);
});

test("cross-boundary matching never consumes ordinary text, unselected partials or existing full-block aliases", () => {
    for(const bytes of [[65],[0xa2,0x69],[0xa4,0x40]]) {
        const s=glyph(blank(3+bytes.length),1,0x65);s.cells[0].bg=0;
        for(let half=0;half<bytes.length;half++)s.cells[3+half]={owner:3,bytes:half?null:bytes,fg:4,bg:0};
        s.cells[2].bg=0;
        const expected=structuredClone(s);expected.cells[1].bytes=[0xa2,0x69];expected.cells[1].fg=expected.cells[2].fg=10;
        const r=fill(s);assert.equal(r.refused,false);assert.deepEqual(r.snapshot.state,expected);
        assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x:0,y:0,count:1}]);
    }
    // A blue partial outside the original green component may not be a helper.
    const s=glyph(blank(3),1,0x65);s.cells[0].bg=2;s.cells[1].fg=s.cells[2].fg=4;s.cells[1].bg=s.cells[2].bg=0;
    const r=fill(s);assert.equal(r.refused,false);assert.equal(r.transaction,null);assert.deepEqual(r.snapshot.state,s);
    assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x:0,y:0,count:1}]);
});

test("cross-boundary conversion keeps original connectivity rather than filling across the flattened partial", () => {
    const s=glyph(blank(4),1,0x6d);s.cells[0].bg=s.cells[3].bg=2;s.cells[2].bg=0;
    const expected=structuredClone(s);
    expected.cells=[{owner:0,bytes:[0xa2,0x69],fg:10,bg:2},{owner:0,bytes:null,fg:10,bg:0},
        {owner:2,bytes:[0xa2,0x69],fg:10,bg:0},{owner:2,bytes:null,fg:2,bg:2}];
    assert.deepEqual(fill(s).snapshot.state,expected,"disconnected green helper keeps its original pixels");
});

test("re-paired partials normalize cursor and physical selected half and restore exact Undo Redo context", async () => {
    const state=glyph(blank(4),1,0x65);state.cells[2].bg=0;
    const s=createSession({profile:p,rendering:rendering(),io:{async open(){return {state,blockedReasons:[]};}},renderer:{async render(state){return {state};},glyphStatus:()=>({available:true})}});
    await s.dispatch({type:"open",kind:"project",path:"/odd.mb5"});
    await s.dispatch({type:"moveCursor",action:{type:"point",x:2,y:0}});await s.dispatch({type:"select",x:2,y:0});
    const context=()=>{const {state,cursor,selection,rectangle}=s.snapshot();return {state,cursor,selection,rectangle};},before=context();
    const req={...request(state),documentEpoch:s.snapshot().documentEpoch};
    assert.equal((await s.fillArtwork(req,()=>true)).changed,true);const after=context();
    assert.deepEqual(after.state.cells,[{owner:0,bytes:[0xa2,0x69],fg:10,bg:0},{owner:0,bytes:null,fg:10,bg:0},
        {owner:2,bytes:[0xa2,0x69],fg:10,bg:0},{owner:2,bytes:null,fg:10,bg:0}]);
    assert.deepEqual(after.cursor,{x:0,y:0,preferredX:2});assert.deepEqual(after.selection,{x:2,y:0,half:0});
    await s.dispatch({type:"undo"});assert.deepEqual(context(),before);assert.equal(s.snapshot().dirty,false);
    await s.dispatch({type:"redo"});assert.deepEqual(context(),after);assert.equal(s.snapshot().dirty,true);
});
