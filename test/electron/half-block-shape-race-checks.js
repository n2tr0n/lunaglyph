const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {gateScript} = require('./half-block-race-checks');
const entered = d => d.js(`(async()=>{for(let i=0;i<100;i++){if(window.__halfGate.entered)return true;await new Promise(r=>setTimeout(r,10));}throw Error('real shape raster gate not entered');})()`);
const release = d => d.js('window.__halfGate.release();true');
async function mode(d, family = 'line', fill = 'outline') {
    await d.click('#big5-tool-' + family);
    if (await d.js("document.getElementById('big5-panel').dataset.activeTool") !== `${family}-half-block`) await d.click(`#big5-${family}-half-block`);
    if (family !== 'line' && await d.js(`document.getElementById('big5-tool-${family}').dataset.style`) !== fill) {
        await d.js(`document.getElementById('big5-tool-${family}').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));true`); await d.idle();
    }
}
async function fresh(configPath = path.resolve(process.env.MOEB5_LOCAL_CONFIG)) {
    const win = await require('../../app/moebius').new_document_window({backend:'big5', configPath}), d = await require('./half-block-driver').createDriver(win);
    await d.idle(); win.show(); win.focus(); return d;
}
async function run(d, dir) {
    const {js, controller, pointer, command, idle, state, colors, win} = d;
    const plain = path.join(dir, 'shape-races.ans'); fs.writeFileSync(plain, 'A');
    const reset = async () => { await command(`{type:'open',kind:'ansi',path:${JSON.stringify(plain)},confirm:async()=> 'discard'}`); await mode(d); await colors(14,4); };
    await reset();
    const boundary = await js(`${controller}.then(async ui=>{let reads=0;const type={get type(){reads++;return 'beginLine';}},point={x:0,get hy(){reads++;return 0;}},proxy=new Proxy({}, {get(){reads++;},ownKeys(){reads++;},getPrototypeOf(){reads++;},getOwnPropertyDescriptor(){reads++;}});const token={lineId:999,documentEpoch:ui.session.snapshot().documentEpoch,profileHash:ui.session.snapshot().state.profileHash};const results=[];for(const value of [type,proxy,{type:'beginLine',...token,mode:'half-block',color:1,origin:point}])results.push((await ui.command(value)).error?.code);return {reads,results};})`);
    assert.deepEqual(boundary,{reads:0,results:['INVALID_COMMAND','INVALID_COMMAND','INVALID_COMMAND']});
    for (const family of ['line','rectangle','ellipse']) {
        await reset(); await mode(d,family); const before = await state();
        await js(gateScript); await pointer('mousePressed',2,2,'left',1,false); await entered(d);
        await pointer('mouseReleased',2,3,'left',0,false); assert.deepEqual(await state(),before); await release(d); await idle();
        assert.equal((await state()).cells[82].fg,14,`${family} final release target survives gated first render`);
        const edited = await state(); await command({type:'undo'}); assert.deepEqual(await state(),before); await command({type:'redo'}); assert.deepEqual(await state(),edited);
        console.log('PASS shape quick release and exact history',family);
    }
    for (const reason of ['escape','tool','palette','colour','style','chooser','settings','blur','capture','leave','geometry','modifier','chord']) for(const released of ['capture','chord'].includes(reason)?[false]:[false,true]) {
        await reset(); await mode(d,'rectangle'); const before = await state(); await pointer('mousePressed',4,2); await idle();
        await js(gateScript); await pointer('mouseMoved',8,6,'left',1,false); await entered(d);
        if(released)await pointer('mouseReleased',8,6,'left',0,false);
        if (reason==='escape') await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
        if (reason==='tool') await js("document.getElementById('big5-rectangle-colorize').click();document.getElementById('big5-rectangle-half-block').click();true");
        if (reason==='colour') await js(`${controller}.then(ui=>{window.__shapeAction=Promise.all([ui.command({type:'setTypingColors',fg:11,bg:3}),ui.command({type:'setTypingColors',fg:14,bg:4})]);return true;})`);
        if (reason==='palette') await js("document.querySelector('[data-typing-color=\"11\"]').click();document.querySelector('[data-typing-color=\"14\"]').click();true");
        if (reason==='style') await js("for(let i=0;i<2;i++)document.getElementById('big5-tool-rectangle').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));true");
        if (reason==='chooser') {
            assert.equal(await js("document.getElementById('big5-rectangle-glyph').disabled"),true);
            await js("document.getElementById('big5-rectangle-glyph').click();document.getElementById('big5-rectangle-colorize').click();true");
        }
        if (reason==='settings') await js(`${controller}.then(ui=>{const original=ui.settingsAllowed;window.__shapeSettingsTrace=[];ui.settingsAllowed=()=>{const allowed=original();window.__shapeSettingsTrace.push({allowed,line:!!ui.session.snapshot().line,mode:ui.session.snapshot().line?.mode});return allowed;};window.__shapeSettingsRestore=()=>ui.settingsAllowed=original;window.__shapeAction=ui.command({type:'showSettings'});return true;})`);
        if (reason==='blur') await js("window.dispatchEvent(new Event('blur'));true");
        if (reason==='capture') await js("document.getElementById('canvas_container').dispatchEvent(new PointerEvent('lostpointercapture',{pointerId:1,bubbles:true}));true");
        if (reason==='leave') await js("document.getElementById('canvas_container').dispatchEvent(new PointerEvent('pointerleave'));true");
        if (reason==='geometry') await js(`${controller}.then(ui=>{ui.controls.zoomIn();ui.refreshToolControls();return true;})`);
        if (reason==='modifier') await js("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Shift',shiftKey:true,bubbles:true}));true");
        if (reason==='chord') await pointer('mousePressed',8,6,'right',3,false);
        await release(d); await idle(); await pointer('mouseReleased',8,6,'left',0); if(reason==='chord') await pointer('mouseReleased',8,6,'right',0); await idle();
        assert.deepEqual(await state(),before,`${reason}/${released?'released':'held'} cancels whole shape, not just pending render`);
        assert.equal(await js(`${controller}.then(ui=>ui.session.snapshot().line===null)`),true);
        if (reason==='geometry') await js(`${controller}.then(ui=>ui.controls.actualSize())`);
        if (reason==='settings') await js("(async()=>{for(let i=0;i<100;i++){const close=document.querySelector('[data-settings-close]');if(close){close.click();window.__shapeSettingsRestore();return true;}await new Promise(r=>setTimeout(r,10));}throw Error('settings failed to open '+JSON.stringify({trace:window.__shapeSettingsTrace,dialogs:[...document.querySelectorAll('[role=dialog]')].map(n=>({id:n.id,hidden:n.hidden}))}));})()");
        if (reason==='chooser') {
            await js("document.getElementById('big5-rectangle-glyph').click();true");await idle();
            assert.equal(await js("document.querySelector('[data-chooser]').hidden"),false);
            await js("document.querySelector('[data-chooser-cancel]').click();true");
        }
        await idle(); console.log('PASS delayed whole-shape interruption',reason,released?'released':'held');
    }
    for(const endpoint of [[4,2],[2,2]]){
        await reset();await mode(d,'rectangle','filled');const before=await state();
        await pointer('mousePressed',4,2);await idle();await js(gateScript);await pointer('mouseMoved',12,8,'left',1,false);await entered(d);
        await pointer('mouseMoved',...endpoint,'left',1,false);await pointer('mouseReleased',...endpoint,'left',0,false);await release(d);await idle();
        const after=await state();assert.deepEqual(after.cells[4*80+12],before.cells[4*80+12],'gated remote residue removed');
        assert.equal(await js(`${controller}.then(ui=>ui.session.snapshot().line===null)`),true);
        assert.equal(await js("document.getElementById('big5-half-block-shape-status').textContent"),'');
        const summaries=await js(`${controller}.then(ui=>ui.session.snapshot().inputFeedback.flatMap(r=>r.diagnostics).filter(d=>d.code==='HALF_BLOCK_SHAPE_SUMMARY'))`);
        assert.deepEqual(summaries,[{code:'HALF_BLOCK_SHAPE_SUMMARY',approximated:endpoint[0]===4?1:3,skipped:0,requested:14,actual:6}]);
        await command({type:'undo'});assert.deepEqual(await state(),before);assert.equal((await d.status()).canUndo,false,'one final transaction only');await command({type:'redo'});assert.deepEqual(await state(),after);
    }
    for(const key of ['s','z']){
        await reset();const before=await state(),file=path.join(dir,`shape-key-${key}.mb5`);await command({type:'saveAs',destination:file});
        await js(gateScript);await pointer('mousePressed',6,2,'left',1,false);await entered(d);await pointer('mouseReleased',6,3,'left',0,false);
        await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyDown',key:'Control',code:'ControlLeft',windowsVirtualKeyCode:17,modifiers:2});
        // This harness has no reliable platform Save accelerator. Exercise its
        // real trusted Control prefix plus the native menu command receipt;
        // Ctrl+Z additionally traverses the renderer's actual keyboard shortcut.
        if(key==='s'){win.webContents.send('big5_command',{type:'save'});await d.frame();}
        else for(const event of [{type:'keyDown',key:'z',code:'KeyZ',windowsVirtualKeyCode:90,modifiers:2},{type:'keyUp',key:'z',code:'KeyZ',windowsVirtualKeyCode:90,modifiers:2}])await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',event);
        await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyUp',key:'Control',code:'ControlLeft',windowsVirtualKeyCode:17,modifiers:0});
        await release(d);await idle();
        if(key==='s')assert.equal(JSON.parse(fs.readFileSync(file)).state.cells[86].fg,14,'trusted Control prefix plus native Save waits for released shape');
        else{assert.deepEqual(await state(),before);assert.equal((await d.status()).canRedo,true,'trusted Ctrl+Z undoes final shape once');}
    }
    for (const action of ['save','saveAs','exportPng','undo','selection','close-cancel','open','revert']) for (const released of [false,true]) {
        await reset(); let before = await state(); const seed=path.join(dir,'shape-seed.mb5'); await command({type:'saveAs',destination:seed});
        if (action==='close-cancel') { await command({type:'place',x:20,y:0,bytes:[65]}); before=await state(); } // A clean close correctly skips confirmation.
        await js(gateScript); await pointer('mousePressed',6,2,'left',1,false); await entered(d);
        if (released) await pointer('mouseReleased',6,3,'left',0,false);
        const destination=path.join(dir,`shape-${action}-${released}.mb5`);
        const competing={save:`{type:'save',destination:${JSON.stringify(destination)}}`,saveAs:`{type:'saveAs',destination:${JSON.stringify(destination)}}`,exportPng:"{type:'exportPng'}",undo:"{type:'undo'}",selection:"{type:'selectRectangle',anchor:{x:10,y:1},focus:{x:11,y:1}}",'close-cancel':"{type:'close',confirm:async()=> 'cancel'}",open:`{type:'open',kind:'ansi',path:${JSON.stringify(plain)},confirm:async()=> 'discard'}`,revert:"{type:'revert',confirm:async()=> 'discard'}"}[action];
        // Native receipt for Save must follow the same held/released ordering.
        if (action==='save') win.webContents.send('big5_command',{type:'save',destination});
        else await js(`${controller}.then(ui=>{window.__shapeCompeting=ui.command(${competing});return true;})`);
        await d.frame(); await release(d); if(action!=='save') assert.equal(await js('window.__shapeCompeting.then(r=>r.ok)'),true); await idle();
        await pointer('mouseReleased',6,3,'left',0); await idle();
        const retired=['open','revert','close-cancel'].includes(action);
        if (['save','saveAs'].includes(action)) assert.equal(JSON.parse(fs.readFileSync(destination)).state.cells[86].fg,released?14:7);
        if (action==='undo') { assert.deepEqual(await state(),before); assert.equal((await d.status()).canRedo,released); }
        else if (!released || retired) assert.deepEqual(await state(),before,`${action} discarded candidate`);
        else assert.equal((await state()).cells[86].fg,14,`${action} waits for released shape`);
        if(action==='selection') await command({type:'deselect'});
        console.log('PASS delayed shape lifecycle',action,released?'released':'held');
    }
    await reset(); await mode(d,'rectangle','filled'); const base = await state();
    await js(gateScript); await pointer('mousePressed',0,8); await entered(d);
    await pointer('mouseMoved',79,9); await pointer('mouseReleased',79,9,'left',0,false); await release(d); await idle();
    for(let x=0;x<80;x++) assert.equal((await state()).cells[320+x].fg,14,'160 targets aggregate across128 boundary');
    await command({type:'undo'}); assert.deepEqual(await state(),base);
    await previewRaces(d,dir);
    await maximumAndRecovery(dir);
}
async function previewRaces(d,dir) {
    const {js,controller,pointer,idle,command,colors} = d; await mode(d); await colors(14,4);
    const arm = name => js(`(()=>{const original=Promise.resolve;let release;const promise=new Promise(r=>release=r);window.${name}={entered:false,release};Promise.resolve=function(value){if(new Error().stack.includes('renderGlyph (')){Promise.resolve=original;window.${name}.entered=true;return promise;}return original.call(Promise,value);};return true;})()`);
    await arm('__shapeHover'); await pointer('mouseMoved',12,2,'left',0,false); assert.equal(await js('window.__shapeHover.entered'),true);
    await js(`${controller}.then(ui=>{window.__shapeIdleDone=false;window.__shapeIdle=ui.idle().then(()=>window.__shapeIdleDone=true);return true;})`); await d.frame(); assert.equal(await js('window.__shapeIdleDone'),false);
    await js(`${controller}.then(ui=>{window.__shapeChanges=Promise.all([ui.command({type:'setTypingColors',fg:11,bg:3}),ui.command({type:'setTypingColors',fg:14,bg:4}),ui.command({type:'place',x:14,y:1,bytes:[65]})]);return true;})`);
    await pointer('mouseMoved',14,2,'left',0,false); await js('window.__shapeHover.release();true'); await js('window.__shapeChanges.then(()=>true)'); await idle();
    assert.match(await js("document.getElementById('big5-half-block-status').textContent"),/skipped/);
    const full=await require('../../app/big5/profile-config').loadLocalConfig(path.resolve('app/big5/data/default-config.json'));
    const local=await require('../../app/big5/profile-config').loadLocalConfig(path.resolve('.local-corpus/moebius-experiment/profile-v1/config.json'));
    const current=await d.state(), alternate=current.profileHash===full.profile.fingerprint?local.profile:full.profile;
    const primary=current.profileHash===full.profile.fingerprint?full.profile:local.profile,primaryFile=path.join(dir,'shape-primary.mb5');
    fs.writeFileSync(primaryFile,require('../../app/big5/project').encodeProject(current,primary));
    const file=path.join(dir,'shape-alternate.mb5'); fs.writeFileSync(file,require('../../app/big5/project').encodeProject(require('../../app/big5/model').createBlank({columns:80,rows:23,profile:alternate,rendering:current.rendering}),alternate));
    await arm('__shapeResourceHover'); await pointer('mouseMoved',12,2,'left',0,false); assert.equal(await js('window.__shapeResourceHover.entered'),true);
    await js(`${controller}.then(ui=>{window.__shapeOpen=ui.command({type:'open',kind:'project',path:${JSON.stringify(file)},confirm:async()=> 'discard'});return true;})`);
    assert.equal(await js('window.__shapeOpen.then(r=>r.ok)'),true); await js('window.__shapeResourceHover.release();true'); await idle();
    assert.equal(await js("document.getElementById('big5-half-block-preview').hidden"),true);
    await command({type:'open',kind:'project',path:primaryFile});
    console.log('PASS shape preview idle/source/colour/resource invalidation');
}
async function maximumAndRecovery(dir) {
    let d=await fresh(),config=await require('../../app/big5/profile-config').loadLocalConfig(path.resolve(process.env.MOEB5_LOCAL_CONFIG));
    const rendering=(await d.state()).rendering,seed=require('../../app/big5/model').createBlank({columns:80,rows:300,profile:config.profile,rendering}),file=path.join(dir,'shape-maximum.mb5');
    fs.writeFileSync(file,require('../../app/big5/project').encodeProject(seed,config.profile));await d.command({type:'open',kind:'project',path:file});await mode(d);await d.colors(14,0);
    await d.js("document.getElementById('viewport').scrollTop=100000;true");await d.frame();await d.stroke([79,599]);assert.equal((await d.state()).cells[23999].fg,14);
    await d.command({type:'undo'});assert.deepEqual(await d.state(),seed);
    // Full-domain planner and one real render, independent from sparse native end-cell input.
    const full=await d.js(`${d.controller}.then(async ui=>{const {state,cursor,selection,rectangle}=ui.session.snapshot(),r=ui.session.activeResources(),result=require(${JSON.stringify(path.resolve('app/big5/half-block-shape-edit.js'))}).planHalfBlockShape({state,cursor,selection,rectangle},{family:'Rectangle',origin:{x:0,hy:0},endpoint:{x:79,hy:599},fill:'filled',color:2},r.profile);const image=await r.renderer.render(result.snapshot.state);return {count:result.outcomes.length,cells:result.snapshot.state.cells.length,width:image.width,height:image.height};})`);
    assert.deepEqual(full,{count:48000,cells:24000,width:800,height:6000});
    const bytes=fs.readFileSync(file);await d.js(gateScript);await d.pointer('mousePressed',77,599);await entered(d);d.win.destroy();assert.deepEqual(fs.readFileSync(file),bytes);
    d=await fresh();await mode(d);await d.colors(14,0);const base=await d.state();await d.js(gateScript);await d.pointer('mousePressed',2,2);await entered(d);
    await d.js(`${d.controller}.then(ui=>{window.__shapeClose=ui.command({type:'close',confirm:async()=> 'discard'});return true;})`);await release(d);assert.equal(await d.js('window.__shapeClose.then(r=>r.closed)'),true);assert.deepEqual(await d.state(),base);d.win.destroy();
    const original=path.resolve('.local-corpus/moebius-experiment/profile-v1/config.json'),data=JSON.parse(fs.readFileSync(original));for(const key of ['profilePath','fontPath'])data[key]=path.resolve(path.dirname(original),data[key]);data.resourceConfigPaths=[];
    const isolated=path.join(dir,'shape-isolated-config.json');fs.writeFileSync(isolated,JSON.stringify(data));d=await fresh(isolated);
    const shipped=path.resolve('app/big5/data/default-config.json'),resources=await require('../../app/big5/profile-config').loadLocalConfig(shipped),recoverySeed=require('../../app/big5/model').createBlank({columns:80,rows:23,profile:resources.profile,rendering});
    const recoveryFile=path.join(dir,'shape-recovery.mb5');fs.writeFileSync(recoveryFile,require('../../app/big5/project').encodeProject(recoverySeed,resources.profile));await d.command({type:'open',kind:'project',path:recoveryFile});
    assert.equal(await d.js(`${d.controller}.then(ui=>ui.session.snapshot().blockedReasons.includes('PROFILE_UNAVAILABLE'))`),true);
    await d.js(`(async()=>{window.__shapeBundle=await require(${JSON.stringify(path.resolve('app/big5/resource-bundle.js'))}).loadResourceBundle(${JSON.stringify(shipped)});return true;})()`);
    await d.js(gateScript);await d.js(`${d.controller}.then(ui=>{window.__shapeRecover=ui.command({type:'resolveResources',bundle:window.__shapeBundle});return true;})`);await entered(d);
    assert.equal(await d.js("document.querySelectorAll('#ice_color_container canvas,#blink_off_container canvas').length"),0);await release(d);assert.equal(await d.js('window.__shapeRecover.then(r=>r.ok)'),true);await d.idle();
    await mode(d);await d.colors(11,0);await d.stroke([2,2]);assert.equal((await d.state()).cells[82].bg,3);d.win.destroy();
    console.log('PASS shape max-grid, full-domain real raster, gated disposal/close and exact-resource recovery');
}
module.exports = {run, mode};
