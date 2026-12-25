const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {app} = require('electron');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
app.setPath('userData', fs.mkdtempSync('/tmp/opencode/draw-bar-user-'));
const watchdog = setTimeout(() => { console.error('Draw bar timeout'); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const main = require('../../app/moebius');
    const win = await main.new_document_window({backend: 'big5', configPath: path.resolve(process.env.MOEB5_LOCAL_CONFIG || 'app/big5/data/private-slots-default-config.json')});
    const controller = `require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready`;
    const js = source => win.webContents.executeJavaScript(source);
    const idle = () => js(`${controller}.then(ui=>ui.idle())`);
    const frame = () => js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
    const click = async selector => {
        assert.equal(await js(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n||n.disabled||n.closest('[hidden]')||!n.getBoundingClientRect().width)return false;n.click();return true})()`), true, `Artist can reach ${selector}`);
        await idle(); await frame();
    };
    const state = () => js(`${controller}.then(ui=>ui.session.snapshot().state)`);
    const command = value => js(`${controller}.then(ui=>ui.command(${JSON.stringify(value)})).then(r=>({ok:r.ok,error:r.error}))`);
    await idle(); await click('#big5-tool-draw');
    // Catches a bank-only Draw, a hidden chooser substitute, and routing back to Stamp.
    await click('#big5-draw-glyph');
    assert.equal(await js("document.querySelector('[data-chooser]').hidden"), false);
    await js(`require(${JSON.stringify(path.resolve('test/electron/chooser-controls.js'))}).commitCollection('all',document,'a2cc')`);
    await idle(); await frame();
    assert.equal(await js("document.querySelector('#big5-panel').dataset.activeTool"), 'freehand');
    assert.equal(await js("!!document.querySelector('#big5-draw-mode, #big5-drawing-left-fg, #big5-drawing-left-bg')"), false);
    assert.equal(await js("getComputedStyle(document.querySelector('.big5-bank-strip')).display"), 'none');
    await click('[data-typing-color="12"]');
    await js("document.querySelector('[data-typing-color=\"1\"]').dispatchEvent(new MouseEvent('click',{ctrlKey:true}))");
    await idle(); await click('#big5-drawing-split');
    await click('#big5-drawing-right-fg'); await click('[data-draw-color="3"]');
    await click('#big5-drawing-right-bg');
    await command({type:'setTypingColors',fg:12,bg:1}); await idle();
    assert.deepEqual(await js("[...document.querySelectorAll('[data-draw-color]:not([disabled])')].map(n=>Number(n.dataset.drawColor)).sort((a,b)=>a-b)"), [0,1,2,3,4,5,6,7], 'Right BG offers only the eight background colors');
    await click('[data-draw-color="6"]');
    await click('#big5-drawing-right-fg');
    assert.equal(await js("document.querySelectorAll('[data-draw-color]:not([disabled])').length"),16,'Right FG offers all sixteen foreground colors');
    assert.equal(await js("document.getElementById('big5-tool-select').disabled"),true,'palette owns modal input; sidebar cannot steal it');
    const blocked = await state();
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'A'}); win.webContents.sendInputEvent({type:'char',keyCode:'a'}); await idle();
    assert.deepEqual(await state(),blocked,'palette keyboard input never types artwork');
    await click('#big5-draw-palette button:last-child');
    const before = await state();
    const pointer = async (type, x, y = 1) => {
        const point = await js(`(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return {x:r.x+${x}*10+5,y:r.y+${y}*20+5}})()`);
        win.webContents.sendInputEvent({type, ...point, button:'left', clickCount:1, ...(type==='mouseMove'?{modifiers:['leftButtonDown']}:{})});
        await frame(); await idle();
    };
    await command({type:'setTypingColors',fg:12,bg:9}); await idle();
    await pointer('mouseDown', 3); await pointer('mouseMove', 7); await pointer('mouseUp', 7);
    let painted = await state();
    for (const x of [3,5,7]) assert.deepEqual(painted.cells.slice(80+x,82+x), [{blink: false, owner:80+x,bytes:[162,204],fg:12,bg:1},{blink: false, owner:80+x,bytes:null,fg:3,bg:6}], 'sidebar owns LEFT, independent palette owns RIGHT');
    assert.equal(await js("(()=>{const p=document.querySelector('#big5-draw-glyph canvas'),a=document.querySelector('#ice_color_container canvas');const x=[...p.getContext('2d').getImageData(0,0,20,20).data],y=[...a.getContext('2d').getImageData(30,20,20,20).data];return JSON.stringify(x)===JSON.stringify(y)})()"),true,'preview pixels exactly match placed split glyph');
    await command({type:'undo'}); assert.deepEqual(await state(),before,'one Undo removes entire gesture');
    await command({type:'redo'}); assert.deepEqual(await state(),painted);
    await click('#big5-drawing-split');
    await command({type:'setTypingColors',fg:12,bg:1}); await idle();
    await pointer('mouseDown',3); await pointer('mouseUp',3);
    assert.deepEqual((await state()).cells.slice(83,85),[{blink: false, owner:83,bytes:[162,204],fg:12,bg:1},{blink: false, owner:83,bytes:null,fg:12,bg:1}], 'click overwrites existing artwork with uniform sidebar colours');
    const chosen = await js("document.getElementById('big5-draw-glyph').getAttribute('aria-label')");
    await click('#big5-draw-glyph'); await click('[data-chooser-cancel]');
    assert.equal(await js("document.getElementById('big5-draw-glyph').getAttribute('aria-label')"),chosen,'Cancel retains exact brush identity');
    await click('#big5-draw-glyph'); await click('#big5-personal-manage');
    assert.equal(await js("document.getElementById('big5-personal-manager').hidden"),false,'Manage remains artist-reachable with bank hidden');
    await click('[data-personal-close]');
    await click('#big5-draw-glyph');
    await js(`require(${JSON.stringify(path.resolve('test/electron/chooser-controls.js'))}).commitCollection('all',document,'41')`);
    await idle(); await click('#big5-drawing-split');
    assert.equal(await js("document.getElementById('big5-drawing-right-fg').disabled && document.getElementById('big5-drawing-right-bg').disabled"),true,'ASCII has no right-half controls');
    assert.deepEqual(await js("(()=>{const c=document.querySelector('#big5-draw-glyph canvas'),w=document.getElementById('big5-draw-glyph-preview');return [c.width,c.height,w.getBoundingClientRect().width,w.getBoundingClientRect().height]})()"),[10,20,22,22]);
    await pointer('mouseDown',14); await pointer('mouseUp',14);
    assert.deepEqual((await state()).cells[94],{blink: false, owner:94,bytes:[65],fg:12,bg:1},'ASCII always uses sidebar colours');
    const pendingBefore=await state();
    assert.equal(await js("document.getElementById('big5-draw-blink').disabled"),false,'Draw Blink remains available');
    assert.equal(await js("document.getElementById('big5-draw-half-block').disabled"),false,'Draw Half Block is available');
    await click('#big5-draw-replace');
    assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'draw-replace');
    await click('#big5-draw-replace');
    assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'freehand');
    assert.deepEqual(await state(),pendingBefore,'Replace mode switches do not alter artwork');
    assert.equal(await js("document.getElementById('big5-draw-paint-fg').disabled&&document.getElementById('big5-draw-paint-bg').disabled"),true,'channels unavailable outside Colorize');
    await click('#big5-draw-colorize');
    assert.equal(await js("!document.getElementById('big5-draw-paint-fg').disabled&&!document.getElementById('big5-draw-paint-bg').disabled"),true,'Draw Colorize exposes supported channels');
    await click('#big5-drawing-split');
    const layout = () => js("(()=>{const t=document.getElementById('toolbar').getBoundingClientRect(),a=document.getElementById('canvas_container').getBoundingClientRect();return {toolbar:{x:t.x,y:t.y,width:t.width,height:t.height},artwork:{x:a.x,y:a.y,width:a.width,height:a.height},bank:getComputedStyle(document.querySelector('.big5-bank-strip')).display}})()");
    await click('#big5-draw-colorize');
    for (const width of [1200,533]) {
        win.setContentSize(width+348,900); await frame();
        for (const dark of [false,true]) {
            await js(`document.body.classList.toggle('dark',${dark})`); await frame();
            for (const zoom of [1,1.5]) {
                win.webContents.setZoomFactor(zoom); await frame();
                assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'freehand','each layout case starts in Draw');
                const off = await layout();
                await click('#big5-draw-colorize');
                assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'draw-colorize','Colorize toggle enters Draw Colorize');
                const on = await layout();
                if(width===1200)assert.equal(on.toolbar.height,58,`Draw Colorize remains compact at width ${width}, dark ${dark}, zoom ${zoom}: ${JSON.stringify(await js("(()=>{const b=document.getElementById('big5-draw-controls');return {bar:b.getBoundingClientRect().toJSON(),children:[...b.children].map(n=>({id:n.id,cls:n.className,r:n.getBoundingClientRect().toJSON()}))}})()"))}`);
                assert.equal(on.bank,'none','Draw Colorize keeps the bank strip hidden');
                assert.deepEqual(on,off,'Draw OFF to ON leaves toolbar and artwork bounds unchanged');
                await click('#big5-draw-glyph');
                assert.equal(await js("document.querySelector('[data-chooser]').hidden"),false,'chooser remains a functional overlay');
                await click('[data-chooser-cancel]');
                await click('#big5-draw-colorize');
                assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'freehand','Colorize toggle restores Draw');
                assert.deepEqual(await layout(),off,'Draw toggle OFF/ON/OFF leaves toolbar and artwork bounds unchanged');
            }
        }
    }
    win.webContents.setZoomFactor(1); await frame();
    await click('#big5-drawing-split');
    await click('#big5-draw-colorize');
    for (const width of [1200,800,533]) {
        win.setContentSize(width+348,900); await frame();
        const layout=await js("(()=>{const p=document.getElementById('big5-panel'),b=document.getElementById('big5-draw-controls').getBoundingClientRect(),t=document.getElementById('toolbar').getBoundingClientRect();return {height:t.height,center:(b.left+b.right)/2,want:(t.left+t.right)/2,overflow:p.scrollWidth>p.clientWidth,glyph:!!document.querySelector('#big5-draw-glyph canvas')}})()");
        assert.ok(layout.height>=58 && layout.height<180); if(width===1200)assert.equal(layout.height,58);
        assert.ok(Math.abs(layout.center-layout.want)<=1,JSON.stringify(layout)); assert.equal(layout.overflow,false); assert.equal(layout.glyph,true);
        console.log(`PASS Draw layout ${width}: ${JSON.stringify(layout)}`);
    }
    for(const dark of [false,true]) { await js(`document.body.classList.toggle('dark',${dark})`); await frame(); }
    win.webContents.setZoomFactor(1.5); await frame();
    assert.equal(await js("document.getElementById('big5-panel').scrollWidth<=document.getElementById('big5-panel').clientWidth"),true);
    console.log('PASS Draw production chooser, sidebar/split palettes, overwrite click/drag, Undo/Redo and compact layout');
    clearTimeout(watchdog); win.destroy(); app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
