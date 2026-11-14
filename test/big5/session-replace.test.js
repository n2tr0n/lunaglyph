const test = require('node:test'), assert = require('node:assert/strict');
const {createSession} = require('../../app/big5/session');
const {profile, rendering} = require('./helpers');
const context = s => { const {state, cursor, selection, rectangle} = s.snapshot(); return {state, cursor, selection, rectangle}; };
function setup() {
    const p = profile(), options = {}, notifications = [], saved = [], exported = [];
    const s = createSession({profile:p, rendering:rendering(), notify:n => notifications.push(n),
        io:{async open() { return {state:options.openState, blockedReasons:options.blockedReasons || []}; },
            async save({state,destination}) { saved.push(state); return {savedState:state,path:destination}; }},
        renderer:{glyphStatus() { throw Error('Replace must not require a selected glyph'); },
            async render(state) { if(options.gate) { options.started(); await options.gate; } if(options.fail) throw Error('injected raster failure'); return {state,canvases:[]}; },
            async exportPng(state) { exported.push(state); return Buffer.from('PNG'); }}});
    const token = (id=1) => ({strokeId:id, documentEpoch:s.snapshot().documentEpoch, profileHash:p.fingerprint});
    const begin = (overrides={}, id=1) => ({type:'beginReplace', ...token(id), from:0, to:12, origin:{x:3,y:0}, ...overrides});
    const extend = (targets,id=1) => ({type:'extendReplace',...token(id),targets});
    const end = (id=1) => ({type:'endReplace',...token(id)});
    return {s,p,options,notifications,saved,exported,token,begin,extend,end};
}
async function ok(s, cmd) { const r=await s.dispatch(cmd); assert.equal(r.ok,true,JSON.stringify(r)); return r; }
function gate(t, options) {
    let release, started;
    options.gate=new Promise(r=>release=r); const reached=new Promise(r=>started=r); options.started=started;
    t.after(()=>release());
    return {async reached(work) { await Promise.race([reached,work.then(r=>assert.equal(r.ok,true,JSON.stringify(r)))]); }, release() { options.gate=null; release(); }};
}
// Literal full-block oracle for the blank BG0 space fixtures below, independent
// of the production candidate solver. Only the listed physical cells are bright.
function brightSpaces(base, targets) {
    const want=structuredClone(base), touched=new Set(targets), owners=new Set(targets.map(i=>i-i%80%2));
    for(const owner of owners)for(let half=0;half<2;half++)want.state.cells[owner+half]={owner,bytes:half?null:[0xa2,0x69],fg:touched.has(owner+half)?12:0,bg:touched.has(owner+half)?4:0,blink:base.state.cells[owner+half].blink};
    return want;
}

