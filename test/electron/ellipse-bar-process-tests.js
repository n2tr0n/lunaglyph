const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const {app} = require('electron');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
app.setPath('userData', fs.mkdtempSync('/tmp/opencode/ellipse-bar-user-'));
const watchdog = setTimeout(() => { console.error('Ellipse bar timeout; STOP and diagnose'); app.exit(1); },115000);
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
    await idle(); await click('#big5-tool-ellipse');
    // Catches inaccessible chooser, Rectangle geometry, lost channels and late-release edits.
    await click('#big5-ellipse-glyph'); const initial=await state();
    assert.equal(await js("document.getElementById('big5-tool-draw').disabled"),true);
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'A'}); win.webContents.sendInputEvent({type:'char',keyCode:'a'}); await idle();
    assert.deepEqual(await state(),initial); await click('[data-chooser-cancel]');
    await click('#big5-ellipse-glyph'); await click('#big5-personal-manage');
    assert.equal(await js("document.getElementById('big5-personal-manager').hidden"),false); await click('[data-personal-close]');
    await click('#big5-ellipse-glyph');
    await js(`require(${JSON.stringify(path.resolve('test/electron/chooser-controls.js'))}).commitCollection('all',document,'a2cc')`); await idle();
    assert.deepEqual(await js("['big5-shape-mode-label','big5-ellipse-fill-label'].map(id=>document.getElementById(id).hidden)"),[true,true]);
    assert.equal(await js("['big5-colors','big5-apply'].every(id=>document.getElementById(id)===null)"),true);
    assert.equal(await js("document.getElementById('big5-colorize-channels')===null"),true);
    assert.equal(await js("getComputedStyle(document.querySelector('.big5-bank-strip')).display"),'none');
    assert.deepEqual(await js("(()=>{const c=document.querySelector('#big5-ellipse-glyph canvas'),w=document.getElementById('big5-ellipse-glyph-preview').getBoundingClientRect();return [c.width,c.height,w.width,w.height]})()"),[20,20,22,22]);
    await command({type:'setTypingColors',fg:12,bg:1});
    await command({type:'place',x:3,y:1,bytes:[164,64],attrs:[{fg:9,bg:4},{fg:14,bg:2}]});
    const before=await state();
    for(const style of ['outline','filled']) {
        if(style==='filled') { await js("document.getElementById('big5-tool-ellipse').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))"); await idle(); }
        for(const drag of [false,true]) {
            await pointer('mouseDown',5,2); if(drag) await pointer('mouseMove',7,3);
            assert.deepEqual(await state(),before); await pointer('mouseUp',drag?7:5,drag?3:2);
            const want=structuredClone(before);
            // Two-cell brush, centre (5,2): radii one brush/two cells and one row.
            for(const i of drag?[85,163,...(style==='filled'?[165]:[]),167,245]:[165]) {
                want.cells[i]={blink: false, owner:i,bytes:[162,204],fg:12,bg:1};
                want.cells[i+1]={blink: false, owner:i,bytes:null,fg:12,bg:1};
            }
            assert.deepEqual(await state(),want,`${style} exact alias character ${drag?'drag':'click'}`);
            await command({type:'undo'});assert.deepEqual(await state(),before);
            await command({type:'redo'});assert.deepEqual(await state(),want);await command({type:'undo'});
        }
    }
    await js("document.getElementById('big5-tool-ellipse').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))"); await idle();
    await click('#big5-ellipse-colorize');
    for(const style of ['outline','filled']) {
        if(style==='filled') { await js("document.getElementById('big5-tool-ellipse').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))"); await idle(); }
        assert.equal(await js("document.getElementById('big5-tool-ellipse').dataset.style"),style);
        for(const [fg,bg] of [[true,false],[false,true],[true,true],[false,false]]) {
            for(const [channel,want] of [['fg',fg],['bg',bg]]) if(await js(`document.getElementById('big5-ellipse-paint-${channel}').getAttribute('aria-pressed')`)!==String(want)) await click(`#big5-ellipse-paint-${channel}`);
            for(const drag of [false,true]) {
                const history=await js(`${controller}.then(ui=>{const s=ui.session.snapshot();return [s.canUndo,s.canRedo,s.dirty]})`);
                await pointer('mouseDown',4,2); if(drag) await pointer('mouseMove',5,3);
                assert.deepEqual(await state(),before,'Held Ellipse is not committed'); await pointer('mouseUp',drag?5:4,drag?3:2);
                const want=structuredClone(before);
                // Centre (4,2), radii (1,1): top, left, right, bottom, optional centre.
                const cells=drag?[83,84,163,...(style==='filled'?[164]:[]),165,244]:[164];
                for(const i of cells) { if(fg)want.cells[i].fg=12;if(bg)want.cells[i].bg=1; }
                assert.deepEqual(await state(),want,`${style} ${drag?'drag':'click'} fg=${fg} bg=${bg}`);
                if(fg||bg) { await command({type:'undo'}); assert.deepEqual(await state(),before); await command({type:'redo'}); assert.deepEqual(await state(),want); await command({type:'undo'}); }
                else assert.deepEqual(await js(`${controller}.then(ui=>{const s=ui.session.snapshot();return [s.canUndo,s.canRedo,s.dirty]})`),history);
            }
        }
    }
    await click('#big5-ellipse-paint-fg'); await click('#big5-ellipse-paint-bg');
    await click('#big5-ellipse-colorize'); await click('#big5-ellipse-colorize');
    assert.deepEqual(await js("['fg','bg'].map(c=>document.getElementById('big5-ellipse-paint-'+c).getAttribute('aria-pressed'))"),['true','true']);
    for(const control of ['paint-bg','colorize','glyph']) {
        await pointer('mouseDown',11); await pointer('mouseMove',15,3); await click('#big5-ellipse-'+control);
        if(control==='glyph') await click('[data-chooser-cancel]'); await pointer('mouseUp',15,3); assert.deepEqual(await state(),before,'Control cancels candidate and late release');
    }
    assert.equal(await js("document.getElementById('big5-ellipse-blink').disabled"),false);
    await click('#big5-ellipse-replace');assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'ellipse-replace');
    await click('#big5-ellipse-replace');assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'ellipse-character');
    assert.deepEqual(await state(),before);
    for(const family of ['draw','line','rectangle']) { await click('#big5-tool-'+family); assert.equal(await js("document.getElementById('big5-ellipse-controls').hidden"),true); }
    await click('#big5-tool-draw'); await click('#big5-draw-colorize');
    assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),'draw-colorize');
    await click('#big5-draw-colorize');
    await click('#big5-tool-ellipse');
    for(const dark of [false,true]) for(const width of [1200,800,533]) {
        await js(`document.body.classList.toggle('dark',${dark})`); win.setContentSize(width+348,900); await frame();
        const layout=await js("(()=>{const p=document.getElementById('big5-panel'),b=document.getElementById('big5-ellipse-controls').getBoundingClientRect(),t=document.getElementById('toolbar').getBoundingClientRect();return {height:t.height,center:(b.left+b.right)/2,want:(t.left+t.right)/2,overflow:p.scrollWidth>p.clientWidth,glyph:!!document.querySelector('#big5-ellipse-glyph canvas')}})()");
        assert.equal(layout.height,width===533?90:58,'Toolbar follows whole-group wrapping rather than clipping the second row');assert.ok(Math.abs(layout.center-layout.want)<=1);assert.equal(layout.overflow,false);assert.equal(layout.glyph,true);
        console.log(`PASS Ellipse layout ${width} dark=${dark}: ${JSON.stringify(layout)}`);
    }
    win.webContents.setZoomFactor(1.5);await frame();assert.equal(await js("document.getElementById('big5-panel').scrollWidth<=document.getElementById('big5-panel').clientWidth"),true);assert.deepEqual(await state(),before);
    console.log('PASS Ellipse chooser, both styles whole-owner click/drag, channels/history, cancellation, pending controls and isolation');
    win.destroy();clearTimeout(watchdog);app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
