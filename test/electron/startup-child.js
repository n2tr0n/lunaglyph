// Instrumentation only: production main is loaded before app.ready; real argv is
// left untouched. Native error dialogs are captured to avoid unattended blocking.
const {app, BrowserWindow, dialog} = require('electron');
const fs = require('node:fs');
const assert = require('node:assert/strict');
app.setAppPath(require('node:path').resolve(__dirname, '../..'));
app.setPath('userData', process.env.MOEB5_STARTUP_USER_DATA);
const errors = [];
dialog.showErrorBox = (title, message) => errors.push(message);
require('../../app/moebius');
const expectation = JSON.parse(process.env.MOEB5_STARTUP_EXPECT);
if (expectation.preReadyOS) app.emit('open-file', {preventDefault() {}}, expectation.preReadyOS); // Linux simulation only, not macOS validation.
const timeout = setTimeout(() => { console.error('Production startup deadline', errors); app.exit(1); }, 15000);
app.whenReady().then(async () => {
    const deadline = Date.now() + 12000;
    let states = [];
    while (Date.now() < deadline) {
        const wins = BrowserWindow.getAllWindows();
        if (wins.length === expectation.windows && errors.length === expectation.errors) {
            if (wins.some(win => win.webContents.isLoading())) { await new Promise(resolve => setTimeout(resolve, 20)); continue; }
            for (const win of wins) assert.equal(await win.webContents.executeJavaScript('document.body.dataset.backend'), 'big5', 'Production startup must load the Big5 document shell, not legacy/splash');
            try {
                states = await Promise.all(wins.map(win => win.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui=>{await ui.idle(); const s=ui.session.snapshot(); return {backend:document.body.dataset.backend,rows:s.state.rows,sourcePath:s.sourcePath,projectPath:s.projectPath,loaded:Object.keys(require.cache).filter(p=>/legacy-controller|document[\\/]doc\\.js|document[\\/]input|document[\\/]tools/.test(p))};})`)));
                if (expectation.sources && states.some(s => !expectation.sources.includes(s.sourcePath))) throw Error('Imports pending');
                break;
            } catch { /* Page or queued command still starting; bounded below. */ }
        }
        await new Promise(resolve => setTimeout(resolve, 20));
    }
    assert.equal(BrowserWindow.getAllWindows().length, expectation.windows);
    assert.equal(errors.length, expectation.errors);
    assert.equal(states.length, expectation.windows);
    for (const state of states) { assert.equal(state.backend, 'big5'); assert.deepEqual(state.loaded, []); }
    if (expectation.sources) assert.deepEqual(states.map(s => s.sourcePath).sort(), expectation.sources.sort());
    else if (expectation.windows) assert.equal(states[0].rows, 23);
    for (const requested of expectation.errorPaths || []) assert.ok(errors.some(e => e.includes(requested)));
    assert.equal(Object.keys(require.cache).some(p => /\/discord\.js$|\/touchbar\.js$/.test(p)), false);
    fs.writeFileSync(process.env.MOEB5_STARTUP_RESULT, JSON.stringify({states, errors}));
    clearTimeout(timeout); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(timeout); app.exit(1); });
