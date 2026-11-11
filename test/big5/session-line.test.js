const test = require("node:test"), assert = require("node:assert/strict");
const {createSession} = require("../../app/big5/session");
const {profile, rendering} = require("./helpers");
function setup() {
    const p=profile(), options={}, saved=[], exported=[], notifications=[], renders=[];
    const s=createSession({profile:p,rendering:rendering(),lineInputAllowed:()=>!options.revoked,notify:n=>notifications.push(n),io:{
        async open(){return {state:options.openState,blockedReasons:options.blockedReasons||[]};},
        async save({state,destination}){saved.push(state);return {savedState:state,path:destination};}
    },renderer:{glyphStatus:()=>({available:!options.missing}),async render(state){
        renders.push(state);
        if(options.gate){options.started();await options.gate;} if(options.fail)throw Error("injected render failure");return {state,canvases:[]};
    },async exportPng(state){exported.push(state);return Buffer.from("PNG");}}});
    const token=(id=1)=>({lineId:id,documentEpoch:s.snapshot().documentEpoch,profileHash:p.fingerprint});
    const begin=(mode="character",origin={x:3,y:0},id=1)=>({type:"beginLine",...token(id),mode,origin,...(mode==="character"?{bytes:[162,204],fg:6,bg:3}:{paintFg:true,paintBg:false,fg:6,bg:3})});
    const update=(endpoint,id=1)=>({type:"updateLine",...token(id),endpoint});
    const end=(type="commitLine",id=1)=>({type,...token(id)});
    return {s,p,options,saved,exported,notifications,renders,begin,update,end};
}
const context=s=>{const {state,cursor,selection,rectangle}=s.snapshot();return {state,cursor,selection,rectangle};};
test("held line previews endpoint candidate only; release is one exact-byte complete-context Undo",async()=>{
    const {s,begin,update,end}=setup();
    await s.dispatch({type:"place",x:2,y:0,bytes:[164,64],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});
    const before=context(s),dirty=s.snapshot().dirty;
    assert.equal((await s.dispatch(begin())).ok,true,"Line start is supported");
    await s.dispatch(update({x:7,y:0}));
    assert.deepEqual(context(s),before);assert.equal(s.snapshot().dirty,dirty);
    const want=structuredClone(before);want.state.cells[2]={owner:2,bytes:[32],fg:9,bg:4, blink: false};
    for(const x of [3,5,7]) {want.state.cells[x]={owner:x,bytes:[162,204],fg:6,bg:3, blink: false};want.state.cells[x+1]={owner:x,bytes:null,fg:6,bg:3, blink: false};}
    assert.deepEqual(s.snapshot().line.render.state,want.state);
    // Endpoint changes replace the candidate, not accumulate previous bends.
    await s.dispatch(update({x:3,y:2}));assert.deepEqual(s.snapshot().line.render.state.cells[5],before.state.cells[5]);
    await s.dispatch(update({x:7,y:0}));await s.dispatch(end());assert.deepEqual(context(s),want);assert.equal(s.snapshot().line,null);
    await s.dispatch({type:"undo"});assert.deepEqual(context(s),before);await s.dispatch({type:"redo"});assert.deepEqual(context(s),want);
    await s.dispatch(end());assert.deepEqual(context(s),want);
});
test("color line touches whole owners and cancellation/noop preserve Redo",async()=>{
    const {s,begin,update,end}=setup();await s.dispatch({type:"place",x:2,y:0,bytes:[162,204],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});
    await s.dispatch({type:"place",x:20,y:0,bytes:[65]});await s.dispatch({type:"undo"});
    const before=context(s);assert.equal(s.snapshot().canRedo,true);
    assert.equal((await s.dispatch(begin("colorize"))).ok,true);
    await s.dispatch(update({x:5,y:0}));assert.deepEqual(context(s),before);assert.equal(s.snapshot().canRedo,true);
    await s.dispatch(end("cancelLine"));assert.deepEqual(context(s),before);assert.equal(s.snapshot().canRedo,true);
    await s.dispatch({...begin("colorize",{x:3,y:0},2),paintFg:false,paintBg:false});await s.dispatch(end("commitLine",2));assert.deepEqual(context(s),before);assert.equal(s.snapshot().canRedo,true);
    await s.dispatch(begin("colorize",{x:3,y:0},3));await s.dispatch(end("commitLine",3));
    const want=structuredClone(before);want.state.cells[2].fg=want.state.cells[3].fg=6;assert.deepEqual(context(s),want);assert.deepEqual(want.state.cells[2].bytes,[162,204]);
    await s.dispatch({type:"undo"});assert.deepEqual(context(s),before);
});
test("cancellation during render and competing Save/PNG discard all pending work",async t=>{
    for(const type of ["cancelLine","save","exportPng","setTypingColors","close"]) {
        const {s,begin,update,end,options,saved,exported,notifications}=setup(),before=context(s);
        let release;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r);
        const b=s.dispatch(begin());await Promise.race([reached,b.then(r=>assert.equal(r.ok,true,"Line admission reaches renderer"))]);const u=s.dispatch(update({x:9,y:0}));
        const c=s.dispatch(type==="cancelLine"?end(type):type==="save"?{type,destination:"/work.mb5"}:type==="setTypingColors"?{type,fg:14,bg:1}:{type});
        options.gate=null;release();await b;await u;assert.equal((await c).ok,true);
        assert.deepEqual(context(s),before);assert.equal(s.snapshot().line,null);assert.equal(s.snapshot().canUndo,false);
        assert.equal(notifications.some(n=>n.line?.render),false,"Canceled asynchronous render never publishes");
        if(saved.length)assert.deepEqual(saved[0],before.state);if(exported.length)assert.deepEqual(exported[0],before.state);
        assert.equal((await s.dispatch(end())).changed,false);
    }
});
test("failed line render discards displayed candidate and preserves exact state/history/Redo",async()=>{
    const {s,begin,update,end,options}=setup();await s.dispatch({type:"place",x:20,y:0,bytes:[65]});await s.dispatch({type:"undo"});const before=context(s);
    assert.equal((await s.dispatch(begin())).ok,true);options.fail=true;
    assert.equal((await s.dispatch(update({x:9,y:0}))).ok,false);assert.equal(s.snapshot().line,null);assert.deepEqual(context(s),before);assert.equal(s.snapshot().canRedo,true);
    options.fail=false;await s.dispatch(end());assert.deepEqual(context(s),before);
});
test("line receipt guards reject malformed/stale/rectangle/preview data before queued authorization",async()=>{
    const {s,begin,update,end,options}=setup();const before=context(s);
    for(const cmd of [{...begin(),lineId:NaN},{...begin(),documentEpoch:99},{...begin(),profileHash:"0".repeat(64)},
        {...begin(),bytes:Object.assign([65],{extra:1})},{...begin(),bytes:[,65]},{...begin(),fg:16},{...begin(),bg:8},
        {...begin("colorize"),paintFg:1},{...begin(),extra:true},{...begin(),origin:{x:80,y:0}},{...begin(),origin:{x:3,y:0,extra:true}},{...begin(),mode:"rectangle"},
        {...begin(),origin:Object.defineProperty({y:0},"x",{enumerable:true,get(){throw Error("must not read nested getter");}})},
        Object.create(begin()),
        Object.defineProperty({...begin()},"fg",{enumerable:true,get(){throw Error("must not call getter");}})]) {
        assert.equal((await s.dispatch(cmd)).ok,false);assert.deepEqual(context(s),before);
    }
    options.missing=true;assert.equal((await s.dispatch(begin())).error.code,"MISSING_GLYPH");options.missing=false;
    await s.dispatch({type:"selectAll"});const deselect=s.dispatch({type:"deselect"});assert.equal((await s.dispatch(begin())).error.code,"RECTANGLE_ACTIVE");await deselect;
    await s.dispatch({type:"selectAll"});await s.dispatch({type:"beginCopyBlock"});assert.equal((await s.dispatch(begin())).ok,false);await s.dispatch({type:"cancelPreview"});await s.dispatch({type:"deselect"});
    assert.equal((await s.dispatch(begin())).ok,true);assert.equal((await s.dispatch(begin("character",{x:5,y:0},2))).ok,false);
    for(const cmd of [update({x:80,y:0}),update({x:4,y:-1}),{...update({x:5,y:0}),documentEpoch:9},update({x:5,y:0},9)])assert.equal((await s.dispatch(cmd)).ok,false);
    await s.dispatch(end("cancelLine"));
    assert.equal((await s.dispatch(begin())).ok,false,"Canceled identity cannot be reused in the same epoch");
});
test("queued line captures immutable bytes/colours and coalesces many endpoint replacements",async t=>{
    const {s,begin,update,end,options,renders,notifications}=setup(),before=context(s);let release;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r);
    const command=begin(),b=s.dispatch(command);await reached;const move=update({x:5,y:0}),u=s.dispatch(move);
    command.bytes[1]=81;command.fg=1;command.origin.x=40;move.endpoint.x=60;
    for(let i=0;i<1000;i++)await s.dispatch(update({x:i%2?7:9,y:0}));
    const c=s.dispatch(end());options.gate=null;release();for(const pending of [b,u,c])assert.equal((await pending).ok,true);
    const want=structuredClone(before);for(const x of [3,5,7]){want.state.cells[x]={owner:x,bytes:[162,204],fg:6,bg:3, blink: false};want.state.cells[x+1]={owner:x,bytes:null,fg:6,bg:3, blink: false};}
    assert.deepEqual(context(s),want);assert.equal(renders.length,2,"One in-flight render plus one latest endpoint, not an event backlog");
    assert.equal(notifications.some(n=>n.line?.render?.state.cells[9].bytes?.[0]===162),false,"Superseded endpoint never publishes");
});
test("two-old-unit overlap preserves literal outer split remnants and repaired context through history",async()=>{
    const {s,begin,end}=setup();
    await s.dispatch({type:"place",x:2,y:0,bytes:[164,64],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});await s.dispatch({type:"place",x:4,y:0,bytes:[162,98],attrs:[{fg:12,bg:1, blink: false},{fg:11,bg:5, blink: false}]});
    await s.dispatch({type:"moveCursor",action:{type:"point",x:3,y:0}});await s.dispatch({type:"select",x:5,y:0});const before=context(s),want=structuredClone(before);
    want.state.cells[2]={owner:2,bytes:[32],fg:9,bg:4, blink: false};want.state.cells[3]={owner:3,bytes:[162,204],fg:6,bg:3, blink: false};want.state.cells[4]={owner:3,bytes:null,fg:6,bg:3, blink: false};want.state.cells[5]={owner:5,bytes:[32],fg:11,bg:5, blink: false};
    want.cursor.x=3;want.selection={x:3,y:0,half:0};
    // select moved the cursor to old owner 4; after overwrite it resolves new owner 3.
    assert.equal(before.cursor.x,4);await s.dispatch(begin());await s.dispatch(end());assert.deepEqual(context(s),want);
    await s.dispatch({type:"undo"});assert.deepEqual(context(s),before);await s.dispatch({type:"redo"});assert.deepEqual(context(s),want);
});
test("ASCII and Big5 no-op lines and both no-fit edges preserve clean state and Redo",async()=>{
    const {s,begin,update,end}=setup();await s.dispatch({type:"place",x:30,y:0,bytes:[65]});await s.dispatch({type:"undo"});const before=context(s);
    await s.dispatch({...begin(),bytes:[32],fg:7,bg:0});await s.dispatch(update({x:10,y:0}));await s.dispatch(end());assert.deepEqual(context(s),before);assert.equal(s.snapshot().canRedo,true);assert.equal(s.snapshot().dirty,false);
    await s.dispatch(begin("character",{x:79,y:0},2));await s.dispatch(end("commitLine",2));assert.deepEqual(context(s),before);assert.equal(s.snapshot().canRedo,true);assert.equal(s.snapshot().inputFeedback.at(-1).diagnostics[0].code,"LINE_NO_FIT");
    await s.dispatch(begin("character",{x:1,y:0},3));await s.dispatch(update({x:0,y:1},3));await s.dispatch(end("commitLine",3));assert.deepEqual(s.snapshot().state.cells[80],before.state.cells[80]);assert.deepEqual(s.snapshot().state.cells[0],before.state.cells[0]);
    await s.dispatch({type:"undo"});assert.deepEqual(context(s),before);
    await s.dispatch({type:"place",x:3,y:0,bytes:[162,204],attrs:[{fg:6,bg:3, blink: false},{fg:6,bg:3, blink: false}]});await s.dispatch({type:"save",destination:"/noop.mb5"});const pair=context(s);
    await s.dispatch(begin("character",{x:3,y:0},4));await s.dispatch(end("commitLine",4));assert.deepEqual(context(s),pair);assert.equal(s.snapshot().dirty,false);
});
test("direct preparation and blocked/replaced/closed sessions cannot receive a stale line",async()=>{
    const {s,p,begin,end,options}=setup();options.openState=s.snapshot().state;const before=context(s);
    await s.dispatch(begin());const candidate=await s.prepareOpen("/same.mb5","project");assert.equal(s.snapshot().line,null);assert.deepEqual(context(s),before);
    await s.activate(candidate);assert.equal((await s.dispatch({...begin(),documentEpoch:0})).error.code,"STALE_INPUT");assert.equal(s.snapshot().state.profileHash,p.fingerprint);
    options.blockedReasons=["missing font"];assert.equal((await s.dispatch({type:"open",kind:"project",path:"/blocked.mb5"})).ok,true);const blocked=context(s);assert.equal((await s.dispatch(begin())).ok,false);assert.deepEqual(context(s),blocked);assert.equal(s.snapshot().line,null);
    await s.dispatch({type:"close"});assert.equal((await s.dispatch(begin())).ok,false);assert.deepEqual(context(s),blocked);assert.equal((await s.dispatch(end())).changed,false);
});
test("input or retired panel ownership revocation during render cannot publish or commit",async t=>{
    const {s,begin,end,options,notifications}=setup(),before=context(s);let release;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r);
    const b=s.dispatch(begin());await reached;options.revoked=true;options.gate=null;release();await b;
    assert.equal(notifications.some(n=>n.line?.render),false,"Render must recheck input/panel ownership before publication");assert.equal(s.snapshot().line,null);assert.deepEqual(context(s),before);
    assert.equal((await s.dispatch(end())).changed,false);assert.equal(s.snapshot().canUndo,false);
    assert.equal((await s.dispatch(begin("character",{x:7,y:0},2))).ok,false);assert.deepEqual(context(s),before);
});
test("canceled dirty replacement retains base, and fresh line admission cannot bypass pending lifecycle work",async t=>{
    const {s,begin,end,options}=setup();await s.dispatch({type:"place",x:20,y:0,bytes:[65]});options.openState=s.snapshot().state;const before=context(s),epoch=s.snapshot().documentEpoch;
    await s.dispatch(begin());const canceled=await s.dispatch({type:"open",path:"/same.mb5",kind:"project",confirm:()=>"cancel"});assert.equal(canceled.canceled,true);assert.equal(s.snapshot().documentEpoch,epoch);assert.deepEqual(context(s),before);assert.equal(s.snapshot().line,null);
    let release;options.gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>options.started=r);
    const opening=s.dispatch({type:"open",path:"/same.mb5",kind:"project",confirm:()=>"discard"});await reached;
    assert.equal((await s.dispatch(begin("character",{x:7,y:0},2))).ok,false);options.gate=null;release();assert.equal((await opening).ok,true);
    assert.equal(s.snapshot().documentEpoch,epoch+1);assert.deepEqual(context(s).state,before.state);assert.equal((await s.dispatch({...end(),documentEpoch:epoch})).changed,false);
});
