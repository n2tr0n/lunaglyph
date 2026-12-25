"use strict";
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createRequire} = require('node:module');
const vm = require('node:vm');
const path = require('node:path');

// Electron's native menu builder is unavailable in Node. Keep the actual menu
// policy and click callbacks; substitute only its native object construction.
function loadMenu(platform, setApplicationMenu) {
    const buildFromTemplate = items => ({items, getMenuItemById(id) {
        for (const item of items) {
            if (item.id === id) return item;
            const found = item.submenu && buildFromTemplate(item.submenu).getMenuItemById(id);
            if (found) return found;
        }
    }});
    const module = {exports: {}};
    const file = path.resolve(__dirname, '../../app/menu.js');
    const menuRequire = createRequire(file);
    vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
        module, process: {platform}, require: name => name === 'electron' ? {Menu: {buildFromTemplate, setApplicationMenu}} : menuRequire(name)
    });
    return module.exports;
}

test('macOS Welcome focus restores the application menu after editor focus', () => {
    let activeMenu;
    const policy = loadMenu('darwin', menu => { activeMenu = menu; });
    class BrowserWindow extends require('node:events').EventEmitter {
        webContents = {on() {}, setWindowOpenHandler() {}};
    }
    const dependencies = {
        electron: {BrowserWindow},
        '@electron/remote/main': {initialize() {}},
        './menu': policy,
    };
    const file = path.resolve(__dirname, '../../app/window.js');
    const module = {exports: {}};
    vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
        module, __dirname: path.dirname(file), process: {platform: 'darwin'},
        require: name => dependencies[name] ?? require(name),
    });
    const welcome = module.exports.new_welcome();
    activeMenu = policy.document_menu({id: 1, send() {}}, false);
    assert.ok(activeMenu.getMenuItemById('settings') && activeMenu.getMenuItemById('export_png'));
    welcome.emit('focus');
    assert.equal(activeMenu, policy.application_menu);
    assert.equal(activeMenu.getMenuItemById('settings'), undefined);
    assert.equal(activeMenu.getMenuItemById('export_png'), undefined);
});

