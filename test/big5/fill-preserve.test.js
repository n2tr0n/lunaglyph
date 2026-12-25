const test=require("node:test"),assert=require("node:assert/strict");
const {encodeAnsi} = require("../../app/big5/ansi-write");
const {profileData,rendering}=require("./helpers"),{createProfile}=require("../../app/big5/profile");
const {createBlank}=require("../../app/big5/model"),{createEditorSnapshot}=require("../../app/big5/edit-cursor");
const {planFill}=require("../../app/big5/fill-edit"),{createSession}=require("../../app/big5/session");
const data=profileData();Array.from("▁▂▃▄▅▆▇█▏▎▍▌▋▊▉").forEach((ch,i)=>{data.pairs[(0xa262+i).toString(16)]=ch;});
const p=createProfile(data),trails=[0x62,0x63,0x64,0x65,0x66,0x67,0x68,0x6a,0x6b,0x6c,0x6d,0x6e,0x6f,0x70];
const blank=(columns,active=p)=>structuredClone(createBlank({columns,rows:1,profile:active,rendering:rendering()}));
function glyph(s,owner,trail,attrs=[{fg:2,bg:0},{fg:4,bg:5}]){for(let h=0;h<2;h++)s.cells[owner+h]={owner,bytes:h?null:[0xa2,trail],blink:false,...attrs[h]};return s;}
const req=(s,color=14,x=0,pixelX=0,pixelY=19)=>({type:"fillColor",x,y:0,pixelX,pixelY,color,documentEpoch:0,profileHash:s.profileHash});
const fill=(s,r=req(s),active=p)=>planFill(createEditorSnapshot(s,{},active),r,active);

// Break caught: rewriting bytes and overwriting the other physical half/colour.
test("all14 partial foreground fills preserve glyph bytes, BG and the other half in normal and brightyellow",()=>{
    for(const trail of trails)for(const color of [1,14]){
        const s=glyph(blank(2),0,trail),expected=structuredClone(s);expected.cells[0].fg=color;
        const r=fill(s,req(s,color));assert.equal(r.refused,false);assert.deepEqual(r.snapshot.state,expected);
        assert.deepEqual(r.transaction.before.state,s);assert.deepEqual(r.diagnostics,[]);
    }
});

test("all14 normal BG fills preserve shape and other colours; bright BG skips the whole partial",()=>{
    for(const trail of trails){
        const s=glyph(blank(2),0,trail),lower=trail<=0x68,x=!lower&&trail>=0x6e?1:0;
        const request=req(s,1,x,lower?0:9,lower?0:5),expected=structuredClone(s);expected.cells[x].bg=1;
        assert.deepEqual(fill(s,request).snapshot.state,expected,`normal A2${trail.toString(16)}`);
        const r=fill(s,{...request,color:14});assert.equal(r.refused,false);assert.equal(r.transaction,null);assert.deepEqual(r.snapshot.state,s);
        assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x,y:0,count:1}]);
    }
});

test("unrepresentable BG skips all selected channels of that block, while joined existing full-block FG still fills",()=>{
    const s=glyph(glyph(blank(4),0,0x65,[{fg:2,bg:2},{fg:4,bg:2}]),2,0x69,[{fg:2,bg:0},{fg:2,bg:0}]);
    const expected=structuredClone(s);expected.cells[2].fg=expected.cells[3].fg=14;
    const r=fill(s);assert.equal(r.refused,false);assert.deepEqual(r.snapshot.state,expected);
    assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x:0,y:0,count:2}]);
});

test("a skipped partial does not cut original connectivity to safely fillable spaces on its other side",()=>{
    const s=glyph(blank(6),1,0x65,[{fg:2,bg:0},{fg:4,bg:0}]);s.cells[5]={owner:5,bytes:[65],fg:7,bg:0, blink: false};
    const expected=structuredClone(s);expected.cells[3]={owner:3,bytes:[0xa2,0x69],fg:14,bg:0, blink: false};expected.cells[4]={owner:3,bytes:null,fg:14,bg:0, blink: false};
    const r=fill(s,req(s,14,0,5,5));assert.deepEqual(r.snapshot.state,expected);assert.equal(r.refused,false);
    assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x:0,y:0,count:3}]);
});

test("an exact split full-block representation may change only the selected flat half",()=>{
    const s=glyph(blank(2),0,0x6d,[{fg:2,bg:2},{fg:4,bg:0}]);
    const expected=structuredClone(s);expected.cells[0].bytes=[0xa2,0x69];expected.cells[1].fg=14;
    const r=fill(s,req(s,14,1,5,5));assert.deepEqual(r.snapshot.state,expected);assert.deepEqual(r.diagnostics,[]);
});

test("only an exact all-source-colour flattening may participate in cross-boundary bright space pairing",()=>{
    const s=glyph(blank(4),1,0x6d,[{fg:0,bg:0},{fg:4,bg:0}]);
    const expected=structuredClone(s);for(const owner of [0,2]){expected.cells[owner]={owner,bytes:[0xa2,0x69],fg:14,bg:0,blink:false};expected.cells[owner+1]={owner,bytes:null,fg:14,bg:0,blink:false};}
    const r=fill(s,req(s,14,0,5,5));assert.deepEqual(r.snapshot.state,expected);assert.deepEqual(r.diagnostics,[]);
});

test("attribute-only partial editing does not require a full block; unavailable exact fallback skips rather than corrupting",()=>{
    const d=structuredClone(data);delete d.pairs.a269;d.picker=d.picker.map(k=>k==="a269"?"a440":k);const missing=createProfile(d);
    const s=glyph(blank(2,missing),0,0x65),expected=structuredClone(s);expected.cells[0].fg=14;
    assert.deepEqual(fill(s,req(s),missing).snapshot.state,expected);
    const flat=glyph(blank(2,missing),0,0x6d,[{fg:2,bg:2},{fg:4,bg:0}]),r=fill(flat,req(flat,14,1,5,5),missing);
    assert.equal(r.transaction,null);assert.deepEqual(r.snapshot.state,flat);assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x:1,y:0,count:1}]);
});

test("preserved/skipped partial identity and selected-half context restore exactly with the single mixed Fill Undo Redo",async()=>{
    const state=glyph(blank(6),1,0x65,[{fg:2,bg:0},{fg:4,bg:0}]);state.cells[5]={owner:5,bytes:[65],fg:7,bg:0, blink: false};
    const s=createSession({profile:p,rendering:rendering(),ansiDefaults:{profile:p,rendering:rendering()},io:{async openAnsi(file){return {bytes:encodeAnsi(state,{profile:p,rendering:rendering()}),canonicalPath:file};}},renderer:{async render(state){return {state};},glyphStatus:()=>({available:true})}});
    await s.dispatch({type:"open",kind:"ansi",path:"/preserve.ans"});await s.dispatch({type:"select",x:2,y:0});
    const context=()=>{const {state,cursor,selection,rectangle}=s.snapshot();return {state,cursor,selection,rectangle};},before=context();
    const r=await s.fillArtwork({...req(state,14,0,5,5),documentEpoch:s.snapshot().documentEpoch},()=>true);assert.equal(r.changed,true);
    const after=context();assert.deepEqual(after.state.cells.slice(1,3),before.state.cells.slice(1,3));assert.deepEqual(after.selection,before.selection);
    await s.dispatch({type:"undo"});assert.deepEqual(context(),before);assert.equal(s.snapshot().dirty,false);
    await s.dispatch({type:"redo"});assert.deepEqual(context(),after);assert.equal(s.snapshot().dirty,true);
});
