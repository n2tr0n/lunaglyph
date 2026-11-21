"use strict";
const test=require('node:test'),assert=require('node:assert/strict');
const {bindInput}=require('../../app/big5/input');
function setup(t){
    const prior={document:global.document,window:global.window},commands=[],options={tool:'line-half-block',allowed:true};
    function node(){const listeners=new Map();return {style:{},dataset:{},value:'',setAttribute(){},appendChild(){},remove(){},closest(){return null;},
        addEventListener(k,f){listeners.set(k,f);},removeEventListener(k){listeners.delete(k);},emit(k,e){listeners.get(k)?.({target:this,type:k,preventDefault(){},stopPropagation(){},...e});},
        focus(){document.activeElement=this;},setPointerCapture(){},hasPointerCapture(){return false;}};}
    global.document={...node(),body:node(),createElement:node};global.window=node();
    t.after(()=>Object.assign(global,prior));
    const rect={left:20,top:30,width:80,height:80},element={...node(),getBoundingClientRect:()=>({...rect})};
    const status={state:{columns:4,rows:2,profileHash:'a'.repeat(64)},documentEpoch:0,selectionMode:'unit',blockedReasons:[],closed:false};
    const input=bindInput({element,snapshot:()=>status,getTool:()=>options.tool,
        getShapeHalfBlockChoice:()=>({fg:14,bg:4,profileHash:status.state.profileHash,allowed:()=>options.allowed}),
        command:async c=>{commands.push(c);if(options.gate&&c.type.startsWith('begin'))await options.gate;return {ok:true};}});
    const event=(x,hy,extra={})=>({clientX:rect.left+(x+.5)*20,clientY:rect.top+(hy+.5)*20,pointerId:1,pointerType:'mouse',isPrimary:true,isTrusted:true,button:0,buttons:1,...extra});
    t.after(()=>input.dispose());return {input,element,event,commands,options,rect};
}
test('shape input captures HalfPoints and right sidebar colour at scaled coordinates',async t=>{
    const {element,input,event,commands}=setup(t);
    element.emit('pointerdown',event(1,1,{button:2,buttons:2}));await input.idle();
    assert.equal(commands[0]?.mode,'half-block');assert.equal(commands[0].color,4);assert.deepEqual(commands[0].origin,{x:1,hy:1});
    element.emit('mousemove',event(1,2,{button:0,buttons:2}));await input.idle();assert.deepEqual(commands[1].endpoint,{x:1,hy:2});
    element.emit('pointerup',event(1,3,{button:2,buttons:0}));await input.idle();assert.equal(commands.at(-1).type,'commitLine');
});
test('quick release drains the final endpoint and expected capture loss does not cancel',async t=>{
    const {element,input,event,commands,options}=setup(t);let release;options.gate=new Promise(r=>{release=r;});
    element.emit('pointerdown',event(0,0));element.emit('pointerup',event(0,1,{buttons:0}));element.emit('lostpointercapture',event(0,1,{buttons:0}));release();await input.idle();
    assert.deepEqual(commands.map(c=>c.type),['beginLine','updateLine','commitLine']);assert.deepEqual(commands[1].endpoint,{x:0,hy:1});
});
test('modifiers/chords/geometry and captured permission loss never reinterpret a shape',async t=>{
    const {element,input,event,commands,options,rect}=setup(t);
    for(const extra of [{shiftKey:true},{ctrlKey:true},{isPrimary:false},{button:0,buttons:3}])element.emit('pointerdown',event(0,0,extra));
    assert.equal(commands.length,0);
    element.emit('pointerdown',event(0,0));await input.idle();rect.width++;input.refreshHover();await input.idle();assert.equal(commands.at(-1).type,'cancelLine');
    element.emit('pointerdown',event(0,0));await input.idle();options.allowed=false;input.refreshHover();await input.idle();assert.equal(commands.at(-1).type,'cancelLine');
});
test('finish cancels held input synchronously but awaits normally released completion',async t=>{
    const {element,input,event,commands,options}=setup(t);let release;options.gate=new Promise(r=>{release=r;});
    element.emit('pointerdown',event(0,0));
    assert.equal(typeof input.finishLineForCommand,'function','shape finish contract absent');
    const finish=input.finishLineForCommand();assert.equal(commands.at(-1).type,'cancelLine');release();await finish;await input.idle();
});
test('retired held shape finish waits for its pending pump before modal admission',async t=>{
    const {element,input,event,commands,options}=setup(t);let release;options.gate=new Promise(r=>{release=r;});
    element.emit('pointerdown',event(0,0));let settled=false;
    const finish=input.finishLineForCommand({retireReleased:true}).then(()=>{settled=true;});
    assert.equal(commands.at(-1).type,'cancelLine','revoke synchronously');
    await Promise.resolve();await Promise.resolve();await Promise.resolve();
    assert.equal(settled,false,'modal must wait for the retired input pump, not just cancel receipt');
    release();await finish;await input.idle();assert.equal(input.interactionBusy(),false);
});
test('public drawing finish preserves released shapes and drains canceled held shapes',async t=>{
    for(const released of [false,true]){
        const {element,input,event,commands,options}=setup(t);let release;options.gate=new Promise(r=>{release=r;});
        element.emit('pointerdown',event(0,0));if(released)element.emit('pointerup',event(0,1,{buttons:0}));
        let settled=false;const finish=input.finishFreehand().then(()=>{settled=true;});
        assert.equal(commands.filter(c=>c.type==='cancelLine').length,released?0:1);
        await Promise.resolve();await Promise.resolve();await Promise.resolve();assert.equal(settled,false);
        release();await finish;await input.idle();assert.equal(input.interactionBusy(),false);
        if(released)assert.equal(commands.at(-1).type,'commitLine');
    }
});
test('Control prefix and ordered shortcut do not cancel released shape completion',async t=>{
    const {element,input,event,commands,options}=setup(t);let release;options.gate=new Promise(r=>{release=r;});
    element.emit('pointerdown',event(0,0));element.emit('pointerup',event(0,1,{buttons:0}));
    document.emit('keydown',{key:'Control',ctrlKey:true});document.emit('keydown',{key:'z',ctrlKey:true});
    assert.equal(commands.some(c=>c.type==='cancelLine'),false,'ordered shortcut prefix must retain released ownership');
    release();await input.idle();assert.ok(commands.some(c=>c.type==='commitLine'));assert.ok(commands.some(c=>c.type==='undo'));
});
