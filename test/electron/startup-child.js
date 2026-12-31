// Instrumentation only: production main is loaded before app.ready; real argv is
// left untouched. Native error dialogs are captured to avoid unattended blocking.
const {app, BrowserWindow, dialog, ipcMain, session} = require('electron');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {isPage, waitForWelcome, chooseNew} = require('./welcome-driver');
app.setAppPath(require('node:path').resolve(__dirname, '../..'));
app.setPath('userData', process.env.MOEB5_STARTUP_USER_DATA);
const errors = [];
const unhandled = [], readiness = [], completed = [], readinessMs = [];
const startupViews = new Map();
let welcomeAdmission;
let selectedFromWelcome = false;
const started = Date.now();
const expectation = JSON.parse(process.env.MOEB5_STARTUP_EXPECT);
const welcomeActions = `['welcome-new','welcome-open'].map(id => document.getElementById(id).disabled)`;
if (expectation.checkLoading || expectation.shellFailure || expectation.welcomeOpen === 'ansi' || expectation.crashPath || expectation.welcomeSettings) app.once('ready', () =>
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
let closeOnReady;
ipcMain.on('big5_ready', (event, data) => {
    readiness.push([data.id, 'ready']); readinessMs.push(Date.now()-started);
    if (selectedFromWelcome && !completed.length) {
        const chooser = BrowserWindow.getAllWindows().find(win => isPage(win, 'welcome'));
        assert.ok(chooser, 'Welcome must remain until a selected file opens');
        setImmediate(() => {
            if (!completed.length) assert.equal(chooser.isDestroyed(), false, 'Editor readiness alone must not dismiss Welcome');
        });
    }
    if (expectation.closeOnReady && !closeOnReady) {
        const win = BrowserWindow.fromId(data.id);
        closeOnReady = new Promise(resolve => win.once('closed', resolve));
        // Request Close before the production listener handles this in-flight ready.
        win.close();
    }
});
ipcMain.on('big5_open_complete', (event, data) => completed.push([data.id, data.requestId]));
ipcMain.on('test_welcome_admission', (_event, data) => { welcomeAdmission = data; });
dialog.showErrorBox = (title, message) => errors.push(message);
const {new_document_window, open_file} = require('../../app/moebius');
const initialDefaultPreference = expectation.preservePreferences ? require('json5').parse(fs.readFileSync(require('node:path').join(app.getPath('userData'), 'preferences.json'), 'utf8')) : null;
if (expectation.preReadyOS) app.emit('open-file', {preventDefault() {}}, expectation.preReadyOS); // Linux simulation only, not macOS validation.
let stage = 'waiting for initial window';
let welcomeCreated = false;
app.on('browser-window-created', (_event, win) => {
    if (expectation.withoutEditorPaint && welcomeCreated) {
        const emit = win.emit;
        win.emit = function (event, ...args) {
            return event === 'ready-to-show' ? false : emit.call(this, event, ...args);
        };
    }
    win.webContents.on('did-start-navigation', (_event, url, _inPlace, mainFrame) => {
        if (mainFrame && url.endsWith('/app/html/welcome.html')) welcomeCreated = true;
    });
});
const timeout = setTimeout(() => { console.error('Production startup deadline', {stage, errors, readiness, readinessMs}); app.exit(1); }, 15000);
app.whenReady().then(async () => {
    if (expectation.renamedPreferences) {
        const prefs = require('../../app/prefs');
        const {hash, expected} = expectation.renamedPreferences;
        assert.deepEqual(prefs.readPersonalBanks(hash).favourites, expected);
        prefs.set('nick', 'LunaGlyph artist');
    }
    let welcome;
    if (expectation.welcome) {
        stage = 'waiting for the welcome chooser';
        welcome = await waitForWelcome();
        assert.deepEqual(BrowserWindow.getAllWindows(), [welcome], 'Launch must not pre-create an editor');
        assert.deepEqual(readiness, []);
        assert.deepEqual(welcome.getContentSize(), [720, 600]);
        assert.equal(await welcome.webContents.executeJavaScript('document.title'), 'LunaGlyph');
        if (expectation.startupTheme) {
            assert.equal(require('electron').nativeTheme.themeSource, expectation.startupTheme);
            assert.equal(await welcome.webContents.executeJavaScript(`matchMedia('(prefers-color-scheme: dark)').matches`), true);
        }
        if (expectation.welcomeSettings) {
            stage = 'opening Settings from Welcome';
            const script = source => welcome.webContents.executeJavaScript(source);
            assert.equal(await script(`document.getElementById('welcome-settings').disabled`), false);
            await script(`document.getElementById('welcome-settings').focus(); document.getElementById('welcome-settings').click(); true`);
            const modal = '#big5-settings-modal';
            const wait = async source => {
                while (!await script(source)) await new Promise(resolve => setTimeout(resolve, 20));
            };
            await wait(`!!document.querySelector('${modal} input')`);
            if (expectation.startupTheme) {
                assert.equal(await script(`document.querySelector('[data-settings-theme]').value`), expectation.startupTheme);
                const darkBackground = await script(`getComputedStyle(document.body).backgroundColor`);
                await script(`(() => {
                    const theme = document.querySelector('[data-settings-theme]');
                    theme.value = 'light'; theme.dispatchEvent(new Event('change', {bubbles: true})); return true;
                })()`);
                await wait(`!document.querySelector('[data-settings-theme]').disabled && matchMedia('(prefers-color-scheme: light)').matches`);
                assert.notEqual(await script(`getComputedStyle(document.body).backgroundColor`), darkBackground);
            }
            assert.deepEqual(BrowserWindow.getAllWindows(), [welcome]);
            assert.equal(await script(`document.querySelector('main').inert`), true);
            const menu = require('../../app/menu');
            menu.emit('new_document');
            menu.emit('open');
            if (expectation.settingsOSFile) {
                app.emit('open-file', {preventDefault() {}}, expectation.settingsOSFile);
            }
            await script(`document.querySelector('${modal} input').click(); true`);
            await wait(`document.documentElement.dataset.big5GlyphGuides === 'true'`);
            await script(`document.querySelector('[data-settings-color]').click(); true`);
            await wait(`!!document.querySelector('.gbp-native-sample canvas')`);
            assert.deepEqual(await script(`(() => {const c = document.querySelector('.gbp-native-sample canvas'); return [c.width, c.height];})()`), [10, 20]);
            await script(`(() => {
                const hex = document.querySelector('.gbp-hex input');
                hex.value = '#3B72E8'; hex.dispatchEvent(new Event('input', {bubbles:true}));
                document.querySelector('.gbp-apply').click(); return true;
            })()`);
            await wait(`!document.querySelector('.glyph-border-picker')`);
            assert.equal(await script(`document.querySelector('[data-settings-swatch]').getAttribute('aria-label')`),
                'Current border color #3b72e8');
            if (expectation.welcomeReset) {
                stage = 'resetting Settings from Welcome';
                await script(`document.querySelector('[data-settings-reset]').click(); true`);
                assert.equal(await script(`document.activeElement.hasAttribute('data-settings-cancel')`), true);
                await script(`document.querySelector('[data-settings-reset-confirm]').click(); true`);
                await wait(`!document.querySelector('[data-settings-confirm]')`);
                assert.equal(await script(`document.documentElement.dataset.big5GlyphGuides`), 'false');
                assert.equal(await script(`document.querySelector('[data-settings-swatch]').getAttribute('aria-label')`),
                    'Current border color #b0e8ff');
                assert.equal(await script(`document.querySelector('[data-settings-theme]').value`), 'system');
                assert.equal(require('electron').nativeTheme.themeSource, 'system');
            }
            assert.deepEqual(BrowserWindow.getAllWindows(), [welcome], 'Native launch requests must wait while Settings is open');
            const closing = new Promise(resolve => ipcMain.once('test_welcome_settings_closing', resolve));
            welcome.focus();
            welcome.webContents.sendInputEvent({type:'keyDown', keyCode:'Escape'});
            await closing;
            assert.equal(await script(`document.querySelector('${modal} input').disabled`), true, 'Settings controls lock until Close settles');
            welcome.webContents.send('test_release_welcome_settings_close');
            await wait(`!document.querySelector('${modal}')`);
            assert.equal(await script(`document.activeElement.id`), 'welcome-settings');
            assert.equal(await script(`document.querySelector('main').inert`), false);
        }
        if (expectation.welcomeClose) {
            const closed = new Promise(resolve => welcome.once('closed', () => {
                assert.deepEqual(readiness, [], 'Closing the chooser must not open an editor');
                fs.writeFileSync(process.env.MOEB5_STARTUP_RESULT, JSON.stringify({welcomeClose: expectation.welcomeClose}));
                resolve();
            }));
            if (expectation.welcomeClose === 'button') {
                welcome.focus();
                const {x,y} = await welcome.webContents.executeJavaScript(`(() => {
                    const r = document.getElementById('welcome-close').getBoundingClientRect();
                    return {x:Math.floor(r.x+r.width/2),y:Math.floor(r.y+r.height/2)};
                })()`);
                for (const type of ['mouseDown','mouseUp']) welcome.webContents.sendInputEvent({type,x,y,button:'left',clickCount:1});
            } else {
                welcome.focus();
                welcome.webContents.sendInputEvent({type:'keyDown',keyCode:'Escape'});
            }
            await closed;
            clearTimeout(timeout); app.exit(0); return;
        }
        if (expectation.checkLoading) {
            const view = await welcome.webContents.executeJavaScript(`new Promise(resolve => {
                const image = document.querySelector('#welcome-art');
                if (!(image instanceof HTMLImageElement)) { resolve({error:'Welcome should use a local pre-rendered image'}); return; }
                function sample() {
                    if (!image.complete) { requestAnimationFrame(sample); return; }
                    const canvas = document.createElement('canvas');
                    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(image,0,0);
                    const ink = (x,y,w,h) => ctx.getImageData(x,y,w,h).data.some((v,i) => i % 4 === 0 && v > 0);
                    const actions = [...document.querySelectorAll('footer nav button')].map(button => button.getBoundingClientRect());
                    const first = actions[0], last = actions.at(-1);
                    const centered = Math.abs(first.left + last.right - innerWidth) <= 1 &&
                        Math.abs(first.top + first.bottom - image.getBoundingClientRect().bottom - innerHeight) <= 1;
                    resolve({size:[canvas.width,canvas.height], frame:ink(0,0,640,20), moon:ink(100,140,110,120),
                        reflection:ink(100,300,120,120), title:ink(240,180,180,20), version:ink(490,440,130,20),
                        centered, noNode:typeof require === 'undefined',
                        drag:getComputedStyle(document.querySelector('main')).getPropertyValue('-webkit-app-region'),
                        reveal: getComputedStyle(image).animationTimingFunction,
                        buttons:[...document.querySelectorAll('button,input')].map(node=>[node.id,node.disabled])});
                }
                sample();
            })`);
            assert.deepEqual(view, {size:[640,480],frame:true,moon:true,reflection:true,title:true,version:true,centered:true,noNode:true,drag:'drag',reveal:'steps(24)',
                buttons:[['welcome-new',false],['welcome-open',false],['welcome-settings',false],['welcome-close',false]]});
            welcome.webContents.debugger.attach('1.3');
            try {
                await welcome.webContents.debugger.sendCommand('Emulation.setEmulatedMedia',
                    {features:[{name:'prefers-reduced-motion',value:'reduce'}]});
                assert.deepEqual(await welcome.webContents.executeJavaScript(`(() => {
                    const s = getComputedStyle(document.getElementById('welcome-art'));
                    return [s.animationName, s.clipPath];
                })()`), ['none','none'], 'Reduced motion shows the entire image without a reveal');
            } finally { welcome.webContents.debugger.detach(); }
            const foreign = new BrowserWindow({show:false, webPreferences:{nodeIntegration:true, contextIsolation:false, sandbox:false}});
            try {
                await foreign.loadURL('data:text/html,<title>Unrelated window</title>');
                for (const command of ['welcome_new', 'welcome_open']) {
                    assert.equal(await foreign.webContents.executeJavaScript(`require('electron').ipcRenderer.invoke('${command}')`),
                        false, `An unrelated renderer cannot invoke ${command}`);
                }
                const settingsRead = await foreign.webContents.executeJavaScript(
                    `require('electron').ipcRenderer.invoke('big5_settings_read', {})`);
                assert.equal(settingsRead.error.code, 'UNAUTHORIZED');
            } finally { foreign.destroy(); }
            assert.deepEqual(BrowserWindow.getAllWindows(), [welcome]);
        }
        if (expectation.earlyNew) {
            await welcome.webContents.executeJavaScript(`new Promise(resolve => {
                function holdReveal() {
                    const animation = document.getElementById('welcome-art').getAnimations()[0];
                    if (!animation) { requestAnimationFrame(holdReveal); return; }
                    animation.pause(); animation.currentTime = 0;
                    resolve();
                }
                holdReveal();
            })`);
        }
        if (expectation.menuNewPending) {
            stage = 'waiting for New from the native menu';
            const config = require('../../app/big5/profile-config');
            const load = config.loadLocalConfig;
            let release;
            const gate = new Promise(resolve => { release = resolve; });
            config.loadLocalConfig = async (...args) => {
                await gate;
                return load(...args);
            };
            require('../../app/menu').emit('new_document');
            try {
                while (!await welcome.webContents.executeJavaScript(`document.getElementById('welcome-new').disabled`)) {
                    await new Promise(resolve => setTimeout(resolve, 20));
                }
                assert.equal(await welcome.webContents.executeJavaScript(`document.getElementById('welcome-settings').disabled`), true);
                assert.deepEqual(BrowserWindow.getAllWindows(), [welcome]);
            } finally {
                config.loadLocalConfig = load;
                release();
            }
        } else if (expectation.welcomeOpen) {
            stage = 'opening files from Welcome';
            await checkWelcomeOpen(welcome);
            if (expectation.unsupported || expectation.crashPath) {
                fs.writeFileSync(process.env.MOEB5_STARTUP_RESULT, JSON.stringify({completed, errors}));
                clearTimeout(timeout); app.exit(0); return;
            }
        } else if (expectation.withoutEditorPaint) {
            const dismissed = new Promise(resolve => welcome.once('closed', resolve));
            await chooseNew(welcome);
            await dismissed;
            assert.ok(BrowserWindow.getAllWindows().some(win => isPage(win, 'document') && win.isVisible()),
                'Welcome must leave a visible editor even without ready-to-show');
        } else if (!expectation.settingsOSFile) {
            if (expectation.pickerFolders?.restarted) {
                let pickerOptions;
                const showOpenDialog = dialog.showOpenDialog;
                try {
                    dialog.showOpenDialog = async (_parent, options) => {
                        pickerOptions = options;
                        return {canceled: true, filePaths: []};
                    };
                    await welcome.webContents.executeJavaScript(`document.getElementById('welcome-open').click()`);
                    await waitForWelcomeActions(welcome);
                    assert.equal(pickerOptions?.defaultPath, expectation.pickerFolders.openFolder,
                        'Welcome Open restores the regular Open folder after restarting');
                } finally { dialog.showOpenDialog = showOpenDialog; }
            }
            await chooseNew(welcome);
        }
        if (expectation.closeOnReady) {
            stage = 'waiting for in-flight ready versus Close';
            while (!closeOnReady) await new Promise(resolve => setTimeout(resolve, 20));
            await closeOnReady;
            assert.equal(welcome.isDestroyed(), false, 'A closing editor must not dismiss the chooser on readiness');
            assert.equal(await welcome.webContents.executeJavaScript(`!document.getElementById('welcome-new').disabled`), true);
            await chooseNew(welcome);
        }
    }
    if (expectation.setupError) {
        const prefsFile = require('node:path').join(app.getPath('userData'), 'preferences.json');
        const originalPreferences = fs.readFileSync(prefsFile, 'utf8');
        const deadline = Date.now() + 4000;
        let win, setup;
        while (Date.now() < deadline) {
            win = BrowserWindow.getAllWindows().find(win => isPage(win, 'document'));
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
        if (welcome) {
            assert.equal(welcome.isDestroyed(), false, 'Setup must leave a chooser available for retry');
            assert.deepEqual(await welcome.webContents.executeJavaScript(welcomeActions), [true, true]);
        }
        assert.deepEqual(readiness.filter(([id]) => id === win.id), [[win.id, 'shell']]);
        assert.deepEqual(completed, [], 'Queued Open must remain pending during setup');
        assert.equal(fs.readFileSync(prefsFile, 'utf8'), originalPreferences);
        dialog.showOpenDialog = async () => ({canceled: true, filePaths: []});
        await win.webContents.executeJavaScript(`document.getElementById('big5-setup-choose').click()`);
        await new Promise(resolve => setTimeout(resolve, 30));
        assert.equal(await win.webContents.executeJavaScript(`document.getElementById('big5-setup').hidden`), false);
        assert.equal(fs.readFileSync(prefsFile, 'utf8'), originalPreferences);
        if (expectation.action === 'recover') {
            const dismissed = welcome && new Promise(resolve => welcome.once('closed', resolve));
            dialog.showOpenDialog = async () => ({canceled: false, filePaths: [expectation.recoveryConfig]});
            await win.webContents.executeJavaScript(`document.getElementById('big5-setup-choose').click()`);
            const state = await win.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui=>{await ui.idle();const s=ui.session.snapshot(); return {sourcePath:s.sourcePath,dirty:s.dirty};})`);
            assert.equal(state.sourcePath, expectation.sources?.[0] ?? null); assert.equal(state.dirty, false);
            assert.deepEqual(readiness.filter(([id]) => id === win.id).map(([, kind]) => kind), ['shell', 'ready']);
            assert.equal(completed.filter(([id]) => id === win.id).length, expectation.sources ? 1 : 0);
            if (dismissed) await dismissed;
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
        if (welcome && expectation.action !== 'recover') {
            assert.equal(welcome.isDestroyed(), false, 'A setup failure must not dismiss the chooser');
            await waitForWelcomeActions(welcome);
            const welcomeClosed = new Promise(resolve => welcome.once('closed', resolve)); welcome.close(); await welcomeClosed;
        }
        assert.equal(BrowserWindow.getAllWindows().length, 0);
        assert.equal(welcomeCreated, expectation.welcome);
        assert.deepEqual(unhandled, []); assert.deepEqual(errors, []);
        fs.writeFileSync(process.env.MOEB5_STARTUP_RESULT, JSON.stringify({setup, readiness, completed, unhandled, errors}));
        clearTimeout(timeout); app.exit(0); return;
    }
    const deadline = Date.now() + 12000;
    let states = [];
    while (Date.now() < deadline) {
        const wins = BrowserWindow.getAllWindows().filter(win => win !== welcome);
        if (wins.length === expectation.windows && errors.length === expectation.errors) {
            if (wins.some(win => win.webContents.isLoading())) { await new Promise(resolve => setTimeout(resolve, 20)); continue; }
             for (const win of wins) assert.equal(await win.webContents.executeJavaScript('document.body.dataset.backend'), 'big5', 'Production startup must load the Big5 document shell, not legacy/splash');
             if (expectation.defaultProfile) for (const win of wins) {
                 const query = new URLSearchParams(await win.webContents.executeJavaScript('location.search'));
                   assert.equal(query.get('config'), require('node:path').resolve('app/big5/data/private-slots-default-config.json'), 'Plain startup must select the private-slot default');
             }
             try {
                 stage = 'waiting for initial document readiness';
                 states = await Promise.all(wins.map(win => win.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui=>{await ui.idle(); const s=ui.session.snapshot(); return {backend:document.body.dataset.backend,rows:s.state.rows,sourcePath:s.sourcePath,profileHash:s.state.profileHash,entryCount:ui.session.activeResources().profile.entries().length,setupHidden:document.getElementById('big5-setup').hidden,loaded:Object.keys(require.cache).filter(p=>/legacy-controller|document[\\/]doc\\.js|document[\\/]input|document[\\/]tools/.test(p))};})`)));
                 if (expectation.sources && states.some(s => !expectation.sources.includes(s.sourcePath))) throw Error('Imports pending');
                break;
            } catch { /* Page or queued command still starting; bounded below. */ }
        }
        await new Promise(resolve => setTimeout(resolve, 20));
    }
    if (welcome && !welcome.isDestroyed()) {
        stage = 'waiting for successful handoff to dismiss Welcome';
        await new Promise(resolve => welcome.once('closed', resolve));
    }
    assert.equal(BrowserWindow.getAllWindows().length, expectation.windows);
    assert.equal(welcomeCreated, expectation.welcome, 'Direct file launch must not briefly create the chooser');
    if (welcome) {
        assert.equal(welcome.isDestroyed(), true, 'Editor readiness closes the welcome chooser');
        const readyCount = expectation.closeOnReady || expectation.savedAnsi || expectation.firstPath ? 2 : expectation.windows;
        assert.equal(readiness.filter(([, kind]) => kind === 'ready').length, readyCount);
    }
    assert.equal(errors.length, expectation.errors);
    assert.equal(states.length, expectation.windows);
    if (expectation.welcomeSettings) {
        const doc = BrowserWindow.getAllWindows()[0];
        const expectedBorders = expectation.welcomeReset ? {version:1, visible:false, color:'#b0e8ff'} : {version:1, visible:true, color:'#3b72e8'};
        assert.equal(await doc.webContents.executeJavaScript(`document.documentElement.dataset.big5GlyphGuides`), String(expectedBorders.visible));
        const saved = require('json5').parse(fs.readFileSync(require('node:path').join(app.getPath('userData'), 'preferences.json'), 'utf8'));
        assert.deepEqual(saved.big5_glyph_borders, expectedBorders);
    }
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
        while (!welcomeAdmission && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
        assert.deepEqual(welcomeAdmission, {extra:false, duplicate:false});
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
    if (expectation.pickerFolders) {
        stage = 'checking artwork picker folders';
        await checkArtworkPickerFolders(BrowserWindow.getAllWindows()[0], expectation.pickerFolders);
    }
    for (const requested of expectation.errorPaths || []) assert.ok(errors.some(e => e.includes(requested)));
    assert.equal(Object.keys(require.cache).some(p => /\/discord\.js$|\/touchbar\.js$/.test(p)), false);
    assert.deepEqual(unhandled, []);
    fs.writeFileSync(process.env.MOEB5_STARTUP_RESULT, JSON.stringify({states, errors}));
    clearTimeout(timeout); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(timeout); app.exit(1); });

