const test=require("node:test"),assert=require("node:assert/strict");
const {profile,rendering}=require("./helpers"),{createSession}=require("../../app/big5/session");
function fixture(){const p=profile(),options={fail:false};const session=createSession({profile:p,rendering:rendering(),io:{},renderer:{async render(state){if(options.fail)throw Error("render failed");return {state};},glyphStatus:()=>({available:true})}});return {session,options,p};}
test("blink whole stroke Undo, no-op Redo retention, stale/reused tokens",async()=>{
    const {session:s,p}=fixture(),token={strokeId:1,documentEpoch:0,profileHash:p.fingerprint},before=s.snapshot().state;
    assert.equal((await s.dispatch({type:"beginBlink",...token,origin:{x:0,y:0},blink:true})).ok,true);
    assert.equal((await s.dispatch({type:"extendBlink",...token,targets:[{x:1,y:0},{x:2,y:0}]})).ok,true);
    assert.equal((await s.dispatch({type:"endBlink",...token})).ok,true);
    const marked=s.snapshot().state;assert.deepEqual(marked.cells.slice(0,4).map(c=>c.blink),[true,true,true,false]);
    await s.dispatch({type:"undo"});assert.deepEqual(s.snapshot().state,before);
    const noop={...token,strokeId:2};await s.dispatch({type:"beginBlink",...noop,origin:{x:0,y:0},blink:false});await s.dispatch({type:"endBlink",...noop});
    assert.equal(s.snapshot().canRedo,true);await s.dispatch({type:"redo"});assert.deepEqual(s.snapshot().state,marked);
    assert.equal((await s.dispatch({type:"beginBlink",...token,origin:{x:3,y:0},blink:false})).ok,false);
    assert.equal((await s.dispatch({type:"beginBlink",...token,strokeId:3,documentEpoch:1,origin:{x:3,y:0},blink:false})).ok,false);
});
test("failed blink batch keeps only prior published work and first failure creates no history",async()=>{
    for(const prior of [false,true]){
        const {session:s,p,options}=fixture(),token={strokeId:1,documentEpoch:0,profileHash:p.fingerprint},before=s.snapshot().state;
        if(prior)assert.equal((await s.dispatch({type:"beginBlink",...token,origin:{x:0,y:0},blink:true})).ok,true);
        options.fail=true;
        const result=await s.dispatch(prior?{type:"extendBlink",...token,targets:[{x:1,y:0}]}:{type:"beginBlink",...token,origin:{x:0,y:0},blink:true});
        assert.equal(result.ok,false);assert.equal(s.snapshot().state.cells[1].blink,false);
        assert.equal(s.snapshot().state.cells[0].blink,prior);assert.equal(s.snapshot().canUndo,prior);
        options.fail=false;if(prior){await s.dispatch({type:"undo"});assert.deepEqual(s.snapshot().state,before);}
    }
});

test("queued close drains pending blink raster and rejects late extension without stale publication",async t=>{
    const p=profile();let release,entered;
    const gate=new Promise(resolve=>release=resolve),reached=new Promise(resolve=>entered=resolve);t.after(()=>release());
    const s=createSession({profile:p,rendering:rendering(),io:{},renderer:{async render(state){entered();await gate;return {state};}}});
    const token={strokeId:1,documentEpoch:0,profileHash:p.fingerprint};
    const pending=s.dispatch({type:"beginBlink",...token,origin:{x:0,y:0},blink:true});await reached;
    const close=s.dispatch({type:"close",confirm:async()=>"discard"});
    const late=await s.dispatch({type:"extendBlink",...token,targets:[{x:1,y:0}]});assert.equal(late.ok,false);
    release();assert.equal((await pending).ok,true);assert.equal((await close).closed,true);
    assert.equal(s.snapshot().closed,true);assert.equal(s.snapshot().state.cells[1].blink,false);
    assert.equal((await s.dispatch({type:"beginBlink",...token,strokeId:2,origin:{x:2,y:0},blink:true})).ok,false);
});
