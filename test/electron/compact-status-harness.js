const {app, ipcMain, dialog} = require('electron');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
const scratch = fs.mkdtempSync('/tmp/opencode/compact-status-');
app.setPath('userData', scratch);
const args = process.argv.slice(2);
assert.ok(args.length === 0 || args.length === 2 && args[0] === '--config', 'Only an explicit --config path is supported');
const configPath = path.resolve(args[1] || process.env.MOEB5_LOCAL_CONFIG);
const watchdog = setTimeout(() => { console.error('FAIL compact status watchdog'); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const main = require('../../app/moebius');
    const win = await main.new_document_window({configPath, backend: 'big5'});
    win.webContents.on('console-message', (event, level, message) => { if (message.startsWith('PASS ')) console.log(message); });
    win.webContents.debugger.attach('1.3');
    ipcMain.handle('compact-status-input', async (event, input) => {
        assert.equal(event.sender, win.webContents); assert.equal(event.senderFrame, win.webContents.mainFrame);
        return win.webContents.debugger.sendCommand(input.method, input.params);
    });
    ipcMain.handle('compact-status-resize', async (event, size) => {
        assert.equal(event.sender, win.webContents);
        win.setMinimumSize(800, 320); win.setSize(size.width, size.height);
    });
    ipcMain.handle('compact-status-native-save', event => {
        assert.equal(event.sender, win.webContents); assert.equal(event.senderFrame, win.webContents.mainFrame);
        event.sender.send('big5_command', {type: 'save'});
    });
    ipcMain.handle('compact-status-capture', async (event, rect) => {
        assert.equal(event.sender, win.webContents); assert.equal(event.senderFrame, win.webContents.mainFrame);
        const image = await win.webContents.capturePage(rect);
        return {bitmap: [...image.toBitmap()], size: image.getSize()};
    });
    dialog.showSaveDialog = async () => ({canceled: true});
    dialog.showMessageBox = async () => ({response: 1});
    const config = JSON.parse(fs.readFileSync(configPath));
    const resourceFiles = [configPath, ...['fontPath', 'profilePath'].map(key => path.resolve(path.dirname(configPath), config[key]))];
    const identities = resourceFiles.map(file => ({path: file, sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')}));
    console.log(JSON.stringify({scratch, config: configPath, identities, runtime: require('../../app/big5/runtime').runtimeFingerprint(process.versions, process.platform)}));
    const result = await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, 'compact-status-tests.js'))}).run(${JSON.stringify({scratch})})`);
    assert.equal(result, 'PASS compact status production'); console.log(result);
    const keeper = await main.new_document_window({configPath, backend: 'big5'});
    await keeper.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready.then(ui=>ui.idle())`);
    await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready.then(ui=>ui.command({type:'save'}))`);
    const closed = new Promise(resolve => win.once('closed', resolve)); win.close(); await closed;
    console.log('PASS compact status genuine production Close after canceled Close');
    clearTimeout(watchdog); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
