const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const gateScript=`(()=>{const original=Promise.resolve;let release;const promise=new Promise(r=>release=r);window.__halfGate={entered:false,release};Promise.resolve=function(value){const stack=new Error().stack;if(stack.includes('/app/big5/renderer.js')&&/at (?:Object\\.)?render \\(/.test(stack)){Promise.resolve=original;window.__halfGate.entered=true;return promise;}return original.call(Promise,value);};return true;})()`;
async function run(d,dir){
    const {win,controller,js,idle,state,status,command,pointer,click,colors}=d;
    const plain=path.join(dir,'race-authored.ans');fs.writeFileSync(plain,'A');
    await command(`{type:'open',kind:'ansi',path:${JSON.stringify(plain)},confirm:async()=> 'discard'}`);
    await click('#big5-tool-draw');await click('#big5-draw-half-block');await colors(14,4);
    const arm=()=>js(gateScript),entered=()=>js(`(async()=>{for(let i=0;i<100;i++){if(window.__halfGate.entered)return true;await new Promise(r=>setTimeout(r,10));}throw Error('real artwork render gate not entered');})()`),release=()=>js('window.__halfGate.release();true');
    const base=await state();
    // No idle/frame before pointerup: begin is still awaiting its real raster.
    await arm();await pointer('mousePressed',2,2,'left',1,false);await entered();
    await pointer('mouseReleased',2,3,'left',0,false);assert.deepEqual(await state(),base);
    await release();await idle();
    assert.equal((await state()).cells[82].fg,14,'quick normal release includes final bottom half');
    const whole=await status();await command({type:'undo'});assert.deepEqual(await state(),base);await command({type:'redo'});assert.deepEqual(await status(),whole);await command({type:'undo'});
    await pointer('mousePressed',32,8,'right');await idle();
    await js(`${controller}.then(ui=>{const n=document.getElementById('canvas_container'),r=n.getBoundingClientRect(),s=ui.session.snapshot().state;n.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,buttons:2,clientX:r.left+32.5*r.width/s.columns,clientY:r.top+9.5*r.height/(s.rows*2)}));return true;})`);await idle();
    assert.equal((await state()).cells[352].fg,4,'held mousemove-only fallback paints before release');
    await pointer('mouseReleased',32,9,'left',2);await idle();assert.equal(await js(`${controller}.then(ui=>!!ui.session.snapshot().halfBlock)`),true,'wrong release button cannot finish a right stroke');
    assert.equal(await js("(()=>{const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2});document.getElementById('canvas_container').dispatchEvent(e);return e.defaultPrevented;})()"),true);
    await pointer('mouseReleased',32,9,'right');await idle();await command({type:'undo'});assert.deepEqual(await state(),base);
    // Capture 160 distinct targets while begin is gated: drain crosses the
    // mandatory 128-target batch boundary without adding/repeating a tip.
    await arm();await pointer('mousePressed',0,8);await entered();
    await pointer('mouseMoved',79,8);await pointer('mouseMoved',79,9);await pointer('mouseReleased',0,9,'left',0,false);
    await release();await idle();const wide=await state();
    for(let x=0;x<80;x++)assert.equal(wide.cells[320+x].fg,14,'all 160 accepted halves drain in bounded batches');
    await command({type:'undo'});assert.deepEqual(await state(),base);
    for(const reason of ['escape','tool-roundtrip','colour','blur','capture','leave','geometry','settings']){
        await colors(14,4);await click('#big5-tool-draw');await click('#big5-draw-half-block');
        const before=await state();await pointer('mousePressed',4,2);await idle();const prefix=await state();
        await arm();await pointer('mouseMoved',4,3);await entered();
        if(reason==='escape')await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
        if(reason==='tool-roundtrip')await js("document.getElementById('big5-draw-colorize').click();document.getElementById('big5-draw-half-block').click();true");
        if(reason==='colour')await js(`${controller}.then(ui=>{window.__halfAction=Promise.all([ui.command({type:'setTypingColors',fg:11,bg:3}),ui.command({type:'setTypingColors',fg:14,bg:4})]);return true;})`);
        if(reason==='blur')await js("window.dispatchEvent(new Event('blur'));true");
        if(reason==='capture')await js("document.getElementById('canvas_container').dispatchEvent(new PointerEvent('lostpointercapture',{pointerId:1,bubbles:true}));true");
        if(reason==='leave')await js("document.getElementById('canvas_container').dispatchEvent(new PointerEvent('pointerleave'));true");
        if(reason==='geometry')await js(`${controller}.then(ui=>{ui.controls.zoomIn();ui.refreshToolControls();return true;})`);
        if(reason==='settings')await js(`${controller}.then(ui=>{window.__halfAction=ui.command({type:'showSettings'});return true;})`);
        await release();await idle();await pointer('mouseReleased',4,3);await idle();
        assert.deepEqual(await state(),prefix,`${reason} discards unpublished extension, retains safe prefix`);
        if(reason==='geometry')await js(`${controller}.then(ui=>ui.controls.actualSize())`);
        if(reason==='settings')await js("(async()=>{for(let i=0;i<100;i++){const close=document.querySelector('[data-settings-close]');if(close){close.click();return true;}await new Promise(r=>setTimeout(r,10));}throw Error('Settings did not open after interruption');})()");
        await idle();await command({type:'undo'});assert.deepEqual(await state(),before,`${reason} one exact Undo`);
        console.log('PASS Half Block delayed interruption',reason);
    }
    // Held native Save interrupts; a normally released Save drains instead.
    for(const released of [false,true]){
        await colors(14,4);await click('#big5-tool-draw');await click('#big5-draw-half-block');
        const before=await state();await arm();await pointer('mousePressed',6,2);await entered();
        if(released)await pointer('mouseReleased',6,3,'left',0,false);
        const destination=path.join(dir,`save-${released}.mb5`);
        win.webContents.send('big5_command',{type:'save',destination});
        await d.frame();await release();await idle();await pointer('mouseReleased',6,3);await idle();
        const bytes=fs.readFileSync(destination);assert.equal(JSON.parse(bytes).version,2);
        const saved=require("../../app/big5/project").decodeProject(bytes);
        assert.deepEqual(saved.state,await state());
        if(released){assert.equal(saved.state.cells[86].fg,14);await command({type:'undo'});assert.deepEqual(await state(),before);}
        else assert.deepEqual(saved.state,before,'held Save must not serialize pending begin');
    }
    console.log('PASS Half Block real-render quick release, final target, safe-prefix retirement and native ordered Save');
    await lifecycle(d,dir,plain);
    await previewRaces(d,dir);
    await maximumAndDisposal(dir);
    await recovery(dir);
}
async function fresh(){
    const win=await require('../../app/moebius').new_document_window({backend:'big5',configPath:path.resolve(process.env.MOEB5_LOCAL_CONFIG)}),d=await require('./half-block-driver').createDriver(win);
    await d.idle();win.show();win.focus();return d;
}
const entered=d=>d.js(`(async()=>{for(let i=0;i<100;i++){if(window.__halfGate.entered)return true;await new Promise(r=>setTimeout(r,10));}throw Error('artwork gate not entered');})()`);
async function lifecycle(d,dir,plain){
    const {js,controller,idle,state,command,click,colors,pointer}=d;
    for(const reason of ['undo','saveAs','png','selection','close-cancel','open','revert']){
        await click('#big5-tool-draw');await click('#big5-draw-half-block');await colors(14,4);
        const before=await state(),seed=path.join(dir,'lifecycle-seed.mb5');await command({type:'saveAs',destination:seed});
        await pointer('mousePressed',8,2);await idle();const prefix=await state();
        await js(gateScript);await pointer('mouseMoved',8,3);await entered(d);
        const destination=path.join(dir,'lifecycle-saveas.mb5');
        const competing={undo:"{type:'undo'}",saveAs:`{type:'saveAs',destination:${JSON.stringify(destination)}}`,png:"{type:'exportPng'}",selection:"{type:'selectRectangle',anchor:{x:10,y:1},focus:{x:11,y:1}}",'close-cancel':"{type:'close',confirm:async()=> 'cancel'}",open:`{type:'open',kind:'ansi',path:${JSON.stringify(plain)},confirm:async()=> 'discard'}`,revert:"{type:'revert',confirm:async()=> 'discard'}"}[reason];
        await js(`${controller}.then(ui=>{window.__halfCompeting=ui.command(${competing});return true;})`);
        await js('window.__halfGate.release();true');
        const result=await js('window.__halfCompeting.then(r=>({ok:r.ok,error:r.error,canceled:r.canceled,closed:r.closed,png:!!r.bytes?.length}))');assert.equal(result.ok,true,JSON.stringify(result));
        await idle();await pointer('mouseReleased',8,3);await idle();
        assert.equal(await js(`${controller}.then(ui=>ui.session.snapshot().halfBlock)`),null);
        if(reason==='undo'||reason==='revert')assert.deepEqual(await state(),before,`${reason} excludes unpublished work`);
        else if(reason==='open')assert.equal((await state()).cells[88].bytes[0],32);
        else {
            assert.deepEqual(await state(),prefix,`${reason} keeps only published prefix`);
            if(reason==='saveAs')assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(destination)).state,prefix);
            if(reason==='png')assert.equal(result.png,true);
            if(reason==='close-cancel')assert.equal(result.canceled,true);
            if(reason==='selection')await command({type:'deselect'});
            await command({type:'undo'});assert.deepEqual(await state(),before);
        }
        console.log('PASS Half Block delayed lifecycle',reason);
    }
    // A normally released Undo waits for the entire captured drain, then undoes
    // exactly that one stroke (rather than consuming the preceding history).
    await click('#big5-tool-draw');await click('#big5-draw-half-block');await colors(14,4);const base=await state();
    await js(gateScript);await pointer('mousePressed',10,2);await entered(d);await pointer('mouseReleased',10,3,'left',0,false);
    await js(`${controller}.then(ui=>{window.__halfReleasedUndo=ui.command({type:'undo'});return true;})`);await js('window.__halfGate.release();true');
    assert.equal(await js('window.__halfReleasedUndo.then(r=>r.ok)'),true);await idle();assert.deepEqual(await state(),base);
}
async function previewRaces(d,dir){
    const {js,controller,pointer,idle,command,colors}=d;
    // Hold only glyph-preview scheduling, leaving artwork rendering untouched.
    await js(`(()=>{const original=Promise.resolve;let release;const promise=new Promise(r=>release=r);window.__halfPreviewGate={entered:false,release};Promise.resolve=function(value){if(new Error().stack.includes('renderGlyph (')){Promise.resolve=original;window.__halfPreviewGate.entered=true;return promise;}return original.call(Promise,value);};return true;})()`);
    await pointer('mouseMoved',12,2,'left',0,false);
    assert.equal(await js("window.__halfPreviewGate.entered"),true);
    await js(`${controller}.then(ui=>{window.__halfIdleSettled=false;window.__halfPreviewIdle=ui.idle().then(()=>window.__halfIdleSettled=true);return true;})`);
    await d.frame();assert.equal(await js('window.__halfIdleSettled'),false,'controller idle waits for current bounded preview');
    await js(`${controller}.then(ui=>{window.__halfPreviewChanges=Promise.all([ui.command({type:'setTypingColors',fg:11,bg:3}),ui.command({type:'setTypingColors',fg:14,bg:4}),ui.command({type:'place',x:14,y:1,bytes:[65]})]);return true;})`);
    await pointer('mouseMoved',14,2,'left',0,false);await js('window.__halfPreviewGate.release();true');await js('window.__halfPreviewChanges.then(()=>true)');await idle();
    assert.match(await js("document.getElementById('big5-half-block-status').textContent"),/skipped/,'late old preview cannot replace protected source/colour transition');
    await command({type:'undo'});await colors(14,4);
    const primary=await d.state(),full=await require('../../app/big5/profile-config').loadLocalConfig(path.resolve('app/big5/data/default-config.json'));
    const local=await require('../../app/big5/profile-config').loadLocalConfig(path.resolve('.local-corpus/moebius-experiment/profile-v1/config.json'));
    const primaryProfile=primary.profileHash===full.profile.fingerprint?full.profile:local.profile,alternate=primaryProfile===full.profile?local.profile:full.profile;
    const saved=path.join(dir,'preview-primary.mb5'),replacement=path.join(dir,'preview-alternate.mb5');
    fs.writeFileSync(saved,require('../../app/big5/project').encodeProject(primary,primaryProfile));
    fs.writeFileSync(replacement,require('../../app/big5/project').encodeProject(require('../../app/big5/model').createBlank({columns:80,rows:23,profile:alternate,rendering:primary.rendering}),alternate));
    await js(`(()=>{const original=Promise.resolve;let release;const promise=new Promise(r=>release=r);window.__halfResourcePreview={entered:false,release};Promise.resolve=function(value){if(new Error().stack.includes('renderGlyph (')){Promise.resolve=original;window.__halfResourcePreview.entered=true;return promise;}return original.call(Promise,value);};return true;})()`);
    await pointer('mouseMoved',12,2,'left',0,false);assert.equal(await js('window.__halfResourcePreview.entered'),true);
    await js(`${controller}.then(ui=>{window.__halfResourceOpen=ui.command({type:'open',kind:'project',path:${JSON.stringify(replacement)},confirm:async()=> 'discard'});return true;})`);
    assert.equal(await js('window.__halfResourceOpen.then(r=>r.ok)'),true);assert.equal((await d.state()).profileHash,alternate.fingerprint);
    await js('window.__halfResourcePreview.release();true');await idle();assert.equal(await js("document.getElementById('big5-half-block-preview').hidden"),true,'old resource preview cannot publish into replacement');
    await command({type:'open',kind:'project',path:saved});await d.click('#big5-tool-draw');await d.click('#big5-draw-half-block');await colors(14,4);
    console.log('PASS Half Block delayed preview idle, colour away/back and source invalidation');
}
async function maximumAndDisposal(dir){
    let d=await fresh();
    const config=await require('../../app/big5/profile-config').loadLocalConfig(path.resolve(process.env.MOEB5_LOCAL_CONFIG)),rendering=(await d.state()).rendering;
    const seed=require('../../app/big5/model').createBlank({columns:80,rows:300,profile:config.profile,rendering}),project=path.join(dir,'maximum.mb5');
    fs.writeFileSync(project,require('../../app/big5/project').encodeProject(seed,config.profile));
    await d.command({type:'open',kind:'project',path:project});await d.click('#big5-tool-draw');await d.click('#big5-draw-half-block');await d.colors(14,0);
    await d.js("document.getElementById('viewport').scrollTop=100000;true");await d.frame();const base=await d.state();
    await d.stroke([79,599]);const painted=await d.state();assert.equal(painted.cells.length,24000);assert.equal(painted.cells[23999].owner,23998);assert.equal(painted.cells[23999].fg,14);
    await d.command({type:'undo'});assert.deepEqual(await d.state(),base);await d.command({type:'redo'});assert.deepEqual(await d.state(),painted);
    const rawBefore=fs.readFileSync(project);await d.js(gateScript);await d.pointer('mousePressed',77,599);await entered(d);
    d.win.destroy();assert.equal(d.win.isDestroyed(),true);assert.deepEqual(fs.readFileSync(project),rawBefore,'disposal never writes a pending candidate');
    d=await fresh();await d.click('#big5-tool-draw');await d.click('#big5-draw-half-block');await d.colors(14,0);await d.pointer('mousePressed',2,2);await d.idle();const prefix=await d.state();
    await d.js(gateScript);await d.pointer('mouseMoved',2,3);await entered(d);
    await d.js(`${d.controller}.then(ui=>{window.__halfClosing=ui.command({type:'close',confirm:async()=> 'discard'});return true;})`);await d.js('window.__halfGate.release();true');
    assert.equal(await d.js('window.__halfClosing.then(r=>r.closed)'),true);assert.deepEqual(await d.state(),prefix);d.win.destroy();
    console.log('PASS Half Block maximum80×300 last half-cell publication/history, gated disposal and successful safe-prefix close');
}
async function recovery(dir){
    const original=path.resolve('.local-corpus/moebius-experiment/profile-v1/config.json'),config=JSON.parse(fs.readFileSync(original));
    for(const key of ['profilePath','fontPath'])config[key]=path.resolve(path.dirname(original),config[key]);config.resourceConfigPaths=[];
    const configPath=path.join(dir,'isolated-recovery-config.json');fs.writeFileSync(configPath,JSON.stringify(config));
    const shipped=path.resolve('app/big5/data/default-config.json'),full=await require('../../app/big5/profile-config').loadLocalConfig(shipped);
    const win=await require('../../app/moebius').new_document_window({backend:'big5',configPath}),d=await require('./half-block-driver').createDriver(win);await d.idle();win.show();win.focus();
    const seed=structuredClone(require('../../app/big5/model').createBlank({columns:80,rows:23,profile:full.profile,rendering:(await d.state()).rendering}));
    seed.cells[0]={owner:0,bytes:[0xa2,0x69],fg:14,bg:0,blink:true};seed.cells[1]={owner:0,bytes:null,fg:0,bg:0,blink:false};
    const project=path.join(dir,'recover-half-block.mb5');fs.writeFileSync(project,require('../../app/big5/project').encodeProject(seed,full.profile));
    await d.command({type:'open',kind:'project',path:project});assert.equal(await d.js(`${d.controller}.then(ui=>ui.session.snapshot().blockedReasons.includes('PROFILE_UNAVAILABLE'))`),true);
    await d.js(`(async()=>{window.__halfResources=await require(${JSON.stringify(path.resolve('app/big5/resource-bundle.js'))}).loadResourceBundle(${JSON.stringify(shipped)});return true;})()`);
    await d.js(gateScript);await d.js(`${d.controller}.then(ui=>{window.__halfRecovery=ui.command({type:'resolveResources',bundle:window.__halfResources});return true;})`);await entered(d);
    assert.equal(await d.js("document.querySelectorAll('#ice_color_container canvas,#blink_off_container canvas').length"),0);
    await d.js('window.__halfGate.release();true');assert.equal(await d.js('window.__halfRecovery.then(r=>r.ok)'),true);await d.idle();assert.deepEqual(await d.state(),seed);
    await d.click('#big5-tool-draw');await d.click('#big5-draw-half-block');await d.colors(11,0);await d.stroke([2,2]);assert.equal((await d.state()).cells[82].bg,3);d.win.destroy();
    console.log('PASS Half Block exact-resource blocked recovery, atomic paired publication and continued captured input');
}
module.exports={run,gateScript};
