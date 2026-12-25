const {app, ipcMain, dialog} = require('electron');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
const scratch = fs.mkdtempSync('/tmp/opencode/notifications-');
app.setPath('userData', scratch);
const watchdog = setTimeout(() => { console.error('FAIL notification watchdog'); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const main = require('../../app/moebius');
    const win = await main.new_document_window({configPath: process.env.MOEB5_LOCAL_CONFIG, backend: 'big5'});
    win.webContents.on('console-message', (event, level, message) => { if (message.startsWith('PASS ')) console.log(message); });
    win.webContents.debugger.attach('1.3');
    ipcMain.handle('notification-test-input', async (event, input) => {
        assert.equal(event.sender, win.webContents); assert.equal(event.senderFrame, win.webContents.mainFrame);
        await win.webContents.debugger.sendCommand(input.method, input.params);
    });
    ipcMain.handle('notification-test-drain', event => {
        assert.equal(event.sender, win.webContents); assert.equal(event.senderFrame, win.webContents.mainFrame);
        const original = dialog.showSaveDialog;
        dialog.showSaveDialog = async () => { dialog.showSaveDialog = original; throw Error('SIMULATED_DRAIN_REJECTION'); };
        event.sender.send('big5_command', {type: 'exportPng'});
    });
    ipcMain.handle('notification-test-resize', async (event, size) => {
        assert.equal(event.sender, win.webContents); assert.equal(event.senderFrame, win.webContents.mainFrame);
        const [width, height] = win.getSize(); win.setMinimumSize(800, 320); win.setSize(size.width, size.height);
        await event.sender.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
        return {width, height};
    });
    dialog.showMessageBox = async () => ({response: 1}); // scoped canceled dirty Close
    fs.writeFileSync(path.join(scratch, 'warning.ans'), Buffer.from([65, 27, 91]));
    fs.writeFileSync(path.join(scratch, 'unsupported.ans'), Buffer.from([65, 27, 91, 50, 74]));
    const savedPath = path.join(scratch, 'close.ans');
    let saves = 0;
    dialog.showSaveDialog = async (owner, options) => {
        assert.equal(owner, win);
        assert.deepEqual(options.filters[0].extensions, ['ans']);
        assert.equal(++saves, 1, 'Save As must ask for one ANSI destination');
        return {canceled: false, filePath: savedPath};
    };
    console.log(JSON.stringify({scratch, config: process.env.MOEB5_LOCAL_CONFIG, runtime: require('../../app/big5/runtime').runtimeFingerprint(process.versions, process.platform), software: app.commandLine.hasSwitch('disable-gpu')}));
    const result = await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, 'notifications-tests.js'))}).run(${JSON.stringify({scratch, savedPath})})`);
    assert.equal(result, 'PASS bottom notifications production'); console.log(result);
    assert.equal(saves, 1);
    const keeper = await main.new_document_window({configPath: process.env.MOEB5_LOCAL_CONFIG, backend: 'big5'});
    await keeper.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready.then(ui=>ui.idle())`);
    const closed = new Promise(resolve => win.once('closed', resolve)); win.close(); await closed;
    console.log('PASS genuine clean production Close after canceled Close / modal');
    clearTimeout(watchdog); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
