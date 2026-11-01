"use strict";
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

// Electron's native menu builder is unavailable in Node. Keep the actual menu
// policy and click callbacks; substitute only its native object construction.
function loadMenu(platform) {
    const buildFromTemplate = items => ({items, getMenuItemById(id) {
        for (const item of items) {
            if (item.id === id) return item;
            const found = item.submenu && buildFromTemplate(item.submenu).getMenuItemById(id);
            if (found) return found;
        }
    }});
    const module = {exports: {}};
    vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, '../../app/menu.js'), 'utf8'), {
        module, process: {platform}, require: name => name === 'electron' ? {Menu: {buildFromTemplate}} : require(name)
    });
    return module.exports;
}

for (const platform of ['linux', 'darwin', 'win32']) {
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
        const items = menu.items.find(item => item.label === '&Selection').submenu;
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
}
