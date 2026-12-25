const {openManager} = require("./chooser-controls");
"use strict";
const assert = require("node:assert/strict");
const {ipcRenderer} = require("electron");
const clipboard = require("../../app/big5/desktop-clipboard");
const $ = id => document.getElementById(id);
async function run({scratch}) {
    const ui = await require("../../app/big5/controller").ready;
    const faults = require('./selection-faults');
    const snap = () => ui.session.snapshot();
    const ok = async command => { const result = await ui.command(command); assert.equal(result.ok, true, JSON.stringify(result)); await ui.idle(); };
    const native = async action => { await ipcRenderer.invoke("p2c-native", action); await ui.idle(); };
    const key = async (key, options = {}) => { $("big5-text-input").dispatchEvent(new KeyboardEvent("keydown", {key, bubbles: true, cancelable: true, ...options})); await ui.idle(); };
    const letter = keyCode => native({keys: [
        {type: 'keyDown', key: keyCode.toLowerCase(), code: 'Key' + keyCode, windowsVirtualKeyCode: keyCode.charCodeAt(0), text: keyCode.toLowerCase(), unmodifiedText: keyCode.toLowerCase()},
        {type: 'keyUp', key: keyCode.toLowerCase(), code: 'Key' + keyCode, windowsVirtualKeyCode: keyCode.charCodeAt(0)}]});
    const shortcut = (keyCode, modifiers = 2, repeat = false) => {
        const flags = [[1, 'alt'], [2, 'control'], [4, 'meta'], [8, 'shift']].filter(([bit]) => modifiers & bit).map(([, name]) => name);
        return native({shortcutKeys: [
            {type: 'keyDown', keyCode, modifiers: [...flags, ...(repeat ? ['isAutoRepeat'] : [])]},
            {type: 'keyUp', keyCode, modifiers: flags}]});
    };
    const menu = () => ipcRenderer.invoke("p2c-native", {menuState: true});
    const select = () => ok({type: "selectRectangle", anchor: {x: 2, y: 0}, focus: {x: 2, y: 1}});
    const startActions = state => state.selection.filter(item => ["move_block", "copy_block"].includes(item.id));
    const enabled = async expected => { const state = await menu(); assert.deepEqual(startActions(state).map(item => item.enabled), [expected, expected]); };
    ui.focusArtwork();
    const state = await menu(), labels = state.labels.map(label => label.replace('&', ''));
    assert.equal(state.edit.find(item => item.id === 'undo').accelerator, 'CmdorCtrl+Z');
    assert.equal(state.edit.find(item => item.id === 'redo').accelerator, process.platform === 'darwin' ? 'CmdorCtrl+Shift+Z' : 'Ctrl+Y');
    if (process.platform !== 'darwin') {
        await ok({type: 'place', x: 0, y: 0, bytes: [65]}); await ok({type: 'place', x: 1, y: 0, bytes: [66]});
        await shortcut('Z', 2); await shortcut('Z', 2);
        faults.takeCommands(); await shortcut('Y');
        assert.deepEqual(faults.takeCommands(), ['redo'], 'Registered main Ctrl+Y handler dispatches exactly one redo');
        assert.deepEqual(snap().state.cells.slice(0, 2).map(cell => cell.bytes), [[65], [32]], 'one Ctrl+Y restores only one of two undone edits');
        await shortcut('Z', 2); assert.deepEqual(snap().state.cells.slice(0, 2).map(cell => cell.bytes), [[32], [32]], 'Ctrl+Z remains undo');
        await shortcut('Z', 10); assert.deepEqual(snap().state.cells.slice(0, 2).map(cell => cell.bytes), [[65], [32]], 'Ctrl+Shift+Z remains alternate redo');
        await ok({type: 'undo'});
        faults.takeCommands();
        await native({keys: [{type: 'keyDown', key: 'y', code: 'KeyY', windowsVirtualKeyCode: 89, modifiers: 2},
            {type: 'keyUp', key: 'y', code: 'KeyY', windowsVirtualKeyCode: 89, modifiers: 2}]});
        assert.deepEqual(faults.takeCommands(), ['redo'], 'Trusted CDP renderer route dispatches exactly one redo');
        assert.deepEqual(snap().state.cells.slice(0, 2).map(cell => cell.bytes), [[65], [32]]);
        await ok({type: 'undo'});
        faults.takeCommands(); await key('y', {ctrlKey: true});
        assert.deepEqual(faults.takeCommands(), ['redo'], 'Renderer fallback dispatches exactly one Ctrl+Y redo');
        assert.deepEqual(snap().state.cells.slice(0, 2).map(cell => cell.bytes), [[65], [32]]);
        await ok({type: 'undo'});
        const undone = snap().state;
        faults.takeCommands();
        await shortcut('Y', 2, true);
        for (const modifiers of [10, 3, 4, 6]) await shortcut('Y', modifiers);
        for (const options of [{ctrlKey: true, repeat: true}, {ctrlKey: true, shiftKey: true}, {ctrlKey: true, altKey: true}, {metaKey: true}, {ctrlKey: true, metaKey: true}, {ctrlKey: true, isComposing: true}]) await key('y', options);
        assert.deepEqual(faults.takeCommands(), [], 'Repeat, unrelated modifiers and composing fallback do not redo');
        assert.equal(snap().state, undone);
        const field = document.createElement('textarea'); document.body.appendChild(field); field.focus(); await ui.idle();
        await shortcut('Y'); await key('y', {ctrlKey: true});
        assert.deepEqual(faults.takeCommands(), [], 'Ordinary text field owns Ctrl+Y, including stale renderer events');
        assert.equal(snap().state, undone); field.remove(); ui.focusArtwork(); await ui.idle();
        await native({command: {type: 'showSettings'}});
        assert.ok($('big5-settings-modal'));
        await shortcut('Y'); await key('y', {ctrlKey: true});
        assert.deepEqual(faults.takeCommands(), [], 'Settings owns native and fallback Ctrl+Y');
        assert.equal(snap().state, undone);
        document.querySelector('[data-settings-close]').click(); await ui.idle(); ui.focusArtwork();
        const inputSink = $('big5-text-input');
        inputSink.dispatchEvent(new CompositionEvent('compositionstart', {bubbles: true})); faults.takeCommands();
        await shortcut('Y'); await key('y', {ctrlKey: true});
        assert.deepEqual(faults.takeCommands(), [], 'Composition/quarantine rejects native and fallback redo');
        inputSink.dispatchEvent(new CompositionEvent('compositionend', {bubbles: true}));
        await shortcut('Y'); assert.deepEqual(faults.takeCommands(), [], 'Post-composition quarantine rejects native redo');
        await key('ArrowRight'); faults.takeCommands();
        await letter('Y'); assert.ok(faults.takeCommands().includes('commitText'), 'Plain y remains normal typing');
        assert.equal(snap().state.cells.some(cell => cell.bytes?.[0] === 121), true);
        await ok({type: 'undo'});
        faults.takeCommands(); await shortcut('Y'); assert.deepEqual(faults.takeCommands(), ['redo']);
        assert.equal(snap().canRedo, false);
        assert.equal((await menu()).edit.find(item => item.id === 'redo').enabled, false);
        faults.takeCommands(); await shortcut('Y'); const disabledCommands = faults.takeCommands();
        assert.deepEqual(disabledCommands, [], 'Disabled native Redo never dispatches: ' + JSON.stringify(disabledCommands));
        await ok({type: 'undo'});
        await ok({type: 'moveCursor', action: {type: 'point', x: 0, y: 0}});
        console.log('PASS: Ctrl+Y registered main-handler simulation/fallback exactly once; Ctrl+Z/Shift+Z retained; repeats/modifiers/forms/Settings/composition/quarantine/plain-y/disabled gates');
    }
    assert.deepEqual(labels.slice(labels.indexOf('Edit'), labels.indexOf('Edit') + 3), ['Edit', 'Selection', 'View']);
    assert.deepEqual(startActions(state).map(({id, label, accelerator}) => ({id, label, accelerator})), [
        {id: 'move_block', label: 'Move selection (M)', accelerator: null}, {id: 'copy_block', label: 'Copy selection (C)', accelerator: null}]);
    assert.equal($("big5-copy-block"), null); assert.equal($("big5-move-block"), null);
    assert.equal($("big5-place-preview"), null); assert.equal($("big5-cancel-preview"), null); assert.equal($("big5-block-controls"), null);
    await enabled(false);
    faults.takeCommands();
    await native({menuClick: 'copy_block'}); await native({command: {type: 'beginMoveBlock'}});
    assert.equal(snap().preview, null); assert.deepEqual(faults.takeCommands(), [], 'No-selection actions never reach the session');
    const typingTrace = [], observeTyping = event => typingTrace.push({type: event.type, key: event.key, data: event.data, trusted: event.isTrusted, target: event.target.id, focus: document.activeElement?.id, windowFocus: document.hasFocus()});
    for (const type of ['keydown', 'beforeinput', 'input', 'focusin', 'focusout']) document.addEventListener(type, observeTyping, true);
    await letter('C'); await letter('M');
    for (const type of ['keydown', 'beforeinput', 'input', 'focusin', 'focusout']) document.removeEventListener(type, observeTyping, true);
    assert.deepEqual(snap().state.cells.slice(0, 2).map(cell => cell.bytes), [[99], [109]], 'Plain typing without selection stays text: ' + JSON.stringify({typingTrace, cursor: snap().cursor, cells: snap().state.cells.slice(0, 2)}));
    assert.deepEqual(typingTrace.filter(event => event.type === 'keydown').map(event => [event.key, event.trusted, event.target]), [['c', true, 'big5-text-input'], ['m', true, 'big5-text-input']]);
    await ok({type: 'undo'}); await ok({type: 'undo'});
    await ok({type: 'place', x: 1, y: 0, bytes: [164, 64], attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 2}]});
    await ok({type: 'place', x: 2, y: 1, bytes: [164, 64], attrs: [{fg: 3, bg: 5}, {fg: 6, bg: 1}]});
    await select(); await enabled(true);
    const before = snap();
    const gesture = async type => {
        const rect = $('canvas_container').getBoundingClientRect();
        $('canvas_container').dispatchEvent(new PointerEvent(type, {pointerId: 7, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1,
            shiftKey: true, clientX: rect.left + 25, clientY: rect.top + 30, bubbles: true, cancelable: true}));
        await ui.idle();
    };
    await gesture('pointerdown'); faults.takeCommands();
    await key('c'); await native({menuClick: 'move_block'});
    assert.equal(snap().preview, null); assert.deepEqual(faults.takeCommands(), [], 'Held selection gesture rejects keyboard and stale native actions before dispatch');
    await gesture('pointerup'); await select();
    // Stale enabled native menu clicks must not escape a focused ordinary form.
    const form = document.createElement('textarea'); document.body.appendChild(form); form.focus();
    ipcRenderer.emit('big5_command', {}, {type: 'beginCopyBlock'}); await ui.idle();
    await native({menuClick: 'copy_block'}); await letter('M');
    assert.equal(snap().preview, null); assert.equal(snap().state, before.state); assert.deepEqual(snap().rectangle, before.rectangle);
    assert.equal(form.value, 'm'); await enabled(false); form.remove(); ui.focusArtwork(); await ui.idle();
    for (const options of [{shiftKey: true}, {altKey: true}, {isComposing: true}, {keyCode: 229}, {repeat: true}]) {
        await key('c', options); assert.equal(snap().preview, null);
    }
    for (const name of ['Dead', 'Process']) { await key(name); assert.equal(snap().preview, null); }
    const sink = $("big5-text-input");
    sink.dispatchEvent(new CompositionEvent('compositionstart', {bubbles: true}));
    await native({menuClick: 'move_block'}); await key('c'); assert.equal(snap().preview, null);
    sink.dispatchEvent(new CompositionEvent('compositionend', {bubbles: true}));
    await key('m'); assert.equal(snap().preview, null, 'Post-composition quarantine remains authoritative');
    await key('ArrowRight'); await select();
    await ipcRenderer.invoke('p2c-native', {holdDialog: true});
    await ipcRenderer.invoke('p2c-native', {command: {type: 'saveAs'}});
    await ipcRenderer.invoke('p2c-native', {waitDialog: true});
    // Do not wait on ui.idle while the native chooser intentionally owns delivery.
    sink.dispatchEvent(new KeyboardEvent('keydown', {key: 'c', bubbles: true, cancelable: true}));
    await ipcRenderer.invoke('p2c-native', {menuClick: 'move_block'});
    await ipcRenderer.invoke('p2c-native', {command: {type: 'beginCopyBlock'}});
    assert.equal(snap().preview, null); await enabled(false);
    await ipcRenderer.invoke('p2c-native', {releaseDialog: true}); await ui.idle(); await enabled(true);
    assert.equal(snap().preview, null, 'Native work received during the dialog is discarded, not deferred until close');
    let release, entered;
    const gate = new Promise(resolve => { release = resolve; }), started = new Promise(resolve => { entered = resolve; });
    faults.beforeNextCommand('beginCopyBlock', async () => { entered(); await gate; });
    faults.takeCommands();
    sink.dispatchEvent(new KeyboardEvent('keydown', {key: 'C', bubbles: true, cancelable: true}));
    await started;
    sink.dispatchEvent(new KeyboardEvent('keydown', {key: 'c', repeat: true, bubbles: true, cancelable: true}));
    sink.dispatchEvent(new KeyboardEvent('keydown', {key: 'm', bubbles: true, cancelable: true}));
    await ipcRenderer.invoke('p2c-native', {menuClick: 'copy_block'});
    release(); await ui.idle();
    assert.deepEqual(faults.takeCommands(), ['beginCopyBlock'], 'Pending preview admission cannot dispatch twice');
    assert.equal(snap().preview.kind, 'copy'); await key('Escape');
    for (const kind of ['copy', 'move']) {
        await clipboard.writeText('clipboard sentinel');
        faults.takeCommands();
        await letter(kind === 'copy' ? 'C' : 'M');
        assert.equal(snap().preview?.kind, kind); assert.equal((await clipboard.read()).text, 'clipboard sentinel');
        assert.deepEqual(faults.takeCommands(), [kind === 'copy' ? 'beginCopyBlock' : 'beginMoveBlock'], 'Native plain letter starts exactly one renderer-owned preview');
        await enabled(false);
        const preview = snap().preview;
        faults.takeCommands();
        await key('c', {repeat: true}); await native({menuClick: 'move_block'});
        assert.equal(snap().preview, preview, 'Preview cannot restart from repeat or stale native action');
        assert.deepEqual(faults.takeCommands(), [], 'Preview repeat does not enqueue even a feedback command');
        await key('ArrowDown'); await key('ArrowRight');
        await key('Escape'); assert.equal(snap().state, before.state); assert.deepEqual(snap().rectangle, before.rectangle);
        await native({menuClick: kind + '_block'});
        assert.equal(snap().preview.kind, kind); assert.equal(document.activeElement, sink);
        await ok({type: 'positionPreview', x: 6, y: 3}); await key('Enter');
        const after = snap().state;
        assert.deepEqual(after.cells.slice(3 * 80 + 5, 3 * 80 + 7).map(({bytes, fg, bg}) => ({bytes, fg, bg})),
            [{bytes: [164, 64], fg: 9, bg: 4}, {bytes: null, fg: 14, bg: 2}]);
        assert.deepEqual(after.cells.slice(1, 3).map(cell => cell.bytes), kind === 'move' ? [[32], [32]] : [[164, 64], null]);
        await ok({type: 'undo'}); assert.deepEqual(snap().state, before.state); assert.deepEqual(snap().rectangle, before.rectangle);
        await ok({type: 'redo'}); assert.deepEqual(snap().state, after);
        await ok({type: 'undo'});
    }
    openManager(); await ui.idle();
    await letter('C'); await native({menuClick: 'move_block'});
    assert.equal(snap().preview, null); assert.equal(snap().state, before.state); await enabled(false);
    $('big5-personal-manager').dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
    await ui.idle(); ui.focusArtwork();
    await native({command: {type: 'showSettings'}}); await letter('C'); await native({menuClick: 'move_block'});
    assert.equal(snap().preview, null); assert.equal(snap().state, before.state); await enabled(false);
    assert.ok($('big5-settings-modal'), 'Actual settings modal owns artwork input');
    await new Promise(resolve => {
        const observer = new MutationObserver(() => { if (!$('big5-settings-modal')) { observer.disconnect(); resolve(); } });
        observer.observe(document.body, {childList: true});
        document.querySelector('[data-settings-close]').click();
    });
    await ui.idle(); ui.focusArtwork();
    const file = require('node:path').join(scratch, 'menu-epoch.ans');
    await ok({type: 'saveAs', destination: file});
    let finish, waiting;
    const held = new Promise(resolve => { finish = resolve; }), reached = new Promise(resolve => { waiting = resolve; });
    faults.afterNextCommand('selectAll', async () => { waiting(); await held; });
    await ipcRenderer.invoke('p2c-native', {command: {type: 'selectAll'}}); await reached;
    await ipcRenderer.invoke('p2c-native', {menuClick: 'copy_block'});
    const oldEpoch = snap().documentEpoch;
    assert.equal((await ui.command({type: 'open', path: file, kind: 'ansi'})).ok, true);
    assert.equal(snap().documentEpoch, oldEpoch + 1);
    assert.equal((await ui.command({type: 'selectRectangle', anchor: {x: 1, y: 0}, focus: {x: 2, y: 1}})).ok, true);
    faults.takeCommands(); finish(); await ui.idle();
    assert.deepEqual(faults.takeCommands(), [], 'Native queued receipt cannot target a replacement epoch even with a new rectangle');
    assert.equal(snap().preview, null);
    return 'PASS: Selection menu order/two hints/button removal/enabled/focus/native letters/typing/modifiers/composition/quarantine/held gesture/dialog/pending preview/history/split bytes/settings/personal modal/stale epoch';
}
async function red() {
    const ui = await require('../../app/big5/controller').ready, failures = [];
    const state = await ipcRenderer.invoke('p2c-native', {menuState: true});
    if (!state.selection) failures.push('missing Selection menu');
    if ($('big5-copy-block') || $('big5-move-block')) failures.push('obsolete block buttons present');
    await ui.command({type: 'selectRectangle', anchor: {x: 1, y: 0}, focus: {x: 2, y: 1}}); ui.focusArtwork();
    for (const [key, kind] of [['c', 'copy'], ['m', 'move']]) {
        $('big5-text-input').dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true})); await ui.idle();
        if (ui.session.snapshot().preview?.kind !== kind) failures.push(`plain ${key} does not start ${kind}`);
        if (ui.session.snapshot().preview) await ui.command({type: 'cancelPreview'});
    }
    console.log('BOUNDED_UI_RED:', JSON.stringify(failures));
    assert.deepEqual(failures, []);
    return 'PASS: bounded UI/menu/plain-letter probes';
}
module.exports = {run, red};
