const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {app}=require('electron');require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname,'../..'));fs.mkdirSync('/tmp/opencode/half-block-shapes',{recursive:true});
const dir=fs.mkdtempSync('/tmp/opencode/half-block-shapes/input-');app.setPath('userData',path.join(dir,'user'));
const watchdog=setTimeout(()=>{console.error('Half Block shapes timeout');app.exit(1);},115000);
app.whenReady().then(async()=>{
    require('../../app/prefs').set('big5_glyph_borders', {version:1, visible:false, color:'#b0e8ff', allowBlockOverwrite:false});
    const win=await require('../../app/moebius').new_document_window({backend:'big5',configPath:path.resolve(process.env.MOEB5_LOCAL_CONFIG)});
    const d=await require('./half-block-driver').createDriver(win),{js,idle,state,status,command,click,stroke,colors}=d;
    await idle();win.show();win.focus();await colors(14,4);
    for(const family of ['line','rectangle','ellipse']){
        await click('#big5-tool-'+family);
        assert.equal(await js(`document.getElementById('big5-${family}-half-block').disabled`),false,`${family} Half Block enabled`);
        const height=await js("document.getElementById('big5-panel').getBoundingClientRect().height");
        await click(`#big5-${family}-half-block`);
        assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),`${family}-half-block`);
        assert.equal(await js("document.getElementById('big5-panel').getBoundingClientRect().height"),height);
        assert.deepEqual(await js(`['glyph','split','right-fg','paint-fg','paint-bg','half-block','replace'].map(id=>document.getElementById('big5-${family}-'+id).disabled)`),[true,true,true,true,true,false,false]);
        const before=await status();await stroke([2,2],[2,3]);const after=await status();
        assert.equal(after.state.cells[82].fg,14,`${family} left bright physical cell`);assert.deepEqual(after.state.cells[82].bytes,[0xa2,0x69]);
        await command({type:'undo'});assert.deepEqual((await state()),before.state);await command({type:'redo'});assert.deepEqual(await state(),after.state);await command({type:'undo'});
        await stroke([4,2],[4,3],'right');assert.equal((await state()).cells[84].fg,4);await command({type:'undo'});
        await colors(1,4);
        for(const fill of family==='line'?['outline']:['outline','filled']){
            if(fill==='filled'){
                await js(`document.getElementById('big5-tool-${family}').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));true`);await idle();
                assert.equal(await js(`document.getElementById('big5-tool-${family}').dataset.style`),'filled');
            }
            const base=await status(),a=family==='ellipse'?[10,6]:[8,4],b=family==='ellipse'?[12,8]:[10,6];
            await d.pointer('mousePressed',...a);await d.pointer('mouseMoved',...b);await idle();
            assert.deepEqual(await state(),base.state,'held candidate is not committed');
            assert.ok(await js(`${d.controller}.then(ui=>ui.session.snapshot().line.outcomes.length>1)`),'shape preview has complete target outcomes');
            assert.match(await js("document.getElementById('big5-half-block-shape-status').textContent"),/exact/i);
            assert.equal(await js("getComputedStyle(document.getElementById('big5-half-block-shape-status')).pointerEvents"),'none','shape status cannot intercept artwork input');
            // Shrink before release: previous candidate's remote targets must vanish.
            await d.pointer('mouseMoved',...a);await d.pointer('mouseReleased',...a);await idle();
            const small=await state();assert.deepEqual(small.cells[3*80+12],base.state.cells[3*80+12]);
            await command({type:'undo'});assert.deepEqual(await state(),base.state);
            await d.pointer('mousePressed',...a);await d.pointer('mouseMoved',...b);await idle();
            await js("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));true");await idle();
            assert.deepEqual(await state(),base.state);assert.equal(await js(`${d.controller}.then(ui=>ui.session.snapshot().line===null)`),true);
            await stroke(a,b);assert.notDeepEqual(await state(),base.state);await command({type:'undo'});
            if(fill==='filled'){await js(`document.getElementById('big5-tool-${family}').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));true`);await idle();}
        }
        await colors(14,4);
        await d.pointer('mouseMoved',16,4,'left',0);await idle();
        assert.match(await js("document.getElementById('big5-half-block-status').textContent"),/14.*6/,'idle singleton actual approximation feedback');
        await stroke([18,4]);
        assert.match(await js("document.body.textContent"),/1 quarter\(s\) approximated 14 → 6/,'completion exposes final requested/actual colour and count');
        await command({type:'undo'});
        await click(`#big5-${family}-half-block`);assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),`${family}-character`);
        console.log(`PASS ${family} controls, both half-grid colours and exact history`);
    }
    // A no-op shape has no new render to install: static preview and restoration
    // must still change the displayed phase without resetting the clock epoch.
    await click('#big5-tool-draw');await click('#big5-draw-blink');
    assert.equal((await state()).cells.some(c=>c.blink),false);
    await js(`(()=>{const original=window.setTimeout,now=Object.getOwnPropertyDescriptor(performance,'now'),realNow=performance.now.bind(performance),c=window.__shapeClock={time:0,tasks:[],ids:[],advance(time){c.time=time;for(const task of c.tasks.filter(t=>!t.ran&&t.due<=time)){task.ran=true;task.callback();}},restore(){window.setTimeout=original;if(now)Object.defineProperty(performance,'now',now);else delete performance.now;for(const id of c.ids)clearTimeout(id);}};Object.defineProperty(performance,'now',{configurable:true,value:()=>new Error().stack.includes('/app/big5/blink-clock.js')?c.time:realNow()});window.setTimeout=function(callback,delay,...args){if(new Error().stack.includes('/app/big5/blink-clock.js')){const id=original(()=>{},60000);c.ids.push(id);c.tasks.push({callback,due:c.time+delay,ran:false});return id;}return original(callback,delay,...args);};return true;})()`);
    try{
        await stroke([30,6]);await click('#big5-tool-line');await click('#big5-line-half-block');await colors(0,0);
        await js('window.__shapeClock.advance(500);true');assert.equal(await js("document.getElementById('blink_off_container').style.display"),'block');
        await d.pointer('mousePressed',2,2);await idle();
        const phase=await js(`${d.controller}.then(ui=>({mode:ui.session.snapshot().line?.mode,render:!!ui.session.snapshot().line?.render,visible:document.getElementById('ice_color_container').style.display,summary:ui.session.snapshot().line?.summary}))`);
        assert.equal(phase.visible,'block',`no-op held shape still previews static visible phase: ${JSON.stringify(phase)}`);
        await d.pointer('mouseReleased',2,2);await idle();
        assert.equal(await js("document.getElementById('blink_off_container').style.display"),'block','no-op completion restores existing hidden phase');
    }finally{await js('window.__shapeClock.restore();true');}
    if(!process.argv.includes('--controls-only')){
        await require('./half-block-shape-race-checks').run(d,dir);
        await require('./half-block-shape-raster-checks').run(d);
    }
    win.destroy();clearTimeout(watchdog);app.exit(0);
}).catch(e=>{console.error(e);clearTimeout(watchdog);app.exit(1);});
