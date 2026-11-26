const {app, BrowserWindow, ipcMain, dialog} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
if (process.env.MOEB5_PROFILE_TEST_MODE === 'ordinary') app.setAppPath(path.resolve(__dirname, '../..'));
app.setPath('userData', process.env.MOEB5_PROFILE_TEST_USER_DATA);
const started = [];
ipcMain.on('big5_ready', (_event, data) => started.push(data.id));
const errors = [];
dialog.showErrorBox = (title, message) => errors.push({title, message});
const timer = setTimeout(() => { console.error('Profiling launch deadline', errors); app.exit(2); }, 14000);
try {
    require(process.env.MOEB5_PROFILE_TEST_MODE === 'profile' ? '../../scripts/profile-big5' : '../../app/moebius');
} catch (error) { console.error(error); app.exit(1); }
app.whenReady().then(async () => {
    const {waitForWelcome, chooseNew} = require('./welcome-driver');
    await chooseNew(await waitForWelcome());
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
        const win = BrowserWindow.getAllWindows().find(win => started.includes(win.id));
        const profiling = process.env.MOEB5_PROFILE_TEST_MODE === 'profile';
        if (win && !win.webContents.isLoading() && (!profiling || win.webContents.isDevToolsOpened())) {
            const observation = await win.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui => {
                await ui.idle(); const s = ui.session.snapshot(); return {backend:document.body.dataset.backend,
                    controllerReady:true, profileHash:s.state.profileHash, rendering:s.state.rendering,
                    dirty:s.dirty, sourcePath:s.sourcePath, configPath:new URLSearchParams(location.search).get('config')};
            })`);
            const unrelated = new BrowserWindow({show:false});
            await unrelated.loadURL('data:text/html,<title>Unrelated test window</title>');
            await new Promise(resolve => setImmediate(resolve));
            if (errors.length) throw Error(JSON.stringify(errors));
            fs.writeFileSync(process.env.MOEB5_PROFILE_TEST_RESULT, JSON.stringify({...observation,
                devTools:win.webContents.isDevToolsOpened(), userData:app.getPath('userData'),
                softwareSwitch:app.commandLine.hasSwitch('disable-gpu'), unrelatedDevTools:unrelated.webContents.isDevToolsOpened()}));
            clearTimeout(timer); app.exit(0); return;
        }
        await new Promise(resolve => setTimeout(resolve, 40));
    }
    console.error('No ready production profiling workspace', errors); app.exit(3);
}).catch(error => { console.error(error); clearTimeout(timer); app.exit(1); });