test('Replace continuation stroke preserves exact bytes/Blink/context and has one complete Undo/Redo', async()=>{
    const {s,options,begin,extend,end}=setup();
    await ok(s,{type:'place',x:2,y:0,bytes:[162,204],attrs:[{fg:9,bg:1,blink:true},{fg:1,bg:1,blink:true}]});
    options.openState=structuredClone(s.snapshot().state);options.openState.cells[2].blink=options.openState.cells[3].blink=true;
    await ok(s,{type:'open',path:'/blink.mb5',kind:'project',confirm:()=> 'discard'});
    await ok(s,{type:'select',x:3,y:0}); const before=context(s);
    await ok(s,begin({from:1})); await ok(s,extend([{x:3,y:0},{x:4,y:0}]));
    const want=structuredClone(before); want.state.cells[3]={owner:2,bytes:null,fg:12,bg:4,blink:true};
    assert.deepEqual(context(s),want); assert.equal(s.snapshot().freehand.changed,true);
    await ok(s,end()); await ok(s,{type:'undo'}); assert.deepEqual(context(s),before);
    await ok(s,{type:'redo'}); assert.deepEqual(context(s),want); assert.equal(s.snapshot().freehand,null);
    assert.equal(s.snapshot().inputFeedback.at(-1).diagnostics[0].code,'REPLACE_DARKENED','unconvertible text darkening has a compact finish summary');
});
test('Replace darkened-BG-only and no-match no-ops retain clean checkpoint and Redo',async()=>{
    const {s,begin,end}=setup();
    await ok(s,{type:'place',x:3,y:0,bytes:[65],attrs:[{fg:9,bg:4}]});
    await ok(s,{type:'save',destination:'/base.mb5'});
    await ok(s,{type:'place',x:20,y:0,bytes:[66]}); await ok(s,{type:'undo'}); const before=context(s);
    for(const [i,settings] of [{from:4,to:12},{from:1,to:12},{from:4,to:4}].entries()) {
        await ok(s,begin(settings,i+1)); await ok(s,end(i+1)); assert.deepEqual(context(s),before);
        assert.equal(s.snapshot().dirty,false); assert.equal(s.snapshot().canRedo,true);
    }
    await ok(s,{type:'redo'}); assert.deepEqual(s.snapshot().state.cells[20].bytes,[66]);
});
test('Replace frozen settings and targets publish only after raster; duplicates settle without duplicate work',async t=>{
    const {s,options,notifications,begin,extend,end}=setup(),before=context(s),g=gate(t,options);
    const cmd=begin(),b=s.dispatch(cmd); await g.reached(b);
    assert.deepEqual(context(s),before); assert.equal(notifications.length,0);
    const duplicate=await s.dispatch(extend([{x:3,y:0}])); assert.equal(duplicate.changed,false);
    const targets=[{x:5,y:0}],e=s.dispatch(extend(targets)),ending=s.dispatch(end());
    cmd.from=7; cmd.to=2;cmd.origin.x=50; targets[0].x=60;
    g.release(); for(const work of [b,e,ending]) assert.equal((await work).ok,true);
    const want=brightSpaces(before,[3,5]);
    assert.deepEqual(context(s),want); await ok(s,{type:'undo'});assert.deepEqual(context(s),before);
});
test('Replace rejects mixed/stale/reused/invalid admission without disturbing legitimate stroke',async()=>{
    const {s,begin,extend,end,token}=setup(); await ok(s,begin()); const before=context(s);
    for(const cmd of [begin({},2),{type:'endBlink',...token()}, {type:'extendColorize',...token(),targets:[{x:4,y:0}]},
        {...extend([{x:5,y:0}]),documentEpoch:99},{...end(),profileHash:'0'.repeat(64)},extend([{x:-1,y:0}]),extend([{x:80,y:0}])]) {
        assert.equal((await s.dispatch(cmd)).ok,false);assert.deepEqual(context(s),before);assert.ok(s.snapshot().freehand);
    }
    await ok(s,extend([{x:5,y:0}])); await ok(s,end()); assert.equal((await s.dispatch(begin())).ok,false);
    assert.equal((await s.dispatch(extend([{x:6,y:0}]))).ok,false);await ok(s,end());
});
test('Replace raster failure retains only rendered prefix and first failure changes no history',async t=>{
    const {s,options,begin,extend,end}=setup(),before=context(s);
    options.fail=true;assert.equal((await s.dispatch(begin())).ok,false);assert.deepEqual(context(s),before);assert.equal(s.snapshot().canUndo,false);
    options.fail=false;await ok(s,begin({},2)); const prefix=context(s),g=gate(t,options);
    const moving=s.dispatch(extend([{x:5,y:0}],2));await g.reached(moving);
    const late=s.dispatch(extend([{x:6,y:0}],2));options.fail=true;g.release();
    assert.equal((await moving).ok,false);assert.equal((await late).ok,false);assert.deepEqual(context(s),prefix);
    assert.equal(s.snapshot().inputFeedback.at(-1).diagnostics[0].code,'REPLACE_FAILED');
    options.fail=false;await ok(s,end(2));await ok(s,{type:'undo'});assert.deepEqual(context(s),before);
});
for(const type of ['save','saveAs','exportPng','undo','redo','open','revert','close','prepareOpen']) test(`Replace queued ${type} drains admitted points, rejects late movement`,async t=>{
    const {s,options,begin,extend,saved,exported}=setup(); await ok(s,{type:'save',destination:'/base.mb5'});options.openState=s.snapshot().state;
    const before=context(s),g=gate(t,options),b=s.dispatch(begin());await g.reached(b);
    const moving=s.dispatch(extend([{x:4,y:0},{x:4,y:1}]));
    const action=type==='prepareOpen'?s.prepareOpen('/base.mb5','project'):s.dispatch({type,path:'/base.mb5',kind:'project',destination:'/next.mb5',confirm:()=> 'cancel'});
    assert.equal((await s.dispatch(extend([{x:7,y:0}]))).ok,false);g.release();
    for(const work of [b,moving]) assert.equal((await work).ok,true);const result=await action;
    if(type!=='prepareOpen')assert.equal(result.ok,true,JSON.stringify(result));
    const want=brightSpaces(before,[3,4,84]);
    assert.deepEqual(context(s),type==='undo'?before:want);assert.equal(s.snapshot().freehand,null);
    if(['save','saveAs'].includes(type))assert.deepEqual(saved.at(-1),want.state);
    if(type==='exportPng')assert.deepEqual(exported.at(-1),want.state);
    if(['open','revert','close'].includes(type))assert.equal(result.canceled,true);
});
test('Replace successful document replacement and close cannot revive old tokens',async()=>{
    const {s,options,begin,extend}=setup();options.openState=s.snapshot().state;
    const old=extend([{x:5,y:0}]);await ok(s,begin());await ok(s,{type:'open',path:'/new.mb5',kind:'project',confirm:()=> 'discard'});
    const fresh=context(s);assert.equal((await s.dispatch(old)).ok,false);assert.deepEqual(context(s),fresh);
    await ok(s,begin());const close=await s.dispatch({type:'close',confirm:()=> 'discard'});assert.equal(close.closed,true);
    assert.equal((await s.dispatch(begin({},2))).ok,false);
});
test('Replace receipt rejects rectangle, floating selection, blocked resources and half-block ownership',async()=>{
    const {s,options,begin,p,token}=setup();await ok(s,{type:'selectAll'});
    const deselect=s.dispatch({type:'deselect'}),blocked=s.dispatch(begin());await deselect;assert.equal((await blocked).error.code,'RECTANGLE_ACTIVE');
    await ok(s,{type:'selectAll'});await ok(s,{type:'beginCopyBlock'});assert.equal((await s.dispatch(begin())).ok,false);await ok(s,{type:'cancelPreview'});
    await ok(s,{type:'deselect'});
    await ok(s,{type:'beginHalfBlock',strokeId:1,documentEpoch:token().documentEpoch,profileHash:p.fingerprint,origin:{x:0,hy:0},color:1});
    assert.equal((await s.dispatch(begin())).error.code,'SESSION_BUSY');await ok(s,{type:'interruptHalfBlock',...token()});
    options.openState=s.snapshot().state;options.blockedReasons=['FONT_MISSING'];await ok(s,{type:'open',path:'/blocked.mb5',kind:'project',confirm:()=> 'discard'});
    assert.equal((await s.dispatch(begin({},2))).ok,false);
});
test('Replace remains blocked through delayed exact resource recovery, then edits with fresh identity',async t=>{
    const {s,options,begin,extend,end}=setup(),bundle=s.activeResources();
    const stale=extend([{x:5,y:0}]);await ok(s,begin());
    options.openState=s.snapshot().state;options.blockedReasons=['FONT_MISSING'];
    await ok(s,{type:'open',path:'/blocked.mb5',kind:'project',confirm:()=> 'discard'});const retained=context(s);
    const g=gate(t,options),recovering=s.dispatch({type:'resolveResources',bundle});await g.reached(recovering);
    assert.equal((await s.dispatch(begin({},2))).ok,false);assert.deepEqual(context(s),retained);
    g.release();assert.equal((await recovering).ok,true);assert.deepEqual(context(s),retained);assert.deepEqual(s.snapshot().blockedReasons,[]);
    assert.equal((await s.dispatch(stale)).ok,false);
    await ok(s,begin({origin:{x:5,y:0}},2));await ok(s,end(2));const want=brightSpaces(retained,[5]);assert.deepEqual(context(s),want);
    await ok(s,{type:'undo'});assert.deepEqual(context(s),retained);
});
test('Replace failed batch reports only retained darkened prefix, once, excluding failed targets',async()=>{
    const {s,options,begin,extend,end}=setup();
    for(const x of [3,5])await ok(s,{type:'place',x,y:0,bytes:[65],attrs:[{fg:1,bg:4}]});
    const before=context(s);await ok(s,begin({from:4,to:10}));const prefix=context(s);options.fail=true;
    assert.equal((await s.dispatch(extend([{x:5,y:0}]))).ok,false);assert.deepEqual(context(s),prefix);
    assert.deepEqual(s.snapshot().inputFeedback.at(-1).diagnostics,[{code:'REPLACE_FAILED'},{code:'REPLACE_DARKENED',cells:1,convertedPairs:0}]);
    const count=s.snapshot().inputFeedback.length;options.fail=false;await ok(s,end());assert.equal(s.snapshot().inputFeedback.length,count);
    await ok(s,{type:'undo'});assert.deepEqual(context(s),before);
});
