// Instrumentation only: production main is loaded before app.ready; real argv is
// left untouched. Native error dialogs are captured to avoid unattended blocking.
const {app, BrowserWindow, dialog, ipcMain, session} = require('electron');
const fs = require('node:fs');
const assert = require('node:assert/strict');
app.setAppPath(require('node:path').resolve(__dirname, '../..'));
app.setPath('userData', process.env.MOEB5_STARTUP_USER_DATA);
const errors = [];
const unhandled = [], readiness = [], completed = [], readinessMs = [];
const startupViews = new Map();
const started = Date.now();
const expectation = JSON.parse(process.env.MOEB5_STARTUP_EXPECT);
if (expectation.checkLoading || expectation.shellFailure) app.once('ready', () =>
    session.defaultSession.setPreloads([require('node:path').join(__dirname, 'startup-loading-preload.js')]));
process.on('unhandledRejection', error => unhandled.push(error.message));
ipcMain.on('big5_shell_ready', (event, data) => {
    readiness.push([data.id, 'shell']); readinessMs.push(Date.now()-started);
});
if (expectation.checkLoading) ipcMain.on('test_startup_resources_pending', ({sender}) => {
    const win = BrowserWindow.fromWebContents(sender);
    if (!win || startupViews.has(win.id)) return;
    startupViews.set(win.id, sender.executeJavaScript(`new Promise(resolve => {
        function sample() {
            if (![...document.styleSheets].some(sheet => sheet.href?.endsWith('/big5.css'))) {
                requestAnimationFrame(sample); return;
            }
            const loading = document.getElementById('big5-loading'), chooser = document.getElementById('big5-setup-choose');
            resolve({chooser: !!chooser.getClientRects().length, message: loading?.getClientRects().length ? loading.textContent : null,
                height: document.getElementById('toolbar').getBoundingClientRect().height});
        }
        requestAnimationFrame(sample);
    })`).catch(error => ({error: error.message})).finally(() => {
        if (!sender.isDestroyed()) sender.send('test_release_startup_resources');
    }));
});
ipcMain.on('big5_ready', (event, data) => {readiness.push([data.id, 'ready']); readinessMs.push(Date.now()-started);});
ipcMain.on('big5_open_complete', (event, data) => completed.push([data.id, data.requestId]));
dialog.showErrorBox = (title, message) => errors.push(message);
require('../../app/moebius');
const initialDefaultPreference = expectation.preservePreferences ? require('json5').parse(fs.readFileSync(require('node:path').join(app.getPath('userData'), 'preferences.json'), 'utf8')) : null;
if (expectation.preReadyOS) app.emit('open-file', {preventDefault() {}}, expectation.preReadyOS); // Linux simulation only, not macOS validation.
let stage = 'waiting for initial window';
const timeout = setTimeout(() => { console.error('Production startup deadline', {stage, errors, readiness, readinessMs}); app.exit(1); }, 15000);
app.whenReady().then(async () => {
    if (expectation.setupError) {
        const prefsFile = require('node:path').join(app.getPath('userData'), 'preferences.json');
        const originalPreferences = fs.readFileSync(prefsFile, 'utf8');
        const deadline = Date.now() + 4000;
        let win, setup;
        while (Date.now() < deadline) {
            win = BrowserWindow.getAllWindows()[0];
            if (win && !win.webContents.isLoading()) {
                setup = await win.webContents.executeJavaScript(`(() => {const e=document.getElementById('big5-setup-error'); return e && {error:e.textContent,hidden:document.getElementById('big5-setup').hidden,disabled:document.getElementById('big5-setup-choose').disabled,panel:!!document.getElementById('big5-bank-host')};})()`);
                if (setup?.error) break;
            }
            await new Promise(resolve => setTimeout(resolve, 20));
        }
        assert.ok(win, 'Invalid selected configuration must still create a production window');
        if (expectation.setupErrorIncludes) assert.ok(setup?.error?.includes(expectation.setupError), `Expected resource error in setup, got ${setup?.error}`);
        else assert.equal(setup?.error, expectation.setupError, 'Exact selection error must reach setup');
        assert.equal(setup.hidden, false); assert.equal(setup.disabled, false); assert.equal(setup.panel, false, 'Lower-priority resources must not load a session');
        assert.equal(await win.webContents.executeJavaScript(`!!document.getElementById('big5-loading')?.getClientRects().length`), false);
        assert.equal(win.isVisible(), true);
        assert.deepEqual(readiness.filter(([id]) => id === win.id), [[win.id, 'shell']]);
        assert.deepEqual(completed, [], 'Queued Open must remain pending during setup');
        assert.equal(fs.readFileSync(prefsFile, 'utf8'), originalPreferences);
        dialog.showOpenDialog = async () => ({canceled: true, filePaths: []});
        await win.webContents.executeJavaScript(`document.getElementById('big5-setup-choose').click()`);
        await new Promise(resolve => setTimeout(resolve, 30));
        assert.equal(await win.webContents.executeJavaScript(`document.getElementById('big5-setup').hidden`), false);
        assert.equal(fs.readFileSync(prefsFile, 'utf8'), originalPreferences);
        if (expectation.action === 'recover') {
            dialog.showOpenDialog = async () => ({canceled: false, filePaths: [expectation.recoveryConfig]});
            await win.webContents.executeJavaScript(`document.getElementById('big5-setup-choose').click()`);
            const state = await win.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui=>{await ui.idle();const s=ui.session.snapshot(); return {sourcePath:s.sourcePath,dirty:s.dirty};})`);
            assert.equal(state.sourcePath, expectation.sources[0]); assert.equal(state.dirty, false);
            assert.deepEqual(readiness.filter(([id]) => id === win.id).map(([, kind]) => kind), ['shell', 'ready']);
            assert.equal(completed.filter(([id]) => id === win.id).length, 1);
            const remembered = require('json5').parse(fs.readFileSync(prefsFile, 'utf8'));
            assert.equal(remembered.big5_default_config_path, fs.realpathSync(expectation.recoveryConfig));
            assert.deepEqual(remembered.sentinel, {preserve: true});
            const next = await require('../../app/moebius').new_document_window();
            if (process.env.MOEB5_LOCAL_CONFIG) {
                const nextSetup = await next.webContents.executeJavaScript(`document.getElementById('big5-setup-error').textContent`);
                assert.equal(nextSetup, expectation.setupError, 'Ordinary New must retain invalid environment precedence');
            } else {
                const blank = await next.webContents.executeJavaScript(`require('../big5/controller').ready.then(ui=>({rows:ui.session.snapshot().state.rows,source:ui.session.snapshot().sourcePath}))`);
                assert.deepEqual(blank, {rows:23, source:null});
            }
            const nextClosed = new Promise(resolve => next.once('closed', resolve)); next.close(); await nextClosed;
        }
        const closed = new Promise(resolve => win.once('closed', resolve)); win.close(); await closed;
        assert.equal(BrowserWindow.getAllWindows().length, 0);
        assert.deepEqual(unhandled, []); assert.deepEqual(errors, []);
        fs.writeFileSync(process.env.MOEB5_STARTUP_RESULT, JSON.stringify({setup, readiness, completed, unhandled, errors}));
        clearTimeout(timeout); app.exit(0); return;
    }
    const deadline = Date.now() + 12000;
    let states = [];
    while (Date.now() < deadline) {
        const wins = BrowserWindow.getAllWindows();
        if (wins.length === expectation.windows && errors.length === expectation.errors) {
            if (wins.some(win => win.webContents.isLoading())) { await new Promise(resolve => setTimeout(resolve, 20)); continue; }
             for (const win of wins) assert.equal(await win.webContents.executeJavaScript('document.body.dataset.backend'), 'big5', 'Production startup must load the Big5 document shell, not legacy/splash');
             if (expectation.defaultProfile) for (const win of wins) {
                 const query = new URLSearchParams(await win.webContents.executeJavaScript('location.search'));
                   assert.equal(query.get('config'), require('node:path').resolve('app/big5/data/private-slots-default-config.json'), 'Plain startup must select the private-slot default');
             }
             try {
                 stage = 'waiting for initial document readiness';
                 states = await Promise.all(wins.map(win => win.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui=>{await ui.idle(); const s=ui.session.snapshot(); return {backend:document.body.dataset.backend,rows:s.state.rows,sourcePath:s.sourcePath,projectPath:s.projectPath,profileHash:s.state.profileHash,entryCount:ui.session.activeResources().profile.entries().length,setupHidden:document.getElementById('big5-setup').hidden,loaded:Object.keys(require.cache).filter(p=>/legacy-controller|document[\\/]doc\\.js|document[\\/]input|document[\\/]tools/.test(p))};})`)));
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
    if (expectation.defaultProfile) {
        for (const state of states) {
            assert.equal(state.profileHash, expectation.defaultProfile, 'Plain startup must use the desktop-approved profile rather than an old remembered profile');
            assert.equal(state.entryCount, expectation.defaultEntries);
            assert.equal(state.setupHidden, true, 'Normal startup must not require configuration selection');
        }
        stage = 'checking initial glyph coverage';
        for (const win of BrowserWindow.getAllWindows()) await checkExpandedPolicy(win);
    }
    if (expectation.digitHex) {
        const observed = await BrowserWindow.getAllWindows()[0].webContents.executeJavaScript(`require('../big5/controller').ready.then(ui=>{
            const {state}=ui.session.snapshot(), {profile}=ui.session.activeResources();
            return {hex:Buffer.from(state.source.bytesBase64,'base64').toString('hex'),
                bytes:state.cells[0].bytes, unicode:profile.lookup(state.cells[0].bytes).unicode,
                foregrounds:state.cells.slice(0,2).map(cell=>cell.fg), rightOwner:state.cells[1].owner};
        })`);
        assert.deepEqual(observed, {hex:expectation.digitHex, bytes:[0x98,0x41], unicode:'❶', foregrounds:[1,2], rightOwner:0});
    }
    if (expectation.checkLoading) {
        const first = BrowserWindow.getAllWindows()[0];
        await checkLoading(first);
        stage = 'checking loading on New from the default editor';
        await first.webContents.executeJavaScript(`require('electron').ipcRenderer.send('new_document', {id: ${first.id}}); true`);
        let next;
        while (!next && Date.now() < deadline) {
            next = BrowserWindow.getAllWindows().find(win => win.id !== first.id && startupViews.has(win.id));
            if (!next) await new Promise(resolve => setTimeout(resolve, 20));
        }
        assert.ok(next, 'New must create a second editor');
        await checkLoading(next);
    }
    if (expectation.checkNew) {
        stage = 'opening and checking New';
        assert.ok(process.env.MOEB5_LOCAL_CONFIG, 'New scenario starts with an explicit environment config');
        delete process.env.MOEB5_LOCAL_CONFIG;
        const next = await require('../../app/moebius').new_document_window();
        const profileHash = await next.webContents.executeJavaScript(`require('../big5/controller').ready.then(ui=>ui.session.snapshot().state.profileHash)`);
        assert.equal(profileHash, expectation.checkNew);
        await checkExpandedPolicy(next);
        const closed = new Promise(resolve => next.once('closed', resolve)); next.close(); await closed;
    }
    if (expectation.preservePreferences) {
        const saved = require('json5').parse(fs.readFileSync(require('node:path').join(app.getPath('userData'), 'preferences.json'), 'utf8'));
        assert.deepEqual(saved.sentinel, initialDefaultPreference.sentinel);
        assert.deepEqual(saved.big5_default_config_path, initialDefaultPreference.big5_default_config_path, 'Do not migrate preferences to achieve the application default');
    }
    if (expectation.sources) assert.deepEqual(states.map(s => s.sourcePath).sort(), expectation.sources.sort());
    else if (expectation.windows) assert.equal(states[0].rows, 23);
    for (const requested of expectation.errorPaths || []) assert.ok(errors.some(e => e.includes(requested)));
    assert.equal(Object.keys(require.cache).some(p => /\/discord\.js$|\/touchbar\.js$/.test(p)), false);
    assert.deepEqual(unhandled, []);
    fs.writeFileSync(process.env.MOEB5_STARTUP_RESULT, JSON.stringify({states, errors}));
    clearTimeout(timeout); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(timeout); app.exit(1); });

