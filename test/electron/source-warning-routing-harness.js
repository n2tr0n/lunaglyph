const {app, dialog} = require('electron');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
const scratch = fs.mkdtempSync('/tmp/opencode/source-warning-route-');
app.setPath('userData', scratch);
const watchdog = setTimeout(() => { console.error('FAIL source warning watchdog'); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    dialog.showMessageBox = async () => ({response: 1});
    const win = await require('../../app/moebius').new_document_window({backend: 'big5', configPath: process.env.MOEB5_LOCAL_CONFIG});
    win.webContents.on('console-message', (event, level, message) => { if (message.startsWith('PASS ')) console.log(message); });
    fs.writeFileSync(path.join(scratch, 'warning.ans'), Buffer.from([65, 27, 91]));
    fs.writeFileSync(path.join(scratch, 'clean.ans'), Buffer.from('A'));
    const result = await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, 'source-warning-routing-tests.js'))}).run(${JSON.stringify({scratch})})`);
    console.log(result); clearTimeout(watchdog); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
