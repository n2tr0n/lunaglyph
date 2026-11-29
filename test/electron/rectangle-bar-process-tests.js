const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const {app} = require('electron');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
app.setPath('userData', fs.mkdtempSync('/tmp/opencode/rectangle-bar-user-'));
const watchdog = setTimeout(() => { console.error('Rectangle bar timeout; STOP and diagnose'); app.exit(1); },115000);
app.whenReady().then(async () => {
    const win = await require('../../app/moebius').new_document_window({backend:'big5',configPath:path.resolve('app/big5/data/default-config.json')});
    const controller = `require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready`;
    const js = source => win.webContents.executeJavaScript(source);
    const idle = () => js(`${controller}.then(ui=>ui.idle())`);
    const frame = () => js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
    const click = async selector => {
        assert.equal(await js(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n||n.disabled||n.closest('[hidden]')||!n.getBoundingClientRect().width)return false;n.click();return true})()`),true,`Artist can reach ${selector}`);
        await idle(); await frame();
    };
    const state = () => js(`${controller}.then(ui=>ui.session.snapshot().state)`);
    const command = async value => { const r=await js(`${controller}.then(ui=>ui.command(${JSON.stringify(value)})).then(r=>({ok:r.ok,changed:r.changed}))`); assert.equal(r.ok,true); return r; };
    const pointer = async (type,x,y=1) => {
        const p=await js(`(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return {x:r.x+${x}*10+5,y:r.y+${y}*20+5}})()`);
        win.webContents.sendInputEvent({type,...p,button:'left',clickCount:1,...(type==='mouseMove'?{modifiers:['leftButtonDown']}:{})}); await frame(); await idle();
    };
    await idle(); await click('#big5-tool-rectangle');
    // Missing compact chooser, wrong owner semantics or revived queued intent must fail this test.
    await click('#big5-rectangle-glyph'); const initial=await state();
    assert.equal(await js("document.getElementById('big5-tool-draw').disabled"),true);
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'A'}); win.webContents.sendInputEvent({type:'char',keyCode:'a'}); await idle();
    assert.deepEqual(await state(),initial); await click('[data-chooser-cancel]');
    await click('#big5-rectangle-glyph'); await click('#big5-personal-manage');
    assert.equal(await js("document.getElementById('big5-personal-manager').hidden"),false); await click('[data-personal-close]');
    await click('#big5-rectangle-glyph');
    await js(`require(${JSON.stringify(path.resolve('test/electron/chooser-controls.js'))}).commitCollection('all',document,'a2cc')`); await idle();
    assert.deepEqual(await js(`['big5-shape-mode','big5-rectangle-fill','big5-ellipse-fill']
        .flatMap(id => [id, id + '-label']).filter(id => document.getElementById(id))`), [], 'Retired shape dropdowns and labels are absent');
    assert.equal(await js("['big5-colors','big5-apply'].every(id=>document.getElementById(id)===null)"),true);
    assert.equal(await js("document.getElementById('big5-colorize-channels')===null"),true);
    assert.equal(await js("getComputedStyle(document.querySelector('.big5-bank-strip')).display"),'none');
    assert.deepEqual(await js("(()=>{const c=document.querySelector('#big5-rectangle-glyph canvas'),w=document.getElementById('big5-rectangle-glyph-preview').getBoundingClientRect();return [c.width,c.height,w.width,w.height]})()"),[20,20,22,22]);
    await command({type:'setTypingColors',fg:12,bg:1});
    await command({type:'place',x:3,y:1,bytes:[164,64],attrs:[{fg:9,bg:4},{fg:14,bg:2}]});
    const before=await state(); await click('#big5-rectangle-colorize');
    for(const style of ['outline','filled']) {
        if(style==='filled') { await js("document.getElementById('big5-tool-rectangle').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))"); await idle(); }
        assert.equal(await js("document.getElementById('big5-tool-rectangle').dataset.style"),style);
        for(const [fg,bg] of [[true,false],[false,true],[true,true],[false,false]]) {
            for(const [channel,want] of [['fg',fg],['bg',bg]]) if(await js(`document.getElementById('big5-rectangle-paint-${channel}').getAttribute('aria-pressed')`)!==String(want)) await click(`#big5-rectangle-paint-${channel}`);
            for(const drag of [false,true]) {
                const history=await js(`${controller}.then(ui=>{const s=ui.session.snapshot();return [s.canUndo,s.canRedo,s.dirty]})`);
                await pointer('mouseDown',4); if(drag) await pointer('mouseMove',6,3);
                assert.deepEqual(await state(),before,'Held Rectangle is not committed'); await pointer('mouseUp',drag?6:4,drag?3:1);
                const want=structuredClone(before);
                const cells=drag?[83,84,85,86,164,...(style==='filled'?[165]:[]),166,244,245,246]:[83,84];
                for(const i of cells) { if(fg)want.cells[i].fg=12;if(bg)want.cells[i].bg=1; }
                assert.deepEqual(await state(),want,`${style} ${drag?'drag':'click'} fg=${fg} bg=${bg}`);
                if(fg||bg) { await command({type:'undo'}); assert.deepEqual(await state(),before); await command({type:'redo'}); assert.deepEqual(await state(),want); await command({type:'undo'}); }
                else assert.deepEqual(await js(`${controller}.then(ui=>{const s=ui.session.snapshot();return [s.canUndo,s.canRedo,s.dirty]})`),history);
            }
        }
    }
    await click('#big5-rectangle-paint-fg'); await click('#big5-rectangle-paint-bg');
    await click('#big5-rectangle-colorize'); await click('#big5-rectangle-colorize');
    assert.deepEqual(await js("['fg','bg'].map(c=>document.getElementById('big5-rectangle-paint-'+c).getAttribute('aria-pressed'))"),['true','true']);
    for(const control of ['paint-bg','colorize','glyph']) {
        await pointer('mouseDown',11); await pointer('mouseMove',15,3); await click('#big5-rectangle-'+control);
        if(control==='glyph') await click('[data-chooser-cancel]'); await pointer('mouseUp',15,3); assert.deepEqual(await state(),before,'Control cancels candidate and late release');
    }
    assert.equal(await js("document.getElementById('big5-rectangle-blink').disabled"),false);
    await click('#big5-rectangle-replace');assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'rectangle-replace');
    await click('#big5-rectangle-replace');assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'rectangle-character');
    assert.deepEqual(await state(),before);
    for(const family of ['draw','line','ellipse']) { await click('#big5-tool-'+family); assert.equal(await js(`document.getElementById('big5-rectangle-controls').hidden`),true); }
    assert.equal(await js("document.getElementById('big5-apply')===null"),true,'Apply is retired');
    assert.equal(await js("document.getElementById('big5-shape-mode-label')===null"),true);
    assert.equal(await js("document.getElementById('big5-ellipse-controls').hidden"),false);
    await click('#big5-tool-draw'); await click('#big5-draw-colorize');
    assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'draw-colorize');
    await click('#big5-draw-colorize');
    await click('#big5-tool-rectangle');
    for(const dark of [false,true]) for(const width of [1200,800,533]) {
        await js(`document.body.classList.toggle('dark',${dark})`); win.setContentSize(width+348,900); await frame();
        const layout=await js("(()=>{const p=document.getElementById('big5-panel'),b=document.getElementById('big5-rectangle-controls').getBoundingClientRect(),t=document.getElementById('toolbar').getBoundingClientRect();return {height:t.height,center:(b.left+b.right)/2,want:(t.left+t.right)/2,overflow:p.scrollWidth>p.clientWidth,glyph:!!document.querySelector('#big5-rectangle-glyph canvas')}})()");
        assert.ok(layout.height>=58&&layout.height<180);if(width===1200)assert.equal(layout.height,58);assert.ok(Math.abs(layout.center-layout.want)<=1);assert.equal(layout.overflow,false);assert.equal(layout.glyph,true);
        console.log(`PASS Rectangle layout ${width} dark=${dark}: ${JSON.stringify(layout)}`);
    }
    win.webContents.setZoomFactor(1.5);await frame();assert.equal(await js("document.getElementById('big5-panel').scrollWidth<=document.getElementById('big5-panel').clientWidth"),true);assert.deepEqual(await state(),before);
    console.log('PASS Rectangle chooser, both styles whole-owner click/drag, channels/history, cancellation, pending controls and isolation');
    win.destroy();clearTimeout(watchdog);app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