async function checkLoading(win) {
    const loading = await startupViews.get(win.id);
    assert.equal(loading?.chooser, false, `No configuration chooser during normal loading: ${JSON.stringify(loading)}`);
    assert.equal(loading.message, 'Loading editor…');
    assert.equal(loading.height, 58, 'Loading uses a compact toolbar');
    const ready = await win.webContents.executeJavaScript(`require('../big5/controller').ready.then(ui=>({
        loading: !!document.getElementById('big5-loading').getClientRects().length,
        chooser: !!document.getElementById('big5-setup-choose').getClientRects().length,
        blocked: ui.session.snapshot().blockedReasons,
        canvas: !!document.querySelector('#ice_color_container canvas')
    }))`);
    assert.deepEqual(ready, {loading:false, chooser:false, blocked:[], canvas:true});
}

async function checkExpandedPolicy(win) {
    const info = await win.webContents.executeJavaScript(`require('../big5/controller').ready.then(ui=>{
        const {profile,renderer,rendering}=ui.session.activeResources();
        const catalog=require('../big5/character-banks').createCharacterCatalog({profile,glyphStatus:renderer.glyphStatus,rendering});
        return {policy:rendering.supplement?.policyId,visibleGlyphs:catalog.all.filter(e=>e.available&&!e.privateSlot).length,hk:catalog.umingHK.length,slots:catalog.privateSlots.length};
    })`);
    assert.deepEqual(info,{policy:'observed-ptt-digits-defined-hk-private-slots-v1',visibleGlyphs:19726,hk:129,slots:151});
}
