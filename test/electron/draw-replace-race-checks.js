const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
// Gate the production rasterizer's scheduling yield, never its result or state.
const gate=`(()=>{const original=Promise.resolve;let release;const promise=new Promise(r=>release=r);window.__replaceGate={entered:false,release};Promise.resolve=function(value){if(new Error().stack.includes('/app/big5/renderer.js')){Promise.resolve=original;window.__replaceGate.entered=true;return promise;}return original.call(Promise,value);};return true;})()`;
async function run(d,dir){
    const {js,idle,state,command,click,pointer,colors,win}=d;
    const enter=()=>js("(async()=>{for(let i=0;i<100;i++){if(window.__replaceGate.entered)return true;await new Promise(r=>setTimeout(r,10));}throw Error('Replace renderer gate not entered');})()");
    const release=()=>js('window.__replaceGate.release();true');
    const rawClick=async selector=>{
        const p=await js(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n||n.disabled)throw Error('unreachable race control');const r=n.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};})()`);
        await d.mouse('mousePressed',p);await d.mouse('mouseReleased',p);
    };
    await click('#big5-tool-draw');await click('#big5-draw-replace');await colors(12,0);
    const before=await state();await js(gate);await pointer('mousePressed',20,2);await enter();
    // A second independent pointer press must not replace the held primary's
    // origin, queue a new stroke, or consume its one history transaction.
    await js("(()=>{const n=document.getElementById('canvas_container'),r=n.getBoundingClientRect();n.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:99,pointerType:'mouse',button:0,buttons:1,clientX:r.left+355,clientY:r.top+25}));return true;})()");
    assert.deepEqual(await state(),before,'second press cannot publish while the original raster is pending');
    await pointer('mouseMoved',21,2);
    await rawClick('#big5-draw-colorize');await rawClick('#big5-draw-replace');
    await release();await idle();await pointer('mouseMoved',22,2);await pointer('mouseReleased',22,2);await idle();
    const prefix=structuredClone(before);prefix.cells[100]={owner:100,bytes:[0xa2,0x69],fg:12,bg:4,blink:false};prefix.cells[101]={owner:100,bytes:null,fg:12,bg:4,blink:false};
    assert.deepEqual(await state(),prefix,'delayed begin and mode roundtrip retain only the admitted prefix');await command({type:'undo'});assert.deepEqual(await state(),before);
    assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'freehand','second click toggles the still-active Replace off');
    await click('#big5-draw-replace');
    // A chooser requested behind raster must drain old input; Cancel cannot rearm it.
    await js(gate);await pointer('mousePressed',23,2);await enter();await rawClick('#big5-draw-glyph');await release();await idle();
    await click('[data-chooser-cancel]');const chooserRetired=await state();await pointer('mouseMoved',24,2);await pointer('mouseReleased',24,2);await idle();assert.deepEqual(await state(),chooserRetired);assert.equal(chooserRetired.cells[104].bg,0);
    await command({type:'undo'});assert.deepEqual(await state(),before);
    for(const type of ['undo','saveAs','exportPng','close']){
        if(type==='close')await command({type:'saveAs',destination:path.join(dir,'close-base.mb5')});
        await js(gate);await pointer('mousePressed',25,2);await enter();
        const request={type,...(type==='saveAs'?{destination:path.join(dir,'race.mb5')}:{})};
        await js(`${d.controller}.then(ui=>{window.__replaceAction=ui.command(${type==='close'?"{type:'close',confirm:async()=> 'cancel'}":JSON.stringify(request)});return true;})`);
        await release();assert.equal(await js("window.__replaceAction.then(r=>r.ok)"),true);await idle();await pointer('mouseReleased',25,2);await idle();
        const want=structuredClone(before);want.cells[104]={owner:104,bytes:[0xa2,0x69],fg:0,bg:0,blink:false};want.cells[105]={owner:104,bytes:null,fg:12,bg:4,blink:false};
        assert.deepEqual(await state(),type==='undo'?before:want,`delayed ${type} finishes one stroke before action`);
        if(type==='saveAs')assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(request.destination)).state,want);
        if(type!=='undo')await command({type:'undo'});
    }
    // Blur and capture-loss retirement do not depend on another movement arriving.
    for(const [x,kind] of [[26,'blur'],[28,'capture']]){
        await js("document.getElementById('canvas_container').addEventListener('pointerdown',e=>{window.__replacePointer=e.pointerId;},{once:true});true");
        await pointer('mousePressed',x,2);await idle();
        await js(kind==='blur'?"window.dispatchEvent(new Event('blur'));true":"(()=>{const n=document.getElementById('canvas_container');if(!n.hasPointerCapture(window.__replacePointer))throw Error('capture not held');n.releasePointerCapture(window.__replacePointer);return true;})()");await idle();
        const retired=await state();await pointer('mouseMoved',x+1,2);await pointer('mouseReleased',x+1,2);await idle();assert.deepEqual(await state(),retired,`${kind} cannot resume`);
        assert.equal(retired.cells[80+x].fg,12);assert.equal(retired.cells[81+x].bg,0);await command({type:'undo'});
    }
    // A real document replacement wins over the drained old stroke and late release.
    const plain=path.join(dir,'replacement.ans');fs.writeFileSync(plain,'A');
    await js(gate);await pointer('mousePressed',30,2);await enter();
    await js(`${d.controller}.then(ui=>{window.__replaceOpen=ui.command({type:'open',kind:'ansi',path:${JSON.stringify(plain)},confirm:async()=> 'discard'});return true;})`);
    await release();assert.equal(await js('window.__replaceOpen.then(r=>r.ok)'),true);await idle();const replaced=await state();await pointer('mouseMoved',31,2);await pointer('mouseReleased',31,2);await idle();assert.deepEqual(await state(),replaced);
    assert.deepEqual(replaced.cells[0].bytes,[65]);assert.equal(replaced.cells[110].bg,0);
    console.log('PASS Replace real-raster races: mode/chooser roundtrip, Undo/Save/PNG/canceled close, blur/capture, replacement');
}
module.exports={run};
