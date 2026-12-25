"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
let createHalfBlockInput;
try { ({createHalfBlockInput} = require("../../app/big5/half-block-input")); }
catch (e) { if (e.code !== "MODULE_NOT_FOUND" || !e.message.includes("../../app/big5/half-block-input")) throw e; }
function setup() {
    assert.equal(typeof createHalfBlockInput,"function","Half Block input absent");
    const options={allowed:true,blocked:false}, commands=[], previews=[]; let captured=false;
    const rect={left:20,top:30,width:80,height:80}, status={state:{columns:4,rows:2,profileHash:"a".repeat(64)},documentEpoch:0,selectionMode:"unit",closed:false,blockedReasons:[]};
    const input=createHalfBlockInput({element:{getBoundingClientRect:()=>({...rect}),setPointerCapture(){captured=true;},hasPointerCapture:()=>captured,releasePointerCapture(){captured=false;}},snapshot:()=>status,
        command:async c=>{commands.push(c);if(options.gate&&c.type==='beginHalfBlock')await options.gate;return {ok:true};},
        getChoice:()=>options.allowed?{fg:14,bg:4,profileHash:status.state.profileHash,allowed:()=>options.allowed}:null,
        getBrushSize:()=>options.brushSize??1,
        captureOwner:()=>()=>true,isBlocked:()=>options.blocked,onPreview:p=>previews.push(p),onClearPreview:()=>previews.push(null),focusArtwork:()=>{}});
    const event=(x=0,hy=0,extra={})=>({clientX:rect.left+(x+.5)*rect.width/4,clientY:rect.top+(hy+.5)*rect.height/4,pointerId:1,pointerType:"mouse",isPrimary:true,isTrusted:true,button:0,buttons:1,preventDefault(){},...extra});
    return {input,options,commands,previews,event,rect};
}
test("quick release preserves final target/drain; expected capture loss and late movement cannot add tips", async () => {
    const {input,options,commands,event}=setup();let release; options.gate=new Promise(r=>{release=r;});
    input.pointerDown(event()); input.pointerUp(event(0,1,{buttons:0}));
    input.cancelPointer(event(0,1,{type:"lostpointercapture"})); input.pointerMove(event(3,3));
    assert.equal(input.busy(),true); release(); await input.idle();
    assert.deepEqual(commands.map(c=>c.type),["beginHalfBlock","extendHalfBlock","endHalfBlock"]);
    assert.deepEqual(commands[1].targets,[{x:0,hy:1}]);assert.equal(input.busy(),false);
});
test("interruption sends synchronous revocation before pending pump settles, including released drain", async () => {
    for(const released of [false,true]) {
        const {input,options,commands,event}=setup();let release;options.gate=new Promise(r=>{release=r;});
        input.pointerDown(event()); if(released)input.pointerUp(event(1,1,{buttons:0}));
        input.keyDown({key:'Escape',preventDefault(){}});
        assert.equal(commands.at(-1).type,'interruptHalfBlock'); release();await input.idle();
        assert.deepEqual(commands.map(c=>c.type),['beginHalfBlock','interruptHalfBlock']);assert.equal(input.busy(),false);
    }
});
test("physical scale, right colour, guarded mouse fallback, modifiers and owner/geometry retirement", async () => {
    const {input,commands,event,options,rect}=setup();
    for(const extra of [{button:1},{shiftKey:true},{ctrlKey:true},{isPrimary:false},{buttons:3}]) { input.pointerDown(event(0,0,extra));assert.equal(commands.length,0); }
    input.pointerDown(event(0,0,{button:2,buttons:2}));await input.idle();assert.equal(commands[0].color,4);
    input.pointerMove(event(2,0,{pointerId:9,button:2,buttons:2}));
    input.mouseMove(event(0,1,{button:0,buttons:2}));await input.idle();assert.deepEqual(commands[1].targets,[{x:0,hy:1}]);
    rect.width++;input.refresh();assert.equal(commands.at(-1).type,'interruptHalfBlock');await input.idle();
    input.pointerDown(event());await input.idle();options.allowed=false;input.refresh();assert.equal(commands.at(-1).type,'interruptHalfBlock');await input.idle();
});
test("Half Block captures size at press for both buttons, including quick-release queued footprint", async () => {
    for(const button of [0,2]){
        const {input,options,commands,event}=setup();options.brushSize=2;
        let release;options.gate=new Promise(r=>{release=r;});
        input.pointerDown(event(2,2,{button,buttons:button===2?2:1}));
        options.brushSize=9;
        input.pointerUp(event(2,2,{button,buttons:0}));
        release();await input.idle();
        assert.equal(commands[0].color,button===2?4:14);
        assert.deepEqual(commands.map(c=>c.type),['beginHalfBlock','extendHalfBlock','endHalfBlock']);
        assert.deepEqual(commands[1].targets,[{x:1,hy:1},{x:2,hy:1},{x:1,hy:2}]);
        assert.equal(Object.hasOwn(commands[0],'brushSize'),false,"size is not serialized into a command");
    }
});
test("large Half Block interruption discards footprint tail before a blocked render resumes", async () => {
    const {input,options,commands,event}=setup();options.brushSize=9;
    let release;options.gate=new Promise(r=>{release=r;});
    input.pointerDown(event(1,1)); input.pointerUp(event(2,2,{buttons:0}));
    input.finishForCommand({retireReleased:true});release();await input.idle();
    assert.deepEqual(commands.map(c=>c.type),['beginHalfBlock','interruptHalfBlock']);
    assert.equal(input.busy(),false);
});