async function checkArtworkPickerFolders(win, {openFolder, currentFolder, currentArtwork, restarted}) {
    const menu = require('../../app/menu');
    const showOpenDialogSync = dialog.showOpenDialogSync;
    function pick(command, expectedFolder, files) {
        let pickerOptions;
        dialog.showOpenDialogSync = (_parent, options) => {
            pickerOptions = options;
            return files;
        };
        menu.emit(command, win);
        assert.ok(pickerOptions, `${command} must open a picker`);
        assert.equal(pickerOptions.defaultPath, expectedFolder, `${command} starting folder`);
    }
    try {
        pick('open', openFolder);
        if (restarted) {
            pick('open_in_current_window', currentFolder);
            if (process.platform !== 'win32' && process.getuid() !== 0) {
                const mode = fs.statSync(currentFolder).mode;
                fs.chmodSync(currentFolder, 0o000);
                try { pick('open_in_current_window', undefined); }
                finally { fs.chmodSync(currentFolder, mode); }
            }
            fs.unlinkSync(currentArtwork);
            fs.rmdirSync(currentFolder);
            pick('open_in_current_window', undefined);
        } else {
            const opened = new Promise(resolve => {
                function onStatus(event, status) {
                    if (event.sender !== win.webContents || status.sourcePath !== currentArtwork) return;
                    ipcMain.removeListener('big5_session_status', onStatus);
                    resolve();
                }
                ipcMain.on('big5_session_status', onStatus);
            });
            pick('open_in_current_window', undefined, [currentArtwork]);
            await opened;
            pick('open_in_current_window', currentFolder);
            pick('open_in_current_window', currentFolder);
        }
        pick('open', openFolder);
    } finally { dialog.showOpenDialogSync = showOpenDialogSync; }
}

