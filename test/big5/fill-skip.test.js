const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {profile,rendering}=require("./helpers"),{createBlank}=require("../../app/big5/model");
const {createEditorSnapshot}=require("../../app/big5/edit-cursor"),{planFill}=require("../../app/big5/fill-edit");
const {createSession}=require("../../app/big5/session");
const p=profile(),blank=columns=>structuredClone(createBlank({columns,rows:1,profile:p,rendering:rendering()}));
const request=s=>({type:"fillColor",x:0,y:0,pixelX:5,pixelY:5,color:10,documentEpoch:0,profileHash:s.profileHash});
const fill=s=>planFill(createEditorSnapshot(s,{},p),request(s),p);
const letter=(s,i)=>{s.cells[i]={owner:i,bytes:[65],fg:7,bg:0, blink: false};};

// Break caught: cancelling representable cells because one selected space cannot pair.
test("bright fill covers maximum safe spaces and skips only the unmatched cell in an odd run",()=>{
    const s=blank(3),expected=structuredClone(s);
    expected.cells[0]={owner:0,bytes:[0xa2,0x69],fg:10,bg:0, blink: false};expected.cells[1]={owner:0,bytes:null,fg:10,bg:0, blink: false};
    const r=fill(s);assert.equal(r.refused,false);assert.deepEqual(r.snapshot.state,expected);
    assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x:0,y:0,count:1}]);assert.deepEqual(r.transaction.before.state,s);
});

test("an entirely unrepresentable fill is an unchanged non-refusal with skipped feedback and no history transaction",()=>{
    const s=blank(2);letter(s,1);const r=fill(s);
    assert.equal(r.refused,false);assert.equal(r.transaction,null);assert.deepEqual(r.snapshot.state,s);
    assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x:0,y:0,count:1}]);
});

test("bright fill protects hidden nonspace as a barrier without counting it as skipped work",()=>{
    const s=blank(4);
    s.cells=[{owner:0,bytes:[0xa2,0x69],fg:2,bg:0, blink: false},{owner:0,bytes:null,fg:2,bg:0, blink: false},
        {owner:2,bytes:[0xa4,0x40],fg:2,bg:2, blink: false},{owner:2,bytes:null,fg:2,bg:2, blink: false}];
    const expected=structuredClone(s);expected.cells[0].fg=expected.cells[1].fg=10;
    const r=fill(s);assert.equal(r.refused,false);assert.deepEqual(r.snapshot.state,expected);
    assert.deepEqual(r.diagnostics,[]);
});

test("skipping an unrepresentable partial and unmatched space preserves ownership and text",()=>{
    const s=blank(4);s.cells=[{owner:0,bytes:[0xa2,0x65],fg:7,bg:0, blink: false},{owner:0,bytes:null,fg:8,bg:0, blink: false},
        {owner:2,bytes:[32],fg:7,bg:0, blink: false},{owner:3,bytes:[65],fg:7,bg:0, blink: false}];
    const r=fill(s);assert.equal(r.refused,false);assert.equal(r.transaction,null);assert.deepEqual(r.snapshot.state,s);
    assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x:0,y:0,count:3}]);
});

test("skipped-only Fill preserves Redo and saved checkpoint",async()=>{
    const state=blank(3);letter(state,1); // Space0 is isolated; space2 connects only through another row in the mixed case below.
    const s=createSession({profile:p,rendering:rendering(),io:{async open(){return {state,blockedReasons:[]};},async save({state,path}){return {savedState:state,path};}},renderer:{async render(state){return {state};},glyphStatus:()=>({available:true})}});
    await s.dispatch({type:"open",kind:"project",path:"/skip.mb5"});
    await s.dispatch({type:"place",x:2,y:0,bytes:[66]});await s.dispatch({type:"undo"});
    const before=s.snapshot();const r=await s.fillArtwork({...request(state),documentEpoch:before.documentEpoch},()=>true);
    assert.equal(r.refused,undefined);assert.equal(r.changed,false);assert.equal(r.diagnostics[0].code,"FILL_SKIPPED");
    assert.deepEqual(s.snapshot().state,before.state);assert.equal(s.snapshot().canRedo,true);assert.equal(s.snapshot().dirty,false);
    assert.equal(s.snapshot().inputFeedback.at(-1).diagnostics[0].code,"FILL_SKIPPED");
});

test("partial-fill warning and artwork publish only after successful rendering and retained ownership",async()=>{
    for(const reason of ["render","ownership"]){
        const state=blank(3);let fail=false,owned=true;
        const s=createSession({profile:p,rendering:rendering(),io:{async open(){return {state,blockedReasons:[]};}},renderer:{async render(state){if(fail){if(reason==="render")throw Error("injected render failure");owned=false;}return {state};},glyphStatus:()=>({available:true})}});
        await s.dispatch({type:"open",kind:"project",path:"/skip.mb5"});const before=s.snapshot();
        const req={...request(state),documentEpoch:before.documentEpoch};fail=true;
        assert.equal((await s.fillArtwork(req,()=>owned)).ok,false);assert.deepEqual(s.snapshot(),before);
        fail=false;owned=true;const r=await s.fillArtwork(req,()=>owned);
        assert.equal(r.changed,true);assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x:0,y:0,count:1}]);
        const after=s.snapshot();assert.deepEqual(after.state.cells[2],before.state.cells[2]);
        await s.dispatch({type:"undo"});assert.deepEqual(s.snapshot().state,before.state);assert.equal(s.snapshot().dirty,false);
        await s.dispatch({type:"redo"});assert.deepEqual(s.snapshot().state,after.state);
    }
});

// Local user material is not redistributed or silently required by public tests.
const demo=".superpowers/sdd/2026-10-28-visible-colour-fill/proof-green/visible-fill-demo2.mb5";
test("actual user demo2 fills safe background while preserving grey partials, label spaces and text",{skip:!fs.existsSync(demo)},()=>{
    const {createProfile}=require("../../app/big5/profile"),active=createProfile(JSON.parse(fs.readFileSync("app/big5/data/ruby-uao-v1.json")));
    const {decodeProject}=require("../../app/big5/project");
    const s=decodeProject(fs.readFileSync(demo),()=>({profile:active})).state,before=createEditorSnapshot(s,{},active),r=planFill(before,request(s),active);
    assert.equal(r.refused,false);assert.ok(r.transaction);assert.equal(r.diagnostics[0].code,"FILL_SKIPPED");
    assert.deepEqual(r.snapshot.state.cells[0],{owner:0,bytes:[0xa2,0x69],fg:10,bg:0, blink: false});
    for(const owner of [1564,1566,1568,1570,1572]){
        assert.deepEqual(r.snapshot.state.cells[owner],s.cells[owner]);
        assert.deepEqual(r.snapshot.state.cells[owner+1],s.cells[owner+1]);
    }
    for(const i of [85,86,87,165,166,1125,1126])assert.deepEqual(r.snapshot.state.cells[i],s.cells[i],`protected cell${i}`);
    assert.deepEqual(r.transaction.before,before);
});
