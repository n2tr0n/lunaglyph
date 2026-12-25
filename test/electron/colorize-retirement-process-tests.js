const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const {app} = require('electron');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
const scratch = fs.mkdtempSync('/tmp/opencode/colorize-retirement-');
app.setPath('userData', path.join(scratch, 'user'));
const watchdog = setTimeout(() => { console.error('Colorize retirement timeout'); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const configPath = path.resolve(process.env.MOEB5_LOCAL_CONFIG);
    const win = await require('../../app/moebius').new_document_window({backend: 'big5', configPath});
    const d = await require('./half-block-driver').createDriver(win), {js, idle, click, command, state, status} = d;
    await idle(); win.show(); win.focus();
    assert.equal((await state()).profileHash, JSON.parse(fs.readFileSync(configPath)).profileHash);
    const absent = () => js("['big5-tool-colorize','big5-colorize-channels','big5-colorize-fg','big5-colorize-bg'].map(id=>document.getElementById(id)===null)");
    assert.deepEqual(await absent(), [true,true,true,true], 'Standalone controls are retired, not merely hidden');
    assert.equal(await js("['select','draw','fill','eyedropper','line','rectangle','ellipse'].every(id=>!!document.getElementById('big5-tool-'+id))"), true);
    await click('#big5-tool-draw'); await click('#big5-draw-colorize');
    const mask = family => js(`["fg","bg"].map(c=>document.getElementById('big5-${family}-paint-'+c).getAttribute('aria-pressed'))`);
    assert.deepEqual(await mask('draw'), ['true','false']);
    await click('#big5-draw-paint-fg'); await click('#big5-draw-paint-bg');
    for (const family of ['line','rectangle','ellipse']) {
        await click(`#big5-tool-${family}`); await click(`#big5-${family}-colorize`);
        assert.deepEqual(await mask(family), ['false','true'], 'All retained bars share one mask');
    }
    await click('#big5-ellipse-split'); await click('#big5-ellipse-right-fg');
    const modalBefore = await status();
    await js("document.getElementById('big5-ellipse-paint-fg').click()"); await idle();
    assert.deepEqual(await mask('ellipse'), ['false','true'], 'Popup blocks channel mutation');
    assert.deepEqual(await status(), modalBefore);
    await click('[data-draw-color="7"]');
    // Retained artist Draw Colorize replaces the retired selected-unit form.
    await command({type:'place',x:2,y:1,bytes:[162,98],attrs:[{fg:7,bg:0,blink:true},{fg:7,bg:0,blink:false}]});
    await command({type:'select',x:2,y:1});
    assert.equal(await js("document.getElementById('big5-apply')===null"), true);
    const before = await state();
    const paint = async (left, right = left) => {
        await js(`${d.controller}.then(async ui=>{
            await require(${JSON.stringify(path.resolve('test/electron/tool-controls.js'))}).selectTool('draw-colorize');
            const {changeDrawingControl:change,setColorizeChannels}=require(${JSON.stringify(path.resolve('test/electron/draw-controls.js'))});
            await change('big5-drawing-split',true);await setColorizeChannels(true,true);
            for(const [id,value] of Object.entries(${JSON.stringify({'left-fg':left.fg,'left-bg':left.bg,'right-fg':right.fg,'right-bg':right.bg})}))await change('big5-drawing-'+id,value);
        })`);
        await d.stroke([2,2]);
    };
    await paint({fg:6,bg:3});
    const whole = structuredClone(before); whole.cells[82].fg=whole.cells[83].fg=6;whole.cells[82].bg=whole.cells[83].bg=3;
    assert.deepEqual(await state(), whole, 'Draw uniform pair retains bytes, ownership and independent Blink');
    await command({type:'undo'}); assert.deepEqual(await state(),before);
    await command({type:'redo'}); assert.deepEqual(await state(),whole);
    await paint({fg:9,bg:4},{fg:14,bg:2});
    const split = structuredClone(whole);Object.assign(split.cells[82],{fg:9,bg:4});Object.assign(split.cells[83],{fg:14,bg:2});
    assert.deepEqual(await state(),split,'Draw independent split colours retained');
    await command({type:'undo'}); const redoBefore=await status();
    await paint({fg:6,bg:3});assert.deepEqual(await status(),redoBefore,'No-op Draw preserves Redo');
    await command({type:'redo'});assert.deepEqual(await state(),split);
    const project=path.join(scratch,'apply.mb5');await command({type:'saveAs',destination:project});
    await command({type:'open',path:project,kind:'project'});assert.deepEqual(await state(),split);
    await click('#big5-tool-draw');await click('#big5-draw-colorize');
    assert.deepEqual(await mask('draw'),['true','false'],'Successful activation resets shared mask');
    // Isolated panel drain gates prove mask ownership/refocus independently of
    // native strokes; Colorize's production suite covers the captured stroke.
    await js(`${d.controller}.then(async ui=>{
        const assert=require('node:assert/strict'),{createPanel}=require(${JSON.stringify(path.resolve('app/big5/panel.js'))}),bundle=ui.session.activeResources();
        for(const family of ['draw','line','rectangle','ellipse'])for(const reason of ['accepted','blur','activation','failure']){
            let drain=Promise.resolve(),release,focus=0;
            const panel=createPanel({...bundle,command:()=>Promise.resolve({ok:true}),finishFreehand:()=>drain,focusArtwork:()=>focus++});
            const root=[...document.querySelectorAll('#big5-panel')].at(-1),sidebar=[...document.querySelectorAll('#big5-toolbox')].at(-1),snapshot=ui.session.snapshot();
            try{
                panel.update(snapshot);
                await require(${JSON.stringify(path.resolve('test/electron/tool-controls.js'))}).selectTool(family+'-colorize',{root,toolboxRoot:sidebar,idle:()=>panel.idle()});
                const initialFocus=focus;
                drain=new Promise(r=>release=r);root.querySelector('#big5-'+family+'-paint-fg').click();
                assert.equal(panel.getColorizeChoice().paintFg,true,'Mask stays captured until drain');
                if(reason==='blur')window.dispatchEvent(new Event('blur'));
                if(reason==='activation')panel.update({...snapshot,documentEpoch:snapshot.documentEpoch+1});
                release(reason==='failure'?{ok:false}:{ok:true});await panel.idle();
                assert.equal(panel.getColorizeChoice().paintFg,reason!=='accepted',family+' '+reason+' owns mask mutation');
                assert.equal(panel.getColorizeChoice().paintBg,false);
                assert.equal(focus,initialFocus+(reason==='accepted'?1:0),family+' '+reason+' stale mask cannot refocus');
            }finally{release?.({ok:true});panel.dispose();}
        }
    })`);
    assert.equal(await js(`${d.controller}.then(async ui=>{const r=await ui.command({type:'exportPng'});if(!r.ok)throw Error('PNG failed');const UPNG=require('upng-js'),b=r.bytes,p=UPNG.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),c=document.querySelector('#ice_color_container canvas');return Buffer.from(UPNG.toRGBA8(p)[0]).equals(Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data))})`),true);
    assert.deepEqual(await absent(),[true,true,true,true]);
    console.log(`COLORIZE_RETIREMENT_COMPLETE ${JSON.stringify({profileHash:(await state()).profileHash,scratch})}`);
    win.destroy();clearTimeout(watchdog);app.quit();
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
