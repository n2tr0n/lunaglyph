const test=require("node:test"),assert=require("node:assert/strict");
const {encodeAnsi} = require("../../app/big5/ansi-write");
const {createSession}=require("../../app/big5/session"),{profile,rendering}=require("./helpers");
const {assertAnsiGrid}=require("../ansi-grid.cjs");
const context=s=>{const {state,cursor,selection,rectangle}=s.snapshot();return {state,cursor,selection,rectangle};};
const assertContext=(actual,expected)=>{assertAnsiGrid(expected.state.cells,actual.state.cells);assert.deepEqual({...actual,state:null},{...expected,state:null});};
function setup(){const p=profile(),options={},renders=[],published=[];const s=createSession({profile:p,rendering:rendering(),ansiDefaults:{profile:p,rendering:rendering()},notify:n=>published.push(n),io:{async openAnsi(file){return {bytes:encodeAnsi(options.openState,{profile:p,rendering:rendering()}),canonicalPath:file};},async saveAnsi({state,destination}){return {path:destination,canonicalPath:destination};}},renderer:{glyphStatus:()=>({available:!!options.available}),async render(state){renders.push(state);if(options.gate){options.started();await options.gate;}if(options.fail)throw Error("injected render failure");return {state};}}});
    const request=(x=0,y=0,bg=3)=>({type:"fillColor",x,y,pixelX:5,pixelY:5,color:bg,documentEpoch:s.snapshot().documentEpoch,profileHash:p.fingerprint});
    return {s,p,options,renders,published,request};}