async function checkWelcomeOpen(welcome) {
    assert.deepEqual(await welcome.webContents.executeJavaScript(welcomeActions), [false, false], 'Open must be enabled on Welcome');
    const clickOpen = () => welcome.webContents.executeJavaScript(`(() => {
        const open = document.getElementById('welcome-open');
        open.click(); open.click(); document.getElementById('welcome-new').click();
        return ${welcomeActions};
    })()`);
    let reply, picks = 0;
    dialog.showOpenDialog = (parent, options) => {
        assert.equal(parent, welcome);
        assert.deepEqual(options.filters, [{name: 'Big5 artwork', extensions: ['ans']}]);
        assert.deepEqual(options.properties, ['openFile', 'multiSelections']);
        picks++;
        return new Promise(resolve => { reply = resolve; });
    };
    async function beginPick() {
        assert.deepEqual(await clickOpen(), [true, true], 'Open must be enabled and gate both actions while pending');
        while (!reply) await new Promise(resolve => setTimeout(resolve, 20));
        const chosen = reply;
        reply = null;
        return chosen;
    }
    if (expectation.welcomeOpen === 'ansi') {
        const cancel = await beginPick();
        while (!welcomeAdmission) await new Promise(resolve => setTimeout(resolve, 20));
        assert.deepEqual(welcomeAdmission, {extra:false, duplicate:false, newWhileOpen:false});
        assert.deepEqual(BrowserWindow.getAllWindows(), [welcome], 'The picker must not pre-create an editor');
        cancel({canceled: true, filePaths: []});
        await waitForWelcomeActions(welcome);
        assert.deepEqual(BrowserWindow.getAllWindows(), [welcome], 'Cancel must leave just Welcome');
        assert.deepEqual(errors, []);
    }
    const choose = await beginPick();
    assert.equal(picks, expectation.welcomeOpen === 'ansi' ? 2 : 1);
    let files = expectation.sources || [expectation.unsupported || expectation.crashPath];
    if (expectation.missing) files = [expectation.missing, ...files, files[0]];
    if (expectation.savedAnsi) {
        // Save a valid ANSI file with the same real resources as the editor that will reopen it.
        const editor = await new_document_window();
        const saved = await editor.webContents.executeJavaScript(`require('../big5/controller').ready.then(async ui =>
            (await ui.handleCommand({type:'saveAs',destination:${JSON.stringify(expectation.savedAnsi)}})).ok)`);
        assert.equal(saved, true);
        const closed = new Promise(resolve => editor.once('closed', resolve));
        editor.close(); await closed;
        files = [expectation.savedAnsi];
    }
    if (expectation.welcomeOpen === 'existing') {
        const editor = await open_file(expectation.sources[0]);
        await editor.webContents.executeJavaScript(`require('../big5/controller').ready.then(ui => ui.idle())`);
        assert.equal(welcome.isDestroyed(), false, 'An unrelated open must not dismiss a busy chooser');
        const focused = new Promise(resolve => {
            editor.hide();
            editor.once('focus', resolve);
        });
        choose({canceled: false, filePaths: files});
        await focused;
        return;
    }
    if (expectation.firstPath) {
        const config = require('../../app/big5/profile-config');
        const load = config.loadLocalConfig;
        let loads = 0, release;
        const held = new Promise(resolve => { release = resolve; });
        config.loadLocalConfig = async (...args) => {
            if (++loads === 2) await held;
            return load(...args);
        };
        const dismissed = new Promise(resolve => welcome.once('closed', resolve));
        const prematureQuit = () => {
            console.error('App quit before the rest of the selected files could open');
            app.exit(1);
        };
        app.once('before-quit', prematureQuit);
        selectedFromWelcome = true;
        choose({canceled: false, filePaths: [expectation.firstPath, ...files]});
        await dismissed;
        const [first] = BrowserWindow.getAllWindows();
        assert.equal(BrowserWindow.getAllWindows().length, 1, 'Second editor is still waiting on configuration');
        const closed = new Promise(resolve => first.once('closed', resolve));
        first.close(); await closed;
        config.loadLocalConfig = load;
        release();
        return;
    }
    const readingForCrash = expectation.crashPath && new Promise(resolve => {
        ipcMain.once('test_welcome_open_read_pending', ({sender}) => resolve(sender));
    });
    selectedFromWelcome = true;
    choose({canceled: false, filePaths: files});
    if (expectation.unsupported) {
        await waitForWelcomeActions(welcome);
        assert.equal(completed.length, 0, 'Unsupported formats must be rejected before creating an editor request');
        assert.equal(BrowserWindow.getAllWindows().length, 1, 'Unsupported formats leave only Welcome open');
        assert.equal(errors.length, 1);
        assert.ok(errors[0].includes('UNSUPPORTED_FORMAT'));
        return;
    }
    if (readingForCrash) {
        const editor = await readingForCrash;
        const gone = new Promise(resolve => editor.once('render-process-gone', resolve));
        editor.forcefullyCrashRenderer();
        await gone;
        await waitForWelcomeActions(welcome);
        assert.equal(completed.length, 0);
        assert.equal(welcome.isDestroyed(), false, 'Editor renderer exit must leave Welcome usable');
        assert.deepEqual(BrowserWindow.getAllWindows(), [welcome], 'Remove the crashed editor');
        assert.equal(errors.length, 1);
        assert.ok(errors[0].includes('EDITOR_EXITED'));
        assert.deepEqual(unhandled, []);
    }
}

async function waitForWelcomeActions(welcome) {
    while ((await welcome.webContents.executeJavaScript(welcomeActions)).some(Boolean)) {
        await new Promise(resolve => setTimeout(resolve, 20));
    }
}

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
        return {policy:rendering.supplement?.policyId,visibleGlyphs:catalog.all.filter(e=>e.available&&!e.privateSlot).length,hk:catalog.umingHK?.length ?? 0,slots:catalog.privateSlots.length};
    })`);
    assert.deepEqual(info,{policy:'observed-ptt-digits-defined-private-slots-v1',visibleGlyphs:19597,hk:0,slots:151});
}
