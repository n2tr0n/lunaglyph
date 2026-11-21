const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {app} = require('electron');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
app.setPath('userData', fs.mkdtempSync('/tmp/opencode/upper-bars-closeout-ui-'));
const configPath = path.resolve(process.env.MOEB5_CLOSEOUT_CONFIG || process.env.MOEB5_LOCAL_CONFIG || 'app/big5/data/default-config.json');
const watchdog = setTimeout(() => { console.error('Upper-bars closeout timeout; STOP, no retry'); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const win = await require('../../app/moebius').new_document_window({backend: 'big5', configPath});
    const controller = `require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready`;
    const js = source => win.webContents.executeJavaScript(source);
    const idle = () => js(`${controller}.then(ui=>ui.idle())`);
    const frame = () => js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
    const command = async cmd => { const result = await js(`${controller}.then(ui=>ui.command(${JSON.stringify(cmd)})).then(({ok,error})=>({ok,error}))`); assert.equal(result.ok, true, JSON.stringify(result)); await idle(); await frame(); };
    const snapshot = () => js(`${controller}.then(ui=>{const s=ui.session.snapshot();return {state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle,typingColors:s.typingColors,dirty:s.dirty,canUndo:s.canUndo,canRedo:s.canRedo,selectionMode:s.selectionMode,preview:s.preview?{kind:s.preview.kind,position:s.preview.position,valid:s.preview.valid}:null}})`);
    const selectTool = async tool => {
        await js(`require(${JSON.stringify(path.resolve('test/electron/tool-controls.js'))}).selectTool(${JSON.stringify(tool)})`);
        await idle(); await frame();
    };
    const geometry = () => js(`(()=>{
        const rect=node=>{const r=node.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
        const panel=document.getElementById('big5-panel');
        return {tool:panel.dataset.activeTool,bar:rect(document.getElementById('toolbar')),art:rect(document.getElementById('canvas_container')),
            groups:[...panel.children].filter(node=>node.getBoundingClientRect().height>0&&getComputedStyle(node).display!=='none').map(node=>({id:node.id,rect:rect(node)})),
            placementButtons:[...panel.querySelectorAll('button')].filter(node=>/Place \\(Enter\\)|Cancel \\(Escape\\)/.test(node.textContent)).length};
    })()`);
    await idle(); await frame();
    // Catches accidental replacement/augmentation of the previous bar during previews,
    // including artwork shifts caused by obsolete placement controls.
    for (const dark of [false, true]) {
        await js(`document.body.classList.toggle('dark',${dark});true`);
        for (const [width, zoom] of [[1548,1], [1148,1], [881,1], [881,1.5]]) {
            win.webContents.setZoomFactor(zoom); win.setContentSize(width, 900); await frame();
            for (const tool of ['select','freehand','line-character','rectangle-character','ellipse-character','fill','eyedropper','draw-colorize']) {
                await selectTool(tool);
                const bar = await geometry();
                assert.equal(bar.tool, tool, 'requested tool became active before measuring its retained bar');
                await command({type:'selectRectangle',anchor:{x:0,y:0},focus:{x:1,y:0}});
                const before = await snapshot();
                for (const kind of ['Copy','Move']) {
                    await command({type:`begin${kind}Block`});
                    const current = await geometry(), label = JSON.stringify({dark,width,zoom,tool,kind,current});
                    assert.equal(current.placementButtons, 0, 'preview has no toolbar placement buttons: '+label);
                    assert.deepEqual(current, bar, 'preview retains previous toolbar and artwork geometry: '+label);
                    assert.equal(await js("document.getElementById('big5-floating-preview').getBoundingClientRect().width > 0"), true, 'artwork preview stays visible');
                    assert.deepEqual((await snapshot()).state, before.state, 'preview does not commit artwork');
                    await command({type:'cancelPreview'});
                    assert.deepEqual(await snapshot(), before, 'cancel restores complete editable session');
                    assert.deepEqual(await geometry(), bar, 'cancel leaves toolbar unchanged');
                }
                await command({type:'deselect'});
            }
        }
        console.log(`PASS: ${dark?'dark':'light'} retained eight toolbars for Copy/Move at three widths and high zoom`);
    }
    win.webContents.setZoomFactor(1); win.setContentSize(1280,900); await frame();
    await selectTool('select');
    await command({type:'place',x:0,y:0,bytes:[164,64],attrs:[{fg:9,bg:4},{fg:14,bg:2}]});
    await command({type:'selectRectangle',anchor:{x:0,y:0},focus:{x:1,y:0}});
    const before = await snapshot();
    win.focus(); win.webContents.debugger.attach('1.3');
    const key = async (key, code, windowsVirtualKeyCode) => {
        await js(`${controller}.then(ui=>ui.focusArtwork())`);
        for (const type of ['keyDown','keyUp']) await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode});
        await idle(); await frame();
    };
    for (const kind of ['Copy','Move']) {
        const beforeCancel = await snapshot();
        await command({type:`begin${kind}Block`});
        await key('ArrowDown','ArrowDown',40);
        await key('Escape','Escape',27);
        const canceled = await snapshot();
        for (const field of Object.keys(beforeCancel)) assert.deepEqual(canceled[field],beforeCancel[field],`trusted Escape preserves ${field}: ${JSON.stringify({actual:canceled[field],expected:beforeCancel[field]})}`);
        for (const placement of ['keyboard','pointer']) {
            await command({type:`begin${kind}Block`});
            if (placement === 'keyboard') {
                await key('ArrowDown','ArrowDown',40); await key('Enter','Enter',13);
            } else {
                const point = await js("(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return {x:r.left+5,y:r.top+25}})()");
                for (const type of ['mouseMoved','mousePressed','mouseReleased']) await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type,...point,button:type==='mouseMoved'?'none':'left',buttons:type==='mousePressed'?1:0,clickCount:type==='mouseMoved'?0:1,pointerType:'mouse'});
                await idle(); await frame();
            }
            const placed = await snapshot();
            assert.equal(placed.preview,null,`${placement} places ${kind}`);
            const expected = structuredClone(before.state), columns = expected.columns;
            if (kind === 'Move') for (const owner of [0,1]) expected.cells[owner] = {blink: false, owner,bytes:[32],fg:7,bg:0};
            expected.cells[columns] = {blink: false, owner:columns,bytes:[164,64],fg:9,bg:4};
            expected.cells[columns+1] = {blink: false, owner:columns,bytes:null,fg:14,bg:2};
            assert.deepEqual(placed.state,expected,`${placement} ${kind} preserves exact split bytes/attributes`);
            await command({type:'undo'}); assert.deepEqual((await snapshot()).state,before.state,'Undo restores exact source/destination');
            await command({type:'redo'}); assert.deepEqual((await snapshot()).state,expected,'Redo restores exact placement');
            await command({type:'undo'});
        }
    }
    console.log('PASS: trusted keyboard/pointer Copy+Move placement, Escape, exact split attributes and Undo/Redo without toolbar buttons');
    clearTimeout(watchdog); win.destroy(); app.quit();
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
