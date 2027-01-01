const {app, BrowserWindow, Menu, ipcMain} = require('electron');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
const args = process.argv.slice(2);
const options = {};
for (let i = 0; i < args.length; i += 2) {
    assert.ok(['--config', '--phase', '--user-data'].includes(args[i]) && args[i + 1] && !options[args[i]], 'explicit unique harness arguments');
    options[args[i]] = args[i + 1];
}
const phase = options['--phase'];
assert.ok(!phase && !options['--user-data'] || ['write', 'read'].includes(phase) && options['--user-data'], 'phase requires isolated user data');
app.setPath('userData', phase ? path.resolve(options['--user-data']) : fs.mkdtempSync('/tmp/opencode/moeb5-settings-'));
const configPath = path.resolve(options['--config'] || process.env.MOEB5_LOCAL_CONFIG);
const artifacts = path.resolve(process.env.MOEB5_SETTINGS_TEST_ARTIFACTS || '.superpowers/sdd/2026-10-25-glyph-border-settings-implementation/panel-A/default');
const timer = setTimeout(() => { console.error('Settings timeout; STOP'); app.exit(1); }, 120000);
const wait = async fn => { const until = Date.now() + 4000; while (!await fn()) { assert.ok(Date.now() < until, 'bounded settings condition'); await new Promise(r => setTimeout(r, 10)); } };
app.whenReady().then(async () => {
    fs.mkdirSync(artifacts, {recursive: true});
    const prefs = require('../../app/prefs');
    const preferenceFile = path.join(app.getPath('userData'), 'preferences.json');
    const preferenceBytes = () => fs.existsSync(preferenceFile) ? fs.readFileSync(preferenceFile) : null;
    let readGate, failRead = false, modalGate, failModal = false, modalGateId, enteredModalGate;
    const register = ipcMain.handle;
    ipcMain.handle = function(channel, handler) {
        return register.call(this, channel, channel === 'big5_settings_read' ? async (...request) => {
            if (readGate) await readGate;
            if (failRead) { failRead = false; return {ok: false, error: {code: 'GLYPH_BORDER_SAVE_FAILED', message: 'Test-owned initial read failure'}}; }
            return handler(...request);
        } : channel === 'big5_settings_modal' ? async (...request) => {
            if (request[1].open && modalGate && (!modalGateId || request[1].id === modalGateId)) { enteredModalGate?.(); await modalGate; }
            if (request[1].open && failModal) { failModal = false; return {ok: false, error: {code: 'UNAUTHORIZED', message: 'Test-owned admission rejection'}}; }
            return handler(...request);
        } : handler);
    };
    const remember = prefs.rememberGlyphBorderSettings;
    let gate, rejectWrite = false, rejectNextWrite = false, settingsWrites = 0, settingsWriteFailures = 0;
    prefs.rememberGlyphBorderSettings = async (...request) => {
        settingsWrites++;
        if (gate) await gate.promise;
        if (rejectWrite || rejectNextWrite) { rejectNextWrite = false; settingsWriteFailures++; throw Object.assign(Error('Test-owned persistence rejection'), {code: 'GLYPH_BORDER_SAVE_FAILED'}); }
        return remember(...request);
    };
    const menuModule = require('../../app/menu'), menus = new Map(), build = menuModule.document_menu;
    menuModule.document_menu = function(win, ...rest) { const menu = build.call(this, win, ...rest); menus.set(win.id, menu); return menu; };
    const Module = require('node:module'), load = Module._load;
    Module._load = function(request, parent, ...rest) {
        const result = load.call(this, request, parent, ...rest);
        if (request !== 'electron' || parent?.filename !== path.resolve('app/window.js')) return result;
        return {...result, BrowserWindow: class extends BrowserWindow {
            constructor(options) { super({...options, webPreferences: {...options.webPreferences, preload: path.resolve(__dirname, 'freehand-fault-preload.js')}}); }
        }};
    };
    let main;
    try { main = require('../../app/moebius'); } finally { Module._load = load; }
    const owned = new Set();
    const create = async config => { const win = await main.new_document_window({configPath: config}); owned.add(win); win.webContents.on('console-message', (event, level, message) => { if (message.includes('diagnostic') || message.startsWith('PASS: Settings')) console.log(message); }); return win; };
    const invoke = async (win, method, value) => {
        win.show(); win.focus(); await wait(() => win.isFocused());
        try { return await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, 'settings-tests.js'))})[${JSON.stringify(method)}](${JSON.stringify(value)})`); }
        catch (error) {
            console.error('Settings test context:', JSON.stringify({window: win.id, method, settingsEnabled: menus.get(win.id)?.getMenuItemById('settings')?.enabled,
                dom: await win.webContents.executeJavaScript(`({dialog:document.getElementById('big5-settings-modal')?.getAttribute('aria-label'),feedback:document.getElementById('big5-settings-feedback')?.textContent,setup:document.getElementById('big5-setup-error')?.textContent})`)}));
            throw error;
        }
    };
    ipcMain.handle('settings_test_input', async (event, request) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        assert.ok(owned.has(win)); assert.equal(event.senderFrame, event.sender.mainFrame);
        if (request.kind === 'menu') {
            const item = menus.get(win.id).getMenuItemById(request.id); assert.ok(item, request.id);
            if (request.checked !== undefined) item.checked = !request.checked;
            item.click(item); return;
        }
        if (request.kind === 'native') { win.send('big5_command', request.command); return; }
        if (request.kind === 'nativeBurst') { for (const command of request.commands) win.send('big5_command', command); return; }
        if (request.kind === 'menuState') {
            const item = menus.get(win.id).getMenuItemById(request.id); return item ? {enabled: item.enabled, checked: item.checked, label: item.label, submenu: !!item.submenu} : null;
        }
        if (request.kind === 'settingsAuthority') return {snapshot: prefs.readGlyphBorderSettings(),
            preferences: require('json5').parse(preferenceBytes().toString())};
        if (request.kind === 'rejectNextSettingsWrite') { rejectNextWrite = true; return; }
        if (!win.webContents.debugger.isAttached()) win.webContents.debugger.attach('1.3');
        assert.equal(win.isFocused(), true, 'trusted input targets focused test-owned window');
        if (request.kind === 'mouse') return win.webContents.debugger.sendCommand('Input.dispatchMouseEvent', request.params);
        if (request.kind === 'key') return win.webContents.debugger.sendCommand('Input.dispatchKeyEvent', request.params);
        if (request.kind === 'composition') return win.webContents.debugger.sendCommand('Input.imeSetComposition', {text: request.text, selectionStart: 0, selectionEnd: request.text.length});
        if (request.kind === 'compositionCommit') return win.webContents.debugger.sendCommand('Input.insertText', {text: ''});
        throw Error('Unknown test-owned input');
    });
    console.log(JSON.stringify({configPath, display: process.env.DISPLAY, xauthority: process.env.XAUTHORITY, userData: app.getPath('userData'), configHash: crypto.createHash('sha256').update(fs.readFileSync(configPath)).digest('hex')}));
    const configurationIdentity = JSON.parse(fs.readFileSync(configPath));
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.resolve(path.dirname(configPath), configurationIdentity.fontPath))).digest('hex'), 'fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2');
    const resourceIdentity = async win => {
        const identity = await invoke(win, 'ready');
        assert.equal(identity.profileHash, configurationIdentity.profileHash);
        assert.equal(identity.rendering.fontHash, 'fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2');
        assert.equal(identity.rendering.faceIndex, 0); assert.equal(identity.rendering.cellWidth, 10); assert.equal(identity.rendering.cellHeight, 20);
        const geometryVersion = configurationIdentity.observedGlyphPolicy === 'observed-ptt-digits-defined-private-slots-v1' ?
            'ptt-drawing-v1' : 'converter-shapes-v1';
        assert.equal(identity.rendering.baselinePx, 17); assert.equal(identity.rendering.geometryVersion, geometryVersion);
        assert.equal(identity.rendering.runtimeFingerprint, 'linux-electron-45.8.3-chrome-156.0.8078.159-software');
        assert.deepEqual(identity.rendering.palette, require('../big5/helpers').palette);
        console.log('RESOURCE:', JSON.stringify(identity));
    };
    const panelFocusChecks = async () => {
        const win = await create(configPath); await resourceIdentity(win);
        assert.equal(preferenceBytes(), null, 'startup regression begins with missing preferences');
        await invoke(win, 'startupDefault');
        assert.equal(preferenceBytes(), null, 'reading default-off settings does not create a saved preference file');
        for (const failure of [false, true]) {
            const before = prefs.readGlyphBorderSettings(), disk = preferenceBytes();
            rejectWrite = failure;
            try { console.log(await invoke(win, 'panelToggleFocus', {failure})); }
            finally { rejectWrite = false; }
            if (failure) {
                assert.deepEqual(prefs.readGlyphBorderSettings(), before);
                assert.deepEqual(preferenceBytes(), disk);
            } else {
                await invoke(win, 'togglePanel'); await invoke(win, 'visibilitySettled');
                assert.deepEqual(prefs.readGlyphBorderSettings().settings, before.settings, 'restore owned test checkbox after successful focus check');
            }
        }
        if (BrowserWindow.getAllWindows().length > 1) { win.destroy(); owned.delete(win); }
    };
    if (process.env.MOEB5_SETTINGS_REGRESSION === 'theme') {
        const {nativeTheme} = require('electron');
        const first = await create(configPath), second = await create(configPath);
        await invoke(first, 'openPanel');
        assert.equal(nativeTheme.themeSource, 'system');
        assert.equal((await invoke(first, 'themeState')).choice, 'system');
        const artwork = await invoke(first, 'themeArtwork');
        const schemes = {};
        for (const theme of ['dark', 'light']) {
            await invoke(first, 'chooseTheme', theme);
            await wait(() => nativeTheme.themeSource === theme);
            await invoke(second, 'checkThemeScheme', theme);
            await invoke(first, 'checkThemeScheme', theme);
            schemes[theme] = await invoke(first, 'themeState');
            assert.equal(schemes[theme].choice, theme);
        }
        assert.notEqual(schemes.dark.toolbar, schemes.light.toolbar);
        assert.notEqual(schemes.dark.panel, schemes.light.panel);
        assert.deepEqual(await invoke(first, 'themeArtwork'), artwork);
        await invoke(first, 'chooseTheme', 'dark');
        await wait(() => nativeTheme.themeSource === 'dark');
        await invoke(first, 'resetTheme');
        await wait(() => nativeTheme.themeSource === 'system');
        assert.equal((await invoke(first, 'themeState')).choice, 'system');
        console.log('PASS: theme choices, live updates across editor windows, unchanged PNG and reset');
        for (const win of BrowserWindow.getAllWindows()) win.destroy();
        clearTimeout(timer); app.exit(0); return;
    }
    if (process.env.MOEB5_SETTINGS_REGRESSION === 'panel-focus') {
        await panelFocusChecks();
        for (const window of BrowserWindow.getAllWindows()) window.destroy();
        clearTimeout(timer); app.exit(0); return;
    }
    if (process.env.MOEB5_SETTINGS_REGRESSION === 'panel') {
        const win = await create(configPath); await resourceIdentity(win);
        console.log(await invoke(win, 'panelFlow'));
        for (const window of BrowserWindow.getAllWindows()) window.destroy();
        clearTimeout(timer); app.exit(0); return;
    }
    if (phase) {
        const win = await create(configPath);
        await resourceIdentity(win);
        const expected = {version: 1, visible: false, color: '#2468ac'};
        if (phase === 'write') {
            await invoke(win, 'openDraft', expected.color); await invoke(win, 'apply'); await invoke(win, 'closedModal');
            if (prefs.readGlyphBorderSettings().settings.visible !== expected.visible) {
                await invoke(win, 'togglePanel'); await invoke(win, 'visibilitySettled');
            }
            await wait(() => prefs.readGlyphBorderSettings().settings.visible === false);
        }
        await invoke(win, 'committed', expected);
        assert.equal((await invoke(win, 'panelState')).checked, false, 'actual Settings restart checkbox');
        await invoke(win, 'closePanel');
        assert.deepEqual(require('json5').parse(preferenceBytes().toString()).big5_glyph_borders, expected, 'actual persisted restart file');
        assert.deepEqual(prefs.readGlyphBorderSettings().settings, expected);
        await invoke(win, 'restartEditing');
        fs.writeFileSync(path.join(artifacts, `${phase}-preferences.json`), preferenceBytes());
        console.log(`PASS: restart ${phase} actual Settings checkbox, bank/Fill CSS, disk and continued editing Undo/Redo`);
        const closed = new Promise(resolve => win.once('closed', resolve)); win.close(); await closed;
        clearTimeout(timer); app.quit(); return;
    }
    const regression = process.env.MOEB5_SETTINGS_REGRESSION;
    if (regression === 'display') {
        const win = await create(configPath);
        await invoke(win, 'displayControls');
        for (const window of BrowserWindow.getAllWindows()) window.destroy();
        clearTimeout(timer); app.exit(0); return;
    }
    if (!regression) await panelFocusChecks();
    if (!regression || regression === 'checkbox') {
        const errors = [];
        for (const failure of ['read', 'admission']) {
            let release;
            const blocked = new Promise(resolve => { release = resolve; });
            if (failure === 'read') { readGate = blocked; failRead = true; }
            const source = await create(`/nonexistent/settings-refused-${failure}.json`);
            if (failure === 'admission') { await invoke(source, 'rootAuthorityReady'); modalGate = blocked; failModal = true; }
            const before = {snapshot: prefs.readGlyphBorderSettings(), disk: preferenceBytes(), writes: settingsWrites,
                css: await invoke(source, 'rootGuideState')};
            menus.get(source.id).getMenuItemById('settings').click();
            await invoke(source, 'settingsAdmissionPending');
            assert.equal(menus.get(source.id).getMenuItemById('glyph_border_visibility'), null, 'no accessible native visibility route before panel admission');
            await invoke(source, 'settingsAdmissionPending');
            release(); readGate = null; modalGate = null;
            await invoke(source, 'settingsAdmissionFailed');
            try {
                assert.deepEqual(await invoke(source, 'rootGuideState'), before.css, `${failure}: CSS unchanged`);
                assert.deepEqual(prefs.readGlyphBorderSettings(), before.snapshot, `${failure}: store unchanged`);
                assert.deepEqual(preferenceBytes(), before.disk, `${failure}: disk unchanged`);
                assert.equal(settingsWrites, before.writes, `${failure}: rejected click makes zero writes`);
                menus.get(source.id).getMenuItemById('settings').click();
                await invoke(source, 'withoutResources');
                assert.equal(settingsWrites, before.writes, `${failure}: reopening never replays rejected visibility`);
                assert.deepEqual(preferenceBytes(), before.disk);
                console.log(`PASS: failed ${failure} admission exposes no checkbox and preserves CSS/disk with zero writes or later replay`);
            } catch (error) { console.error(error); errors.push(error); }
        }
        if (errors.length) throw new AggregateError(errors, 'Refused native checkbox production regressions');
    }
    if (!regression || regression === 'broadcast') {
        const writer = await create(configPath); await invoke(writer, 'ready');
        const errors = [];
        for (const [action, color] of [['New', '#234567'], ['Open', '#345678']]) {
            const source = await create(configPath); await invoke(source, 'ready');
            await invoke(source, 'committed', prefs.readGlyphBorderSettings().settings);
            const configuration = require('../../app/big5/profile-config'), loadConfiguration = configuration.loadLocalConfig;
            const dialog = require('electron').dialog, chooseFile = dialog.showOpenDialogSync;
            let release, entered;
            const blocked = new Promise(resolve => { release = resolve; }), admission = new Promise(resolve => { entered = resolve; });
            configuration.loadLocalConfig = async (...request) => { entered(); await blocked; return loadConfiguration(...request); };
            const file = path.join(app.getPath('userData'), `settings-pending-open-${source.id}.ans`); fs.writeFileSync(file, Buffer.from([65]));
            if (action === 'Open') dialog.showOpenDialogSync = () => [file];
            try {
                menus.get(source.id).getMenuItemById(action === 'New' ? 'new_document' : 'open').click();
                await admission;
                assert.equal(menus.get(source.id).getMenuItemById('settings').enabled, false, `${action} is genuinely pending`);
                const pendingAuthority = prefs.readGlyphBorderSettings(), pendingWrites = settingsWrites;
                await invoke(source, 'pendingNativeSettingsDenied', pendingAuthority);
                assert.deepEqual(prefs.readGlyphBorderSettings(), pendingAuthority, `${action}: pending admission cannot alter store authority`);
                assert.equal(settingsWrites, pendingWrites, `${action}: pending native action denies writes before persistence`);
                const priorRevision = prefs.readGlyphBorderSettings().revision;
                await invoke(writer, 'togglePanel'); await invoke(writer, 'visibilitySettled');
                assert.ok(prefs.readGlyphBorderSettings().revision > priorRevision);
                await invoke(writer, 'openDraft', color); await invoke(writer, 'apply'); await invoke(writer, 'closedModal');
                const committed = prefs.readGlyphBorderSettings(); assert.equal(committed.settings.color, color);
                const persisted = require('json5').parse(preferenceBytes().toString());
                assert.deepEqual(persisted.big5_glyph_borders, committed.settings, `${action}: other window commit is on disk`);
                release();
                await wait(() => menus.get(source.id).getMenuItemById('settings').enabled);
                const actual = await invoke(source, 'guideState');
                const rgb = color.match(/\w\w/g).map(value => parseInt(value, 16));
                const expected = {color: `rgb(${rgb.join(', ')})`, width: committed.settings.visible ? '1px' : '0px'};
                try { assert.deepEqual(actual, {bank: expected, fill: expected}, `${action} pending original bank/Fill CSS must catch up to durable main authority`); }
                catch (error) { console.error(error); errors.push(error); }
                menus.get(source.id).getMenuItemById('settings').click();
                const reopened = await invoke(source, 'readAndCancelDialog');
                try { assert.equal(reopened, color, `${action} pending original dialog must reopen at committed colour`); }
                catch (error) { console.error(error); errors.push(error); }
                const afterReopen = await invoke(source, 'guideState');
                try { assert.deepEqual(afterReopen, {bank: expected, fill: expected}, `${action} original bank/Fill CSS remains committed after dialog reopening`); }
                catch (error) { console.error(error); errors.push(error); }
                console.log(`CHECKED: gated production ${action}, durable other-window commit, original menu/bank/Fill and dialog reopening`);
            } finally { configuration.loadLocalConfig = loadConfiguration; dialog.showOpenDialogSync = chooseFile; release(); }
        }
        if (errors.length) throw new AggregateError(errors, 'Pending native New/Open publication production regressions');
        await invoke(writer, 'setVisibility', true);
        await invoke(writer, 'openDraft', '#b0e8ff'); await invoke(writer, 'apply'); await invoke(writer, 'closedModal');
        console.log('PASS: gated New/Open catch up original bank/Fill CSS and reopened dialogs after another window commits');
    }
    if (!regression || regression === 'admission') {
        const source = await create(configPath), writer = await create(configPath);
        await invoke(source, 'ready'); await invoke(writer, 'ready');
        await invoke(source, 'rootAuthorityReady');
        const before = prefs.readGlyphBorderSettings();
        let release;
        modalGate = new Promise(resolve => { release = resolve; });
        const admissionReached = new Promise(resolve => { enteredModalGate = resolve; });
        modalGateId = source.id;
        try {
            menus.get(source.id).getMenuItemById('settings').click();
            await admissionReached;
            await invoke(source, 'settingsAdmissionPending');
            await invoke(writer, 'togglePanel'); await invoke(writer, 'visibilitySettled');
            assert.ok(prefs.readGlyphBorderSettings().revision > before.revision);
            await invoke(writer, 'openDraft', '#123456'); await invoke(writer, 'apply'); await invoke(writer, 'closedModal');
            const committed = prefs.readGlyphBorderSettings();
            assert.equal(committed.settings.color, '#123456');
            assert.equal(committed.settings.visible, !before.settings.visible);
            await wait(async () => (await invoke(source, 'rootGuideState')).color === committed.settings.color);
            release(); modalGate = null; modalGateId = undefined; enteredModalGate = undefined;
            await invoke(source, 'admittedCurrent', committed.settings);
            assert.deepEqual(prefs.readGlyphBorderSettings(), committed, 'untouched admitted Apply uses the latest revision and is a durable no-op');
            assert.deepEqual(require('json5').parse(preferenceBytes().toString()).big5_glyph_borders, committed.settings);
            console.log('PASS: concurrent colour/visibility commit during modal admission mounts latest settings and unchanged Apply has no conflict');
            if (!regression) {
                await invoke(writer, 'setVisibility', before.settings.visible);
                await invoke(writer, 'openDraft', before.settings.color); await invoke(writer, 'apply'); await invoke(writer, 'closedModal');
            }
        } finally { release(); modalGate = null; modalGateId = undefined; enteredModalGate = undefined; }
    }
    if (regression === 'panel-reset') {
        const reset = await create(configPath), writer = await create(configPath);
        await resourceIdentity(reset); await resourceIdentity(writer);
        prefs.set('p57_reset_sentinel', {preserve: true});
        console.log(await invoke(reset, 'resetFlow'));
        const authority = prefs.readGlyphBorderSettings();
        assert.deepEqual(authority.settings, {version: 1, visible: false, color: '#b0e8ff'});
        const disk = require('json5').parse(preferenceBytes().toString());
        assert.deepEqual(disk.big5_glyph_borders, authority.settings, 'successful Reset is durable');
        assert.deepEqual(disk.p57_reset_sentinel, {preserve: true});
        await invoke(writer, 'setVisibility', true);
        await invoke(writer, 'openDraft', '#123456'); await invoke(writer, 'apply'); await invoke(writer, 'closedModal');
        await invoke(reset, 'openResetConfirmation');
        await invoke(writer, 'setVisibility', false);
        await invoke(writer, 'openDraft', '#2468ac'); await invoke(writer, 'apply'); await invoke(writer, 'closedModal');
        const concurrent = prefs.readGlyphBorderSettings();
        const confirmationState = await invoke(reset, 'resetConfirmationState');
        assert.equal(confirmationState.cancelDisabled, false, 'broadcast must not disable Cancel');
        assert.equal(confirmationState.resetDisabled, false, 'broadcast must not disable Reset');
        console.log(await invoke(reset, 'confirmStaleReset'));
        assert.deepEqual(prefs.readGlyphBorderSettings(), concurrent, 'stale confirmation cannot overwrite newer window commit');
        const afterConflictDisk = require('json5').parse(preferenceBytes().toString());
        assert.deepEqual(afterConflictDisk.big5_glyph_borders, concurrent.settings, 'stale Reset preserves committed disk record');
        assert.deepEqual(afterConflictDisk.p57_reset_sentinel, {preserve: true});
        for (const window of BrowserWindow.getAllWindows()) window.destroy();
        clearTimeout(timer); app.exit(0); return;
    }
    if (regression) { for (const window of BrowserWindow.getAllWindows()) window.destroy(); clearTimeout(timer); app.exit(0); return; }
    const invalid = await create('/nonexistent/settings-test-config.json');
    const invalidMenu = menus.get(invalid.id);
    assert.ok(invalidMenu.getMenuItemById('settings'), 'Settings action is available before controller.ready');
    invalidMenu.getMenuItemById('settings').click();
    await invoke(invalid, 'withoutResources');
    console.log('PASS: resource-independent production Settings before ready and invalid configuration');
    const setupDialog = require('electron').dialog, chooseConfiguration = setupDialog.showOpenDialog;
    let releaseChooser, enteredChooser;
    const chooserEntered = new Promise(resolve => { enteredChooser = resolve; });
    setupDialog.showOpenDialog = async () => { enteredChooser(); return new Promise(resolve => { releaseChooser = resolve; }); };
    try {
        await invoke(invalid, 'beginSetup'); await chooserEntered;
        invalidMenu.getMenuItemById('settings').click();
        await invoke(invalid, 'assertNoModal', 'native configuration chooser rejects Settings');
    } finally { setupDialog.showOpenDialog = chooseConfiguration; releaseChooser?.({canceled: true, filePaths: []}); }
    console.log('PASS: native configuration chooser prevents Settings without disrupting setup');
    failRead = true;
    const readFailure = await create('/nonexistent/settings-read-failure.json');
    await invoke(readFailure, 'readFeedback');
    menus.get(readFailure.id).getMenuItemById('settings').click();
    await invoke(readFailure, 'withoutResources');
    console.log('PASS: failed initial preference read gives recoverable feedback and next Settings open retries');
    let releaseRead;
    readGate = new Promise(resolve => { releaseRead = resolve; });
    const opening = await create('/nonexistent/settings-opening-close.json');
    menus.get(opening.id).getMenuItemById('settings').click();
    await new Promise(resolve => setTimeout(resolve, 30));
    const openingClosed = new Promise(resolve => opening.once('closed', resolve));
    opening.close(); readGate = null; releaseRead();
    await Promise.race([openingClosed, new Promise((resolve, reject) => setTimeout(() => reject(Error('Close while Settings read/admission pending did not finish')), 4000))]);
    console.log('PASS: OS close during initial Settings read/admission completes without leaving a modal or stale close flag');
    const configuration = require('../../app/big5/profile-config'), loadConfiguration = configuration.loadLocalConfig;
    let releaseNew;
    const newGate = new Promise(resolve => { releaseNew = resolve; });
    configuration.loadLocalConfig = async (...request) => { await newGate; return loadConfiguration(...request); };
    try {
        invalidMenu.getMenuItemById('new_document').click();
        invalidMenu.getMenuItemById('settings').click();
        await invoke(invalid, 'assertNoModal', 'New queued before settings admission');
    } finally { configuration.loadLocalConfig = loadConfiguration; releaseNew(); }
    await invoke(invalid, 'queuedOpen');
    console.log('PASS: queued New/Open prevent settings admission before controller.ready');
    const win = await create(configPath); win.focus();
    await resourceIdentity(win);
    console.log(await invoke(win, 'panelFlow'));
    await invoke(win, 'setVisibility', true);
    await invoke(win, 'openDraft', '#b0e8ff'); await invoke(win, 'apply'); await invoke(win, 'closedModal');
    console.log(await invoke(win, 'run'));
    const second = await create(configPath);
    await invoke(second, 'ready');
    // The earlier invalid window deliberately retains a queued Open and must
    // keep rejecting Settings. Use a fresh setup-only receiver for panel sync.
    const setupReceiver = await create('/nonexistent/settings-broadcast-config.json');
    await invoke(setupReceiver, 'rootAuthorityReady');
    const snapshot = prefs.readGlyphBorderSettings();
    await invoke(second, 'openPanel'); await invoke(setupReceiver, 'openPanel');
    await invoke(win, 'togglePanel'); await invoke(win, 'visibilitySettled');
    await wait(() => prefs.readGlyphBorderSettings().settings.visible === false);
    for (const window of [second, setupReceiver]) { assert.equal((await invoke(window, 'panelState')).checked, false, 'current Settings checkbox follows committed broadcast'); await invoke(window, 'closePanel'); }
    await invoke(second, 'committed', {visible: false, color: snapshot.settings.color});
    const fresh = await create(configPath); await invoke(fresh, 'ready');
    assert.equal((await invoke(fresh, 'panelState')).checked, false, 'new window authoritative Settings checkbox');
    await invoke(fresh, 'closePanel');
    await invoke(fresh, 'committed', {visible: false, color: snapshot.settings.color});
    console.log('PASS: durable visibility reaches all current and new Settings panels/surfaces');
    rejectWrite = true;
    const failuresBefore = settingsWriteFailures, revisionBeforeFailure = prefs.readGlyphBorderSettings().revision;
    const diskBeforeFailure = preferenceBytes(), otherGuides = await invoke(second, 'rootGuideState');
    await invoke(win, 'togglePanel');
    await wait(() => settingsWriteFailures > failuresBefore);
    const failedPanel = await invoke(win, 'panelState');
    assert.equal(failedPanel.checked, false); assert.equal(failedPanel.disabled, false); assert.match(failedPanel.error, /reject|save/i);
    assert.deepEqual(preferenceBytes(), diskBeforeFailure); assert.deepEqual(await invoke(second, 'rootGuideState'), otherGuides);
    await invoke(win, 'closePanel');
    assert.equal(prefs.readGlyphBorderSettings().settings.visible, false);
    assert.equal(prefs.readGlyphBorderSettings().revision, revisionBeforeFailure);
    rejectWrite = false;
    console.log('PASS: immediate panel checkbox failure rolls back checkbox/disk/authority/all-window guides with accessible feedback');
    let releaseVisibility;
    gate = {promise: new Promise(resolve => { releaseVisibility = resolve; })};
    const writesBeforePending = settingsWrites;
    await invoke(win, 'togglePanel');
    await wait(() => settingsWrites > writesBeforePending && !menus.get(win.id).getMenuItemById('settings').enabled);
    win.close(); assert.equal(win.isDestroyed(), false, 'OS close denied while checkbox saving');
    await invoke(win, 'visibilityPending');
    assert.equal(settingsWrites, writesBeforePending + 1, 'pending checkbox refuses duplicates');
    assert.equal(prefs.readGlyphBorderSettings().settings.visible, false, 'no checkbox publication before durability');
    releaseVisibility(); gate = null; await invoke(win, 'visibilitySettled');
    await invoke(win, 'setVisibility', false);
    console.log('PASS: pending panel checkbox freezes dismiss/Choose/duplicates and OS close until durable completion');
    await invoke(win, 'openDraft', '#123456');
    await invoke(second, 'togglePanel'); await invoke(second, 'visibilitySettled');
    await wait(() => prefs.readGlyphBorderSettings().settings.visible === true);
    await invoke(win, 'conflict');
    console.log('PASS: concurrent visibility commit conflicts with captured colour draft');
    let release;
    gate = {promise: new Promise(r => { release = r; })};
    await invoke(win, 'openDraft', '#654321');
    await invoke(second, 'openPanel');
    await invoke(win, 'apply');
    await wait(() => !menus.get(win.id).getMenuItemById('settings').enabled);
    win.close(); assert.equal(win.isDestroyed(), false, 'OS close denied while settings saving');
    await invoke(win, 'pending');
    assert.notEqual(prefs.readGlyphBorderSettings().settings.color, '#654321', 'no publication before persistence');
    release(); gate = null;
    await wait(() => prefs.readGlyphBorderSettings().settings.color === '#654321');
    await invoke(win, 'closedModal');
    assert.equal((await invoke(second, 'panelState')).color, 'rgb(101, 67, 33)', 'open parent swatch follows another window Apply');
    await invoke(second, 'closePanel');
    await invoke(second, 'committed', {visible: true, color: '#654321'});
    console.log('PASS: pending Apply denies toggle/OS close and publishes only after durable commit');
    const closeWindow = await create(configPath); await invoke(closeWindow, 'ready');
    await invoke(closeWindow, 'openDraft', '#abcdef');
    const closed = new Promise(r => closeWindow.once('closed', r)); closeWindow.close(); await closed;
    assert.equal(prefs.readGlyphBorderSettings().settings.color, '#654321', 'normal close discards draft');
    console.log('PASS: normal OS close discards colour draft and completes usual document close');
    const cancelled = await create(configPath); await invoke(cancelled, 'ready'); await invoke(cancelled, 'dirty');
    await invoke(cancelled, 'openDraft', '#abcdef');
    const dialog = require('electron').dialog, show = dialog.showMessageBox;
    dialog.showMessageBox = async () => ({response: 1});
    try { cancelled.close(); await invoke(cancelled, 'closeCancelled'); }
    finally { dialog.showMessageBox = show; }
    console.log('PASS: cancelled document close restores settings authorization and keeps artwork');
    const manifest = JSON.parse(fs.readFileSync('.local-corpus/intake-manifest.json'));
    const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    for (const id of ['B5-0021', 'B5-0012']) {
        const record = manifest.files.find(record => record.sample_id === id);
        assert.ok(record, `mandatory authentic fixture ${id}`);
        const rawPath = path.resolve('.local-corpus/intake', record.relative_path);
        assert.equal(hash(rawPath), record.sha256_before);
        const file = path.join(artifacts, `${id}-settings.ans`);
        const first = await create(configPath);
        const expected = await invoke(first, 'authenticSettings', {id, rawPath, file});
        const close = async window => { const done = new Promise(resolve => window.once('closed', resolve)); window.close(); await done; owned.delete(window); };
        await close(first);
        const reopened = await create(configPath);
        await invoke(reopened, 'authenticSettings', {id, rawPath, file, expected});
        await close(reopened);
        assert.equal(hash(rawPath), record.sha256_before);
        console.log(`PASS: Settings authentic ${id} real Close/reopen/continued editing and raw SHA256 ${record.sha256_before}`);
    }
    win.show(); win.focus();
    console.log('EVIDENCE: opening final foreground colour dialog');
    await invoke(win, 'openDraft', '#abcdef');
    await invoke(win, 'evidenceReady');
    console.log('EVIDENCE: capturing final foreground colour dialog');
    const screenshot = await Promise.race([win.webContents.debugger.sendCommand('Page.captureScreenshot', {format: 'png'}),
        new Promise((resolve, reject) => setTimeout(() => reject(Error('Final screenshot did not complete within 4s')), 4000))]);
    fs.writeFileSync(path.join(artifacts, `settings-${options['--config'] ? 'configured' : 'local-profile'}.png`), Buffer.from(screenshot.data, 'base64'));
    await invoke(win, 'parentAfterCancel');
    const panelScreenshot = await win.webContents.debugger.sendCommand('Page.captureScreenshot', {format: 'png'});
    fs.writeFileSync(path.join(artifacts, `settings-panel-${options['--config'] ? 'configured' : 'local-profile'}.png`), Buffer.from(panelScreenshot.data, 'base64'));
    await invoke(await create(configPath), 'displayControls');
    console.log('PASS: complete Settings panel integration and authentic checks');
    for (const window of BrowserWindow.getAllWindows()) window.destroy();
    clearTimeout(timer); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(timer); app.exit(1); });
