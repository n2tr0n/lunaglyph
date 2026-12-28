const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {app}=require('electron');require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname,'../..'));
const dir=fs.mkdtempSync('/tmp/opencode/bright-bg-');app.setPath('userData',path.join(dir,'user'));
const watchdog=setTimeout(()=>{console.error('Bright BG timeout');app.exit(1);},115000);
app.whenReady().then(async()=>{
    const configPath=path.resolve(process.env.MOEB5_LOCAL_CONFIG),win=await require('../../app/moebius').new_document_window({backend:'big5',configPath});
    win.webContents.on('console-message',(_event,level,message,line,source)=>{if(level>=2)console.error('renderer',message,line,source);});
    const d=await require('./half-block-driver').createDriver(win),{js,idle,state,status,click,mouse,stroke,command}=d;
    await idle();win.show();win.focus();const before=await status(),declared=JSON.parse(fs.readFileSync(configPath));
    assert.equal(before.state.profileHash,declared.profileHash);
    const palette=async(index,bg=false)=>{
        const pos=await js(`(()=>{const r=document.querySelector('[data-typing-color="${index}"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
        await mouse('mousePressed',pos,bg?'right':'left');await mouse('mouseReleased',pos,bg?'right':'left');await idle();
    };
    await palette(14);await palette(12,true);
    assert.deepEqual(await js(`${d.controller}.then(ui=>ui.session.snapshot().typingColors)`),{fg:14,bg:12},'trusted palette retains raw bright BG');
    assert.deepEqual(await status(),before,'selection alone is inert');
    await click('#big5-tool-draw');await stroke([6,6]);
    assert.deepEqual((await state()).cells[3*80+6],{owner:3*80+6,bytes:[35],fg:14,bg:4,blink:true},'Draw authors dark BG and Blink, not iCE');
    assert.equal(await js("document.querySelector('#big5-draw-glyph-preview').dataset.previewState||null"),null,'canonical attributes do not break static preview');
    const cell=(owner,bytes,fg,bg,blink)=>({owner,bytes,fg,bg,blink});
    const choose=async(hex,family='draw')=>{await click(`#big5-${family}-glyph`);await js(`require(${JSON.stringify(path.resolve('test/electron/chooser-controls.js'))}).commitCollection('all',document,${JSON.stringify(hex)})`);await idle();};
    await choose('a269');await click('#big5-drawing-split');await click('#big5-drawing-right-fg');await click('[data-draw-color="3"]');
    await click('#big5-drawing-right-bg');await click('[data-draw-color="2"]');
    await stroke([10,6]);let actual=await state();assert.deepEqual(actual.cells.slice(250,252),[cell(250,[0xa2,0x69],14,4,false),cell(250,null,3,2,false)],'Split drawing does not inherit Blink from the shared palette');
    await palette(4,true);await stroke([14,6]);actual=await state();assert.deepEqual(actual.cells.slice(254,256),[cell(254,[0xa2,0x69],14,4,false),cell(254,null,3,2,false)],'Split BG colors remain independent');
    const expected=structuredClone(actual);await command({type:'undo'});await command({type:'redo'});assert.deepEqual(await state(),expected);
    // A colour-only edit never takes Blink from FG-only selection; BG-enabled
    // normal selection preserves flags, bright selection sets them.
    await click('#big5-drawing-split');await click('#big5-draw-colorize');await palette(12,true);
    const fgOnly=await state();await stroke([6,6]);assert.deepEqual(await state(),fgOnly,'FG-only retains existing BG/Blink');
    await click('#big5-draw-paint-bg');await stroke([14,6]);assert.equal((await state()).cells[254].blink,true);
    await palette(2,true);await stroke([14,6]);assert.deepEqual((await state()).cells[254],cell(254,[0xa2,0x69],14,2,true),'normal BG retains Blink');
    await command({type:'place',x:16,y:3,bytes:[0xa4,0xeb]});
    await command({type:'place',x:18,y:3,bytes:[0xaf,0xbe]});
    await click('#big5-drawing-split');await palette(0);await palette(9,true);
    await click('#big5-drawing-right-fg');await click('[data-draw-color="11"]');
    await click('#big5-drawing-right-bg');await click('[data-draw-color="1"]');
    await stroke([17,6],[19,6]);actual=await state();
    assert.deepEqual(actual.cells.slice(256,260),[
        cell(256,[0xa4,0xeb],0,1,false),cell(256,null,11,1,false),
        cell(258,[0xaf,0xbe],0,1,false),cell(258,null,11,1,false)
    ],'Split Colorize leaves both halves steady even with a bright sidebar BG selected');
    await click('#big5-drawing-split');
    // Replace reads raw bright source12 and never matches a blinking dark4 BG.
    await command({type:'place',x:20,y:3,bytes:[65],attrs:[{fg:12,bg:4,blink:true}]});
    await palette(2);await palette(12,true);await click('#big5-draw-replace');await stroke([20,6]);
    assert.deepEqual((await state()).cells[260],cell(260,[65],2,4,true));
    // Each production shape bar shares the same canonical character route.
    await palette(14);await palette(12,true);
    for(const [i,family] of ['line','rectangle','ellipse'].entries()){
        await click(`#big5-tool-${family}`);await choose('41',family);const x=26+i*4;await stroke([x,6]);
        assert.deepEqual((await state()).cells[240+x],cell(240+x,[65],14,4,true),`${family} Character retains Blink`);
        assert.equal(await js(`document.querySelector('#big5-${family}-glyph-preview').dataset.previewState||null`),null);
    }
    await click('#big5-tool-select');await command({type:'select',x:0,y:5});
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'A'});win.webContents.sendInputEvent({type:'char',keyCode:'a'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'A'});await idle();
    assert.deepEqual((await state()).cells[400],cell(400,[97],14,4,true),'trusted text input resolves raw BG');
    await click('[data-bank-slot="0"] [data-glyph]');
    const bankCell=(await state()).cells[401];assert.equal(bankCell.bg,4);assert.equal(bankCell.fg,14);assert.equal(bankCell.blink,true,'bank activation resolves raw BG');
    // Dark stored BG plus Blink remains a dark sampled BG even when returning to Replace.
    await require("./tool-controls").setEyedropperRevealInWindow(win, false);
    await click('#big5-tool-draw');await click('#big5-draw-replace');await click('#big5-tool-eyedropper');await stroke([20,6]);
    assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'draw-replace');
    assert.deepEqual(await js(`${d.controller}.then(ui=>ui.session.snapshot().typingColors)`),{fg:2,bg:4});
    await palette(14);await palette(12,true);await click('#big5-draw-half-block');await stroke([40,6],[40,7],'right');
    actual=await state();assert.deepEqual(actual.cells.slice(280,282),[cell(280,[0xa2,0x69],12,0,false),cell(280,null,0,0,false)],'Half Block treats bright BG as paint, not Blink');
    // Settings/modal receipt retires a held bright-character gesture; it cannot
    // restart using colours chosen after pointerdown.
    await click('#big5-tool-draw');await choose('41');await d.pointer('mousePressed',44,6);await command({type:'setTypingColors',fg:2,bg:10});
    await d.pointer('mouseMoved',45,6);await d.pointer('mouseReleased',45,6);await idle();
    actual=await state();assert.deepEqual(actual.cells[284],cell(284,[65],14,4,true));assert.deepEqual(actual.cells[285],cell(285,[32],7,0,false));
    await click('#big5-draw-glyph');const modal=await state();await d.pointer('mousePressed',46,6);await d.pointer('mouseReleased',46,6);await idle();assert.deepEqual(await state(),modal);
    if(await js("!!document.querySelector('[data-chooser-cancel]')?.getClientRects().length"))await click('[data-chooser-cancel]');
    const flags=(await state()).cells.map(c=>c.blink);await click('#big5-tool-fill');await stroke([50,6]);
    actual=await state();assert.equal(actual.cells[290].bg,2,'Fill uses FG2, not bright BG10');assert.deepEqual(actual.cells.map(c=>c.blink),flags,'Fill never imports Blink from palette');
    console.log('PASS bright BG trusted selection and character drawing',JSON.stringify({configPath,profileHash:before.state.profileHash}));
    console.log('BRIGHT_BG_COMPLETE',before.state.profileHash);win.destroy();clearTimeout(watchdog);app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
