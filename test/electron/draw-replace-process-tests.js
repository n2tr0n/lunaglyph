const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const {app} = require('electron'); require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname,'../..'));
fs.mkdirSync('/tmp/opencode/replace-bright-bg-2026-11-14',{recursive:true});
const dir=fs.mkdtempSync('/tmp/opencode/replace-bright-bg-2026-11-14/input-');app.setPath('userData',path.join(dir,'user'));
const watchdog=setTimeout(()=>{console.error('Draw Replace timeout');app.exit(1);},115000);
app.whenReady().then(async()=>{
    const config=path.resolve(process.env.MOEB5_LOCAL_CONFIG), win=await require('../../app/moebius').new_document_window({backend:'big5',configPath:config});
    const d=await require('./half-block-driver').createDriver(win),{js,idle,state,status,command,click,stroke,colors,pointer,point}=d;
    await idle();win.show();win.focus();
    const initial=await state(),declared=JSON.parse(fs.readFileSync(config));
    assert.equal(initial.profileHash,declared.profileHash);assert.equal(initial.rendering.cellWidth,10);assert.equal(initial.rendering.cellHeight,20);
    assert.equal(initial.rendering.faceIndex,0);assert.equal(initial.rendering.fontHash,'fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2');
    assert.equal(initial.rendering.runtimeFingerprint,'linux-electron-45.8.3-chrome-156.0.8078.159-software');
    console.log('PASS Replace resource identity',JSON.stringify({config,profileHash:initial.profileHash,rendering:initial.rendering}));
    await click('#big5-tool-draw');const height=await js("document.getElementById('big5-panel').getBoundingClientRect().height");
    await click('#big5-draw-colorize');await click('#big5-drawing-split');
    await click('#big5-drawing-right-fg');await click('[data-draw-color="14"]');
    await click('#big5-drawing-right-bg');await click('[data-draw-color="3"]');
    await click('#big5-draw-paint-bg');
    await click('#big5-draw-replace');
    assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'draw-replace');
    assert.equal(await js("document.getElementById('big5-tool-draw').getAttribute('aria-pressed')"),'true');
    assert.equal(await js("document.getElementById('big5-panel').getBoundingClientRect().height"),height);
    assert.deepEqual(await js("['split','right-fg','right-bg','paint-fg','paint-bg'].map(id=>document.getElementById(id==='split'?'big5-drawing-split':id.startsWith('right')?'big5-drawing-'+id:'big5-draw-'+id).disabled)"),[true,true,true,true,true]);
    assert.equal(await js("document.getElementById('big5-draw-replace').getAttribute('aria-pressed')"),'true');
    // Protected non-rectangular glyphs retain direct attribute semantics; the
    // dedicated feedback harness below covers space/block conversion pixels.
    await command({type:'place',x:2,y:1,bytes:[0xa2,0xa8],attrs:[{fg:9,bg:1},{fg:1,bg:1}]});
    await click('#big5-draw-blink');await stroke([2,2],[3,2]);await click('#big5-draw-replace');
    for(const x of [4,5,6])await command({type:'place',x,y:1,bytes:[65],attrs:[{fg:1,bg:1}]});
    await colors(12,1);const before=await state();await stroke([3,2]);
    const half=structuredClone(before);half.cells[83]={...half.cells[83],fg:12,bg:4};
    assert.deepEqual(await state(),half,'only continuation matching channels change, without flattening Blink or owner');
    await command({type:'undo'});assert.deepEqual(await state(),before);await command({type:'redo'});assert.deepEqual(await state(),half);
    await stroke([2,2],[6,2]);const dragged=structuredClone(half);dragged.cells[82].bg=4;
    for(const i of [84,85,86]){dragged.cells[i].fg=12;dragged.cells[i].bg=4;}
    assert.deepEqual(await state(),dragged,'physical drag keeps exact FG9 distinct from source1 and protects ordinary glyph identities');
    await command({type:'undo'});assert.deepEqual(await state(),half);await command({type:'redo'});assert.deepEqual(await state(),dragged);
    assert.deepEqual(await js(`${d.controller}.then(ui=>ui.session.snapshot().inputFeedback.at(-1).diagnostics[0])`),{code:'REPLACE_DARKENED',cells:4,convertedPairs:0},'one bounded finish summary for necessary darkening');
    // BG4 -> bright12 is a BG no-op, not an extra Undo or Redo invalidation.
    await command({type:'undo'});await colors(12,4);const noOp=await status();await stroke([3,2]);assert.deepEqual(await status(),noOp);
    await command({type:'redo'});assert.deepEqual(await state(),dragged);
    const protectedState=await state();await stroke([2,2],[6,2],'right');assert.deepEqual(await state(),protectedState,'no right-button replacement');
    for(const mode of ['blink','half-block','colorize']){
        await click('#big5-draw-'+mode);assert.equal(await js("document.getElementById('big5-draw-replace').getAttribute('aria-pressed')"),'false');
        await click('#big5-draw-replace');assert.equal(await js("document.getElementById('big5-draw-'+"+JSON.stringify(mode)+").getAttribute('aria-pressed')"),'false');
    }
    await click('#big5-draw-replace');assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'freehand');
    await click('#big5-draw-colorize');
    assert.equal(await js("document.getElementById('big5-drawing-split').getAttribute('aria-pressed')"),'true');
    assert.equal(await js("document.getElementById('big5-drawing-right-fg').dataset.colorIndex"),'14');
    assert.equal(await js("document.getElementById('big5-drawing-right-bg').dataset.colorIndex"),'3');
    assert.equal(await js("document.getElementById('big5-draw-paint-bg').getAttribute('aria-pressed')"),'true');
    await click('#big5-draw-replace');
    await require("./tool-controls").setEyedropperRevealInWindow(win, false);
    await click('#big5-tool-eyedropper');await stroke([3,2]);assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'draw-replace');
    assert.deepEqual(await state(),protectedState,'Eyedropper roundtrip does not edit');
    await click('#big5-draw-glyph');const guarded=await state();await stroke([8,2]);assert.deepEqual(await state(),guarded);await click('[data-chooser-cancel]');
    // Shift does not turn colour substitution into erase.
    await colors(2,0);const shiftBefore=await state(),p=await point(8,2);
    for(const type of ['mousePressed','mouseReleased'])await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type,...p,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1,pointerType:'mouse',modifiers:8});
    await idle();const shifted=structuredClone(shiftBefore);shifted.cells[88].bg=2;assert.deepEqual(await state(),shifted,'Shift still substitutes without clearing characters');
    // Matching held mousemove fallback and duplicate pointer observations share one history unit.
    const fallbackBefore=await state();await pointer('mousePressed',9,2);await idle();
    await js("(()=>{const n=document.getElementById('canvas_container'),r=n.getBoundingClientRect();n.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,buttons:1,clientX:r.left+105,clientY:r.top+25}));return true;})()");await idle();
    await pointer('mouseMoved',10,2);await pointer('mouseReleased',10,2);await idle();
    const fallbackWant=structuredClone(fallbackBefore);for(const i of [89,90])fallbackWant.cells[i].bg=2;assert.deepEqual(await state(),fallbackWant);
    await command({type:'undo'});assert.deepEqual(await state(),fallbackBefore);await command({type:'redo'});
    // Wrong-button release cannot finish the primary gesture.
    await pointer('mousePressed',11,2);await idle();await pointer('mouseReleased',11,2,'right',1);await pointer('mouseMoved',12,2);await pointer('mouseReleased',12,2);await idle();
    const releaseWant=structuredClone(fallbackWant);for(const i of [91,92])releaseWant.cells[i].bg=2;assert.deepEqual(await state(),releaseWant);
    await command({type:'undo'});assert.deepEqual(await state(),fallbackWant);await command({type:'redo'});
    // Changing colours while held drains old captured colour and retires late movement.
    await pointer('mousePressed',13,2);await idle();await colors(6,0);const retired=await state();await pointer('mouseMoved',14,2);await pointer('mouseReleased',14,2);await idle();assert.deepEqual(await state(),retired);
    assert.equal(retired.cells[93].bg,2);assert.equal(retired.cells[94].bg,0);
    await pointer('mousePressed',15,2);await idle();await click('#big5-draw-replace');const modeRetired=await state();await pointer('mouseMoved',16,2);await pointer('mouseReleased',16,2);await idle();assert.deepEqual(await state(),modeRetired);
    await click('#big5-draw-replace');await pointer('mousePressed',17,2);await idle();await js("document.getElementById('canvas_container').style.transform='translateX(10px)'");await pointer('mouseMoved',18,2);await pointer('mouseReleased',18,2);await idle();await js("document.getElementById('canvas_container').style.transform=''");
    const geometry=await state();assert.equal(geometry.cells[97].bg,6);assert.equal(geometry.cells[98].bg,0,'changed geometry retires physical ownership');
    for(const family of ['line','rectangle','ellipse']) {
        await click('#big5-tool-'+family);const before=await state();await click(`#big5-${family}-replace`);
        assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),`${family}-replace`);
        await click(`#big5-${family}-replace`);assert.deepEqual(await state(),before,'shape Replace toggling alone does not edit');
    }
    await require('./draw-replace-race-checks').run(d,dir);
    console.log('DRAW_REPLACE_COMPLETE',initial.profileHash);win.destroy();clearTimeout(watchdog);app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
