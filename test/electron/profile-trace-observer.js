const {app, BrowserWindow, dialog, ipcMain} = require('electron');
const fs = require('node:fs');
const assert = require('node:assert/strict');
app.setPath('userData', process.env.MOEB5_TRACE_TEST_USER_DATA);
const ready = [], messages = [], errors = [];
ipcMain.on('big5_ready', (_event, data) => ready.push(data.id));
dialog.showErrorBox = (title, message) => errors.push({title, message});
const log = console.log;
console.log = (...args) => { messages.push(args.join(' ')); log(...args); };
const watchdog = setTimeout(() => { console.error('Direct trace process deadline', errors); app.exit(2); }, 25000);
require('../../scripts/profile-big5');
const wait = async (predicate, description) => {
    const deadline = Date.now() + 5000;
    while (!predicate() && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
    assert.ok(predicate(), description);
};
app.whenReady().then(async () => {
    const {waitForWelcome, chooseNew} = require('./welcome-driver');
    await chooseNew(await waitForWelcome());
    await wait(() => ready.length > 0, 'Production document must be ready');
    const win = BrowserWindow.getAllWindows().find(win => ready.includes(win.id));
    win.webContents.closeDevTools(); win.focus();
    const state = () => win.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui => {await ui.idle(); return ui.session.snapshot().state;})`);
    const before = await state();
    const shortcut = () => {
        win.webContents.sendInputEvent({type:'keyDown', keyCode:'F9', modifiers:['control','shift']});
        win.webContents.sendInputEvent({type:'keyUp', keyCode:'F9', modifiers:['control','shift']});
    };
    // No trace is emitted at startup or by a shortcut in an unrelated window.
    const unrelated = new BrowserWindow({show:true});
    await unrelated.loadURL('data:text/html,<title>Unrelated trace control</title>'); unrelated.focus();
    unrelated.webContents.sendInputEvent({type:'keyDown', keyCode:'F9', modifiers:['control','shift']});
    unrelated.webContents.sendInputEvent({type:'keyUp', keyCode:'F9', modifiers:['control','shift']});
    await unrelated.webContents.executeJavaScript('void 0');
    assert.equal(messages.some(message => message.startsWith('PROFILE TRACE STARTED')), false);
    unrelated.destroy(); win.focus();
    let firstTrace;
    for (let index = 0; index < 2; index++) {
        shortcut();
        await wait(() => messages.filter(message => message.startsWith('PROFILE TRACE STARTED')).length === index + 1,
            'Ctrl+Shift+F9 must start native trace recording');
        assert.deepEqual(await state(), before, 'Starting trace must not edit artwork');
        await win.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui => {
            performance.mark(${JSON.stringify(`moeb5-direct-trace-${index}`)});
            for (let n=0;n<4;n++) {const s=ui.session.snapshot(); const r=await ui.command({type:'typeEncoded',bytes:[65+n],profileHash:s.state.profileHash,documentEpoch:s.documentEpoch}); if(!r.ok) throw Error(JSON.stringify(r.error));}
            for(let n=0;n<4;n++) await ui.command({type:'undo'});
            await ui.idle();
        })`);
        shortcut();
        await wait(() => messages.filter(message => message.startsWith('PROFILE TRACE SAVED ')).length === index + 1,
            'Ctrl+Shift+F9 must stop and write the native trace');
        if (index === 0) firstTrace = fs.readFileSync(messages.find(message => message.startsWith('PROFILE TRACE SAVED ')).slice('PROFILE TRACE SAVED '.length), 'utf8');
        assert.deepEqual(await state(), before, 'Stop shortcut must not edit artwork');
    }
    assert.deepEqual(errors, []);
    const files = messages.filter(message => message.startsWith('PROFILE TRACE SAVED ')).map(message => message.slice('PROFILE TRACE SAVED '.length));
    const userData = app.getPath('userData');
    const traceDirectories = () => fs.readdirSync(userData).filter(name => name.startsWith('trace-'));
    const retainedDirectories = traceDirectories();
    await win.loadURL('data:text/html,<title>No longer an artwork document</title>'); win.focus();
    shortcut(); await win.webContents.executeJavaScript('void 0');
    assert.deepEqual(traceDirectories(), retainedDirectories, 'A navigated non-document must not retain trace controls');
    fs.writeFileSync(process.env.MOEB5_TRACE_TEST_RESULT, JSON.stringify({files, userData,
        firstTrace, shortcutChangedArtwork:false, runtimeFingerprint:before.rendering.runtimeFingerprint}));
    clearTimeout(watchdog); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