for (const platform of ['linux', 'darwin', 'win32']) {
    test(`Set Canvas Size is editor-only and respects current menu admission on ${platform}`, () => {
        const policy = loadMenu(platform), sent = [];
        const menu = policy.document_menu({id: 1, send: (...args) => sent.push(args)}, false);
        assert.equal(policy.application_menu.getMenuItemById('set_canvas_size'), undefined);
        const item = menu.items.find(item => item.label === '&Edit').submenu.find(item => item.id === 'set_canvas_size');
        assert.equal(item.accelerator, 'CmdorCtrl+Alt+C');
        assert.equal(item.enabled, false);
        const ready = {menu, ready: true};
        for (const overrides of [{saving: true}, {blocked: true}, {settingsOpen: true}, {pickerOpen: true},
            {formFocused: true}, {nativeActionPending: true}, {selectionMode: 'preview'}, {closeRequested: true}]) {
            policy.update_state({...ready, ...overrides});
            assert.equal(item.enabled, false, JSON.stringify(overrides));
            item.click();
        }
        assert.deepEqual(sent, []);
        for (const selectionMode of ['unit', 'rectangle']) {
            policy.update_state({...ready, selectionMode});
            assert.equal(item.enabled, true);
            item.click();
        }
        assert.deepEqual(sent.map(([channel, command]) => [channel, command.type]),
            [['big5_command', 'showResizeCanvas'], ['big5_command', 'showResizeCanvas']]);
    });
    test(`Undo and Redo accelerators on ${platform}`, () => {
        const policy = loadMenu(platform);
        const menu = policy.document_menu({id: 1, send() {}}, false);
        const edit = menu.items.find(item => item.label.replace('&', '') === 'Edit').submenu;
        assert.equal(edit.find(item => item.id === 'undo').accelerator, 'CmdorCtrl+Z');
        assert.equal(edit.find(item => item.id === 'redo').accelerator,
            platform === 'darwin' ? 'CmdorCtrl+Shift+Z' : 'Ctrl+Y');
    });
    test(`Selection menu actions and non-registering letter hints on ${platform}`, () => {
        const policy = loadMenu(platform), sent = [];
        const menu = policy.document_menu({id: 1, send: (...args) => sent.push(args)}, false);
        const labels = Array.from(menu.items, item => item.label.replace('&', ''));
        assert.deepEqual(labels.slice(labels.indexOf('Edit'), labels.indexOf('Edit') + 3), ['Edit', 'Selection', 'View']);
        const items = menu.items.find(item => item.label === '&Selection').submenu.filter(item => ['move_block', 'copy_block'].includes(item.id));
        assert.deepEqual(Array.from(items, item => item.label), ['Move selection (M)', 'Copy selection (C)']);
        for (const item of items) { assert.equal(item.accelerator, undefined); assert.equal(item.enabled, false); item.click(); }
        assert.deepEqual(sent, [], 'A disabled/stale native click must not dispatch');
        const ready = {menu, ready: true, selectionMode: 'rectangle'};
        policy.update_state(ready);
        for (const item of items) item.click();
        assert.deepEqual(sent.map(([channel, command]) => [channel, command.type]), [['big5_command', 'beginMoveBlock'], ['big5_command', 'beginCopyBlock']]);
        for (const [overrides, enabled] of [[{}, true], [{ready: false}, false], [{saving: true}, false], [{blocked: true}, false],
            [{settingsOpen: true}, false], [{settingsSaving: true}, false], [{nativeActionPending: true}, false], [{formFocused: true}, false],
            [{selectionMode: 'unit'}, false], [{selectionMode: 'preview'}, false]]) {
            policy.update_state({...ready, ...overrides});
            assert.equal(menu.getMenuItemById('move_block').enabled, enabled, JSON.stringify(overrides));
            assert.equal(menu.getMenuItemById('copy_block').enabled, enabled, JSON.stringify(overrides));
            if (!enabled) {
                sent.length = 0; for (const item of items) item.click();
                assert.deepEqual(sent, [], 'Disabled native callback must respect current main-process lock');
            }
        }
    });
    test(`Floating selection controls track the committed mode on ${platform}`, () => {
        const policy = loadMenu(platform), sent = [];
        const menu = policy.document_menu({id: 1, send: (...args) => sent.push(args)}, false);
        const flip = menu.getMenuItemById('flip_selection_x');
        assert.equal(menu.getMenuItemById('rotate_selection'), undefined);
        const stamp = menu.getMenuItemById('stamp_selection');
        const under = menu.getMenuItemById('selection_underneath');
        const over = menu.getMenuItemById('selection_over');
        const ready = {menu, ready: true, selectionMode: 'preview', previewValid: true, placementMode: 'over'};
        policy.update_state(ready);
        assert.equal(flip.accelerator, undefined);
        assert.equal(over.checked, true);
        assert.equal(under.checked, false);
        under.checked = true; under.click();
        assert.equal(under.checked, false, 'Keep the confirmed status until the renderer applies the mode');
        flip.click(); stamp.click();
        assert.deepEqual(JSON.parse(JSON.stringify(sent)), [
            ['big5_command', {type: 'togglePreviewPlacementMode', mode: 'underneath'}],
            ['big5_command', {type: 'transformPreview', direction: 'x'}],
            ['big5_command', {type: 'stampPreview'}],
        ]);
        policy.update_state({...ready, placementMode: 'underneath', previewValid: false});
        assert.equal(over.checked, false);
        assert.equal(under.checked, true);
        assert.equal(stamp.enabled, false);
        assert.equal(flip.enabled, true);
        policy.update_state({...ready, formFocused: true});
        assert.equal(flip.enabled, false);
        policy.update_state({...ready, selectionMode: 'unit'});
        assert.equal(over.checked, false);
    });
    test(`PNG export, Settings, and Insert menu shortcuts on ${platform}`, () => {
        const policy = loadMenu(platform), sent = [];
        const menu = policy.document_menu({id: 1, send: (...args) => sent.push(args)}, false);
        const file = menu.items.find(item => item.label.replace('&', '') === 'File').submenu;
        const edit = menu.items.find(item => item.label.replace('&', '') === 'Edit').submenu;
        const exportItem = file.find(item => item.id === 'export_png');
        const ansiItem = file.find(item => item.id === 'save_ansi');
        const saveItem = file.find(item => item.id === 'save');
        const saveAsItem = file.find(item => item.id === 'save_as');
        assert.ok(saveItem, 'normal Save remains available');
        assert.ok(saveAsItem, 'normal Save As remains available');
        assert.equal(ansiItem, undefined, 'the ANSI copy command is absent');
        assert.equal(file.some(item => item.id === 'save_as_project'), false, 'no project save action');
        const settingsItem = edit.find(item => item.id === 'settings');
        const insertItem = edit.find(item => item.id === 'toggle_insert_mode');
        assert.equal(exportItem.accelerator, 'CmdorCtrl+Shift+E');
        assert.equal(settingsItem.accelerator, 'CmdorCtrl+,');
        assert.equal(insertItem.label, platform === 'darwin' ? 'Toggle Insert Mode (Insert)' : 'Toggle Insert Mode');
        assert.equal(insertItem.accelerator, platform === 'darwin' ? undefined : 'Insert');
        assert.equal(insertItem.registerAccelerator, platform === 'darwin' ? undefined : false);
        assert.equal(insertItem.type, 'checkbox');

        const ready = {menu, ready: true, editMode: 'overwrite'};
        policy.update_state(ready);
        assert.equal(exportItem.enabled, true);
        assert.equal(saveItem.enabled, true);
        assert.equal(saveAsItem.enabled, true);
        assert.equal(settingsItem.enabled, true);
        assert.equal(insertItem.enabled, true);
        exportItem.click();
        saveItem.click();
        saveAsItem.click();
        settingsItem.click();
        insertItem.checked = true;
        insertItem.click(insertItem);
        assert.deepEqual(JSON.parse(JSON.stringify(sent)), [
            ['big5_command', {type: 'exportPng'}],
            ['big5_command', {type: 'save'}],
            ['big5_command', {type: 'saveAs'}],
            ['big5_command', {type: 'showSettings'}],
            ['big5_command', {type: 'setEditMode', mode: 'insert'}],
        ]);

        for (const overrides of [{blocked: true}, {saving: true}, {pickerOpen: true}]) {
            policy.update_state({...ready, ...overrides});
            assert.equal(exportItem.enabled, false, JSON.stringify(overrides));
            assert.equal(saveItem.enabled, false, JSON.stringify(overrides));
            assert.equal(saveAsItem.enabled, false, JSON.stringify(overrides));
        }
        for (const overrides of [{settingsSaving: true}, {nativeActionPending: true}]) {
            policy.update_state({...ready, ...overrides});
            assert.equal(settingsItem.enabled, false, JSON.stringify(overrides));
        }
        policy.update_state({...ready, formFocused: true});
        assert.equal(insertItem.enabled, false);
    });
}
