const test=require("node:test"),assert=require("node:assert/strict");
const {createSession}=require("../../app/big5/session"),{profile,rendering}=require("./helpers");
function setup(){
    const p=profile(),options={},renders=[],saved=[],exported=[],published=[];
    const s=createSession({profile:p,rendering:rendering(),lineInputAllowed:()=>!options.revoked,notify:n=>published.push(n),io:{async save({state,destination}){saved.push(state);return {savedState:state,path:destination};},async open(){return {state:options.openState,blockedReasons:options.blockedReasons||[]};}},renderer:{glyphStatus:()=>({available:!options.missing}),async render(state){renders.push(state);if(options.gate){options.started();await options.gate;}if(options.fail)throw Error("injected render failure");return {state};},async exportPng(state){exported.push(state);return Buffer.from("PNG");}}});
    const token=(id=1)=>({lineId:id,documentEpoch:s.snapshot().documentEpoch,profileHash:p.fingerprint});
    const begin=(mode="character",fill="outline",origin={x:3,y:0},id=1)=>({type:"beginRectangle",...token(id),mode,fill,origin,fg:6,bg:3,...(mode==="character"?{bytes:[162,204]}:{paintFg:true,paintBg:false})});
    const update=(endpoint,id=1)=>({type:"updateRectangle",...token(id),endpoint});
    const end=(type="commitRectangle",id=1)=>({type,...token(id)});
    return {s,p,options,renders,saved,exported,published,begin,update,end,token};
}
const context=s=>{const {state,cursor,selection,rectangle}=s.snapshot();return {state,cursor,selection,rectangle};};
test("large filled and outline candidates cross 128-target batches without losing cells or history",async()=>{
    for(const fill of ["outline","filled"]){const {s,begin,update,end}=setup(),before=context(s),want=structuredClone(before);for(let y=0;y<23;y++)for(let x=0;x<80;x++)if(fill==="filled"||y===0||y===22||x===0||x===79)want.state.cells[y*80+x].fg=6;
        assert.equal((await s.dispatch(begin("colorize",fill,{x:0,y:0}))).ok,true);assert.equal((await s.dispatch(update({x:79,y:22}))).ok,true);assert.deepEqual(context(s),before);assert.deepEqual(s.snapshot().line.render.state,want.state);assert.equal((await s.dispatch(end())).changed,true);assert.deepEqual(context(s),want);await s.dispatch({type:"undo"});assert.deepEqual(context(s),before);await s.dispatch({type:"redo"});assert.deepEqual(context(s),want);
    }
});
test("both rectangle styles replace held candidate then commit exact bytes and complete context once",async()=>{
    for(const fill of ["outline","filled"]){
        const {s,begin,update,end}=setup();await s.dispatch({type:"place",x:2,y:0,bytes:[164,64],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});
        const before=context(s),want=structuredClone(before);want.state.cells[2]={owner:2,bytes:[32],fg:9,bg:4, blink: false};
        for(const [x,y] of [[3,0],[5,0],[7,0],[3,1],...(fill==="filled"?[[5,1]]:[]),[7,1],[3,2],[5,2],[7,2]]){const i=y*80+x;want.state.cells[i]={owner:i,bytes:[162,204],fg:6,bg:3, blink: false};want.state.cells[i+1]={owner:i,bytes:null,fg:6,bg:3, blink: false};}
        assert.equal((await s.dispatch(begin("character",fill))).ok,true,"Rectangle start supported");await s.dispatch(update({x:7,y:2}));assert.deepEqual(context(s),before);assert.deepEqual(s.snapshot().line.render.state,want.state);
        await s.dispatch(update({x:3,y:1}));assert.deepEqual(s.snapshot().line.render.state.cells[7],before.state.cells[7]);await s.dispatch(update({x:7,y:2}));await s.dispatch(end());assert.deepEqual(context(s),want);
        await s.dispatch({type:"undo"});assert.deepEqual(context(s),before);await s.dispatch({type:"redo"});assert.deepEqual(context(s),want);await s.dispatch(end());assert.deepEqual(context(s),want);assert.equal((await s.dispatch({type:"redo"})).changed,false);
    }
});
test("both styles Colorize whole owners FG-only BG-only both and noop preserve identity/context/Redo",async()=>{
    for(const fill of ["outline","filled"])for(const [paintFg,paintBg] of [[true,false],[false,true],[true,true],[false,false]]){
        const {s,begin,update,end,options}=setup();await s.dispatch({type:"place",x:2,y:0,bytes:[162,204],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});await s.dispatch({type:"place",x:20,y:0,bytes:[65]});await s.dispatch({type:"undo"});options.missing=true;
        const before=context(s),want=structuredClone(before);for(const [x,y] of [[3,0],[4,0],[5,0],[3,1],...(fill==="filled"?[[4,1]]:[]),[5,1],[3,2],[4,2],[5,2]]){if(paintFg)want.state.cells[y*80+x].fg=6;if(paintBg)want.state.cells[y*80+x].bg=3;}
        if(paintFg)want.state.cells[2].fg=6;if(paintBg)want.state.cells[2].bg=3;
        assert.equal((await s.dispatch({...begin("colorize",fill),paintFg,paintBg})).ok,true);await s.dispatch(update({x:5,y:2}));assert.deepEqual(context(s),before);await s.dispatch(end());assert.deepEqual(context(s),want);
        if(paintFg||paintBg){await s.dispatch({type:"undo"});assert.deepEqual(context(s),before);}else assert.equal(s.snapshot().canRedo,true);
    }
});
test("strict immutable receipt rejects malformed fill mode accessors extra fields and proxies",async()=>{
    const {s,begin}=setup(),before=context(s);let reads=0;
    const {captureLineCommand}=require("../../app/big5/line-command");
    assert.throws(()=>captureLineCommand(begin()),error=>error.code==="INVALID_COMMAND","Retained Lines-only capture API never accepts Rectangle commands");
    for(const cmd of [{...begin(),fill:"ellipse"},{...begin(),fill:undefined},{...begin(),mode:"split"},{...begin(),extra:1},{...begin(),origin:{x:0,y:0,extra:1}},{...begin(),bytes:Object.assign([65],{extra:1})},{...begin(),bytes:[,65]},{...begin(),fg:16},{...begin(),bg:8},{...begin(),lineId:NaN},{...begin(),documentEpoch:9},{...begin(),profileHash:"0".repeat(64)},{...begin("colorize"),paintBg:1},Object.create(begin()),Object.defineProperty(begin(),"fill",{enumerable:true,get(){reads++;return "outline";}}),{...begin(),origin:new Proxy({x:3,y:0},{getPrototypeOf(){reads++;return Object.prototype;}})},{...begin(),bytes:new Proxy([65],{})},new Proxy(begin(),{})]){assert.equal((await s.dispatch(cmd)).ok,false);assert.deepEqual(context(s),before);}assert.equal(reads,0);
});
test("proxy rectangle ingress is refused before any descriptor trap runs",async()=>{
    const {s,begin}=setup();let traps=0;const cmd=new Proxy(begin(),{getOwnPropertyDescriptor(target,key){traps++;return Reflect.getOwnPropertyDescriptor(target,key);}});
    assert.equal((await s.dispatch(cmd)).ok,false);assert.equal(traps,0,"Untrusted proxy is rejected before reading command fields");
});
test("rectangle immutable queued capture coalesces latest endpoint and freezes released token",async t=>{
    const {s,begin,update,end,options,renders}=setup(),before=context(s);let release;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r);
    const cmd=begin("character","filled"),b=s.dispatch(cmd);await Promise.race([reached,b.then(r=>assert.equal(r.ok,true))]);const move=update({x:5,y:1}),u=s.dispatch(move);cmd.fill="outline";cmd.bytes[1]=81;cmd.origin.x=40;move.endpoint.x=60;
    for(let i=0;i<1000;i++)await s.dispatch(update({x:i%2?7:9,y:2}));const c=s.dispatch(end());await s.dispatch(update({x:19,y:5}));options.gate=null;release();for(const p of [b,u,c])assert.equal((await p).ok,true);
    const want=structuredClone(before);for(const y of [0,1,2])for(const x of [3,5,7]){const i=y*80+x;want.state.cells[i]={owner:i,bytes:[162,204],fg:6,bg:3, blink: false};want.state.cells[i+1]={owner:i,bytes:null,fg:6,bg:3, blink: false};}assert.deepEqual(context(s),want);assert.equal(renders.length,2);
});
test("queued Colorize captures mode fill colours and channel flags without glyph substitution",async t=>{
    const {s,begin,update,end,options}=setup();await s.dispatch({type:"place",x:2,y:0,bytes:[162,204],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});const before=context(s),want=structuredClone(before);options.missing=true;let release;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r);
    const cmd={...begin("colorize","filled"),paintFg:false,paintBg:true},b=s.dispatch(cmd);await reached;const u=s.dispatch(update({x:5,y:2}));cmd.mode="character";cmd.fill="outline";cmd.paintFg=true;cmd.paintBg=false;cmd.fg=1;cmd.bg=0;const c=s.dispatch(end());options.gate=null;release();for(const p of [b,u,c])assert.equal((await p).ok,true);for(const y of [0,1,2])for(const x of [3,4,5])want.state.cells[y*80+x].bg=3;want.state.cells[2].bg=3;assert.deepEqual(context(s),want);await s.dispatch({type:"undo"});assert.deepEqual(context(s),before);
});
test("cancel competing commands and ownership revocation during rendering exclude all previews from history Save PNG",async t=>{
    for(const mode of ["character","colorize"])for(const fill of ["outline","filled"])for(const type of ["cancelRectangle","save","exportPng","setTypingColors","close","revoked"]){const {s,begin,update,end,options,saved,exported,published}=setup(),before=context(s);let release;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r);
        const b=s.dispatch(begin(mode,fill));await Promise.race([reached,b.then(r=>assert.equal(r.ok,true))]);const u=s.dispatch(update({x:9,y:2}));let c;if(type==="revoked")options.revoked=true;else c=s.dispatch(type==="cancelRectangle"?end(type):type==="save"?{type,destination:"/work.mb5"}:type==="setTypingColors"?{type,fg:14,bg:1}:{type});options.gate=null;release();await b;await u;if(c)assert.equal((await c).ok,true);assert.deepEqual(context(s),before);assert.equal(s.snapshot().line,null);assert.equal(s.snapshot().canUndo,false);assert.equal(published.some(n=>n.line?.render),false);for(const state of [...saved,...exported])assert.deepEqual(state,before.state);assert.equal((await s.dispatch(end())).changed,false);
    }
});
test("two-old-unit overlap repairs context and literal outer remnants through one Undo Redo",async()=>{
    for(const fill of ["outline","filled"]){const {s,begin,end}=setup();await s.dispatch({type:"place",x:2,y:0,bytes:[164,64],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});await s.dispatch({type:"place",x:4,y:0,bytes:[162,98],attrs:[{fg:12,bg:1, blink: false},{fg:11,bg:5, blink: false}]});await s.dispatch({type:"moveCursor",action:{type:"point",x:3,y:0}});await s.dispatch({type:"select",x:5,y:0});const before=context(s),want=structuredClone(before);
        want.state.cells[2]={owner:2,bytes:[32],fg:9,bg:4, blink: false};want.state.cells[3]={owner:3,bytes:[162,204],fg:6,bg:3, blink: false};want.state.cells[4]={owner:3,bytes:null,fg:6,bg:3, blink: false};want.state.cells[5]={owner:5,bytes:[32],fg:11,bg:5, blink: false};want.cursor.x=3;want.selection={x:3,y:0,half:0};assert.equal(before.cursor.x,4);await s.dispatch(begin("character",fill));await s.dispatch(end());assert.deepEqual(context(s),want);await s.dispatch({type:"undo"});assert.deepEqual(context(s),before);await s.dispatch({type:"redo"});assert.deepEqual(context(s),want);
    }
});
test("odd reverse no-fit slots are skipped without snapping and warning is bounded",async()=>{
    for(const fill of ["outline","filled"]){const {s,begin,update,end}=setup(),before=context(s),want=structuredClone(before);for(const y of [0,1,2]){const i=y*80+1;want.state.cells[i]={owner:i,bytes:[162,204],fg:6,bg:3, blink: false};want.state.cells[i+1]={owner:i,bytes:null,fg:6,bg:3, blink: false};}await s.dispatch(begin("character",fill,{x:1,y:0}));await s.dispatch(update({x:0,y:2}));await s.dispatch(update({x:0,y:1}));await s.dispatch(update({x:0,y:2}));await s.dispatch(end());assert.deepEqual(context(s),want);assert.equal(s.snapshot().inputFeedback.filter(r=>r.diagnostics[0].code==="RECTANGLE_NO_FIT").length,1);await s.dispatch({type:"undo"});assert.deepEqual(context(s),before);}
});
test("receipt selection/clipboard guards cannot be bypassed by queued deselection and future IDs cannot own preview",async()=>{
    const {s,begin,update,end,options}=setup(),before=context(s);options.missing=true;assert.equal((await s.dispatch(begin())).error.code,"MISSING_GLYPH");options.missing=false;
    await s.dispatch({type:"selectAll"});const deselect=s.dispatch({type:"deselect"});assert.equal((await s.dispatch(begin())).error.code,"RECTANGLE_ACTIVE");await deselect;await s.dispatch({type:"selectAll"});await s.dispatch({type:"beginCopyBlock"});assert.equal((await s.dispatch(begin())).ok,false);await s.dispatch({type:"cancelPreview"});await s.dispatch({type:"deselect"});
    assert.equal((await s.dispatch(begin())).ok,true);assert.equal((await s.dispatch(begin("character","filled",{x:5,y:0},2))).ok,false);for(const cmd of [update({x:5,y:0},2),end("commitRectangle",2),end("cancelRectangle",2),{...update({x:5,y:0}),documentEpoch:9},update({x:80,y:0}),{...update({x:5,y:0}),endpoint:Object.defineProperty({y:0},"x",{enumerable:true,get(){throw Error("must not read");}})}])assert.equal((await s.dispatch(cmd)).ok,false);await s.dispatch(end("cancelRectangle"));assert.equal((await s.dispatch(begin())).ok,false);assert.deepEqual(context(s),before);
});
test("direct preparation replacement blocked closed and pending lifecycle revoke rectangle ownership",async t=>{
    const {s,begin,end,options}=setup();options.openState=s.snapshot().state;const before=context(s);await s.dispatch(begin());const candidate=await s.prepareOpen("/same.mb5","project");assert.equal(s.snapshot().line,null);assert.deepEqual(context(s),before);await s.activate(candidate);assert.equal((await s.dispatch({...begin(),documentEpoch:0})).error.code,"STALE_INPUT");
    await s.dispatch({type:"place",x:20,y:0,bytes:[65]});options.openState=s.snapshot().state;const dirty=context(s),epoch=s.snapshot().documentEpoch;await s.dispatch(begin());const canceled=await s.dispatch({type:"open",path:"/same.mb5",kind:"project",confirm:()=>"cancel"});assert.equal(canceled.canceled,true);assert.deepEqual(context(s),dirty);assert.equal(s.snapshot().line,null);
    let release;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r);const opening=s.dispatch({type:"open",path:"/same.mb5",kind:"project",confirm:()=>"discard"});await reached;assert.equal((await s.dispatch(begin("character","filled",{x:7,y:0},2))).ok,false);options.gate=null;release();assert.equal((await opening).ok,true);assert.equal(s.snapshot().documentEpoch,epoch+1);assert.equal((await s.dispatch({...end(),documentEpoch:epoch})).changed,false);
    options.blockedReasons=["missing font"];assert.equal((await s.dispatch({type:"open",path:"/blocked.mb5",kind:"project"})).ok,true);const blocked=context(s);assert.equal((await s.dispatch(begin())).ok,false);assert.deepEqual(context(s),blocked);await s.dispatch({type:"close"});assert.equal((await s.dispatch(begin())).ok,false);assert.deepEqual(context(s),blocked);
});
test("failure cancellation nofit and ASCII noop preserve redo; future lines and freehand remain exclusive",async()=>{
    const {s,begin,update,end,token,options}=setup();await s.dispatch({type:"place",x:20,y:0,bytes:[65]});await s.dispatch({type:"undo"});const before=context(s);
    assert.equal((await s.dispatch(begin())).ok,true);options.fail=true;assert.equal((await s.dispatch(update({x:9,y:2}))).ok,false);options.fail=false;assert.deepEqual(context(s),before);assert.equal(s.snapshot().canRedo,true);assert.equal(s.snapshot().line,null);
    await s.dispatch({...begin("character","filled",{x:3,y:0},2),bytes:[32],fg:7,bg:0});await s.dispatch(update({x:7,y:2},2));await s.dispatch(end("commitRectangle",2));assert.deepEqual(context(s),before);assert.equal(s.snapshot().canRedo,true);
    await s.dispatch(begin("character","filled",{x:79,y:0},3));await s.dispatch(end("commitRectangle",3));assert.deepEqual(context(s),before);assert.equal(s.snapshot().inputFeedback.at(-1).diagnostics[0].code,"RECTANGLE_NO_FIT");
    assert.equal((await s.dispatch(begin("character","outline",{x:3,y:0},4))).ok,true);assert.equal((await s.dispatch({type:"updateLine",...token(4),endpoint:{x:9,y:0}})).ok,false);assert.equal((await s.dispatch({type:"beginLine",...token(5),mode:"character",origin:{x:7,y:0},bytes:[65],fg:7,bg:0})).ok,false);assert.notEqual(s.snapshot().line,null);await s.dispatch(end("cancelRectangle",4));
    await s.dispatch({type:"beginFreehand",strokeId:1,documentEpoch:0,profileHash:token().profileHash,bytes:[65],fg:7,bg:0,origin:{x:20,y:0}});assert.equal((await s.dispatch(begin("character","outline",{x:3,y:0},5))).ok,false);
});
test("identical Big5 and Colorize rectangles do not dirty saved state or remove Redo",async()=>{
    for(const fill of ["outline","filled"])for(const mode of ["character","colorize"]){const {s,begin,end}=setup();await s.dispatch({type:"place",x:3,y:0,bytes:[162,204],attrs:[{fg:6,bg:3, blink: false},{fg:6,bg:3, blink: false}]});await s.dispatch({type:"save",destination:"/same.mb5"});await s.dispatch({type:"place",x:20,y:0,bytes:[65]});await s.dispatch({type:"undo"});const before=context(s);assert.equal(s.snapshot().dirty,false);assert.equal(s.snapshot().canRedo,true);await s.dispatch(begin(mode,fill));assert.equal((await s.dispatch(end())).changed,false);assert.deepEqual(context(s),before);assert.equal(s.snapshot().dirty,false);assert.equal(s.snapshot().canRedo,true);}
});
