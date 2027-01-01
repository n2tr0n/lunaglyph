const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {app} = require('electron');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
app.setPath('userData', fs.mkdtempSync('/tmp/opencode/select-text-bar-'));
const configPath = path.resolve(process.env.MOEB5_SELECT_CONFIG || process.env.MOEB5_LOCAL_CONFIG || 'app/big5/data/default-config.json');
const check = process.env.MOEB5_SELECT_CHECK || 'all';
const watchdog = setTimeout(() => { console.error('Select/Text timeout; STOP, no retry'); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    let main;
    if (check === 'favorites-fill') {
        const Module = require('node:module'), load = Module._load;
        Module._load = function(request, parent, ...args) {
            const result = load.call(this, request, parent, ...args);
            if (request !== 'electron' || parent?.filename !== path.resolve('app/window.js')) return result;
            return {...result, BrowserWindow: class extends result.BrowserWindow {
                constructor(options) {
                    super({...options, webPreferences: {...options.webPreferences, preload: path.join(__dirname, 'freehand-fault-preload.js')}});
                }
            }};
        };
        try { main = require('../../app/moebius'); }
        finally { Module._load = load; }
    } else main = require('../../app/moebius');
    const win = await main.new_document_window({backend: 'big5', configPath});
    const controller = `require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready`;
    const js = source => win.webContents.executeJavaScript(source);
    const idle = () => js(`${controller}.then(ui=>ui.idle())`);
    const frame = () => js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
    const click = async selector => {
        assert.equal(await js(`(()=>{const node=document.querySelector(${JSON.stringify(selector)});if(!node||node.disabled||node.closest('[hidden]'))return false;node.click();return true})()`), true, `Reachable control ${selector}`);
        await idle(); await frame();
    };
    const change = async (selector, value) => {
        await js(`(()=>{const node=document.querySelector(${JSON.stringify(selector)});node.value=${JSON.stringify(value)};node.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
        await idle(); await frame();
    };
    const snapshot = () => js(`${controller}.then(ui=>{const s=ui.session.snapshot();return {state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle,typingColors:s.typingColors,dirty:s.dirty,canUndo:s.canUndo,canRedo:s.canRedo}})`);
    await idle(); await frame();
    if (check === 'favorites-fill') {
        await js(`${controller}.then(ui=>ui.command({type:'setTypingColors',fg:3,bg:0}))`);
        await js(`require(${JSON.stringify(path.resolve('test/electron/tool-controls.js'))}).selectTool('fill', {idle:()=>${controller}.then(ui=>ui.idle())})`);
        const faults = JSON.stringify(path.join(__dirname, 'freehand-faults.js'));
        await js(`globalThis.favoritesFillGate = require(${faults}).gateRender();true`);
        const point = await js(`(()=>{
            const rect = document.getElementById('canvas_container').getBoundingClientRect();
            return {x:Math.round(rect.left + 5),y:Math.round(rect.top + 10)};
        })()`);
        win.focus();
        win.webContents.sendInputEvent({type:'mouseDown', ...point, button:'left', clickCount:1});
        await js('favoritesFillGate.entered.then(()=>true)');
        win.webContents.sendInputEvent({type:'mouseUp', ...point, button:'left', clickCount:1});
        win.webContents.sendInputEvent({type:'keyDown', keyCode:'F', modifiers:['control']});
        win.webContents.sendInputEvent({type:'keyUp', keyCode:'F', modifiers:['control']});
        let waited;
        try {
            await frame();
            waited = await js("document.querySelector('[data-chooser]').hidden && document.getElementById('big5-personal-manager').hidden");
        } finally { await js('favoritesFillGate.release();true'); }
        await idle(); await frame();
        assert.equal(waited, true, 'Favorites waits for the accepted Fill');
        assert.equal((await snapshot()).state.cells[0].bg, 3, 'the accepted Fill still commits');
        assert.equal(await js("document.querySelector('[data-chooser]').hidden"), true);
        assert.equal(await js("document.getElementById('big5-personal-manager').hidden"), false);
        assert.equal(await js("getComputedStyle(document.querySelector('.big5-bank-strip')).display"), 'none', 'Fill keeps its compact toolbar');
        console.log('PASS: Favorites waits for Fill to commit before opening');
    }
    const before = await snapshot();
    if (['all', 'layout'].includes(check)) {
         const pagerPositions = () => js(`['[data-bank-previous]','[data-bank-next]','[data-browse-chooser]','[data-browse-favorites]']
             .map(selector=>document.querySelector(selector)?.getBoundingClientRect().left ?? null)`);
         await click('[data-bank-slot="0"] [data-slot-label]');
         await change('[data-bank-group]', 'all');
         await change('[data-script-filter]', 'all');
         await click('[data-grid-entry]:not([disabled])');
         await change('[data-bank-page-input]', '9');
         const positions = await pagerPositions();
         await change('[data-bank-page-input]', '10');
         assert.equal(await js("document.querySelector('[data-bank-page-input]').value"), '10');
         assert.ok(positions.every(Number.isFinite), 'the arrows, Chooser and Favorites are visible');
         assert.ok(positions[1] < positions[2] && positions[2] < positions[3], 'Chooser sits between the pager and Favorites');
         assert.deepEqual(await pagerPositions(), positions, 'bank digit count does not move the arrows or buttons');
         const arrowAlignment = await js(`['[data-bank-previous]','[data-bank-next]']
             .map(selector=>getComputedStyle(document.querySelector(selector)).backgroundPositionX)`);
         assert.deepEqual(arrowAlignment, ['100%', '0%'], 'arrow icons sit on the inner edges of their click areas');
         for (const width of [1200, 800, 533]) {
            win.setContentSize(width + 348, 900); await frame();
            const layout = await js(`(()=>{
                const panel=document.getElementById('big5-panel'), toolbar=document.getElementById('toolbar');
                const bank=document.querySelector('.big5-bank-strip'), slots=[...document.querySelectorAll('[data-bank-slot]')];
                const pages=document.querySelector('[data-bank-page-input]');
                const a=toolbar.getBoundingClientRect(), b=bank.getBoundingClientRect();
                const parts=[...slots,document.querySelector('.big5-bank-controls')].map(node=>node.getBoundingClientRect());
                return {height:a.height,width:a.width,compact:document.getElementById('big5-bank-host').dataset.compact,
                    slots:slots.length,slotBounds:parts.map(rect=>rect.toJSON()),bar:a.toJSON(),bank:b.toJSON(),
                    groupCenter:(Math.min(...parts.map(r=>r.left))+Math.max(...parts.map(r=>r.right)))/2,
                    selectorInToolbar:!!bank.querySelector('select'),numeralSize:getComputedStyle(pages).fontSize,
                    sampledAbsent:document.getElementById('big5-colors')===null,applyAbsent:document.getElementById('big5-apply')===null,
                    overflow:panel.scrollWidth>panel.clientWidth};
            })()`);
            assert.equal(layout.compact, 'true', 'Select/Text opts into compact bank presentation');
            assert.equal(layout.slots, 12);
            assert.ok(layout.height >= 58 && layout.height <= 180, `bounded compact toolbar at ${width}: ${layout.height}`);
            if (width === 1200) assert.equal(layout.height, 58);
            assert.equal(layout.numeralSize, '18px');
            assert.equal(layout.sampledAbsent, true); assert.equal(layout.applyAbsent, true);
            assert.equal(layout.selectorInToolbar, false);
            assert.ok(Math.abs(layout.groupCenter - (layout.bar.left + layout.bar.right) / 2) <= 1, `all F pairs and paging are centered together in the actual toolbar at ${width}: ${JSON.stringify(layout)}`);
            assert.equal(layout.overflow, false, 'narrow compact bar wraps without unreachable horizontal overflow');
            for (const rect of layout.slotBounds) {
                assert.ok(rect.left >= layout.bar.left && rect.right <= layout.bar.right && rect.top >= layout.bar.top && rect.bottom <= layout.bar.bottom, 'every complete F-key/glyph pair and paging group remains in toolbar bounds');
            }
            console.log(`PASS: Select/Text ${width}px toolbar ${layout.height}px high; F pairs+paging center ${layout.groupCenter}, toolbar center ${(layout.bar.left + layout.bar.right) / 2}`);
            if (process.env.MOEB5_SELECT_ARTIFACTS) {
                const directory=path.resolve(process.env.MOEB5_SELECT_ARTIFACTS);fs.mkdirSync(directory,{recursive:true});
                const rect=await js("(()=>{const r=document.getElementById('toolbar').getBoundingClientRect();return {x:Math.floor(r.x),y:Math.floor(r.y),width:Math.ceil(r.width),height:Math.ceil(r.height)}})()");
                fs.writeFileSync(path.join(directory, `select-${width}.png`), (await win.webContents.capturePage(rect)).toPNG());
            }
        }
        for (const dark of [false, true]) {
            await js(`document.body.classList.toggle('dark',${dark});true`);
            await frame();
            assert.equal(await js("document.querySelector('[data-slot-label]').getBoundingClientRect().height > 0"), true);
            if (!dark) {
                const contrasts=await js(`(()=>{
                    const channels=s=>s.match(/[\\d.]+/g).map(Number);
                    const background=channels(getComputedStyle(document.getElementById('toolbar')).backgroundColor);
                    const luminance=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
                    return ['[data-slot-label]','[data-bank-page-input]','[data-bank-page-total]'].map(selector=>{
                        const fg=channels(getComputedStyle(document.querySelector(selector)).color),alpha=fg[3]??1;
                        const actual=fg.slice(0,3).map((v,i)=>v*alpha+background[i]*(1-alpha));
                        const a=luminance(actual),b=luminance(background);
                        return {selector,contrast:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
                    });
                })()`);
                for (const item of contrasts) assert.ok(item.contrast>=3, `compact light-theme ${item.selector} stays readable: ${item.contrast}`);
            }
            if (process.env.MOEB5_SELECT_ARTIFACTS) {
                const rect=await js("(()=>{const r=document.getElementById('toolbar').getBoundingClientRect();return {x:Math.floor(r.x),y:Math.floor(r.y),width:Math.ceil(r.width),height:Math.ceil(r.height)}})()");
                fs.writeFileSync(path.join(path.resolve(process.env.MOEB5_SELECT_ARTIFACTS), `select-${dark?'dark':'light'}.png`), (await win.webContents.capturePage(rect)).toPNG());
            }
        }
        win.webContents.setZoomFactor(1.5); await frame();
         const zoomLayout = await js(`Object.fromEntries(
             ['#big5-panel','.big5-bank-strip','.big5-bank-slots','.big5-bank-controls'].map(selector=>{
                 const {clientWidth, scrollWidth} = document.querySelector(selector);
                 return [selector, {clientWidth, scrollWidth}];
             }))`);
         assert.ok(zoomLayout['#big5-panel'].scrollWidth <= zoomLayout['#big5-panel'].clientWidth,
             `150% zoom remains reachable: ${JSON.stringify(zoomLayout)}`);
        win.webContents.setZoomFactor(1); win.setContentSize(1280, 900); await frame();
        for (const tool of ['freehand', 'draw-colorize', 'line', 'rectangle', 'ellipse', 'fill', 'eyedropper', 'select']) {
            await js(`require(${JSON.stringify(path.resolve('test/electron/tool-controls.js'))}).selectTool(${JSON.stringify(tool)}, {idle:()=>${controller}.then(ui=>ui.idle())})`);
            await frame();
            const result = await js(`({compact:document.getElementById('big5-bank-host').dataset.compact,height:document.getElementById('toolbar').getBoundingClientRect().height,font:getComputedStyle(document.querySelector('[data-bank-page-input]')).fontSize})`);
            assert.equal(result.compact, String(tool === 'select'));
            if (tool !== 'select') {
                assert.equal(result.font, '20px', `other tool bank typography unchanged: ${tool}`);
                assert.equal(result.height, ['fill','eyedropper','freehand','draw-colorize','line','rectangle','ellipse'].includes(tool) ? 58 : 264, `tool-specific height: ${tool}`);
            }
        }
        console.log('PASS: compact Select/Text native layout, both themes, narrow widths and 150% zoom');
    }
    if (['all', 'chooser'].includes(check)) {
         const favorites = '[data-browse-favorites]';
         const favoritesState = () => js("({manager:!document.getElementById('big5-personal-manager').hidden,picker:!document.querySelector('[data-chooser]').hidden,tool:document.getElementById('big5-panel').dataset.activeTool})");
         await click(favorites);
         assert.deepEqual(await favoritesState(), {manager:true, picker:false, tool:'select'});
         await click('[data-personal-close]');
         assert.equal(await js("document.querySelector('[data-bank-group]').value"), 'all');
         await js(`require(${JSON.stringify(path.resolve('test/electron/tool-controls.js'))}).selectTool('freehand', {idle:()=>${controller}.then(ui=>ui.idle())})`);
         await js("document.querySelector('#big5-draw-glyph').focus();true");
         assert.equal(await js("document.activeElement.id"), 'big5-draw-glyph');
         win.focus();
         win.webContents.sendInputEvent({type:'keyDown', keyCode:'F', modifiers:['control']});
         win.webContents.sendInputEvent({type:'keyUp', keyCode:'F', modifiers:['control']});
         for (let attempt = 0; attempt < 30 && !(await favoritesState()).manager; attempt++) await frame();
         assert.deepEqual(await favoritesState(), {manager:true, picker:false, tool:'freehand'});
         await click('[data-personal-close]');
         await js(`require(${JSON.stringify(path.resolve('test/electron/tool-controls.js'))}).selectTool('select', {idle:()=>${controller}.then(ui=>ui.idle())})`);
         const chooserButton = '[data-browse-chooser]';
         const pickedKey = () => js("document.querySelector('[data-grid-entry].chosen')?.dataset.key ?? null");
         const toolbarKey = () => js("document.querySelector('[data-glyph].chosen')?.dataset.key ?? null");
         await change('[data-bank-page-input]', '10');
         const availableKeys = await js("[...document.querySelectorAll('[data-glyph]:not([disabled])')].map(glyph=>glyph.dataset.key)");
         assert.ok(availableKeys.length >= 2);
         assert.equal(await toolbarKey(), null, 'the new bank row has no selected glyph');
         await click(chooserButton);
         assert.equal(await pickedKey(), availableKeys[0], 'Chooser highlights the first available glyph on the current bank row');
         await click('[data-chooser-cancel]');
         assert.equal(await toolbarKey(), null, 'cancel does not select the fallback glyph in the toolbar');
         assert.equal(await js("document.querySelector('[data-bank-page-input]').value"), '10');
         await click(chooserButton);
         await click(`[data-grid-entry][data-key="${availableKeys[1]}"]`);
         await click(chooserButton);
         assert.equal(await pickedKey(), availableKeys[1], 'Chooser highlights the current selection instead of the first glyph');
         await click('[data-chooser-cancel]');
         assert.equal(await toolbarKey(), availableKeys[1]);
         await change('[data-bank-page-input]', '1');
        await click('[data-bank-slot="0"] [data-slot-label]');
        assert.equal(await js("document.querySelector('[data-bank-group]').disabled"), false, 'collection selector is usable inside chooser');
        assert.equal(await js("document.getElementById('big5-personal-manage').closest('[data-chooser]') !== null"), true, 'management entry belongs inside chooser');
        await click('#big5-personal-manage');
        assert.equal(await js("document.querySelector('[data-chooser]').hidden"), true, 'browse chooser closes before manager starts');
        assert.equal(await js("document.getElementById('big5-personal-manager').hidden"), false);
        assert.equal((await js(`${controller}.then(ui=>ui.command({type:'commitText',text:'x'}))`)).ok, false, 'manager continues to block artwork edits');
        await click('[data-personal-create]'); // Blank-name validation must not destroy modal state.
        await js("document.querySelector('[data-personal-name]').value='Select bar test';true");
        await click('[data-personal-create]');
        await click('[data-personal-choose]');
        assert.equal(await js("document.querySelector('[data-chooser]').hidden"), false, 'assignment chooser remains available from manager');
        assert.equal(await js("document.getElementById('big5-personal-manage').hidden"), true, 'assignment chooser cannot recurse into Favorites manager');
        await js("document.getElementById('big5-personal-manage').click();true"); await idle();
        assert.equal(await js("document.querySelector('[data-chooser]').hidden"), false, 'hidden management action cannot disrupt assignment');
        await js("globalThis.selectBarEscape=new Promise(resolve=>document.addEventListener('keydown',e=>{if(e.key==='Escape')resolve(e.isTrusted)},{once:true,capture:true}));void 0");
        win.focus();win.webContents.sendInputEvent({type: 'keyDown', keyCode: 'Escape'});
        assert.equal(await js('selectBarEscape'), true);
        win.webContents.sendInputEvent({type: 'keyUp', keyCode: 'Escape'});await idle();await frame();
        assert.equal(await js("document.querySelector('[data-chooser]').hidden"), true);
        assert.equal(await js("document.getElementById('big5-personal-manager').hidden"), false, 'Escape closes assignment, not its manager');
        await click('[data-personal-close]');
        await click('[data-bank-slot="0"] [data-slot-label]');
        await change('[data-bank-group]', 'all');
        await js(`require(${JSON.stringify(path.resolve('test/electron/chooser-controls.js'))}).toggleFavourite('20');true`); await idle();
        await change('[data-bank-group]', 'personal:favourites');
        await click('[data-grid-entry][data-key="20"]');
        await click('[data-bank-slot="0"] [data-slot-label]');
        await js(`require(${JSON.stringify(path.resolve('test/electron/chooser-controls.js'))}).toggleFavourite('20');true`); await idle();
         await click('[data-chooser-cancel]');
         assert.equal(await js("document.querySelectorAll('[data-empty-slot]').length"), 12);
         await click(chooserButton);
         assert.equal(await js("document.querySelector('[data-bank-group]').value"), 'personal:favourites', 'Chooser stays on an empty Favorites bank');
         assert.equal(await pickedKey(), null);
         await click('[data-chooser-cancel]');
        await click('[data-bank-slot="0"] [data-slot-label]');
        assert.equal(await js("document.querySelector('[data-chooser]').hidden"), false, 'empty labels preserve chooser access');
        await click('[data-chooser-cancel]');
        assert.equal(await js("document.querySelector('[data-bank-slot=\"0\"] [data-slot-label]').disabled"), false, 'empty F label re-enables on chooser close');
        assert.equal(await js("document.querySelector('[data-bank-group]').value"), 'personal:favourites', 'cancel restores empty source');
        console.log('PASS: visible chooser/manager handoff and empty-bank recovery');
    }
    assert.deepEqual(await snapshot(), before, 'toolbar, chooser and manager interactions preserve complete artwork/history');
    if (['all', 'typing'].includes(check)) {
        const field = '[data-bank-page-input]';
        const page = () => js(`Number(document.querySelector('${field}').value)`);
        async function press(keyCode, text) {
            win.webContents.sendInputEvent({type: 'keyDown', keyCode});
            if (text) win.webContents.sendInputEvent({type: 'char', keyCode: text});
            win.webContents.sendInputEvent({type: 'keyUp', keyCode});
            await frame(); await idle();
        }
        async function holdEnter() {
            win.webContents.sendInputEvent({type: 'keyDown', keyCode: 'Enter'});
            win.webContents.sendInputEvent({type: 'keyDown', keyCode: 'Enter', modifiers: ['isAutoRepeat']});
            win.webContents.sendInputEvent({type: 'keyUp', keyCode: 'Enter'});
            await frame(); await idle();
        }
        async function pointerClick(selector) {
            const point = await js(`(() => {
                const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
                return {x: Math.floor(r.left + r.width / 2), y: Math.floor(r.top + r.height / 2)};
            })()`);
            for (const type of ['mouseDown', 'mouseUp']) {
                win.webContents.sendInputEvent({type, ...point, button: 'left', clickCount: 1});
            }
            await frame(); await idle();
        }
        win.focus();
        win.webContents.focus();
        await js(`require(${JSON.stringify(path.resolve('test/electron/chooser-controls.js'))}).chooseCollection('ascii')`);
        await change(field, '1');
        await pointerClick('[data-bank-next]');
        assert.equal(await page(), 2);
        await press('A', 'a');
        await press('1', '1');
        assert.deepEqual((await snapshot()).state.cells.slice(0, 2).map(cell => cell.bytes), [[97], [49]],
            'Typing goes directly to the artwork after clicking Next bank');

        await pointerClick('[data-bank-previous]');
        assert.equal(await page(), 1);
        await press('B', 'b');
        await press('2', '2');
        assert.deepEqual((await snapshot()).state.cells.slice(2, 4).map(cell => cell.bytes), [[98], [50]],
            'Typing goes directly to the artwork after clicking Previous bank');

        await pointerClick(field);
        await js(`document.querySelector('${field}').select()`);
        await press('3', '3');
        assert.equal(await page(), 3, 'Digits still edit the focused bank-number field');
        assert.equal((await snapshot()).cursor.x, 4);
        await holdEnter();
        assert.match(await js("document.querySelector('[data-bank-page-label]').textContent"), /^Bank 3 \//);
        await press('D', 'd');
        await press('4', '4');
        assert.deepEqual((await snapshot()).state.cells.slice(4, 6).map(cell => cell.bytes), [[100], [52]],
            'Enter confirms the bank and returns typing to the artwork without inserting a newline');

        await js("document.querySelector('[data-bank-previous]').focus()");
        await holdEnter();
        assert.equal(await page(), 2, 'Holding Enter on a bank arrow changes page once');
        await press('E', 'e');
        assert.deepEqual((await snapshot()).state.cells[6].bytes, [101],
            'Keyboard activation of a bank arrow returns typing to the artwork without inserting a newline');
        console.log('PASS: typing after paging character banks');
    }
    clearTimeout(watchdog); win.destroy(); app.quit();
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
