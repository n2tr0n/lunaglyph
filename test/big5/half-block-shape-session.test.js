"use strict";
const test=require('node:test'),assert=require('node:assert/strict');
const {createSession}=require('../../app/big5/session'),{profile,rendering}=require('./helpers');
const {encodeAnsi}=require('../../app/big5/ansi-write');
const {assertAnsiGrid}=require('../ansi-grid.cjs');
function setup(){
    const p=profile(),options={allowed:true},saved=[],exported=[],defaults={profile:p,rendering:rendering()};
    const s=createSession({...defaults,ansiDefaults:defaults,lineInputAllowed:()=>options.allowed,
        io:{async saveAnsi({state,destination}){if(options.saveFail)throw Error("save failed");saved.push(state);return {path:destination,canonicalPath:destination};},async openAnsi(file){return {bytes:encodeAnsi(options.openState,defaults),canonicalPath:file};}},
        renderer:{glyphStatus:()=>({available:true}),async render(state){if(options.gate){options.started();await options.gate;}if(options.fail)throw Error('render failed');return {state,canvases:[]};},async exportPng(state){exported.push(state);return Buffer.from('PNG');}}});
    const token=(id=1)=>({lineId:id,documentEpoch:s.snapshot().documentEpoch,profileHash:p.fingerprint});
    const cmd=(type,extra={},id=1)=>({type,...token(id),...extra});
    const begin=(family='Line',extra={},id=1)=>cmd(`begin${family}`,{mode:'half-block',origin:{x:0,hy:0},color:14,...(family==='Line'?{}:{fill:'outline'}),...extra},id);
    return {s,options,saved,exported,cmd,begin};
}
const context=s=>{const {state,cursor,selection,rectangle,dirty,canUndo,canRedo}=s.snapshot();return {state,cursor,selection,rectangle,dirty,canUndo,canRedo};};
function gate(o){let release;const reached=new Promise(r=>{o.started=r;});o.gate=new Promise(r=>{release=r;});return {reached,release(){o.gate=null;release();}};}
test('all shape families replace previews from the original and commit one full-context history entry',async()=>{
    for(const family of ['Line','Rectangle','Ellipse']){
        const {s,begin,cmd}=setup();await s.dispatch({type:'select',x:1,y:0});const before=context(s);
        const b=await s.dispatch(begin(family));assert.equal(b.ok,true,JSON.stringify(b));assert.deepEqual(context(s),before);
        await s.dispatch(cmd(`update${family}`,{endpoint:{x:4,hy:4}}));await s.dispatch(cmd(`update${family}`,{endpoint:{x:0,hy:1}}));
        assert.equal(s.snapshot().line.summary.skipped,0);assert.equal(s.snapshot().line.summary.approximated,0);
        const r=await s.dispatch(cmd(`commit${family}`));assert.equal(r.ok,true);assert.equal(r.changed,true);const after=context(s);
        assert.deepEqual(after.state.cells[4],before.state.cells[4],'shrunken shape has no residue');
        await s.dispatch({type:'undo'});assert.deepEqual(s.snapshot().state,before.state);assert.deepEqual(s.snapshot().cursor,before.cursor);
        await s.dispatch({type:'redo'});assert.deepEqual(s.snapshot().state,after.state);
    }
});
test('gray/no-fit candidates preserve exact Redo and checkpoint context',async()=>{
    const {s,begin,cmd}=setup();await s.dispatch({type:'place',x:20,y:0,bytes:[65]});await s.dispatch({type:'undo'});const before=context(s);
    assert.equal((await s.dispatch(begin('Line',{color:8}))).ok,true);await s.dispatch(cmd('commitLine'));assert.deepEqual(context(s),before);
    await s.dispatch({type:'place',x:0,y:0,bytes:[65]});const text=context(s);
    assert.equal((await s.dispatch(begin('Line',{color:1},2))).ok,true);await s.dispatch(cmd('commitLine',{},2));assert.deepEqual(context(s),text);
});
test('held command cancels but released Save/PNG/Undo waits for final raster',async t=>{
    for(const action of ['save','saveAs','exportPng','undo','selectAll'])for(const released of [false,true]){
        const {s,options,begin,cmd,saved,exported}=setup(),before=context(s),g=gate(options);t.after(g.release);
        const starting=s.dispatch(begin());
        const reached=await Promise.race([g.reached.then(()=>true),starting.then(r=>r.ok?true:r)]);assert.equal(reached,true,JSON.stringify(reached));
        const ending=released?s.dispatch(cmd('commitLine')):Promise.resolve();
        const doing=s.dispatch({type:action,...(['save','saveAs'].includes(action)?{destination:'/work.ans'}:{})});g.release();
        const results=await Promise.all([starting,ending,doing]);assert.equal(results.at(-1).ok,true,JSON.stringify(results));
        if(saved.length)assert.equal(saved[0].cells[0].bg,released?6:0);
        if(exported.length)assert.equal(exported[0].cells[0].bg,released?6:0);
        if(action==='undo'){assert.deepEqual(s.snapshot().state,before.state);assert.equal(s.snapshot().canRedo,released);}
        assert.equal(s.snapshot().line,null);
    }
});
test('synchronous cancellation and failed latest render never commit a prior preview',async t=>{
    for(const reason of ['cancel','permission','failure']){
        const {s,options,begin,cmd}=setup(),before=context(s);assert.equal((await s.dispatch(begin())).ok,true);
        const g=gate(options);t.after(g.release);const moving=s.dispatch(cmd('updateLine',{endpoint:{x:0,hy:1}}));await g.reached;
        if(reason==='cancel')s.dispatch(cmd('cancelLine'));if(reason==='permission')options.allowed=false;if(reason==='failure')options.fail=true;
        g.release();await moving;assert.deepEqual(context(s),before);assert.equal(s.snapshot().line,null);
    }
});
test('half-grid update cannot enter ordinary candidate and ordinary points cannot enter Half Block',async()=>{
    const {s,begin,cmd}=setup();assert.equal((await s.dispatch(begin())).ok,true);
    assert.equal((await s.dispatch(cmd('updateLine',{endpoint:{x:0,y:1}}))).ok,false);await s.dispatch(cmd('cancelLine'));
    assert.equal((await s.dispatch(cmd('beginLine',{mode:'character',origin:{x:0,y:0},bytes:[65],fg:7,bg:0},2))).ok,true);
    assert.equal((await s.dispatch(cmd('updateLine',{endpoint:{x:0,hy:1}},2))).ok,false);
});
test('source/resource replacement retires released work and canceled close never resumes held work',async t=>{
    const {s,options,begin,cmd}=setup(),base=context(s);options.openState=base.state;const g=gate(options);t.after(g.release);
    const starting=s.dispatch(begin());const reached=await Promise.race([g.reached.then(()=>true),starting.then(r=>r.ok?true:r)]);assert.equal(reached,true,JSON.stringify(reached));
    const ending=s.dispatch(cmd('commitLine')),opening=s.dispatch({type:'open',kind:'ansi',path:'/next.ans',confirm:async()=> 'discard'});
    g.release();await Promise.all([starting,ending,opening]);assert.equal(s.snapshot().documentEpoch,1);assertAnsiGrid(base.state.cells,s.snapshot().state.cells);
    await s.dispatch({type:'place',x:20,y:0,bytes:[65]});const changed=context(s);assert.equal((await s.dispatch(begin('Line',{},2))).ok,true);
    assert.equal((await s.dispatch({type:'close',confirm:async()=> 'cancel'})).canceled,true);assert.deepEqual(context(s),changed);assert.equal(s.snapshot().line,null);
});
test('shape completion reports one final combined approximation/skip summary, not preview history',async()=>{
    const {s,begin,cmd}=setup();await s.dispatch({type:'place',x:2,y:0,bytes:[65]});
    await s.dispatch(begin());await s.dispatch(cmd('updateLine',{endpoint:{x:2,hy:0}}));
    assert.equal(s.snapshot().inputFeedback.length,0,'held candidates do not emit completion summaries');
    await s.dispatch(cmd('commitLine'));
    assert.equal(s.snapshot().inputFeedback.length,1,'one final summary per shape');
    assert.deepEqual(s.snapshot().inputFeedback[0].diagnostics,[{code:'HALF_BLOCK_SHAPE_SUMMARY',approximated:2,skipped:1,requested:14,actual:6}]);
    const after=s.snapshot().state;await s.dispatch({type:'undo'});await s.dispatch({type:'redo'});assert.deepEqual(s.snapshot().state,after);
});