// Break caught: unavailable local API, repeated history entries or loss of selected-half context.
test("local Fill click commits whole region once and full context Undo Redo without glyph replacement",async()=>{
    const {s,request}=setup();assert.equal(typeof s.fillArtwork,"function","Local queued Fill input exists");
    const b=context(s),w=structuredClone(b);for(const c of w.state.cells)c.bg=3;
    assert.equal((await s.fillArtwork(request(),()=>true)).changed,true);assertContext(context(s),w);
    await s.dispatch({type:"undo"});assertContext(context(s),b);assert.equal((await s.dispatch({type:"undo"})).changed,false);
    await s.dispatch({type:"redo"});assertContext(context(s),w);assert.equal((await s.dispatch({type:"redo"})).changed,false);
});
test("hidden Big5 continuation is a barrier; surrounding spaces fill while exact alias and selected half survive Undo Redo",async()=>{
    const {s,request}=setup();await s.dispatch({type:"place",x:2,y:1,bytes:[162,204],attrs:[{fg:0,bg:0, blink: false},{fg:0,bg:0, blink: false}]});await s.dispatch({type:"moveCursor",action:{type:"point",x:3,y:1}});await s.dispatch({type:"select",x:3,y:1});
    const b=context(s),w=structuredClone(b);for(let i=0;i<w.state.cells.length;i++)if(![82,83].includes(i))w.state.cells[i].bg=3;
    const blocked=await s.fillArtwork(request(3,1),()=>true);assert.equal(blocked.refused,true);assertContext(context(s),b);
    assert.equal((await s.fillArtwork(request(0,0),()=>true)).changed,true);assertContext(context(s),w);await s.dispatch({type:"undo"});assertContext(context(s),b);await s.dispatch({type:"redo"});assertContext(context(s),w);
});
test("strict immutable capture refuses getters proxies extras and malformed click data without traps",async()=>{
    const {s,request}=setup();let reads=0;const b=context(s);
    for(const cmd of [{...request(),extra:1},{...request(),x:80},{...request(),y:-1},{...request(),color:16},{...request(),color:NaN},{...request(),documentEpoch:9},{...request(),profileHash:"0".repeat(64)},Object.create(request()),Object.defineProperty(request(),"color",{enumerable:true,get(){reads++;return 3;}}),new Proxy(request(),{getPrototypeOf(){reads++;throw Error("trap");},getOwnPropertyDescriptor(){reads++;throw Error("trap");}})]){
        assert.equal((await s.fillArtwork(cmd,()=>true)).ok,false);assertContext(context(s),b);
    }
    assert.equal(reads,0);assert.equal((await s.dispatch(request())).ok,false,"Fill is not a generic/native session command");
});
test("barrier noop and render failure retain exact state dirty checkpoint Redo and publication",async()=>{
    const {s,request,options,published}=setup();await s.dispatch({type:"place",x:2,y:0,bytes:[65]});await s.dispatch({type:"save",destination:"/work.ans"});await s.dispatch({type:"place",x:4,y:0,bytes:[66]});await s.dispatch({type:"undo"});
    const b=context(s);assert.equal(s.snapshot().canRedo,true);assert.equal((await s.fillArtwork(request(2),()=>true)).changed,false);assert.ok(s.snapshot().inputFeedback.at(-1).diagnostics.some(d=>d.code==="FILL_BARRIER"));
    const count=published.length;assert.equal((await s.fillArtwork(request(0,0,0),()=>true)).changed,false);options.fail=true;assert.equal((await s.fillArtwork(request(),()=>true)).ok,false);assert.equal(published.length,count);assertContext(context(s),b);assert.equal(s.snapshot().canRedo,true);assert.equal(s.snapshot().dirty,false);
});
test("gated captured destination ignores later colours; duplicate click refused and one transaction",async t=>{
    const {s,request,options}=setup(),b=context(s),w=structuredClone(b);for(const c of w.state.cells)c.bg=3;
    let release;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r),cmd=request(),f=s.fillArtwork(cmd,()=>true);await reached;
    cmd.color=5;cmd.x=70;assert.equal((await s.fillArtwork(request(20,0,4),()=>true)).ok,false);const colors=s.dispatch({type:"setTypingColors",fg:14,bg:6});options.gate=null;release();assert.equal((await f).changed,true);await colors;assertContext(context(s),w);assert.deepEqual(s.snapshot().typingColors,{fg:14,bg:6});await s.dispatch({type:"undo"});assertContext(context(s),b);
});
test("gated postrender revoked ownership lifecycle preparation and competing artwork cancel without stale publication",async t=>{
    for(const reason of ["ownership","prepare","activate","open","close","selectAll","place","exportPng"]){
        const {s,request,options,published}=setup(),b=context(s);options.openState=b.state;
        let candidate;if(reason==="activate")candidate=await s.prepareOpen("/work.ans","ansi");
        let release,owned=true;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r),f=s.fillArtwork(request(),()=>owned);await reached;
        let action;if(reason==="ownership")owned=false;else if(reason==="prepare")action=s.prepareOpen("/work.ans","ansi");else if(reason==="activate")action=s.activate(candidate);else if(reason==="open")action=s.dispatch({type:reason,path:"/work.ans",kind:"ansi"});else if(reason==="place")action=s.dispatch({type:reason,x:2,y:0,bytes:[65]});else if(reason==="exportPng")action=s.dispatch({type:reason});else action=s.dispatch({type:reason});
        options.gate=null;release();assert.equal((await f).ok,false,reason);if(action)await action;
        assert.ok(!published.some(n=>n.state.cells[0].bg===3),reason);assert.equal(s.snapshot().state.cells[0].bg,0);if(!["place","selectAll"].includes(reason))assertContext(context(s),b);assert.equal(s.snapshot().canRedo,false);
    }
});
test("receipt and execution selection preview closed blocked pending lifecycle and stale resources guard",async t=>{
    const {s,request,options}=setup();assert.equal((await s.fillArtwork(request(),()=>false)).ok,false);
    await s.dispatch({type:"selectAll"});const deselect=s.dispatch({type:"deselect"});assert.equal((await s.fillArtwork(request(),()=>true)).ok,false);await deselect;
    await s.dispatch({type:"selectAll"});await s.dispatch({type:"beginCopyBlock"});assert.equal((await s.fillArtwork(request(),()=>true)).ok,false);await s.dispatch({type:"cancelPreview"});await s.dispatch({type:"deselect"});
    const old=request();options.openState=s.snapshot().state;await s.activate(await s.prepareOpen("/work.ans","ansi"));assert.equal((await s.fillArtwork(old,()=>true)).ok,false);
    let release;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r),open=s.dispatch({type:"open",path:"/work.ans",kind:"ansi"});await reached;assert.equal((await s.fillArtwork(request(),()=>true)).ok,false);options.gate=null;release();await open;
    await s.dispatch({type:"close"});assert.equal((await s.fillArtwork(request(),()=>true)).ok,false);
});
test("queued Fill receipt never targets artwork or context changed by an earlier edit",async t=>{
    const {s,request,options}=setup(),b=context(s);let release;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r),place=s.dispatch({type:"place",x:2,y:0,bytes:[65]});await reached;
    const click=request(),fill=s.fillArtwork(click,()=>true);options.gate=null;release();assert.equal((await place).ok,true);assert.equal((await fill).ok,false);const want=structuredClone(b);want.state.cells[2]={owner:2,bytes:[65],fg:7,bg:0, blink: false};assertContext(context(s),want);await s.dispatch({type:"undo"});assertContext(context(s),b);
});
test("Fill refuses live Freehand and every accepted shape owner without finalizing or cancelling it",async()=>{
    for(const family of ["Freehand","Colorize","Line","Rectangle","Ellipse"]){const {s,request,p,options}=setup();options.available=true;const shape=["Line","Rectangle","Ellipse"].includes(family),cmd={type:`begin${family}`,documentEpoch:0,profileHash:p.fingerprint,origin:{x:10,y:0},fg:7,bg:0,...(shape?{lineId:1,mode:"colorize",paintFg:true,paintBg:false,...(family==="Line"?{}:{fill:"outline"})}:{strokeId:1,...(family==="Colorize"?{paintFg:true,paintBg:false}:{bytes:[65]})})};
        // The unavailable glyph renderer is intentional for Fill; use colour
        // shapes to exercise existing ownership without character availability.
        assert.equal((await s.dispatch(cmd)).ok,true);const b=context(s),held=s.snapshot().line||s.snapshot().freehand;assert.equal((await s.fillArtwork(request(),()=>true)).ok,false);assertContext(context(s),b);assert.deepEqual(s.snapshot().line||s.snapshot().freehand,held);
    }
});

