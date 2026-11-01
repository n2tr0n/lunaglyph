const assert = require("node:assert/strict");
const {app, BrowserWindow, ipcMain, dialog} = require("electron");
const path = require("node:path"), fs = require("node:fs");

async function run({configPath}) {
    app.setAppPath(path.resolve(__dirname, "../.."));
    const watchdog = setTimeout(() => { console.error("Personal production timeout; STOP, no retry"); app.exit(1); }, 115000);
    try {
        await app.whenReady();
        const main = require("../../app/moebius");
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
        const change = (selector, value) => js(`(()=>{const node=document.querySelector(${JSON.stringify(selector)});node.value=${JSON.stringify(value)};node.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
        const context = () => js(`${controller}.then(ui=>{const s=ui.session.snapshot();return {state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle,dirty:s.dirty,canUndo:s.canUndo,canRedo:s.canRedo,typingColors:s.typingColors}})`);
        const assertNoBrushFavourite = async () => {
            assert.equal(await js("document.getElementById('big5-personal-favourite') === null"), true, 'No brush-favourite button exists in any tool mode');
            assert.equal(await js("[...document.querySelectorAll('button')].some(n=>/^(Add brush to|Remove brush from) favourites$/.test(n.textContent))"), false, 'No brush-favourite button label remains');
        };
        for (const tool of ['select', 'stamp', 'freehand', 'colorize', 'fill', 'eyedropper', 'line', 'rectangle', 'ellipse']) {
            await js(`require(${JSON.stringify(path.resolve(__dirname, 'tool-controls.js'))}).selectTool(${JSON.stringify(tool)}, {idle:()=>${controller}.then(ui=>ui.idle())})`);
            await assertNoBrushFavourite();
        }
        await js(`require(${JSON.stringify(path.resolve(__dirname, 'tool-controls.js'))}).selectTool('select', {idle:()=>${controller}.then(ui=>ui.idle())})`);
        const before = await context();
        await click("#big5-personal-manage");
        await idle();
        assert.equal(await js("document.querySelector('[data-personal-name]').closest('[role=dialog]').hidden"), false);
        await js("document.querySelector('[data-personal-name]').value='<img> Lines';void 0");
        await click("[data-personal-create]"); await idle();
        const bankId = await js("document.querySelector('[data-personal-select-bank]').dataset.personalSelectBank");
        assert.match(bankId, /^[a-f0-9]{32}$/);
        assert.equal(await js("document.querySelector('[data-personal-select-bank]').textContent"), "<img> Lines");
        assert.equal(await js("document.querySelector('[data-personal-banks] img') === null"), true);
        await click("[data-personal-choose]");
        await click('[data-grid-entry][data-key="41"]'); await idle();
        assert.match(await js("document.querySelector('[data-personal-slot-value=\"0\"]').textContent"), /41/);
        await click('[data-personal-slot-select="2"]'); await click('[data-personal-choose]');
        await click('[data-grid-entry][data-key="42"]'); await idle();
        assert.equal(await js("document.querySelector('[data-personal-slot-value=\"1\"]').textContent"), "Empty");
        // Management is modal even for direct controller artwork commands.
        const blocked = await js(`${controller}.then(ui=>ui.command({type:'commitText',text:'x'}))`);
        assert.equal(blocked.ok, false);
        await click('[data-personal-close]'); await change('[data-bank-group]', `personal:bank:${bankId}`); await idle();
        assert.deepEqual(await context(), before, "Management/navigation must preserve complete artwork context and history");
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
        const peer = await create();
        assert.equal(await peer.webContents.executeJavaScript("document.querySelector('[data-bank-group]').value"), `personal:bank:${bankId}`);
        const disk = require('json5').parse(fs.readFileSync(path.join(app.getPath('userData'), 'preferences.json'), 'utf8'));
        const identity = await js(`${controller}.then(ui=>({profileHash:ui.session.snapshot().state.profileHash,rendering:ui.session.snapshot().state.rendering}))`);
        assert.equal(identity.profileHash, JSON.parse(fs.readFileSync(configPath)).profileHash);
        assert.equal(identity.rendering.fontHash, 'fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2');
        assert.equal(identity.rendering.runtimeFingerprint, 'linux-electron-28.0.0-chrome-120.0.6099.56-software');
        assert.equal(disk.big5_personal_character_banks.profiles[identity.profileHash].banks[0].slots[1], null);
        const workflow = path.resolve(__dirname, 'personal-bank-workflow.js');
        win.focus(); await js(`require(${JSON.stringify(workflow)}).exactInput(${JSON.stringify({bankId})})`);
        await js(`require(${JSON.stringify(workflow)}).gatedChooser()`);
        // Real durable write failures, not an in-memory substitute for the preference service.
        const asyncFs = require('node:fs/promises'), originalWrite = asyncFs.writeFile;
        const preferencesFile = path.join(app.getPath('userData'), 'preferences.json');
        let failWrite = true;
        asyncFs.writeFile = async (file, ...args) => {
            if (failWrite && String(file).startsWith(preferencesFile + '.') && String(file).endsWith('.tmp')) { failWrite = false; throw Error('personal test disk full'); }
            return originalWrite(file, ...args);
        };
        try { await js(`require(${JSON.stringify(path.resolve(__dirname, 'personal-bank-workflow.js'))}).toggleFavourite('41', {close:false})`); await idle(); } finally { asyncFs.writeFile = originalWrite; }
        assert.match(await js("document.getElementById('big5-personal-status').textContent"), /Unsaved.*disk full/);
        assert.equal(await js("document.getElementById('big5-personal-retry').hidden"), false);
        await click('[data-chooser-cancel]'); await idle();
        const personalBeforeLeave = await context();
        const originalDialog = dialog.showMessageBox;
        let personalDecision = 0, artworkDecision = 1, calls = [];
        dialog.showMessageBox = async (window, options) => {
            calls.push(options);
            return {response: options.buttons[0] === 'Stay' ? personalDecision : artworkDecision};
        };
        try {
            for (const type of ['open', 'revert', 'close', 'resolveResources']) {
                const result = await js(`${controller}.then(ui=>ui.command({type:${JSON.stringify(type)},path:'/not-authorized-to-open',kind:'project'}))`);
                assert.equal(result.canceled, true); assert.deepEqual(await context(), personalBeforeLeave);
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
        await peer.webContents.executeJavaScript(`(async()=>{const n=document.querySelector('[data-bank-group]');n.value='personal:favourites';n.dispatchEvent(new Event('change'));await (await ${controller}).idle();return true})()`);
        await change('[data-bank-group]', `personal:bank:${bankId}`); await idle();
        assert.equal(await peer.webContents.executeJavaScript("document.querySelector('[data-bank-group]').value"), 'personal:favourites', 'Peer navigation remains local');
        const otherConfig = path.resolve(identity.profileHash === 'c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6' ? '.local-corpus/moebius-experiment/profile-v1/config.json' : 'app/big5/data/default-config.json');
        const isolated = await create(otherConfig);
        assert.equal(await isolated.webContents.executeJavaScript("document.querySelectorAll('[data-bank-group] option[value^=\"personal:bank:\"]').length"), 0, 'Different exact profile has no copied custom banks');
        peer.focus(); await peer.webContents.executeJavaScript(`(async()=>{const ui=await ${controller};document.getElementById('big5-personal-manage').click();await ui.idle();document.querySelector('[data-personal-delete]').click();document.querySelector('[data-personal-confirm-delete]').click();await ui.idle();return true})()`);
        await js('new Promise(resolve=>setTimeout(resolve,0))'); await idle();
        assert.equal(await js("document.querySelector('[data-bank-group]').value"), 'personal:favourites', 'Peer deletion falls back without recreating the active bank');
        console.log('PASS: personal lost acknowledgement same-request reconciliation/local peer navigation/exact profile isolation/deleted active-bank fallback');
        console.log('PASS: personal real disk failure/Stay direct Open-Revert-Close-resources/Discard before artwork Cancel/two-window stale conflict and explicit Retry');
        console.log(`PASS: personal production pinned resource identity ${JSON.stringify(identity)}`);
        console.log('PASS: personal production manager/assignment/modal/no artwork history/exact trusted slots/Typing colours/shared preferences');
        for (const owned of BrowserWindow.getAllWindows()) owned.destroy();
        clearTimeout(watchdog); app.quit();
    } catch (error) { console.error(error); clearTimeout(watchdog); app.exit(1); }
}
module.exports = {run};
