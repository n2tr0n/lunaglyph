const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {app}=require('electron');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname,'../..'));app.setPath('userData',fs.mkdtempSync('/tmp/opencode/shape-split-user-'));
const watchdog=setTimeout(()=>{console.error('Shape Split timeout; STOP and diagnose');app.exit(1);},115000);
app.whenReady().then(async()=>{
    const win=await require('../../app/moebius').new_document_window({backend:'big5',configPath:path.resolve(process.env.MOEB5_LOCAL_CONFIG||'app/big5/data/default-config.json')});
    win.webContents.on('console-message',(_event,_level,message)=>console.log('renderer:',message));
    const controller=`require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready`;
    const js=s=>win.webContents.executeJavaScript(s),idle=()=>js(`${controller}.then(ui=>ui.idle())`);
    const frame=()=>js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
    const click=async selector=>{
        assert.equal(await js(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});return !!n&&!n.disabled&&!n.closest('[hidden]')})()`),true,`Artist can reach ${selector}`);
        const p=await js(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
        for(const type of ['mouseDown','mouseUp'])win.webContents.sendInputEvent({type,x:Math.round(p.x),y:Math.round(p.y),button:'left',clickCount:1});await frame();await idle();
    };
    const state=()=>js(`${controller}.then(ui=>ui.session.snapshot().state)`);
    const command=async c=>assert.equal(await js(`${controller}.then(ui=>ui.command(${JSON.stringify(c)})).then(r=>r.ok)`),true);
    const pointer=async(type,x)=>{const p=await js(`(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return {x:r.x+${x}*10+5,y:r.y+25}})()`);win.webContents.sendInputEvent({type,...p,button:'left',clickCount:1,...(type==='mouseMove'?{modifiers:['leftButtonDown']}:{})});await frame();await idle();};
    await idle();
    for(const family of ['line','rectangle','ellipse']){
        await click(`#big5-tool-${family}`);
        await click(`#big5-${family}-glyph`);
        await js(`require(${JSON.stringify(path.resolve('test/electron/chooser-controls.js'))}).commitCollection('all',document,'a440')`);await idle();
        await command({type:'setTypingColors',fg:6,bg:3});
        const enabled=await js(`document.getElementById('big5-${family}-split').getAttribute('aria-pressed')`);
        if(enabled!=='true')await click(`#big5-${family}-split`);
        for(const [channel,index] of [['fg',12],['bg',1]]){
            await click(`#big5-${family}-right-${channel}`);
            assert.equal(await js("document.getElementById('big5-tool-draw').disabled"),true,'Every drawing popup owns tools');
            assert.equal(await js("document.querySelectorAll('#big5-draw-palette').length"),1);
            await click(`[data-draw-color="${index}"]`);
        }
        const before=await state();
        await pointer('mouseDown',11);await pointer('mouseMove',15);
        assert.deepEqual(await state(),before);
        assert.equal(await js(`${controller}.then(ui=>!!ui.session.snapshot().line?.render)`),true,'Held candidate renders');
        assert.equal(await js(`(()=>{const glyph=document.querySelector('#big5-${family}-glyph canvas'),art=document.querySelector('#ice_color_container canvas');return JSON.stringify([...glyph.getContext('2d').getImageData(0,0,20,20).data])===JSON.stringify([...art.getContext('2d').getImageData(110,20,20,20).data])})()`),true,'Held split artwork matches the two-half glyph preview pixels');
        const want=structuredClone(before);
        for(const x of (family==='ellipse'?[7,9,11,13,15]:[11,13,15])){want.cells[80+x]={blink: false, owner:80+x,bytes:[164,64],fg:6,bg:3};want.cells[81+x]={blink: false, owner:80+x,bytes:null,fg:12,bg:1};}
        await pointer('mouseUp',15);const drawn=await state();assert.deepEqual(drawn,want);
        await command({type:'undo'});assert.deepEqual(await state(),before);await command({type:'redo'});assert.deepEqual(await state(),drawn);await command({type:'undo'});
        await command({type:'place',x:3,y:1,bytes:[164,64],attrs:[{fg:9,bg:4},{fg:14,bg:2}]});const ownerBefore=await state();
        await click(`#big5-${family}-colorize`);
        for(const [channel,want] of [['fg','true'],['bg','false']])if(await js(`document.getElementById('big5-${family}-paint-${channel}').getAttribute('aria-pressed')`)!==want)await click(`#big5-${family}-paint-${channel}`);
        await pointer('mouseDown',4);await pointer('mouseUp',4);
        const splitWant=structuredClone(ownerBefore);splitWant.cells[83].fg=6;splitWant.cells[84].fg=12;
        assert.deepEqual(await state(),splitWant);await command({type:'undo'});assert.deepEqual(await state(),ownerBefore);
        await click(`#big5-${family}-split`);await pointer('mouseDown',4);await pointer('mouseUp',4);
        const uniformWant=structuredClone(ownerBefore);uniformWant.cells[83].fg=uniformWant.cells[84].fg=6;
        assert.deepEqual(await state(),uniformWant);await command({type:'undo'});
        for(const control of ['split','right-fg','paint-bg','colorize']){
            if(control==='right-fg'&&await js(`document.getElementById('big5-${family}-split').getAttribute('aria-pressed')`)!=='true')await click(`#big5-${family}-split`);
            await pointer('mouseDown',4);await pointer('mouseMove',6);await click(`#big5-${family}-${control}`);
            if(control==='right-fg')await click('[data-draw-color="10"]');
            await pointer('mouseUp',6);assert.deepEqual(await state(),ownerBefore,`${family} ${control} cancels with late release`);
        }
        await require("./tool-controls").setEyedropperRevealInWindow(win, false);
        await click('#big5-tool-eyedropper');await pointer('mouseDown',4);await pointer('mouseUp',4);
        assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),`${family}-character`,'Accepted sample returns to owning shape');
        assert.equal(await js(`document.getElementById('big5-${family}-split').getAttribute('aria-pressed')`),'true');
        assert.deepEqual(await js(`['fg','bg'].map(c=>Number(document.getElementById('big5-${family}-right-'+c).dataset.colorIndex))`),[14,2]);
        await pointer('mouseDown',21);await pointer('mouseUp',21);
        const sampled=structuredClone(ownerBefore);sampled.cells[101]={blink: false, owner:101,bytes:[164,64],fg:9,bg:4};sampled.cells[102]={blink: false, owner:101,bytes:null,fg:14,bg:2};
        assert.deepEqual(await state(),sampled,'Eyedropper both halves feed shape Character drawing');
        const file=path.join(app.getPath('userData'),`${family}-split.ans`);
        const {assertSavedAnsi, assertReopenedAnsi} = require("./saved-ansi.cjs");
        await command({type:'saveAs',destination:file});await assertSavedAnsi(file,sampled);
        const pngCheck=`${controller}.then(async ui=>{const r=await ui.command({type:'exportPng'});if(!r.ok)throw Error('PNG failed');const UPNG=require('upng-js'),b=r.bytes,image=UPNG.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));const pixels=[...document.querySelectorAll('#ice_color_container canvas')].flatMap(c=>[...c.getContext('2d').getImageData(0,0,c.width,c.height).data]);return image.width===800&&image.height===460&&JSON.stringify([...new Uint8Array(UPNG.toRGBA8(image)[0])])===JSON.stringify(pixels)})`;
        assert.equal(await js(pngCheck),true,'Split PNG matches editor pixels');
        const reopened=await require('../../app/moebius').new_document_window({backend:'big5',configPath:path.resolve(process.env.MOEB5_LOCAL_CONFIG||'app/big5/data/default-config.json')});
        try{
            assert.equal(await reopened.webContents.executeJavaScript(`${controller}.then(ui=>ui.command(${JSON.stringify({type:'open',kind:'ansi',path:file})})).then(r=>r.ok)`),true);
            assertReopenedAnsi(await reopened.webContents.executeJavaScript(`${controller}.then(ui=>ui.session.snapshot().state)`),sampled);
            assert.equal(await reopened.webContents.executeJavaScript(pngCheck),true,'Reopened split PNG matches editor pixels');
        }finally{reopened.destroy();win.focus();}
        await command({type:'undo'});assert.deepEqual(await state(),ownerBefore);
        await command({type:'undo'});assert.deepEqual(await state(),before);
        console.log(`PASS ${family} trusted Split/Right popup, physical attrs, owner OFF/ON, preview/history/cancellation`);
    }
    win.destroy();clearTimeout(watchdog);app.exit(0);
}).catch(e=>{console.error(e);clearTimeout(watchdog);app.exit(1);});
