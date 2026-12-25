const {app, contentTracing} = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {fileURLToPath} = require('node:url');

const root = path.resolve(__dirname, '..');
process.chdir(root);
app.setAppPath(root);
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'moeb5-profile-')));
const traces = require('./profile-trace').createTraceRecorder({directory:app.getPath('userData'), contentTracing});
const documentPath = path.resolve(root, 'app/html/document.html');
const seen = new WeakSet();

function isDocument(contents) {
    if (contents.isDestroyed()) return false;
    let loadedPath;
    try { loadedPath = fileURLToPath(contents.getURL()); } catch { return false; }
    return path.relative(documentPath, loadedPath) === '';
}

function openDevToolsForDocument(contents) {
    if (seen.has(contents) || !isDocument(contents)) return;
    seen.add(contents);
    contents.on('before-input-event', (event, input) => {
        if (!isDocument(contents) || !input.control || !input.shift || input.alt || input.meta || input.key !== 'F9') return;
        event.preventDefault();
        if (input.type === 'keyDown' && !input.isAutoRepeat && !input.isComposing) void traces.toggle(contents);
    });
    contents.once('destroyed', () => { void traces.stop(contents); });
    contents.openDevTools({mode:'detach', activate:false});
}

app.on('browser-window-created', (_event, win) => {
    const contents = win.webContents;
    contents.on('did-finish-load', () => openDevToolsForDocument(contents));
    // Cover documents whose load completed before this observer was attached.
    setImmediate(() => openDevToolsForDocument(contents));
});
console.log('PROFILE TRACE READY: focus the artwork and press Ctrl+Shift+F9 to start/stop a trace. No DevTools Record or Save needed.');
require('../app/moebius');
