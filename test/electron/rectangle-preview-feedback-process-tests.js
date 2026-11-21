const path = require('node:path'), fs = require('node:fs');
const {app} = require('electron');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
app.setPath('userData', fs.mkdtempSync('/tmp/opencode/rectangle-preview-feedback-'));
const watchdog = setTimeout(() => { console.error('Rectangle preview feedback timeout; STOP and diagnose'); app.exit(1); },115000);
app.whenReady().then(async () => {
    const win = await require('../../app/moebius').new_document_window({backend:'big5',configPath:path.resolve('app/big5/data/default-config.json')});
    win.webContents.on('console-message', (event, level, message) => { if (message.startsWith('PASS:')) console.log(message.replaceAll('Draw', 'Rectangle')); });
    await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname,'draw-preview-feedback-tests.js'))}).run({family:'rectangle'})`);
    await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname,'line-control-lifecycle-tests.js'))}).run({family:'rectangle'})`);
    win.destroy(); clearTimeout(watchdog); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
