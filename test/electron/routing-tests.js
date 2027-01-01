const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {app, BrowserWindow, ipcMain, dialog, shell} = require('electron');
const controller = `require(${JSON.stringify(path.resolve(__dirname, '../../app/big5/controller'))})`;
const {wait} = require('./setup-tests');
async function idle(win) { await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.idle())`); }
async function snapshot(win) { return win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.snapshot())`); }
function labels(menu) { return menu.items.flatMap(item => [item.label || '', ...(item.submenu ? labels(item.submenu) : [])]); }
async function menuCompatibility() {
    const menu = require('../../app/menu');
    const receiver = new BrowserWindow({show: false, webPreferences: {nodeIntegration: true, contextIsolation: false}});
    const failures = [];
    try {
        await receiver.loadURL('data:text/html,<title>Menu compatibility receiver</title>');
        await receiver.webContents.executeJavaScript("window.commands=[];require('electron').ipcRenderer.on('big5_command',(event,command)=>window.commands.push(command));void 0");
        const visible = {revision: 0, settings: {version: 1, visible: true, color: '#b0e8ff'}};
        const hidden = {revision: 1, settings: {version: 1, visible: false, color: '#13579b'}};
        for (const [name, snapshot, reader] of [
            ['undefined', undefined], ['big5', 'big5'], ['legacy', 'legacy'],
            ['visible snapshot', visible], ['hidden snapshot', hidden],
            ['obsolete reader', visible, () => 'legacy'], ['absent reader result', visible, () => undefined],
            ['live hidden reader', visible, () => hidden],
        ]) {
            try {
                const candidate = menu.document_menu(receiver, false, snapshot, reader);
                assert.doesNotMatch(labels(candidate).join('\n'), /Network|Server|Preferences|Font|Experiment|CP437|UTF-8|Sauce|Numpad/i, name);
                assert.equal(candidate.getMenuItemById('paste'), null, 'obsolete backend arguments cannot revive legacy clipboard routes');
                assert.equal(candidate.getMenuItemById('change_font'), null);
                const item = candidate.getMenuItemById('settings');
                assert.ok(item); assert.equal(item.label, 'Settings…'); assert.equal(!!item.submenu, false, `${name}: action, not obsolete cascade`);
                assert.equal(candidate.getMenuItemById('glyph_border_visibility'), null);
                assert.equal(candidate.getMenuItemById('glyph_border_color'), null);
                const count = await receiver.webContents.executeJavaScript('window.commands.length');
                item.click(item);
                await wait(receiver, `window.commands.length===${count + 1}`);
                assert.deepEqual(await receiver.webContents.executeJavaScript('window.commands.at(-1)'), {type: 'showSettings'}, `${name}: native Settings action reaches renderer`);
                console.log(`PASS: menu compatibility ${name}: Settings action/no cascade, actual renderer command, no legacy routes`);
            } catch (error) { console.error(`FAIL: menu compatibility ${name}`, error); failures.push(error); }
        }
        if (failures.length) throw new AggregateError(failures, 'Menu obsolete-argument construction/click compatibility');
    } finally { receiver.destroy(); }
}
async function aboutWindow(documentMenu, applicationMenu, modalMenu) {
    for (const menu of [documentMenu, applicationMenu, modalMenu]) {
        const help = menu.items.find(item => item.label === 'Help').submenu;
        assert.equal(help.getMenuItemById('about')?.label, 'About', 'Help must contain About');
        const appMenu = menu.items.find(item => item.label === 'LunaGlyph')?.submenu;
        assert.ok(!appMenu?.items.some(item => item.role === 'about' || item.label.startsWith('About')),
            'About belongs only in Help');
    }
    const created = new Promise(resolve => app.once('browser-window-created', (_event, child) =>
        child.webContents.once('did-finish-load', () => resolve(child))));
    documentMenu.getMenuItemById('about').click();
    const win = await created;
    const originalOpenExternal = shell.openExternal;
    const opened = [];
    shell.openExternal = async url => { opened.push(url); };
    try {
        assert.match(win.webContents.getURL(), /\/about\.html$/);
        assert.deepEqual(await win.webContents.executeJavaScript(`(() => {
            const banner = document.querySelector('main img');
            const frame = document.querySelector('.about-card');
            return [banner.getBoundingClientRect().width, banner.getBoundingClientRect().height,
                frame.contains(document.getElementById('about-version')),
                frame.contains(document.getElementById('about-homepage'))];
        })()`), [360, 20, true, true], "One frame contains the ANSI banner and the live About details");
        const text = await win.webContents.executeJavaScript('document.body.innerText');
        assert.ok(text.includes(`Version ${app.getVersion()}`));
        assert.match(text, /© 2026 Paul Lopez/);
        assert.match(text, /Homepage: github\.com\/n2tr0n\/lunaglyph/);
        assert.equal(await win.webContents.executeJavaScript("document.querySelector('a#about-homepage')?.href"),
            'https://github.com/n2tr0n/lunaglyph');
        assert.equal(await win.webContents.executeJavaScript("document.querySelector('button') === null"), true,
            'About uses the system close control');
        await win.webContents.executeJavaScript("document.getElementById('about-homepage').click()");
        assert.deepEqual(opened, ['https://github.com/n2tr0n/lunaglyph']);
        assert.match(win.webContents.getURL(), /\/about\.html$/);
    } finally {
        shell.openExternal = originalOpenExternal;
        win.destroy();
    }
}
async function run({win, scratch}) {
    const main = require('../../app/moebius'), menu = require('../../app/menu');
    let supported;
    const originalDocumentMenu = menu.document_menu;
    menu.document_menu = function (...args) { supported = originalDocumentMenu.apply(this, args); return supported; };
    win = await main.new_document_window();
    menu.document_menu = originalDocumentMenu;
    const originalOpen = dialog.showOpenDialogSync, originalError = dialog.showErrorBox, originalMessage = dialog.showMessageBox;
    const errors = [];
    dialog.showErrorBox = (title, message) => errors.push(message);
    try {
        await aboutWindow(supported, menu.application_menu, menu.modal_menu);
        const guide = supported.getMenuItemById('artist_guide');
        assert.ok(guide, 'Help must offer the offline user guide');
        assert.equal(guide.label, 'User Guide');
        const originalOpenPath = shell.openPath;
        const opened = [];
        shell.openPath = async file => { opened.push(file); return ''; };
        try {
            await guide.click(guide);
            const guideRoot = app.isPackaged ? process.resourcesPath : app.getAppPath();
            assert.deepEqual(opened, [path.join(guideRoot, 'docs', 'user-guide.md')]);
            assert.match(fs.readFileSync(opened[0], 'utf8'), /^# LunaGlyph User Guide\r?\n/);
        } finally {
            shell.openPath = originalOpenPath;
        }
        const obsoleteMenu = menu.document_menu(win, false, 'legacy');
        assert.ok(supported.getMenuItemById('new_document'), 'Every document menu needs supported New');
        assert.ok(supported.getMenuItemById('open_in_current_window'));
        for (const candidate of [supported, obsoleteMenu, menu.dock_menu, menu.modal_menu, menu.application_menu]) {
            assert.doesNotMatch(labels(candidate).join('\n'), /Network|Server|Preferences|Font|Experiment|CP437|UTF-8|Sauce|Numpad/i);
        }
        for (const newItem of [supported.getMenuItemById('new_document'), menu.application_menu.getMenuItemById('new_document'), menu.dock_menu.items[0]]) {
            const created = new Promise(resolve => app.once('browser-window-created', (event, child) => child.webContents.once('did-finish-load', () => resolve(child))));
            newItem.click();
            const child = await created; await idle(child);
            assert.equal(await child.webContents.executeJavaScript('document.body.dataset.backend'), 'big5');
            assert.equal((await snapshot(child)).state.rows, 23); child.destroy();
        }
        await idle(win);
        const panelStatus = await win.webContents.executeJavaScript("document.getElementById('big5-info').textContent");
        assert.equal(await win.webContents.executeJavaScript('document.body.dataset.backend'), 'big5', 'Usable document has the Big5 backend');
        assert.equal(panelStatus, '', 'Usable panel omits ordinary status text rather than a hidden legacy mirror');
        assert.equal(await win.webContents.executeJavaScript("document.getElementById('big5-save-status').textContent"), 'Unsaved', 'Never-saved document has truthful bottom status');
        const blank = await main.new_document_window({backend: 'legacy'});
        await idle(blank);
        assert.equal(await blank.webContents.executeJavaScript('document.body.dataset.backend'), 'big5');
        assert.equal((await snapshot(blank)).state.rows, 23);
        for (const query of ['', '?backend=legacy']) {
            const raw = new BrowserWindow({show: false, webPreferences: {nodeIntegration: true, contextIsolation: false}});
            require('@electron/remote/main').enable(raw.webContents);
            await raw.loadFile('app/html/document.html', {query: query ? {backend: 'legacy'} : {}});
            await idle(raw);
            const loaded = await raw.webContents.executeJavaScript(`Object.keys(require.cache).filter(p=>/document[\\/]doc\\.js|document[\\/]input|document[\\/]tools/.test(p))`);
            assert.deepEqual(loaded, [], 'Absent/obsolete query must not load preserved legacy tool/document source'); raw.destroy();
        }
        assert.deepEqual(Object.keys(require.cache).filter(p => /\/app\/server\.js$|\/app\/web_client\/|\/discord\.js$|\/touchbar\.js$/.test(p)), []);
        const count = BrowserWindow.getAllWindows().length;
        dialog.showOpenDialogSync = () => undefined;
        await main.open(win); assert.equal(BrowserWindow.getAllWindows().length, count);
        for (const bad of ['bad.txt', 'bad.bin', path.join(scratch, 'not-supported.mb5'), null, Object.create(null), {toString() { throw Error('Do not coerce malformed paths'); }}, path.join(scratch, 'missing.ANS')]) {
            assert.equal(await main.open_file(bad), null);
            assert.equal(BrowserWindow.getAllWindows().length, count);
        }
        assert.ok(errors.some(e => e.includes('UNSUPPORTED_FORMAT') && e.includes('bad.txt')));
        assert.ok(errors.some(e => e.includes('UNSUPPORTED_FORMAT') && e.includes('not-supported.mb5')));
        assert.ok(errors.some(e => e.includes('ENOENT') && e.includes('missing.ANS')));
        const first = path.join(scratch, 'one.ANS'), second = path.join(scratch, 'two.ans');
        fs.writeFileSync(first, Buffer.from('A')); fs.writeFileSync(second, Buffer.from('B'));
        const [a, again, b] = await Promise.all([main.open_file(first), main.open_file(first), main.open_file(second)]);
        assert.equal(a, again, 'Duplicate pending requests own one window'); assert.notEqual(a, b);
        await idle(a); await idle(b);
        assert.equal((await snapshot(a)).sourcePath, first); assert.equal((await snapshot(b)).sourcePath, second);
        const alias = path.join(scratch, 'alias.ans'); fs.symlinkSync(first, alias);
        assert.equal(await main.open_file(alias), a, 'Canonical imported-source path deduplicates');
        const backing = path.join(scratch, 'backing.data'), requestedAlias = path.join(scratch, 'requested.ans'), otherAlias = path.join(scratch, 'other.ans');
        fs.writeFileSync(backing, 'G'); fs.symlinkSync(backing, requestedAlias); fs.symlinkSync(backing, otherAlias);
        const linked = await main.open_file(requestedAlias); await idle(linked);
        assert.equal((await snapshot(linked)).sourcePath, requestedAlias, 'Canonical dedup must not rewrite the classified request path');
        assert.match(linked.getTitle(), /requested\.ans/);
        assert.equal(await main.open_file(otherAlias), linked);
        linked.destroy();
        assert.equal(await main.open_file(first), a, 'Successful imported source remains deduplicated');
        console.log(await require('./request-tests').run({main, scratch, otherPath: second}));
        await blank.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'place',x:0,y:0,bytes:[67]})).then(r=>r.ok)`);
        let confirmations = 0;
        dialog.showMessageBox = async () => { confirmations++; return {response: 1}; };
        dialog.showOpenDialogSync = () => [first, second];
        await main.open(blank, true); await idle(blank);
        assert.equal(confirmations, 2, 'Each current-window replacement confirms separately');
        assert.deepEqual((await snapshot(blank)).state.cells[0].bytes, [67]);
        dialog.showMessageBox = async () => ({response: 2});
        await main.open(blank, true); await idle(blank);
        assert.equal((await snapshot(blank)).sourcePath, second, 'Current-window requests remain ordered');
        const base = {id: win.id, path: null, sourcePath: null, dirty: false, saving: false, canUndo: false, canRedo: false, blocked: false,
            selectionMode: 'unit', hasRectangle: false, previewValid: false, editMode: 'overwrite'};
        const insertToggle = supported.getMenuItemById('toggle_insert_mode');
        const title = win.getTitle();
        const channels = ['big5_shell_ready', 'big5_ready', 'big5_close_ready', 'big5_form_focus', 'big5_session_status', 'big5_open_complete', 'open', 'new_document'];
        const payloadFor = (channel, id) => channel === 'big5_session_status' ? {...base, id, dirty: true} : channel === 'big5_form_focus' ? {id, focused: true} : channel === 'big5_open_complete' ? {id, requestId: 1} : {id};
        const beforeForged = BrowserWindow.getAllWindows().length;
        for (const channel of channels) {
            ipcMain.emit(channel, {sender: blank.webContents}, payloadFor(channel, win.id));
            for (const malformed of [null, [], {}, {id: win.id, unexpected: true}, {id: {}}, {id: '1'}]) ipcMain.emit(channel, {sender: win.webContents}, malformed);
            ipcMain.emit(channel, {sender: win.webContents, senderFrame: {}}, payloadFor(channel, win.id));
        }
        assert.equal(win.getTitle(), title); assert.equal(win.isDestroyed(), false);
        assert.equal(BrowserWindow.getAllWindows().length, beforeForged);
        // Even a legitimate sender cannot acknowledge an unrequested Close.
        ipcMain.emit('big5_close_ready', {sender: win.webContents}, {id: win.id});
        assert.equal(win.isDestroyed(), false);
        for (const malformed of [{...base, blocked: undefined}, {...base, blocked: 'yes'}, {...base, path: 'bad.ans'}, {...base, sourcePath: 3}, {...base, id: {}}, []]) {
            ipcMain.emit('big5_session_status', {sender: win.webContents}, malformed);
        }
        assert.equal(win.getTitle(), title);
        ipcMain.emit('big5_session_status', {sender: win.webContents}, {...base, blocked: true});
        assert.equal(insertToggle.enabled, false, 'Blocked sessions cannot toggle insert mode');
        assert.equal(supported.getMenuItemById('export_png').enabled, false);
        assert.equal(supported.getMenuItemById('save').enabled, false, 'Blocked sessions cannot serialize without exact resources');
        assert.equal(supported.getMenuItemById('save_as').enabled, false);
        ipcMain.emit('big5_session_status', {sender: win.webContents}, {...base, saving: true});
        assert.equal(insertToggle.enabled, false, 'Saving disables the insert-mode action');
        assert.equal(supported.getMenuItemById('save').enabled, false);
        ipcMain.emit('big5_session_status', {sender: win.webContents}, base);
        ipcMain.emit('big5_form_focus', {sender: win.webContents}, {id: win.id, focused: false});
        assert.equal(insertToggle.enabled, true);
        ipcMain.emit('big5_session_status', {sender: win.webContents}, {...base, editMode: 'insert'});
        assert.equal(insertToggle.checked, true);
        const withoutEditMode = {...base}; delete withoutEditMode.editMode;
        for (const malformed of [withoutEditMode, {...base, editMode: 'bad'}]) {
            ipcMain.emit('big5_session_status', {sender: win.webContents}, malformed);
        }
        assert.equal(insertToggle.checked, true, 'Missing or malformed edit mode is rejected without changing menu state');
        ipcMain.emit('big5_session_status', {sender: win.webContents}, base);
        assert.equal(insertToggle.checked, false);
        assert.equal(supported.getMenuItemById('save').enabled, true);
        ipcMain.emit('big5_session_status', {sender: win.webContents}, {...base, canUndo: true});
        assert.equal(supported.getMenuItemById('undo').enabled, true);
        ipcMain.emit('big5_form_focus', {sender: win.webContents}, {id: win.id, focused: true});
        assert.equal(insertToggle.enabled, false, 'Ordinary form focus disables the menu action');
        assert.equal(supported.getMenuItemById('undo').enabled, false);
        ipcMain.emit('big5_form_focus', {sender: win.webContents}, {id: win.id, focused: false});
        assert.equal(insertToggle.enabled, true);
        assert.equal(supported.getMenuItemById('undo').enabled, true);
        const staticWin = await require('../../app/window').static('app/html/acknowledgements.html', {width: 640, height: 688});
        const staticTitle = win.getTitle();
        const forbidden = ['set_file', 'preferences', 'show_new_connection_window', 'connect_to_server', 'get_canvas_size', 'document_changed', 'destroy', 'update_prefs', 'discord', 'show_rendering_modal', 'show_connecting_modal', 'close_modal', 'chat_input_focus', 'chat_input_blur', 'set_modal_menu', 'set_doc_menu', 'get_sauce_info', 'update_sauce', 'select_attribute', 'fkey_prefs', 'set_fkey', 'ready', 'show_controlcharacters', 'enable_undo', 'disable_undo', 'enable_redo', 'disable_redo', 'enable_reference_image', 'disable_clear_reference_image', 'enable_selection_menu_items', 'disable_selection_menu_items', 'disable_selection_menu_items_except_deselect_and_crop', 'enable_operation_menu_items', 'disable_operation_menu_items', 'disable_editing_shortcuts', 'enable_editing_shortcuts', 'update_menu_checkboxes', 'uncheck_transparent', 'uncheck_underneath', 'check_underneath', 'uncheck_over', 'check_over', 'check_smallscale_guide', 'check_square_guide', 'check_instagram_guide', 'check_file_id_guide', 'check_petscii_guide', 'check_drawinggrid_4x2', 'check_drawinggrid_6x3', 'check_drawinggrid_8x4', 'check_drawinggrid_12x6', 'check_drawinggrid_16x8', 'uncheck_all_guides', 'enable_chat_window_toggle', 'enable_brush_size_shortcuts', 'disable_brush_size_shortcuts', 'show_editing_touchbar', 'show_selection_touchbar', 'show_operation_touchbar', 'show_brush_touchbar', 'open', 'new_document'];
        const rejected = await staticWin.webContents.executeJavaScript(`(${JSON.stringify(forbidden)}).map(channel=>require('electron').ipcRenderer.sendSync(channel))`);
        assert.deepEqual(rejected, forbidden.map(() => false), 'Static no-id calls reject promptly, including obsolete sync requests');
        const forgedStatic = await staticWin.webContents.executeJavaScript(`(${JSON.stringify(forbidden)}).map(channel=>require('electron').ipcRenderer.sendSync(channel,{id:${win.id},key:'discord',value:true,file:'forged.ans'}))`);
        assert.deepEqual(forgedStatic, forbidden.map(() => false));
        const completionDenied = await staticWin.webContents.executeJavaScript(`require('electron').ipcRenderer.sendSync('big5_open_complete',{id:${win.id},requestId:1})`);
        assert.equal(completionDenied, false, 'Static completion rejects synchronously without granting document permission');
        assert.equal(BrowserWindow.getAllWindows().length, beforeForged + 1, 'Forbidden static requests cannot create documents or modals');
        assert.equal(win.getTitle(), staticTitle);
        const configDenied = await staticWin.webContents.executeJavaScript(`require('electron').ipcRenderer.invoke('big5_remember_config',{id:${win.id},configPath:${JSON.stringify(process.env.MOEB5_LOCAL_CONFIG)}})`);
        assert.equal(configDenied.error.code, 'UNAUTHORIZED');
        const malformedConfig = await win.webContents.executeJavaScript(`Promise.all([null,{}, {id:${win.id},configPath:3}, {id:${win.id},configPath:'x',extra:true}].map(payload=>require('electron').ipcRenderer.invoke('big5_remember_config',payload)))`);
        assert.ok(malformedConfig.every(r => r.error.code === 'INVALID_RESOURCE'));
        staticWin.destroy();
        const destroyedID = blank.id, destroyedSender = blank.webContents;
        blank.destroy();
        for (const channel of channels) ipcMain.emit(channel, {sender: destroyedSender}, payloadFor(channel, destroyedID));
        assert.equal(BrowserWindow.getAllWindows().length, beforeForged - 1);
        const staleConfig = await win.webContents.executeJavaScript(`require('electron').ipcRenderer.invoke('big5_remember_config',{id:${destroyedID},configPath:${JSON.stringify(process.env.MOEB5_LOCAL_CONFIG)}})`);
        assert.equal(staleConfig.error.code, 'UNAUTHORIZED');
        const previousEnv = process.env.MOEB5_LOCAL_CONFIG, previousChoose = dialog.showOpenDialog;
        const pendingA = path.join(scratch, 'setup-a.ans'), pendingB = path.join(scratch, 'setup-b.ans');
        fs.writeFileSync(pendingA, 'E'); fs.writeFileSync(pendingB, 'F');
        try {
            process.env.MOEB5_LOCAL_CONFIG = path.join(scratch, 'missing-config.json');
            const [setupA, setupB] = await Promise.all([main.open_file(pendingA), main.open_file(pendingB)]);
            assert.notEqual(setupA, setupB);
            for (const setupWindow of [setupA, setupB]) await wait(setupWindow, "!!document.getElementById('big5-setup-error') && !document.getElementById('big5-setup-choose').disabled");
            assert.equal(await main.open_file(pendingA), setupA, 'Pending setup path remains owned by its window');
            dialog.showOpenDialog = async () => ({canceled: false, filePaths: [previousEnv]});
            await setupB.webContents.executeJavaScript("document.getElementById('big5-setup-choose').click();true"); await idle(setupB);
            assert.equal((await snapshot(setupB)).sourcePath, pendingB, 'Second setup cannot overwrite first request');
            assert.equal(await setupA.webContents.executeJavaScript("document.getElementById('big5-setup').hidden"), false);
            await setupA.webContents.executeJavaScript("document.getElementById('big5-setup-choose').click();true"); await idle(setupA);
            assert.equal((await snapshot(setupA)).sourcePath, pendingA);
            setupA.destroy(); setupB.destroy();
            const abandoned = await main.open_file(pendingA);
            await wait(abandoned, "!!document.getElementById('big5-setup-error')");
            const ended = new Promise(resolve => abandoned.once('closed', resolve)); abandoned.close(); await ended;
            const reopened = await main.open_file(pendingA); assert.notEqual(reopened, abandoned);
            await wait(reopened, "!!document.getElementById('big5-setup-error')"); reopened.destroy();
        } finally { process.env.MOEB5_LOCAL_CONFIG = previousEnv; dialog.showOpenDialog = previousChoose; }
        // Real app callback exercised on Linux: this is not macOS acceptance.
        const third = path.join(scratch, 'os.ans'); fs.writeFileSync(third, Buffer.from('D'));
        const existingWindows = new Set(BrowserWindow.getAllWindows().map(w => w.id));
        app.emit('open-file', {preventDefault() {}}, third);
        let osWindow;
        for (let attempt = 0; attempt < 200; attempt++) {
            osWindow = BrowserWindow.getAllWindows().find(w => !existingWindows.has(w.id));
            if (osWindow) break; await new Promise(resolve => setTimeout(resolve, 10));
        }
        assert.ok(osWindow); await idle(osWindow); assert.equal((await snapshot(osWindow)).sourcePath, third);
        osWindow.destroy(); a.destroy(); b.destroy(); win.destroy();
        return 'PASS: sole Big5 New/query/menu, external/current ownership and canonical duplicates, status/security/sync rejection, simulated Linux OS callback (not macOS validation)';
    } finally { dialog.showOpenDialogSync = originalOpen; dialog.showErrorBox = originalError; dialog.showMessageBox = originalMessage; }
}
module.exports = {run, menuCompatibility};
