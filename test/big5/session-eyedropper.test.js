const test = require("node:test"), assert = require("node:assert/strict");
const {createSession} = require("../../app/big5/session"), {profile, rendering} = require("./helpers");
function setup() {
    const p = profile(), options = {};
    const s = createSession({profile:p,rendering:rendering(),io:{async open(){return {state:options.openState,blockedReasons:options.blockedReasons||[]};}},renderer:{glyphStatus:()=>({available:!options.missing}),async render(){if(options.gate){options.started();await options.gate;}return {};}}});
    const sample = (x, accept = () => true, extra = {}) => s.sampleArtwork({x,y:0,documentEpoch:s.snapshot().documentEpoch,profileHash:p.fingerprint,...extra},accept);
    return {s,sample,options};
}
test("eyedropper takes exact owner alias bytes and physical left/right colours from either half without touching history/context", async () => {
    const {s,sample} = setup();
    await s.dispatch({type:"place",x:2,y:0,bytes:[162,204],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});
    await s.dispatch({type:"place",x:10,y:0,bytes:[65]});await s.dispatch({type:"undo"});
    for(const x of [2,3]) {
        const before=s.snapshot(), resources=s.activeResources(); let picked;
        assert.equal(typeof s.sampleArtwork,"function","session offers guarded artwork sampling");
        const result=await sample(x,value=>{picked=value;return true;});assert.equal(result.ok,true);
        assert.deepEqual(picked,{bytes:[162,204],profileHash:before.state.profileHash,attrs:[{fg:9,bg:4},{fg:14,bg:2}]});
        assert.deepEqual(s.snapshot(),{...before,typingColors:{fg:9,bg:4}});assert.equal(s.activeResources(),resources);
    }
    await s.dispatch({type:"redo"});assert.deepEqual(s.snapshot().state.cells[10].bytes,[65]);
    await s.dispatch({type:"undo"});assert.deepEqual(s.snapshot().state.cells[10].bytes,[32]);
});
test("sampling captures requests and checks acceptance only after queued work; stale request and resource blocks are inert", async () => {
    const {s,options}=setup(),p=profile();
    await s.dispatch({type:"place",x:2,y:0,bytes:[162,204],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});
    let release;options.gate=new Promise(r=>{release=r;});const reached=new Promise(r=>{options.started=r;});
    const placing=s.dispatch({type:"place",x:10,y:0,bytes:[65]});await reached;
    const request={x:3,y:0,documentEpoch:0,profileHash:p.fingerprint};let picked;
    const sampling=s.sampleArtwork(request,sample=>{picked=sample;return true;});request.x=70;request.profileHash="bad";
    options.gate=null;release();await placing;const before=s.snapshot();assert.equal((await sampling).ok,true);
    assert.deepEqual(picked,{bytes:[162,204],profileHash:p.fingerprint,attrs:[{fg:9,bg:4},{fg:14,bg:2}]});assert.deepEqual(s.snapshot(),{...before,typingColors:{fg:9,bg:4}});
    const base=s.snapshot();for(const request of [{x:0,y:0,documentEpoch:0,profileHash:p.fingerprint,extra:1},{x:0,y:0,documentEpoch:0,get profileHash(){throw Error("must not invoke getter");}}]) {
        assert.equal((await s.sampleArtwork(request,()=>true)).error.code,"INVALID_COMMAND");assert.deepEqual(s.snapshot(),base);
    }
    options.openState=base.state;options.blockedReasons=["missing-font"];
    await s.dispatch({type:"open",path:"/blocked.mb5",kind:"project",confirm:async()=>"discard"});const blocked=s.snapshot();
    assert.equal((await s.sampleArtwork({x:3,y:0,documentEpoch:blocked.documentEpoch,profileHash:p.fingerprint},()=>true)).error.code,"SESSION_BLOCKED");assert.deepEqual(s.snapshot(),blocked);
});
test("ASCII sampling carries its one physical colour pair, not an adjacent cell", async () => {
    const {s,sample}=setup();
    await s.dispatch({type:"place",x:2,y:0,bytes:[65],attrs:[{fg:6,bg:3, blink: false}]});
    await s.dispatch({type:"place",x:3,y:0,bytes:[66],attrs:[{fg:12,bg:5, blink: false}]});
    const before=s.snapshot();let picked;
    assert.equal((await sample(2,value=>{picked=value;return true;})).ok,true);
    assert.deepEqual(picked,{bytes:[65],profileHash:before.state.profileHash,attrs:[{fg:6,bg:3}]});
    assert.deepEqual(s.snapshot(),{...before,typingColors:{fg:6,bg:3}});
});
test("refused/missing/stale/outside/rectangle/preview/closed sampling changes nothing", async () => {
    const {s,sample,options}=setup();assert.equal(typeof s.sampleArtwork,"function","session offers guarded artwork sampling");
    for(const [x,accept,extra] of [[0,()=>false,{}],[80,()=>true,{}],[0,()=>true,{documentEpoch:99}],[0,()=>true,{profileHash:"0".repeat(64)}]]) {
        const before=s.snapshot();assert.equal((await sample(x,accept,extra)).ok,false);assert.deepEqual(s.snapshot(),before);
    }
    options.missing=true;let before=s.snapshot();assert.equal((await sample(0)).ok,false);assert.deepEqual(s.snapshot(),before);options.missing=false;
    await s.dispatch({type:"selectAll"});before=s.snapshot();assert.equal((await sample(0)).ok,false);assert.deepEqual(s.snapshot(),before);
    await s.dispatch({type:"beginCopyBlock"});before=s.snapshot();assert.equal((await sample(0)).ok,false);assert.deepEqual(s.snapshot(),before);
    await s.dispatch({type:"cancelPreview"});await s.dispatch({type:"deselect"});await s.dispatch({type:"close"});before=s.snapshot();
    assert.equal((await sample(0)).ok,false);assert.deepEqual(s.snapshot(),before);
});
