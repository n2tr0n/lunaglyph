const {app, ipcMain, dialog} = require('electron');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const {firstAnsiGridDifference} = require('../ansi-grid.cjs');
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
    const file = path.join(scratch, 'status.ans');
    const choices = [
        {defaultPath: 'Untitled.ans', canceled: true},
        {defaultPath: 'Untitled.ans', canceled: false, filePath: file},
        {defaultPath: 'status-copy.ans', canceled: true},
        {defaultPath: '503-copy.ans', canceled: false, filePath: path.join(scratch, 'authentic.ans')}
    ];
    dialog.showSaveDialog = async (owner, options) => {
        assert.equal(owner, win);
        assert.deepEqual(options.filters[0].extensions, ['ans']);
        const choice = choices.shift();
        assert.ok(choice, 'In-place ANSI Save must not ask for a destination');
        assert.equal(options.defaultPath, choice.defaultPath);
        return {canceled: choice.canceled, filePath: choice.filePath};
    };
    dialog.showMessageBox = async () => ({response: 1});
    const config = JSON.parse(fs.readFileSync(configPath));
    const resourceFiles = [configPath, ...['fontPath', 'profilePath'].map(key => path.resolve(path.dirname(configPath), config[key]))];
    const identities = resourceFiles.map(file => ({path: file, sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')}));
    console.log(JSON.stringify({scratch, config: configPath, identities, runtime: require('../../app/big5/runtime').runtimeFingerprint(process.versions, process.platform)}));
    const result = await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, 'compact-status-tests.js'))}).run(${JSON.stringify({scratch})})`);
    assert.equal(result, 'PASS compact status production'); console.log(result);
    assert.equal(choices.length, 0);
    const controller = JSON.stringify(path.resolve(__dirname, '../../app/big5/controller.js'));
    const next = await main.new_document_window({configPath, backend: 'big5'});
    await next.webContents.executeJavaScript(`require(${controller}).ready.then(ui => ui.idle())`);
    const saved = await win.webContents.executeJavaScript(`require(${controller}).ready.then(async ui => {
        const result = await ui.handleCommand({type: 'save'});
        await ui.idle();
        return {result, snapshot: ui.session.snapshot(), status: document.getElementById('big5-save-status').textContent};
    })`);
    assert.equal(saved.result.ok, true, JSON.stringify(saved.result.error));
    assert.equal(saved.snapshot.savePath, file);
    assert.equal(saved.snapshot.dirty, false);
    assert.equal(saved.status, 'Saved');
    const closed = new Promise(resolve => win.once('closed', resolve)); win.close(); await closed;
    const reopened = await next.webContents.executeJavaScript(`require(${controller}).ready.then(async ui => {
        const {ok, error} = await ui.handleCommand({type: 'open', kind: 'ansi', path: ${JSON.stringify(file)}});
        await ui.idle();
        return {ok, error, snapshot: ui.session.snapshot(), status: document.getElementById('big5-save-status').textContent};
    })`);
    assert.equal(reopened.ok, true, JSON.stringify(reopened.error));
    assert.equal(reopened.snapshot.savePath, file);
    assert.equal(reopened.snapshot.dirty, false);
    assert.equal(reopened.status, 'Saved');
    const before = saved.snapshot.state, after = reopened.snapshot.state;
    assert.deepEqual([after.columns, after.rows], [before.columns, before.rows]);
    assert.equal(firstAnsiGridDifference(before.cells, after.cells, before.columns), -1);
    assert.deepEqual(after.cells[3].bytes, [68], 'fresh editor sees the edit kept by canceled Close');
    console.log('PASS compact status genuine production Close and fresh ANSI reopen after canceled Close');
    clearTimeout(watchdog); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
