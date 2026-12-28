const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const {app} = require('electron'); require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname,'../..'));
fs.mkdirSync('/tmp/opencode/shape-blink',{recursive:true});
const dir = fs.mkdtempSync('/tmp/opencode/shape-blink/input-'); app.setPath('userData',path.join(dir,'user'));
const watchdog = setTimeout(()=>{console.error('Shape Blink timeout');app.exit(1);},115000);
app.whenReady().then(async()=>{
    const win = await require('../../app/moebius').new_document_window({backend:'big5',configPath:path.resolve(process.env.MOEB5_LOCAL_CONFIG)});
    const d = await require('./shape-blink-driver').createDriver(win), {js,idle,state,status,command,pointer,click,stroke,shape} = d;
    await idle(); win.show(); win.focus();
    for (const y of [1,3]) for (const x of [2,4]) await command({type:'place',x,y,bytes:[0xa4,0x40],attrs:[{fg:14,bg:4},{fg:9,bg:2}]});
    for (const family of ['line','rectangle','ellipse']) {
        await click(`#big5-tool-${family}`);
        const height = await js("document.getElementById('big5-panel').getBoundingClientRect().height");
        if (await js(`document.getElementById('big5-${family}-split').getAttribute('aria-pressed')`) !== 'true') await click(`#big5-${family}-split`);
        await click(`#big5-${family}-blink`);
        assert.equal(await js("document.getElementById('big5-panel').getBoundingClientRect().height"),height,'compact shape bar is preserved');
        assert.deepEqual(await js(`['blink','split','right-fg','paint-fg','paint-bg','half-block','replace'].map(id=>{const n=document.getElementById('big5-${family}-'+id);return [n.disabled,n.getAttribute('aria-pressed')];})`),[[false,'true'],[true,'true'],[true,null],[true,'true'],[true,'false'],[false,'false'],[false,'false']]);
        const before = await state(), marked = structuredClone(before); marked.cells[83].blink = true;
        await pointer('mousePressed',3); await idle(); assert.deepEqual(await state(),before,'held candidate is not committed');
        assert.equal(await js(`${d.controller}.then(ui=>ui.session.snapshot().line.render.hasBlink)`),true);
        await pointer('mouseReleased',3); await idle(); assert.deepEqual(await state(),marked,'only touched continuation changes');
        await command({type:'undo'}); assert.deepEqual(await state(),before); await command({type:'redo'}); assert.deepEqual(await state(),marked);
        // Wrong button release must not finish a held remove candidate.
        await pointer('mousePressed',3,1,'right'); await idle(); await pointer('mouseReleased',3,1,'left',2); await idle(); assert.deepEqual(await state(),marked);
        await pointer('mouseReleased',3,1,'right'); await idle(); assert.deepEqual(await state(),before);
        await command({type:'undo'}); assert.deepEqual(await state(),marked); await command({type:'redo'});
        assert.equal(await js("(()=>{const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2});document.getElementById('canvas_container').dispatchEvent(e);return e.defaultPrevented})()"),true);
        await require("./tool-controls").setEyedropperRevealInWindow(win, false);
        await click('#big5-tool-eyedropper'); await stroke([3,1]);
        assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),`${family}-blink`); assert.deepEqual(await state(),before);
        await click(`#big5-${family}-blink`); assert.equal(await js("document.getElementById('big5-panel').dataset.activeTool"),`${family}-character`);
        const rejected = await status(); await stroke([3,1],[5,1],'right'); assert.deepEqual(await status(),rejected,'right does not draw Character');
        await click(`#big5-${family}-colorize`); await stroke([3,1],[5,1],'right'); assert.deepEqual(await status(),rejected,'right does not draw Colorize');
        await click(`#big5-${family}-blink`);
        // Independent literal geometry oracles (not built by production target generators).
        for (const fill of (family==='line'?['outline']:['outline','filled'])) {
            await shape(family,fill); const base = await state(), want = structuredClone(base);
            const a = family==='ellipse'?[5,3]:[3,1], b = family==='line'?[5,1]:family==='rectangle'?[5,3]:[6,4];
            const points = family==='line'?[[3,1],[4,1],[5,1]]:family==='ellipse'?
                [[5,2],[4,3],[6,3],[5,4],...(fill==='filled'?[[5,3]]:[])]:
                [[3,1],[4,1],[5,1],[3,2],[5,2],[3,3],[4,3],[5,3],...(fill==='filled'?[[4,2]]:[])];
            for(const [x,y] of points) want.cells[y*80+x].blink=true;
            await stroke(a,b); assert.deepEqual(await state(),want,`${family}/${fill} physical geometry`);
            await command({type:'undo'}); assert.deepEqual(await state(),base); await command({type:'redo'}); assert.deepEqual(await state(),want);
            await stroke(a,b,'right'); assert.deepEqual(await state(),base); await command({type:'undo'}); assert.deepEqual(await state(),want); await command({type:'redo'});
        }
        // Explicit mousemove-only fallback, trusted admitted mouse pointer.
        await pointer('mousePressed',3); await idle();
        await js("(()=>{const n=document.getElementById('canvas_container'),r=n.getBoundingClientRect();n.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,buttons:1,clientX:r.x+55,clientY:r.y+30}));return true;})()"); await idle();
        const candidate = await js(`${d.controller}.then(ui=>ui.session.snapshot().line.render.hasBlink)`); assert.equal(candidate,true);
        await pointer('mouseReleased',5); await idle(); await command({type:'undo'});
        // Eyedropper selected a real two-cell brush; it must not widen Blink.
        assert.match(await js(`document.getElementById('big5-${family}-glyph').getAttribute('aria-label')`),/A440/);
        const wideBrush = await state(); await stroke([3,1]); const changed = structuredClone(wideBrush); changed.cells[83].blink=true; assert.deepEqual(await state(),changed);
        await command({type:'undo'});
    }
    if (fs.existsSync(path.join(__dirname,'shape-blink-race-checks.js'))) await require('./shape-blink-race-checks').run(d,dir);
    console.log(`PASS Shape Blink trusted apply/remove, all shape styles, physical halves/history, controls, admission and fallback ${process.env.MOEB5_LOCAL_CONFIG}`);
    win.destroy(); clearTimeout(watchdog); app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
