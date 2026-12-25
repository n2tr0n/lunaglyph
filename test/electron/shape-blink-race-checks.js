const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const gateScript = `(()=>{const original=Promise.resolve;let release;const promise=new Promise(r=>release=r);window.__shapeGate={entered:false,release};Promise.resolve=function(value){if(new Error().stack.includes('/app/big5/renderer.js')){Promise.resolve=original;window.__shapeGate.entered=true;return promise;}return original.call(Promise,value);};return true;})()`;
// Only pause the actual renderer yield. Production input/queues/raster/clock remain intact.
async function run(d,dir) {
    const {js,controller,idle,state,status,command,pointer,shape} = d;
    const arm = () => js(gateScript);
    const entered = () => js(`(async()=>{for(let i=0;i<100;i++){if(window.__shapeGate.entered)return true;await new Promise(r=>setTimeout(r,10));}throw Error('shape raster gate not entered');})()`);
    const release = () => js('window.__shapeGate.release();true');
    const pairs = () => js(`${controller}.then(async ui=>{const s=ui.session.snapshot(),r=s.line?.render||await ui.session.activeResources().renderer.render(s.state);for(const [id,canvases]of [['ice_color_container',r.canvases],['blink_off_container',r.hiddenCanvases||[]]]){const nodes=[...document.getElementById(id).querySelectorAll('canvas')];if(nodes.length!==canvases.length)return false;for(let i=0;i<nodes.length;i++){const a=nodes[i],b=canvases[i];if(a.width!==b.width||a.height!==b.height||!Buffer.from(a.getContext('2d').getImageData(0,0,a.width,a.height).data).equals(Buffer.from(b.getContext('2d').getImageData(0,0,b.width,b.height).data)))return false;}}return true;})`);
    const plain=path.join(dir,'shape-race.ans'); fs.writeFileSync(plain,'A');
    await command(`{type:'open',kind:'ansi',path:${JSON.stringify(plain)},confirm:async()=> 'discard'}`);
    await command({type:'place',x:2,y:1,bytes:[0xa4,0x40],attrs:[{fg:14,bg:4},{fg:9,bg:2}]});
    // Drive the actual view clock deterministically, changing only its injected
    // time/schedule dependencies through the existing browser globals. Unlike
    // blur, focused Escape cancellation must retain the original cadence.
    await shape('line');
    await js(`(()=>{const original=window.setTimeout,now=Object.getOwnPropertyDescriptor(performance,'now'),realNow=performance.now.bind(performance);const c=window.__shapeCadence={time:0,tasks:[],ids:[],restore(){window.setTimeout=original;if(now)Object.defineProperty(performance,'now',now);else delete performance.now;for(const id of c.ids)clearTimeout(id);},advance(time){c.time=time;for(const task of c.tasks.filter(t=>!t.ran&&t.due<=time)){task.ran=true;task.callback();}}};Object.defineProperty(performance,'now',{configurable:true,value:()=>new Error().stack.includes('/app/big5/blink-clock.js')?c.time:realNow()});window.setTimeout=function(callback,delay,...args){if(new Error().stack.includes('/app/big5/blink-clock.js')){const id=original(()=>{},60000);c.ids.push(id);c.tasks.push({callback,due:c.time+delay,ran:false});return id;}return original(callback,delay,...args);};return true;})()`);
    try {
        await d.stroke([3,1]); await js('window.__shapeCadence.advance(500);true');
        assert.equal(await js("document.getElementById('blink_off_container').style.display"),'block','original cadence is hidden at 500');
        await js('window.__shapeCadence.advance(600);true'); await pointer('mousePressed',3,1,'right'); await idle();
        assert.equal(await js("document.getElementById('ice_color_container').style.display"),'block','zero-Blink candidate displays its visible-only artwork');
        await js('window.__shapeCadence.advance(650);true');
        for(const type of ['keyDown','keyUp']) await d.win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
        await idle(); await pointer('mouseReleased',3,1,'right'); await idle();
        assert.equal(await js("document.getElementById('blink_off_container').style.display"),'block','focused cancellation restores hidden phase without restarting cadence');
        await js('window.__shapeCadence.advance(999);true'); assert.equal(await js("document.getElementById('blink_off_container').style.display"),'block');
        await js('window.__shapeCadence.advance(1000);true'); assert.equal(await js("document.getElementById('ice_color_container').style.display"),'block','original boundary remains 1000, not 1150');
        await command({type:'undo'});
    } finally { await js("window.dispatchEvent(new Event('blur'));window.__shapeCadence.restore();window.dispatchEvent(new Event('focus'));true"); }
    for(const family of ['line','rectangle','ellipse']) {
        await shape(family); const base = await status();
        for(const reason of ['tool','modal','geometry','released-geometry','capture','blur','undo','png','close',...(family==='line'?[]:['style'])]) {
            await shape(family);
            await js("document.getElementById('canvas_container').addEventListener('pointerdown',e=>window.__shapePointer=e.pointerId,{once:true});true");
            await arm(); await pointer('mousePressed',3); await entered(); await pointer('mouseMoved',5);
            if(reason==='tool') await js(`document.getElementById('big5-${family}-colorize').click();document.getElementById('big5-${family}-blink').click();true`);
            if(reason==='modal') await js(`document.getElementById('big5-${family}-glyph').click();document.querySelector('[data-chooser-cancel]').click();true`);
            if(reason==='released-geometry') await pointer('mouseReleased',5);
            if(reason==='geometry'||reason==='released-geometry') await js("document.getElementById('canvas_container').style.transform='translateX(10px)';true");
            if(reason==='capture') await js("document.getElementById('canvas_container').releasePointerCapture(window.__shapePointer);true");
            if(reason==='blur') await js("window.dispatchEvent(new Event('blur'));true");
            if(reason==='style') await js(`(()=>{const n=document.getElementById('big5-${family}-fill');n.value='filled';n.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);
            if(['undo','png','close'].includes(reason)) await js(`${controller}.then(ui=>{window.__shapeCompeting=ui.command(${reason==='undo'?"{type:'undo'}":reason==='png'?"{type:'exportPng'}":"{type:'close',confirm:async()=> 'cancel'}"});return true;})`);
            await release(); if(['undo','png','close'].includes(reason)) await js('window.__shapeCompeting.then(()=>true)'); await idle();
            await js("document.getElementById('canvas_container').style.transform='';true");
            await pointer('mouseReleased',5); await idle();
            const after=await status();
            if(reason==='undo') {
                // Undo cancels candidate and then undoes the committed seed, never the candidate.
                assert.equal(after.state.cells[82].bytes[0],32); await command({type:'redo'});
            } else assert.deepEqual(after,base,`${family}/${reason} drops all candidate work and preserves history`);
            assert.equal(await pairs(),true,`${family}/${reason} restores both phase collections`);
        }
        await shape(family);
        // Endpoint updates while initial raster is gated must coalesce to latest, not leak wide preview.
        await arm(); await pointer('mousePressed',3); await entered(); await pointer('mouseMoved',8); await pointer('mouseMoved',3); await pointer('mouseReleased',3);
        await release(); await idle(); const marked = structuredClone(base.state); marked.cells[83].blink=true;
        assert.deepEqual(await state(),marked); assert.equal(await pairs(),true); await command({type:'undo'}); assert.deepEqual(await state(),base.state);
        // Removal of last flag drops hidden canvases; cancel restores exact marked phase pair.
        await d.stroke([3,1]); const blinking = await status();
        await pointer('mousePressed',3,1,'right'); await idle(); assert.equal(await js("document.querySelectorAll('#blink_off_container canvas').length"),0);
        await js("window.dispatchEvent(new Event('blur'));true"); await pointer('mouseReleased',3,1,'right'); await idle();
        assert.deepEqual(await status(),blinking); assert.equal(await pairs(),true);
        await d.stroke([3,1],[3,1],'right'); assert.equal(await js("document.querySelectorAll('#blink_off_container canvas').length"),0);
        await command({type:'undo'}); assert.equal(await pairs(),true);
        // Timer ticks must not mutate state or invoke raster writes, including shape-created Blink.
        assert.equal(await js(`${controller}.then(async ui=>{const before=ui.session.snapshot(),put=CanvasRenderingContext2D.prototype.putImageData;let writes=0,hidden=false;CanvasRenderingContext2D.prototype.putImageData=function(...a){writes++;return put.apply(this,a);};window.dispatchEvent(new Event('focus'));try{for(let i=0;i<24;i++){if(document.getElementById('blink_off_container').style.display!=='none')hidden=true;await new Promise(r=>setTimeout(r,50));}return writes===0&&hidden&&require('node:util').isDeepStrictEqual(ui.session.snapshot(),before);}finally{CanvasRenderingContext2D.prototype.putImageData=put;}})`),true);
        await command({type:'undo'}); // Undo initial single-cell apply, returning seed.
        assert.deepEqual(await state(),base.state);
    }
    // Saving while a candidate raster is pending saves only committed flags;
    // the later matching release cannot sneak the discarded candidate into history.
    await shape('rectangle','filled'); const saveBase=await state(),destination=path.join(dir,'pending-shape.mb5');
    await arm(); await pointer('mousePressed',3); await entered(); await pointer('mouseMoved',7,3);
    await js(`${controller}.then(ui=>{window.__shapeSave=ui.command({type:'saveAs',destination:${JSON.stringify(destination)}});return true;})`);
    await release(); await js('window.__shapeSave.then(r=>{if(!r.ok)throw Error(r.error.message);return true;})'); await idle();
    await pointer('mouseReleased',7,3); await idle(); assert.deepEqual(await state(),saveBase);
    assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(destination)).state,saveBase); assert.equal((await status()).dirty,false);
    // Replacement and successful close while a candidate raster is pending retire late publication.
    await shape('line'); await arm(); await pointer('mousePressed',3); await entered();
    await js(`${controller}.then(ui=>{window.__shapeReplace=ui.command({type:'open',kind:'ansi',path:${JSON.stringify(plain)},confirm:async()=> 'discard'});return true;})`);
    await release(); await js('window.__shapeReplace.then(r=>{if(!r.ok)throw Error(r.error.message);return true;})'); await idle();
    await pointer('mouseReleased',3); await idle(); assert.equal((await state()).cells.some(c=>c.blink),false); assert.equal(await pairs(),true);
    await shape('line'); await arm(); await pointer('mousePressed',3,1); await entered();
    await js(`${controller}.then(ui=>{window.__shapeClose=ui.command({type:'close',confirm:async()=> 'discard'});return true;})`);
    await release(); await js('window.__shapeClose.then(r=>{if(!r.ok)throw Error(r.error.message);return true;})'); await idle();
    assert.equal(await js(`${controller}.then(ui=>ui.session.snapshot().closed)`),true);
    console.log('PASS Shape Blink delayed real raster, endpoint coalescing, tool/modal/style/geometry/capture/blur cancellation, Undo/Save/PNG/close/replacement, paired phases, exact cancellation cadence and view-only ticks');
}
module.exports={run};