test("bright mixed-region skips isolated spaces, publishes once and restores the saved checkpoint on Undo", async () => {
    const {s,request,renders}=setup();
    await s.dispatch({type:"place",x:2,y:0,bytes:[65]});
    await s.dispatch({type:"place",x:10,y:0,bytes:[162,101],attrs:[{fg:4,bg:0, blink: false},{fg:4,bg:0, blink: false}]});
    await s.dispatch({type:"save",destination:"/work.ans"});
    await s.dispatch({type:"place",x:4,y:0,bytes:[66]}); await s.dispatch({type:"undo"});
    const b=context(s), count=renders.length, r=await s.fillArtwork(request(0,0,10),()=>true);
    assert.equal(r.ok,true);assert.equal(r.changed,true);assert.equal(r.refused,undefined);
    assert.ok(r.diagnostics[0].count>0);assert.equal(r.diagnostics[0].code,"FILL_SKIPPED");
    assert.deepEqual(s.snapshot().inputFeedback.at(-1).diagnostics,r.diagnostics);
    assert.equal(renders.length,count+1);assert.equal(s.snapshot().canRedo,false);assert.equal(s.snapshot().dirty,true);
    const after=context(s);assert.deepEqual(after.state.cells[2],b.state.cells[2]);
    await s.dispatch({type:"undo"});assertContext(context(s),b);assert.equal(s.snapshot().dirty,false);
    await s.dispatch({type:"redo"});assertContext(context(s),after);
});
