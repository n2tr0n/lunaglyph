const assert = require("node:assert/strict");
const {app, BrowserWindow, ipcMain, dialog} = require("electron");
const path = require("node:path"), fs = require("node:fs");

async function run({configPath}) {
    app.setAppPath(path.resolve(__dirname, "../.."));
    const watchdog = setTimeout(() => { console.error("Personal production timeout; STOP, no retry"); app.exit(1); }, 115000);
    try {
        await app.whenReady();
        // Inject failed service replies at the real renderer/main IPC boundary,
        // leaving production persistence and UI code intact.
        const navigationFaults = {read: false, write: false}, registerHandle = ipcMain.handle;
        ipcMain.handle = function(channel, listener) {
            const kind = {big5_bank_navigation_read: 'read', big5_bank_navigation_write: 'write'}[channel];
            return registerHandle.call(this, channel, kind ? async (event, ...args) => {
                if (navigationFaults[kind]) {
                    navigationFaults[kind] = false;
                    assert.equal(event.senderFrame, event.sender.mainFrame);
                    return {ok: false, error: {code: 'NAVIGATION_TEST_FAILURE', message: `navigation ${kind} service failure`}};
                }
                return listener(event, ...args);
            } : listener);
        };
        let main;
        try { main = require("../../app/moebius"); } finally { ipcMain.handle = registerHandle; }
        const ownedWindows = new Set();
        async function sendInput(sender, input) {
            const type = {keyDown: "keydown", keyUp: "keyup"}[input.type];
            if (type) await sender.executeJavaScript(`globalThis.personalNativeReceipt = new Promise(resolve => window.addEventListener(${JSON.stringify(type)}, event => resolve(event.isTrusted), {once: true, capture: true})); void 0`);
            sender.sendInputEvent(input);
            if (type) assert.equal(await sender.executeJavaScript("personalNativeReceipt"), true, "Trusted key delivery precedes production idle");
            else await sender.executeJavaScript("void 0");
        }
        ipcMain.handle('personal_bank_input', async (event, input) => {
            assert.ok(ownedWindows.has(BrowserWindow.fromWebContents(event.sender))); assert.equal(event.senderFrame, event.sender.mainFrame);
            await sendInput(event.sender, input);
        });
        const controller = `require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready`;
        const chooserControls = path.resolve(__dirname, "chooser-controls.js");
        const create = async (selectedConfig = configPath) => {
            const win = await main.new_document_window({backend: "big5", configPath: selectedConfig});
            ownedWindows.add(win);
            win.webContents.on('console-message', (event, level, message) => { if (message.startsWith('PASS:')) console.log(message); else if (level >= 2) console.error(message); });
            await win.webContents.executeJavaScript(`${controller}.then(ui=>ui.idle())`); return win;
        };
        const win = await create(), js = source => win.webContents.executeJavaScript(source);
        const idle = () => js(`${controller}.then(ui=>ui.idle())`);
        const click = async selector => {
            const state = await js(`(()=>{const node=document.querySelector(${JSON.stringify(selector)});return node?{disabled:node.disabled}:null})()`);
            assert.ok(state, `Missing production control ${selector}`); assert.equal(state.disabled, false);
            return js(`document.querySelector(${JSON.stringify(selector)}).click();true`);
        };
        const trustedClick = async selector => {
            const point = await js(`(()=>{const node=document.querySelector(${JSON.stringify(selector)});if(!node||node.disabled||node.closest('[hidden]'))throw Error('Missing, hidden or disabled trusted target: '+${JSON.stringify(selector)});const r=node.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
            await js(`globalThis.personalTrustedClickReceipt=new Promise(resolve=>document.addEventListener('click',event=>resolve({trusted:event.isTrusted,target:event.target.closest(${JSON.stringify(selector)})===document.querySelector(${JSON.stringify(selector)})}),{once:true,capture:true}));true`);
            for (const type of ["mouseDown", "mouseUp"])
                await sendInput(win.webContents, {type, x: point.x, y: point.y, button: "left", clickCount: 1});
            assert.deepEqual(await js("personalTrustedClickReceipt"), {trusted: true, target: true},
                `Trusted click activates ${selector}`);
        };
        const change = (selector, value) => selector === '[data-bank-group]' ? js(`require(${JSON.stringify(chooserControls)}).chooseCollection(${JSON.stringify(value)})`) : js(`(()=>{const node=document.querySelector(${JSON.stringify(selector)});node.value=${JSON.stringify(value)};node.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
        const context = () => js(`${controller}.then(ui=>{const s=ui.session.snapshot();return {state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle,dirty:s.dirty,canUndo:s.canUndo,canRedo:s.canRedo,typingColors:s.typingColors}})`);
        {
            const geometrySource = "(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return {toolbar:document.getElementById('toolbar').getBoundingClientRect().height,artwork:[r.x,r.y,r.width,r.height]}})()";
            await js("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
            const baseline = await js(geometrySource);
            navigationFaults.read = true;
            const failedRead = await create();
            const readJS = source => failedRead.webContents.executeJavaScript(source);
            await readJS("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
            assert.match(await readJS("document.getElementById('big5-notification-list').textContent"), /navigation read service failure/, 'Navigation restore failure is reported in the bottom area');
            assert.equal(await readJS("document.getElementById('big5-notifications').hidden"), false);
            assert.equal(await readJS("document.querySelector('[data-view-feedback]').textContent.includes('navigation read service failure')"), false, 'No duplicate restore error appears in toolbar feedback');
            assert.deepEqual(await readJS(geometrySource), baseline, 'Navigation read failure preserves toolbar and artwork geometry');
            await readJS("document.getElementById('big5-dismiss-notifications').click();true");
            assert.equal(await readJS("document.getElementById('big5-notifications').hidden"), true);
            failedRead.destroy();
            for (let attempt = 0; attempt < 2; attempt++) {
                navigationFaults.write = true;
                await change('[data-bank-group]', attempt ? 'drawing' : 'ascii'); await idle();
                await js("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
                assert.equal(await js("[...document.getElementById('big5-notification-list').children].filter(n=>n.textContent.includes('navigation write service failure')).length"), attempt + 1, 'Genuine repeated navigation write failures each reach the bottom queue');
                assert.equal(await js("document.querySelector('[data-view-feedback]').textContent.includes('navigation write service failure')"), false, 'No duplicate write error appears in toolbar feedback');
                assert.deepEqual(await js(geometrySource), baseline, 'Navigation write failure preserves toolbar and artwork geometry');
            }
            await js(`${controller}.then(ui=>ui.notify({message:'unrelated retained error'}))`);
            await change('[data-bank-group]', 'drawing'); await idle();
            assert.match(await js("document.getElementById('big5-notification-list').textContent"), /navigation write service failure/);
            assert.match(await js("document.getElementById('big5-notification-list').textContent"), /unrelated retained error/, 'Successful navigation does not clear other errors');
            await click('#big5-dismiss-notifications');
            console.log('PASS: navigation read/write service failures use bottom queue without toolbar duplication/geometry changes; repeats and unrelated errors retained');
        }
        const assertNoBrushFavourite = async () => {
            assert.equal(await js("document.getElementById('big5-personal-favourite') === null"), true, 'No brush-favourite button exists in any tool mode');
            assert.equal(await js("[...document.querySelectorAll('button')].some(n=>/^(Add brush to|Remove brush from) favourites$/.test(n.textContent))"), false, 'No brush-favourite button label remains');
        };
        for (const tool of ['select', 'stamp', 'freehand', 'draw-colorize', 'fill', 'eyedropper', 'line', 'rectangle', 'ellipse']) {
            await js(`require(${JSON.stringify(path.resolve(__dirname, 'tool-controls.js'))}).selectTool(${JSON.stringify(tool)}, {idle:()=>${controller}.then(ui=>ui.idle())})`);
            await assertNoBrushFavourite();
        }
        await js(`require(${JSON.stringify(path.resolve(__dirname, 'tool-controls.js'))}).selectTool('select', {idle:()=>${controller}.then(ui=>ui.idle())})`);
        const before = await context();
        await js(`require(${JSON.stringify(chooserControls)}).openManager()`);
        await idle();
        assert.equal(await js("document.querySelector('[data-personal-name]').closest('[role=dialog]').hidden"), false);
        await js("document.querySelector('[data-personal-name]').value='<img> Lines';void 0");
        await click("[data-personal-create]"); await idle();
        const bankId = await js("document.querySelector('[data-personal-select-bank]').dataset.personalSelectBank");
        assert.match(bankId, /^[a-f0-9]{32}$/);
        assert.equal(await js("document.querySelector('[data-personal-select-bank]').textContent"), "<img> Lines");
        assert.equal(await js("document.querySelector('[data-personal-banks] img') === null"), true);
        await js("document.querySelector('[data-personal-name]').value='Delete regression';void 0");
        await click("[data-personal-create]"); await idle();
        const deleteBankId = await js("[...document.querySelectorAll('[data-personal-select-bank]')].find(n=>n.textContent==='Delete regression').dataset.personalSelectBank");
        assert.match(deleteBankId, /^[a-f0-9]{32}$/);
        await trustedClick("[data-personal-show-favourites]");
        for (const transfer of ["copy", "cut"]) {
            await trustedClick(`[data-personal-transfer-${transfer}]`);
            await trustedClick("[data-personal-transfer-cancel]");
            await idle();
        }
        await trustedClick(`[data-personal-select-bank="${deleteBankId}"]`);
        await trustedClick("[data-personal-delete]");
        const managerGeometry = await js("(()=>{const r=document.querySelector('[data-personal-manager]').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()");
        assert.ok(managerGeometry.height >= 440 && managerGeometry.height <= 460,
            `Production wide manager is compact: ${JSON.stringify(managerGeometry)}`);
        await trustedClick("[data-personal-cancel-delete]");
        assert.equal(await js(`[...document.querySelectorAll('[data-personal-select-bank]')].some(n=>n.textContent==='Delete regression')`), true,
            "trusted Cancel retains the named favorite");
        await trustedClick("[data-personal-delete]");
        await trustedClick("[data-personal-confirm-delete]");
        await idle();
        assert.equal(await js(`[...document.querySelectorAll('[data-personal-select-bank]')].some(n=>n.textContent==='Delete regression')`), false,
            "trusted Delete removes the named favorite after canceled Copy and Cut");
        win.webContents.debugger.attach("1.3");
        await win.webContents.debugger.sendCommand("Emulation.setDeviceMetricsOverride",
            {width: 440, height: 280, deviceScaleFactor: 1, mobile: false});
        await js("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
        const constrainedManager = await js("(()=>{const n=document.querySelector('[data-personal-manager]'),r=n.getBoundingClientRect(),c=document.querySelector('[data-personal-close]');c.scrollIntoView({block:'center'});const q=c.getBoundingClientRect();return {viewport:[innerWidth,innerHeight],dialog:[r.x,r.y,r.width,r.height],overflowY:getComputedStyle(n).overflowY,close:[q.x,q.y,q.width,q.height],scrollable:n.scrollHeight>n.clientHeight}})()");
        assert.ok(constrainedManager.dialog[0] >= 0 && constrainedManager.dialog[1] >= 0 &&
            constrainedManager.dialog[0] + constrainedManager.dialog[2] <= constrainedManager.viewport[0] &&
            constrainedManager.dialog[1] + constrainedManager.dialog[3] <= constrainedManager.viewport[1],
        `Short/narrow manager stays in viewport: ${JSON.stringify(constrainedManager)}`);
        assert.equal(constrainedManager.overflowY, "auto");
        assert.ok(constrainedManager.scrollable, `short/narrow dialog exposes overflow by scrolling: ${JSON.stringify(constrainedManager)}`);
        assert.ok(constrainedManager.close[1] >= 0 && constrainedManager.close[1] + constrainedManager.close[3] <= constrainedManager.viewport[1],
            `Footer remains reachable by scrolling: ${JSON.stringify(constrainedManager)}`);
        for (const source of [`[data-personal-select-bank="${bankId}"]`, "[data-personal-show-favourites]"]) {
            await click(source);
            const [left, right, viewport] = await js(`(() => {
                const button = document.querySelector("[data-personal-activate]").getBoundingClientRect();
                return [button.left, button.right, innerWidth];
            })()`);
            assert.ok(left >= 0 && right > left && right <= viewport, "Select as Active Bank fits in the narrow viewport");
        }
        await click(`[data-personal-select-bank="${bankId}"]`);
        await win.webContents.debugger.sendCommand("Emulation.clearDeviceMetricsOverride");
        win.webContents.debugger.detach();
        await click("[data-personal-choose]");
        await click('[data-grid-entry][data-key="41"]'); await idle();
        await js("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
        assert.equal(await js("document.querySelector('[data-personal-slot-select=\"0\"]').getAttribute('aria-label')"), "F1 41");
        assert.deepEqual(await js("(()=>{const canvas=document.querySelector('[data-personal-slot-value=\"0\"] canvas');return canvas&&[canvas.width,canvas.height,canvas.getBoundingClientRect().width,canvas.getBoundingClientRect().height]})()"), [10,20,10,20], "Assigned ASCII displays its native glyph instead of redundant byte prose");
        const assignedProfile = await js(`${controller}.then(ui=>ui.session.snapshot().state.profileHash)`);
        const assignedPreferences = require('json5').parse(fs.readFileSync(path.join(app.getPath('userData'), 'preferences.json'), 'utf8'));
        assert.equal(assignedPreferences.big5_personal_character_banks.profiles[assignedProfile].banks.find(bank=>bank.id===bankId).slots[0], "41", "Native preview represents the exact durably assigned byte identity");
        await click('[data-personal-slot-select="2"]'); await click('[data-personal-choose]');
        await click('[data-grid-entry][data-key="42"]'); await idle();
        assert.equal(await js("document.querySelector('[data-personal-slot-value=\"1\"]').textContent"), "Empty");
        // Management is modal even for direct controller artwork commands.
        const blocked = await js(`${controller}.then(ui=>ui.command({type:'commitText',text:'x'}))`);
        assert.equal(blocked.ok, false);
        await click('[data-personal-close]'); await change('[data-bank-group]', `personal:bank:${bankId}`); await idle();
        assert.deepEqual(await context(), before, "Management/navigation must preserve complete artwork context and history");
        {
        // Navigation is still persisted by the real client, but its transient
        // saving phase must not add a status row to the compact toolbar.
        const asyncFs = require('node:fs/promises'), originalWrite = asyncFs.writeFile;
        const preferencesFile = path.join(app.getPath('userData'), 'preferences.json');
        let releaseNavigation, enteredNavigation;
        const navigationGate = new Promise(resolve => { releaseNavigation = resolve; });
        const navigationEntered = new Promise(resolve => { enteredNavigation = resolve; });
        asyncFs.writeFile = async (file, ...args) => {
            if (String(file).startsWith(preferencesFile + '.') && String(file).endsWith('.tmp')) {
                enteredNavigation(); await navigationGate;
            }
            return originalWrite(file, ...args);
        };
        try {
            const toolbarHeight = await js("document.getElementById('toolbar').getBoundingClientRect().height");
            await change('[data-bank-group]', 'ascii'); await navigationEntered;
            assert.equal(await js("document.getElementById('big5-personal-status').textContent"), '', 'routine navigation saving feedback stays out of the toolbar');
            await js("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
            assert.equal(await js("document.getElementById('toolbar').getBoundingClientRect().height"), toolbarHeight, 'in-flight navigation does not change compact toolbar height');
        } finally { releaseNavigation(); asyncFs.writeFile = originalWrite; }
        await idle();
        await change('[data-bank-group]', `personal:bank:${bankId}`); await idle();
        const savedBeforeToggle = require('json5').parse(fs.readFileSync(preferencesFile, 'utf8'));
        const initiallyFavourite = savedBeforeToggle.big5_personal_character_banks.profiles[assignedProfile].favourites.includes('41');
        for (const [expectedFavourite, label] of initiallyFavourite
            ? [[false, 'removing a favourite'], [true, 'adding a favourite']]
            : [[true, 'adding a favourite'], [false, 'removing a favourite']]) {
            let releaseEdit, enteredEdit;
            const editGate = new Promise(resolve => { releaseEdit = resolve; });
            const editEntered = new Promise(resolve => { enteredEdit = resolve; });
            asyncFs.writeFile = async (file, ...args) => {
                if (String(file).startsWith(preferencesFile + '.') && String(file).endsWith('.tmp')) {
                    enteredEdit(); await editGate;
                }
                return originalWrite(file, ...args);
            };
            try {
                const editOperation = js(`require(${JSON.stringify(path.resolve(__dirname, 'personal-bank-workflow.js'))}).toggleFavourite('41')`);
                await editEntered;
                assert.equal(await js("document.getElementById('big5-personal-status').textContent"), '',
                    `routine saving feedback stays hidden while ${label}`);
                assert.equal(await js("document.getElementById('big5-personal-retry').hidden"), true,
                    `Retry stays hidden while ${label}`);
                assert.equal(await js("document.getElementById('big5-personal-discard').hidden"), true,
                    `Discard stays hidden while ${label}`);
                assert.equal(await js("document.getElementById('big5-notifications').hidden"), true,
                    `the recovery attachment stays hidden while ${label}`);
                releaseEdit(); await editOperation;
            } finally { releaseEdit(); asyncFs.writeFile = originalWrite; }
            await idle();
            const saved = require('json5').parse(fs.readFileSync(path.join(app.getPath('userData'), 'preferences.json'), 'utf8'));
            assert.equal(saved.big5_personal_character_banks.profiles[assignedProfile].favourites.includes('41'), expectedFavourite,
                `${label} still persists the expected favourite state`);
        }
        }
        await js(`${controller}.then(ui=>ui.command({type:'setTypingColors',fg:6,bg:3}))`);
        win.focus();
        await js("document.getElementById('big5-text-input').focus();void 0");
        for (const key of ['F1', 'F2', 'F3']) {
            await sendInput(win.webContents, {type: 'keyDown', keyCode: key}); await sendInput(win.webContents, {type: 'keyUp', keyCode: key});
            await js('void 0'); await idle();
        }
        const placed = await context();
        assert.deepEqual(placed.state.cells.slice(0, 2).map(({bytes, fg, bg}) => ({bytes, fg, bg})), [{bytes: [65], fg: 6, bg: 3}, {bytes: [66], fg: 6, bg: 3}]);
        assert.equal(placed.cursor.x, 2);
        await js(`require(${JSON.stringify(path.resolve(__dirname, 'personal-bank-workflow.js'))}).toggleFavourite('41')`); await idle();
        await assertNoBrushFavourite();
        assert.deepEqual(await context(), placed, "Chooser favourite must not edit artwork/history/colours");
        {
            const row = () => js("[...document.querySelectorAll('[data-bank-slot]')].map(slot=>slot.querySelector('[data-glyph]')?.dataset.key ?? null)");
            const savedProfile = () => require("json5").parse(fs.readFileSync(path.join(app.getPath("userData"), "preferences.json"), "utf8"))
                .big5_personal_character_banks.profiles[assignedProfile];
            const saved = savedProfile();
            await change("[data-bank-group]", "ascii"); await idle();
            await js(`require(${JSON.stringify(chooserControls)}).openManager()`); await idle();
            await click("[data-personal-activate]");
            assert.equal(await js("document.querySelector('[data-personal-manager]').hidden"), true);
            assert.equal(await js("document.activeElement.id"), "big5-text-input");
            await idle();
            assert.deepEqual(await row(), [...saved.favourites, ...Array(12 - saved.favourites.length).fill(null)],
                "Select as Active Bank loads regular Favorites into the strip");
            assert.deepEqual(savedProfile().banks, saved.banks);
            assert.deepEqual(savedProfile().favourites, saved.favourites);
            assert.deepEqual(await context(), placed, "Selecting a bank does not draw");
            await js("document.getElementById('big5-text-input').focus();void 0");
            await sendInput(win.webContents, {type: "keyDown", keyCode: "F1", modifiers: ["control"]});
            await sendInput(win.webContents, {type: "keyUp", keyCode: "F1", modifiers: ["control"]});
            await idle();
            assert.deepEqual(await row(), saved.banks[0].slots, "Ctrl+F1 loads the first named bank");
            assert.deepEqual(await context(), placed, "The shortcut does not draw");
            for (const target of ["#statusbar", "[data-bank-page-input]"]) {
                await change("[data-bank-group]", "ascii"); await idle();
                await trustedClick(target);
                const focus = () => js(`({
                    id: document.activeElement.id,
                    tag: document.activeElement.tagName,
                    onTarget: document.activeElement.matches(${JSON.stringify(target)})
                })`);
                const focusedBefore = await focus();
                assert.notEqual(focusedBefore.id, "big5-text-input", `${target} moves focus off the artwork`);
                await sendInput(win.webContents, {type: "keyDown", keyCode: "F1", modifiers: ["control"]});
                await sendInput(win.webContents, {type: "keyUp", keyCode: "F1", modifiers: ["control"]});
                await idle();
                assert.deepEqual(await row(), saved.banks[0].slots, `Ctrl+F1 selects the bank after clicking ${target}`);
                assert.deepEqual(await focus(), focusedBefore, "Switching banks preserves focus");
                await sendInput(win.webContents, {type: "keyDown", keyCode: "F1"});
                await sendInput(win.webContents, {type: "keyUp", keyCode: "F1"});
                await idle();
                assert.deepEqual(await context(), placed, "Neither shortcut switching nor plain F1 off artwork draws");
            }
            await js("document.getElementById('big5-text-input').focus();void 0");
            await sendInput(win.webContents, {type: "keyDown", keyCode: "F1"});
            await sendInput(win.webContents, {type: "keyUp", keyCode: "F1"});
            await idle();
            assert.deepEqual((await context()).state.cells[2].bytes, [Number.parseInt(saved.banks[0].slots[0], 16)],
                "Plain F1 places the glyph from the selected bank");
            console.log("PASS: Ctrl+F1 switches banks from canvas, status bar, and toolbar without drawing or moving focus");
        }
        const peer = await create();
        assert.equal(await peer.webContents.executeJavaScript("document.querySelector('[data-script-filter]').value"), `personal:bank:${bankId}`);
        const disk = require('json5').parse(fs.readFileSync(path.join(app.getPath('userData'), 'preferences.json'), 'utf8'));
        const identity = await js(`${controller}.then(ui=>({profileHash:ui.session.snapshot().state.profileHash,rendering:ui.session.snapshot().state.rendering}))`);
        assert.equal(identity.profileHash, JSON.parse(fs.readFileSync(configPath)).profileHash);
        assert.equal(identity.rendering.fontHash, 'fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2');
        assert.equal(identity.rendering.runtimeFingerprint, 'linux-electron-45.8.2-chrome-156.0.8078.159-software');
        assert.equal(disk.big5_personal_character_banks.profiles[identity.profileHash].banks[0].slots[1], null);
        const workflow = path.resolve(__dirname, 'personal-bank-workflow.js');
        win.focus(); await js(`require(${JSON.stringify(workflow)}).exactInput(${JSON.stringify({bankId})})`);
        await js(`require(${JSON.stringify(workflow)}).gatedChooser()`);
        // Real durable write failures, not an in-memory substitute for the preference service.
        const asyncFs = require('node:fs/promises'), originalWrite = asyncFs.writeFile;
        const preferencesFile = path.join(app.getPath('userData'), 'preferences.json');
        let failWrite = true;
        const failureGeometry = await js("(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return {toolbar:document.getElementById('toolbar').getBoundingClientRect().height,artwork:[r.x,r.y,r.width,r.height]}})()");
        asyncFs.writeFile = async (file, ...args) => {
            if (failWrite && String(file).startsWith(preferencesFile + '.') && String(file).endsWith('.tmp')) { failWrite = false; throw Error('personal test disk full'); }
            return originalWrite(file, ...args);
        };
        try { await js(`require(${JSON.stringify(path.resolve(__dirname, 'personal-bank-workflow.js'))}).toggleFavourite('41', {close:false})`); await idle(); } finally { asyncFs.writeFile = originalWrite; }
        assert.match(await js("document.getElementById('big5-personal-status').textContent"), /Unsaved.*disk full/);
        assert.equal(await js("document.getElementById('big5-personal-retry').hidden"), false);
        assert.equal(await js("document.getElementById('big5-personal-discard').hidden"), false);
        assert.equal(await js("['big5-personal-status','big5-personal-retry','big5-personal-discard'].every(id=>document.getElementById('big5-notifications').contains(document.getElementById(id)))"), true, 'Save failure and recovery belong to the bottom error area, not the toolbar');
        assert.equal(await js("document.querySelector('[data-view-feedback]').textContent.includes('disk full')"), false, 'The same save error is not duplicated in chooser feedback');
        assert.equal(await js("(()=>{const n=document.getElementById('big5-personal-status'),r=n.getBoundingClientRect();return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()"), true, 'Bottom save error stays readable above the open chooser');
        await js("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
        assert.deepEqual(await js("(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return {toolbar:document.getElementById('toolbar').getBoundingClientRect().height,artwork:[r.x,r.y,r.width,r.height]}})()"), failureGeometry, 'Save failure does not grow the toolbar or resize artwork');
        await js("document.getElementById('big5-personal-retry').click();document.getElementById('big5-personal-discard').click();true");
        assert.match(await js("document.getElementById('big5-personal-status').textContent"), /Unsaved/, 'Recovery cannot bypass the open chooser');
        await click('[data-chooser-cancel]'); await idle();
        await js(`${controller}.then(ui=>ui.notify({message:'unrelated transient'}))`);
        await click('#big5-dismiss-notifications');
        assert.equal(await js("document.getElementById('big5-notification-list').children.length"), 0);
        assert.equal(await js("document.getElementById('big5-notifications').hidden"), false, 'Dismiss all cannot hide unresolved bank recovery');
        assert.match(await js("document.getElementById('big5-personal-status').textContent"), /Unsaved.*disk full/);
        await js(`${controller}.then(ui=>ui.handleCommand({type:'showSettings'}))`);
        assert.equal(await js("!!document.getElementById('big5-settings-modal')"), true);
        await js("document.getElementById('big5-personal-retry').click();document.getElementById('big5-personal-discard').click();true");
        assert.match(await js("document.getElementById('big5-personal-status').textContent"), /Unsaved.*disk full/, 'Settings modal excludes both recovery actions');
        await click('[data-settings-close]'); await idle();
        await js("document.getElementById('big5-personal-retry').focus();true");
        await click('#big5-personal-retry'); await idle();
        assert.equal(await js("document.getElementById('big5-personal-status').textContent"), '', 'Retry successfully saves the known failed disk operation and clears its error');
        assert.equal(await js("document.getElementById('big5-personal-retry').hidden"), true);
        assert.equal(await js("document.getElementById('big5-notifications').hidden"), true);
        assert.equal(await js("document.activeElement.id"), 'big5-text-input', 'Resolved recovery returns its keyboard focus to artwork rather than leaving focus in a hidden overlay');
        // A fresh real failure keeps the existing departure/discard checks meaningful.
        failWrite = true;
        asyncFs.writeFile = async (file, ...args) => {
            if (failWrite && String(file).startsWith(preferencesFile + '.') && String(file).endsWith('.tmp')) { failWrite = false; throw Error('personal test disk full'); }
            return originalWrite(file, ...args);
        };
        try {
            await js(`require(${JSON.stringify(chooserControls)}).openManager()`); await idle();
            await js("document.querySelector('[data-personal-name]').value='Renamed draft';true");
            await click('[data-personal-rename]'); await idle();
        } finally { asyncFs.writeFile = originalWrite; }
        assert.match(await js("document.getElementById('big5-personal-status').textContent"), /Unsaved.*disk full/);
        assert.equal(await js("document.querySelector('[data-personal-feedback]').textContent.includes('disk full')"), false, 'Manager save failures also have one bottom recovery message, not a duplicate modal error');
        assert.equal(await js("(()=>{const n=document.getElementById('big5-personal-status'),r=n.getBoundingClientRect();return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()"), true, 'Bottom save error stays readable above the open manager');
        await js("document.getElementById('big5-personal-retry').click();document.getElementById('big5-personal-discard').click();true");
        assert.match(await js("document.getElementById('big5-personal-status').textContent"), /Unsaved/, 'Recovery cannot bypass the open manager');
        await click('[data-personal-close]'); await idle();
        await click('#big5-personal-discard'); await idle();
        assert.equal(await js("document.getElementById('big5-personal-status').textContent"), '', 'Direct Discard clears the bank-save error');
        assert.equal(await js("document.getElementById('big5-personal-retry').hidden"), true);
        assert.equal(await js("document.getElementById('big5-notifications').hidden"), true);
        failWrite = true;
        asyncFs.writeFile = async (file, ...args) => {
            if (failWrite && String(file).startsWith(preferencesFile + '.') && String(file).endsWith('.tmp')) { failWrite = false; throw Error('personal test disk full'); }
            return originalWrite(file, ...args);
        };
        try { await js(`require(${JSON.stringify(workflow)}).toggleFavourite('41')`); await idle(); } finally { asyncFs.writeFile = originalWrite; }
        assert.match(await js("document.getElementById('big5-personal-status').textContent"), /Unsaved.*disk full/);
        const personalBeforeLeave = await context();
        const originalDialog = dialog.showMessageBox;
        let personalDecision = 0, artworkDecision = 1, calls = [];
        dialog.showMessageBox = async (window, options) => {
            calls.push(options);
            return {response: options.buttons[0] === 'Stay' ? personalDecision : artworkDecision};
        };
        try {
            for (const type of ['open', 'revert', 'close', 'new']) {
                const result = await js(`${controller}.then(ui=>ui.command({type:${JSON.stringify(type)},path:'/not-authorized-to-open',kind:'project'}))`);
                assert.equal(result.canceled, true, `${type}: ${JSON.stringify(result)}`);
                assert.deepEqual(await context(), personalBeforeLeave);
            }
            assert.equal(calls.length, 4); assert.ok(calls.every(options => options.defaultId === 0 && options.cancelId === 0 && options.buttons.join(',') === 'Stay,Discard'));
            let releasePrompt, reachedPrompt;
            const promptReached = new Promise(resolve => { reachedPrompt = resolve; });
            dialog.showMessageBox = async () => { reachedPrompt(); return new Promise(resolve => { releasePrompt = resolve; }); };
            await js(`${controller}.then(ui=>{globalThis.personalLeaving=ui.command({type:'close'});return true})`); await promptReached;
            await click('#big5-personal-discard');
            assert.match(await js("document.getElementById('big5-personal-status').textContent"), /Unsaved/, 'Management cannot discard the proposal while a leave decision owns it');
            releasePrompt({response: 0}); await js('personalLeaving');
            dialog.showMessageBox = async (window, options) => { calls.push(options); return {response: options.buttons[0] === 'Stay' ? personalDecision : artworkDecision}; };
            personalDecision = 1;
            const canceled = await js(`${controller}.then(ui=>ui.command({type:'close'}))`);
            assert.equal(canceled.canceled, true); assert.equal(calls.at(-1).buttons[0], 'Save');
            assert.equal(await js("document.getElementById('big5-personal-retry').hidden"), true);
            assert.equal(await js("document.getElementById('big5-personal-status').textContent"), '', 'Discard removes the stale save error');
            assert.equal(await js("document.getElementById('big5-notifications').hidden"), true, 'Resolved recovery no longer keeps the overlay open');
            assert.deepEqual(await context(), personalBeforeLeave, 'Discarding personal draft before canceled artwork close preserves artwork and client');
        } finally { dialog.showMessageBox = originalDialog; }
        // Suppress only this test renderer's peer notifications to exercise a stale real revision.
        await peer.webContents.executeJavaScript(`(()=>{const ipc=require('electron').ipcRenderer;const emit=ipc.emit;ipc.emit=function(channel,...args){if(channel==='big5_personal_banks_changed')return false;return emit.call(this,channel,...args)};globalThis.restorePersonalEmit=()=>{ipc.emit=emit};return true})()`);
        await js(`require(${JSON.stringify(path.resolve(__dirname, 'personal-bank-workflow.js'))}).toggleFavourite('41')`); await idle();
        peer.focus();
        await peer.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, 'personal-bank-workflow.js'))}).toggleFavourite('41')`);
        assert.match(await peer.webContents.executeJavaScript("document.getElementById('big5-personal-status').textContent"), /PERSONAL_BANK_CONFLICT/);
        await peer.webContents.executeJavaScript(`(async()=>{restorePersonalEmit();document.getElementById('big5-personal-retry').click();await (await ${controller}).idle();return true})()`);
        assert.equal(await peer.webContents.executeJavaScript("document.getElementById('big5-personal-retry').hidden"), true);
        win.focus();
        await js(`(()=>{const ipc=require('electron').ipcRenderer,invoke=ipc.invoke;let lost=false;ipc.invoke=async function(channel,...args){const result=await invoke.call(this,channel,...args);if(channel==='big5_personal_banks_mutate'&&!lost){lost=true;throw Error('personal test acknowledgement lost')}return result};globalThis.restorePersonalInvoke=()=>{ipc.invoke=invoke};return true})()`);
        await js(`require(${JSON.stringify(path.resolve(__dirname, 'personal-bank-workflow.js'))}).toggleFavourite('41')`); await idle();
        assert.match(await js("document.getElementById('big5-personal-status').textContent"), /UNKNOWN_OUTCOME/);
        const beforeReconcile = require('json5').parse(fs.readFileSync(preferencesFile, 'utf8')).big5_personal_character_banks.profiles[identity.profileHash].revision;
        await click('#big5-personal-retry'); await idle(); await js('restorePersonalInvoke();true');
        assert.equal(require('json5').parse(fs.readFileSync(preferencesFile, 'utf8')).big5_personal_character_banks.profiles[identity.profileHash].revision, beforeReconcile, 'Lost acknowledgement reconciles without replaying a saved operation');
        assert.equal(await js("document.getElementById('big5-personal-status').textContent"), '', 'Successful Retry clears the stale error');
        assert.equal(await js("document.getElementById('big5-personal-discard').hidden"), true);
        assert.equal(await js("document.getElementById('big5-notifications').hidden"), true);
        await peer.webContents.executeJavaScript(`(async()=>{await require(${JSON.stringify(chooserControls)}).chooseCollection('personal:favourites');await (await ${controller}).idle();return true})()`);
        await change('[data-bank-group]', `personal:bank:${bankId}`); await idle();
        assert.equal(await peer.webContents.executeJavaScript("document.querySelector('[data-bank-group]').value"), 'personal:favourites', 'Peer navigation remains local');
        const otherConfig = path.resolve(identity.profileHash === 'c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6' ? '.local-corpus/moebius-experiment/profile-v1/config.json' : 'app/big5/data/default-config.json');
        const isolated = await create(otherConfig);
        assert.equal(await isolated.webContents.executeJavaScript(`(async()=>{const controls=require(${JSON.stringify(chooserControls)});await controls.openChooserReady();controls.selectCollection('personal:favourites');return [...document.querySelectorAll('[data-script-filter] option')].filter(option=>option.value.startsWith('personal:bank:')).length})()`), 0, 'Different exact profile has no copied custom banks');
        peer.focus(); await peer.webContents.executeJavaScript(`(async()=>{const ui=await ${controller};require(${JSON.stringify(chooserControls)}).openManager();await ui.idle();document.querySelector('[data-personal-delete]').click();document.querySelector('[data-personal-confirm-delete]').click();await ui.idle();return true})()`);
        await js('new Promise(resolve=>setTimeout(resolve,0))'); await idle();
        assert.equal(await js("document.querySelector('[data-bank-group]').value"), 'personal:favourites', 'Peer deletion falls back without recreating the active bank');
        // Seed retained data before opening a fresh subscription, including an unavailable exact byte pair.
        const prefs = require('../../app/prefs'), profileHash = identity.profileHash;
        const {retainedKey} = require('./personal-bank-transfer-workflow');
        const firstRow = ['41',retainedKey,'42','43','44','45','46','47','48','49','4a','4b'], tail = ['4c','4d'];
        const seed = async operation => prefs.mutatePersonalBanks(profileHash, {expectedRevision: prefs.readPersonalBanks(profileHash).revision, operation});
        for (const key of prefs.readPersonalBanks(profileHash).favourites) await seed({type: 'favouriteRemove', key});
        for (const key of [...firstRow, ...tail]) await seed({type: 'favouriteAdd', key});
        const transferWin = await create();
        const transferJS = source => transferWin.webContents.executeJavaScript(source);
        const transferIdle = () => transferJS(`${controller}.then(ui=>ui.idle())`);
        const transferWorkflow = `require(${JSON.stringify(path.resolve(__dirname, 'personal-bank-transfer-workflow.js'))})`;
        const transferClick = selector => transferJS(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n||n.disabled)throw Error('Missing or disabled transfer control: '+${JSON.stringify(selector)});n.click();return true})()`);
        const transferState = () => require('json5').parse(fs.readFileSync(preferencesFile, 'utf8')).big5_personal_character_banks.profiles[profileHash];
        const managerCollections = () => transferJS(`({favourites:[...document.querySelectorAll('[data-personal-favourite]')].map(n=>n.dataset.personalFavourite), names:[...document.querySelectorAll('[data-personal-select-bank]')].map(n=>n.textContent)})`);
        const transferContext = () => transferJS(`${controller}.then(ui=>{const s=ui.session.snapshot();return {state:s.state,cursor:s.cursor,dirty:s.dirty,canUndo:s.canUndo,canRedo:s.canRedo,typingColors:s.typingColors}})`);
        const artBeforeTransfer = await transferContext(), beforeTransfer = transferState();
        await transferJS(`${transferWorkflow}.start('copy')`);
        await transferClick('[data-personal-transfer-cancel]'); await transferIdle();
        assert.deepEqual(transferState(), beforeTransfer, 'Cancel does not save');
        await transferClick('[data-personal-transfer-copy]'); await transferJS(`${transferWorkflow}.submit('Copied row')`); await transferIdle();
        const copied = transferState();
        assert.equal(copied.revision, beforeTransfer.revision + 1); assert.deepEqual(copied.favourites, [...firstRow, ...tail]);
        assert.deepEqual(copied.banks.at(-1).slots, firstRow);

        const tempWrite = file => String(file).startsWith(preferencesFile + '.') && String(file).endsWith('.tmp');
        for (const decision of ['discard', 'retry']) {
            asyncFs.writeFile = async (file, ...args) => {
                if (tempWrite(file)) throw Error('transfer disk full');
                return originalWrite(file, ...args);
            };
            try {
                await transferClick('[data-personal-transfer-cut]'); await transferJS(`${transferWorkflow}.submit('Cut row')`); await transferIdle();
            } finally { asyncFs.writeFile = originalWrite; }
            assert.deepEqual(transferState(), copied);
            assert.deepEqual(await managerCollections(), {favourites: [...firstRow, ...tail], names: copied.banks.map(bank => bank.name)});
            assert.match(await transferJS("document.getElementById('big5-personal-status').textContent"), /transfer disk full/);
            assert.equal(await transferJS("document.querySelector('[data-personal-transfer-directions]').hidden"), false);
            assert.match(await transferJS("document.querySelector('[data-personal-transfer-directions]').textContent"), /close.*manager/i);
            await transferClick('[data-personal-close]');
            assert.equal(await transferJS('document.activeElement.id'), 'big5-personal-retry');
            if (decision === 'discard') {
                await transferClick('#big5-personal-discard'); await transferIdle();
                assert.deepEqual(transferState(), copied);
                await transferJS(`${transferWorkflow}.start('cut')`);
                await transferClick('[data-personal-transfer-cancel]');
            }
        }
        // Retry a known failure with a gated real write, then drop the successful reply.
        let reachedWrite, releaseWrite;
        const reachedTransfer = new Promise(resolve => { reachedWrite = resolve; });
        const holdTransfer = new Promise(resolve => { releaseWrite = resolve; });
        asyncFs.writeFile = async (file, ...args) => {
            if (tempWrite(file)) { reachedWrite(); await holdTransfer; }
            return originalWrite(file, ...args);
        };
        await transferJS(`(()=>{const ipc=require('electron').ipcRenderer, invoke=ipc.invoke;globalThis.transferRequests=[];ipc.invoke=async function(channel,...args){const result=await invoke.call(this,channel,...args);if(channel==='big5_personal_banks_mutate'&&args[0]?.operation?.type==='transferFavourites'){transferRequests.push(args[0]);if(transferRequests.length===1)throw Error('transfer acknowledgement lost')}return result};globalThis.restoreTransferInvoke=()=>{ipc.invoke=invoke};return true})()`);
        try {
            await transferClick('#big5-personal-retry'); await reachedTransfer;
            // Opening the manager only awaits stroke admission, not the intentionally held write.
            await transferJS(`(async()=>{require(${JSON.stringify(chooserControls)}).openManager();await new Promise(requestAnimationFrame);return true})()`);
            await transferClick('[data-personal-show-favourites]');
            assert.deepEqual(transferState(), copied);
            assert.deepEqual(await managerCollections(), {favourites: [...firstRow, ...tail], names: copied.banks.map(bank => bank.name)});
        } finally { releaseWrite(); asyncFs.writeFile = originalWrite; }
        await transferIdle();
        const cut = transferState();
        assert.equal(cut.revision, copied.revision + 1); assert.deepEqual(cut.favourites, tail);
        assert.deepEqual(cut.banks.at(-1).slots, firstRow);
        assert.deepEqual(await managerCollections(), {favourites: [...firstRow, ...tail], names: copied.banks.map(bank => bank.name)});
        await transferClick('[data-personal-close]');
        assert.equal(await transferJS("document.getElementById('big5-personal-discard').disabled"), true);
        const departure = [];
        dialog.showMessageBox = async (_window, options) => { departure.push(options); return {response: 0}; };
        try { assert.equal((await transferJS(`${controller}.then(ui=>ui.command({type:'close'}))`)).canceled, true); }
        finally { dialog.showMessageBox = originalDialog; }
        assert.deepEqual(departure[0].buttons, ['Stay', 'Leave without resolving']);
        assert.equal(departure[0].defaultId, 0); assert.match(departure[0].message, /may already have saved/);
        await transferClick('#big5-personal-retry'); await transferIdle();
        const requests = await transferJS('restoreTransferInvoke(); transferRequests');
        assert.equal(requests.length, 2); assert.deepEqual(requests[1], requests[0]);
        assert.deepEqual(transferState(), cut, 'The acknowledged retry cannot replay Cut');
        await transferJS(`${transferWorkflow}.start('copy')`);
        assert.deepEqual(await managerCollections(), {favourites: tail, names: cut.banks.map(bank => bank.name)});
        await transferClick('[data-personal-transfer-cancel]');
        await transferJS(`${transferWorkflow}.readBank('Cut row')`);
        assert.deepEqual(await transferContext(), artBeforeTransfer);
        console.log('PASS: production atomic Favorites Copy/Cut/Cancel, known and uncertain recovery, exact unavailable bytes and untouched artwork');
        console.log('PASS: personal lost acknowledgement same-request reconciliation/local peer navigation/exact profile isolation/deleted active-bank fallback');
        console.log('PASS: personal real disk failure/Stay direct Open-Revert-Close-resources/Discard before artwork Cancel/two-window stale conflict and explicit Retry');
        console.log(`PASS: personal production pinned resource identity ${JSON.stringify(identity)}`);
        console.log('PASS: personal production manager/assignment/modal/no artwork history/exact trusted slots/Typing colours/shared preferences');
        for (const owned of BrowserWindow.getAllWindows()) owned.destroy();
        clearTimeout(watchdog); app.quit();
    } catch (error) { console.error(error); clearTimeout(watchdog); app.exit(1); }
}
module.exports = {run};
