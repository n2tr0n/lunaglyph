const {app} = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {fileURLToPath} = require('node:url');

const root = path.resolve(__dirname, '..');
process.chdir(root);
app.setAppPath(root);
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'moeb5-profile-')));
const documentPath = path.resolve(root, 'app/html/document.html');
const seen = new WeakSet();

function openDevToolsForDocument(contents) {
    if (seen.has(contents) || contents.isDestroyed()) return;
    let loadedPath;
    try { loadedPath = fileURLToPath(contents.getURL()); } catch { return; }
    if (path.relative(documentPath, loadedPath) !== '') return;
    seen.add(contents);
    contents.openDevTools({mode:'detach', activate:false});
}

app.on('browser-window-created', (_event, win) => {
    const contents = win.webContents;
    contents.on('did-finish-load', () => openDevToolsForDocument(contents));
    // Cover documents whose load completed before this observer was attached.
    setImmediate(() => openDevToolsForDocument(contents));
});
require('../app/moebius');
