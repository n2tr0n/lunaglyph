// Test instrumentation only; real production argv/main/window/controller.
const {app, BrowserWindow, dialog, ipcMain} = require('electron');
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
app.setAppPath(path.resolve(__dirname, '../..'));
app.setPath('userData', fs.mkdtempSync('/tmp/opencode/selection-diagnostic-'));
dialog.showErrorBox = (title, message) => { throw Error(`${title}: ${message}`); };
const main = require('../../app/moebius');
const timer = setTimeout(() => { console.error('Diagnostic functional stall; STOP no retry'); app.exit(1); }, 20000);
app.whenReady().then(async () => {
    const {isPage, waitForWelcome, chooseNew} = require('./welcome-driver');
    if (!process.argv.includes('--diagnose-selection')) await chooseNew(await waitForWelcome());
    let first;
    while (!(first = BrowserWindow.getAllWindows().find(win => isPage(win, 'document')))) await new Promise(r => setTimeout(r, 10));
    for (const win of [first, await main.new_document_window()]) {
        await win.webContents.executeJavaScript(`require('../big5/controller').ready.then(ui=>ui.idle())`);
        if (win === first && process.argv.includes('--diagnose-selection')) {
            assert.equal(await win.webContents.executeJavaScript(`require('../big5/controller').ready.then(ui=>ui.session.snapshot().sourcePath)`),
                path.resolve('.local-corpus/intake/ANS/503.ans'), 'Boolean flag must not consume the following production artwork argument');
        }
        assert.equal(new URL(win.webContents.getURL()).searchParams.get('diagnoseSelection'), process.argv.includes('--diagnose-selection') ? '1' : null,
            'Production startup and New must forward only the explicit diagnostic flag');
        win.focus(); win.webContents.debugger.attach('1.3');
        const rect = await win.webContents.executeJavaScript(`(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return {x:r.left,y:r.top};})()`);
        const mouse = (type, x, y) => win.webContents.debugger.sendCommand('Input.dispatchMouseEvent', {type, x: rect.x + x, y: rect.y + y,
            button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse'});
        // Settle native focus/mouse routing before pressing, as the existing
        // held-pointer harness does. No active drag is altered by this wait.
        await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent', {type: 'mouseMoved', x: rect.x + 25, y: rect.y + 25, button: 'none', buttons: 0, pointerType: 'mouse'});
        await win.webContents.executeJavaScript(`new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
        await mouse('mousePressed', 25, 25);
        if (win === first && process.argv.includes('--diagnose-selection')) await new Promise(r => setTimeout(r, 5200));
        await mouse('mouseMoved', 65, 65);
        await win.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui=>{await ui.idle();await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);})`);
        await mouse('mouseReleased', 65, 65);
        await win.webContents.executeJavaScript(`require('../big5/controller').ready.then(ui=>ui.idle())`);
        await new Promise(r => setTimeout(r, 30));
        await mouse('mousePressed', 25, 25); await mouse('mouseReleased', 25, 25);
    }
    const canceled = await main.new_document_window(); canceled.focus();
    await canceled.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui=>{await ui.idle();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));})`);
    canceled.webContents.debugger.attach('1.3');
    const box = await canceled.webContents.executeJavaScript(`(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return {x:r.left,y:r.top};})()`);
    const touch = (type, x, y) => canceled.webContents.debugger.sendCommand('Input.dispatchTouchEvent', {type,
        touchPoints: type === 'touchCancel' ? [] : [{x: box.x + x, y: box.y + y, id: 2}]});
    await touch('touchStart', 25, 25); await touch('touchMove', 65, 65);
    await canceled.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui=>{await ui.idle();await new Promise(requestAnimationFrame);})`);
    await touch('touchCancel');
    await new Promise(r => setTimeout(r, 30));
    const closing = await main.new_document_window(); closing.focus();
    await closing.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui=>{await ui.idle();const r=await ui.command({type:'place',x:0,y:0,bytes:[65]});if(!r.ok)throw Error('setup edit failed');})`);
    // First cancel the real dirty-close route before any drag: recorder stays armed.
    const originalDialog = dialog.showMessageBox;
    let cancelShown; const cancellation = new Promise(resolve => { cancelShown = resolve; });
    dialog.showMessageBox = async win => { assert.equal(win, closing); cancelShown(); return {response: 1}; };
    closing.close(); await cancellation;
    assert.deepEqual(await closing.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui=>{await ui.idle();const s=ui.session.snapshot();return {closed:s.closed,dirty:s.dirty};})`), {closed: false, dirty: true});
    dialog.showMessageBox = async win => { assert.equal(win, closing); return {response: 2}; };
    closing.webContents.debugger.attach('1.3');
    const closeBox = await closing.webContents.executeJavaScript(`(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return {x:r.left,y:r.top};})()`);
    const closeMouse = (type, x, y, buttons) => closing.webContents.debugger.sendCommand('Input.dispatchMouseEvent', {type,
        x: closeBox.x + x, y: closeBox.y + y, button: buttons ? 'left' : 'none', buttons, clickCount: 1, pointerType: 'mouse'});
    await closeMouse('mouseMoved', 25, 25, 0);
    await closing.webContents.executeJavaScript(`new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
    await closeMouse('mousePressed', 25, 25, 1); await closeMouse('mouseMoved', 65, 65, 1);
    await closing.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui=>{await ui.idle();await new Promise(requestAnimationFrame);})`);
    const order = [];
    const onTrace = (event, dto) => { if (dto.id === closing.id) order.push('trace'); };
    const onReady = (event, dto) => { if (dto.id === closing.id) order.push('close-ready'); };
    ipcMain.on('big5_selection_trace', onTrace); ipcMain.on('big5_close_ready', onReady);
    const closed = new Promise(resolve => closing.once('closed', resolve)); closing.close(); await closed;
    ipcMain.removeListener('big5_selection_trace', onTrace); ipcMain.removeListener('big5_close_ready', onReady);
    dialog.showMessageBox = originalDialog;
    assert.deepEqual(order, process.argv.includes('--diagnose-selection') ? ['trace', 'close-ready'] : ['close-ready'],
        'Production closed-publication report must precede close-ready; normal close never traces');
    console.log('PASS: diagnostic canceled-close availability and held successful-close reporting before close-ready');
    console.log('PASS: diagnostic production startup/New trusted pointer route');
    clearTimeout(timer); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(timer); app.exit(1); });
