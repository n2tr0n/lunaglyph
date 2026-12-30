const assert = require("node:assert/strict"), {ipcRenderer} = require("electron");
const {openChooser, openManager, selectCollection, chooseCollection, toggleFavourite: contextFavourite} = require("./chooser-controls");
const context = s => ({state: s.state, cursor: s.cursor, selection: s.selection, rectangle: s.rectangle, dirty: s.dirty, canUndo: s.canUndo, canRedo: s.canRedo});
async function environment() {
    const ui = await require("../../app/big5/controller").ready;
    const $ = selector => document.querySelector(selector);
    const idle = () => ui.idle();
    const click = selector => { const node = $(selector); assert.ok(node, selector); assert.equal(node.disabled, false, selector); node.click(); };
    const change = (selector, value) => { const node = $(selector); if (node.type === "checkbox") node.checked = value; else node.value = String(value); node.dispatchEvent(new Event("change", {bubbles: true})); };
    const ok = async command => { const result = await ui.command(command); assert.equal(result.ok, true, JSON.stringify(result)); return result; };
    function ordinaryIndex(key) {
        const {profile,renderer,rendering}=ui.session.activeResources();
        const {createCharacterCatalog,builtInBank}=require("../../app/big5/character-banks");
        return builtInBank(createCharacterCatalog({profile,glyphStatus:renderer.glyphStatus,rendering}),"all").findIndex(entry=>entry.key===key);
    }
    async function manage() { openManager(); await idle(); assert.equal($("#big5-personal-manager").hidden, false); }
    async function choose(key) {
        selectCollection("all");
        const index = ordinaryIndex(key);
        assert.ok(index >= 0); change("[data-grid-page-input]", Math.floor(index / 96) + 1);
        click(`[data-grid-entry][data-key="${key}"]`); await idle();
    }
    async function assign(slot, key) {
        click(`[data-personal-slot-select="${slot}"]`); click("[data-personal-choose]"); await choose(key);
    }
    async function event(type, x, y = 0, held = false) {
        const s = ui.session.snapshot(), rect = $("#canvas_container").getBoundingClientRect();
        await ipcRenderer.invoke("personal_bank_input", {type, x: Math.round(rect.left + (x + .5) * rect.width / s.state.columns),
            y: Math.round(rect.top + (y + .5) * rect.height / s.state.rows), button: "left", clickCount: 1, ...(held ? {modifiers: ["leftButtonDown"]} : {})});
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); await idle();
    }
    async function toggleFavourite(key, {close = true} = {}) {
        const manager = $("#big5-personal-manager");
        if (manager && !manager.hidden) click("[data-personal-choose]"); else openChooser();
        await idle(); assert.equal($("[data-chooser]").hidden, false, "Favourite action uses the live production character chooser");
        selectCollection("all");
        const index = ordinaryIndex(key);
        assert.ok(index >= 0, `Character bank contains ${key}`);
        change("[data-grid-page-input]", Math.floor(index / 96) + 1); await idle();
        const action = $(`[data-grid-entry][data-key="${key}"]`); assert.ok(action, `Chooser exposes favourite glyph ${key}`);
        const before = action.dataset.favourite;
        assert.ok(before === "true" || before === "false");
        contextFavourite(key); await idle();
        const updated = $(`[data-grid-entry][data-key="${key}"]`);
        assert.ok(updated, `Chooser retains favourite action ${key}`);
        assert.notEqual(updated.dataset.favourite, before, `Chooser toggles favourite ${key}`);
        if (close) { click("[data-chooser-cancel]"); await idle(); }
    }
    return {ui, $, click, change, idle, ok, manage, choose, assign, event, toggleFavourite};
}
async function exactInput({bankId}) {
    const {ui, $, click, change, idle, ok, manage, choose, assign, event, toggleFavourite} = await environment();
    await ok({type: "moveCursor", action: {type: "point", x: 0, y: 2}});
    const untouched = context(ui.session.snapshot());
    await manage();
    for (let i = 0; i < 12; i++) await assign(i, (65 + i).toString(16));
    click("[data-personal-close]"); await chooseCollection(`personal:bank:${bankId}`); await idle();
    const barKeys = [...document.querySelectorAll('[data-bank-slot]')].map(node => node.querySelector('[data-glyph]')?.dataset.key || null);
    assert.deepEqual(barKeys, Array.from({length: 12}, (_, i) => (65 + i).toString(16)), `All assignments populate their exact bar slots: ${JSON.stringify(barKeys)}`);
    assert.deepEqual(context(ui.session.snapshot()), untouched);
    $("#big5-text-input").focus();
    for (let i = 1; i <= 12; i++) { await ipcRenderer.invoke("personal_bank_input", {type: "keyDown", keyCode: `F${i}`}); await ipcRenderer.invoke("personal_bank_input", {type: "keyUp", keyCode: `F${i}`}); await idle(); }
    assert.deepEqual(ui.session.snapshot().state.cells.slice(160, 172).map(c => ({bytes: c.bytes, fg: c.fg, bg: c.bg})), Array.from({length: 12}, (_, i) => ({bytes: [65 + i], fg: 6, bg: 3})));
    await ok({type: "moveCursor", action: {type: "point", x: 1, y: 2}}); await ok({type: "setEditMode", mode: "insert"});
    click('[data-bank-slot="0"] [data-glyph]'); await idle();
    // HEAD 37c691f deliberately made glyph clicks overwrite, independently of
    // Insert mode. F-key placement still follows the document's editing mode.
    assert.deepEqual(ui.session.snapshot().state.cells.slice(160, 164).map(c => c.bytes), [[65], [65], [67], [68]]);
    assert.equal(ui.session.snapshot().editMode, "insert");
    await ok({type: "undo"}); $("#big5-text-input").focus();
    await ipcRenderer.invoke("personal_bank_input", {type: "keyDown", keyCode: "F1"});
    await ipcRenderer.invoke("personal_bank_input", {type: "keyUp", keyCode: "F1"}); await idle();
    assert.deepEqual(ui.session.snapshot().state.cells.slice(160, 164).map(c => c.bytes), [[65], [65], [66], [67]]);
    await ok({type: "undo"}); await ok({type: "setEditMode", mode: "overwrite"});
    const entries = ui.session.activeResources().profile.entries(), aliases = entries.filter(e => e.bytes.length === 2 && e.unicode === "╭" && ui.session.activeResources().renderer.glyphStatus(e.bytes).available);
    const pair = entries.find(e => e.bytes.length === 2 && ui.session.activeResources().renderer.glyphStatus(e.bytes).available);
    assert.ok(pair); const keys = (aliases.length >= 2 ? aliases.slice(0, 2) : [pair, pair]).map(e => Buffer.from(e.bytes).toString("hex"));
    await manage(); await assign(0, keys[0]); await assign(2, keys[1]); click('[data-personal-slot-select="1"]'); click('[data-personal-clear]'); await idle(); click('[data-personal-close]');
    await chooseCollection(`personal:bank:${bankId}`); await idle();
    await ok({type: 'moveCursor', action: {type: 'point', x: 0, y: 3}});
    for (const slot of [0, 2]) { click(`[data-bank-slot="${slot}"] [data-glyph]`); await idle(); }
    assert.deepEqual(ui.session.snapshot().state.cells.slice(240, 244).map(c => c.bytes), [[...Buffer.from(keys[0], 'hex')], null, [...Buffer.from(keys[1], 'hex')], null]);
    // Ordinary browsing of a personal slot selects the brush; assignment remains unchanged.
    click('[data-bank-slot="0"] [data-slot-label]'); await choose(keys[0]);
    await require("./tool-controls").selectTool("stamp"); await require('./draw-controls').changeDrawingControl('big5-drawing-split', true);
    for (const [suffix, value] of [['left-fg', 12], ['left-bg', 1], ['right-fg', 3], ['right-bg', 6]]) await require('./draw-controls').changeDrawingControl('big5-drawing-' + suffix, value);
    await idle(); const before = context(ui.session.snapshot());
    await toggleFavourite(keys[0]); assert.deepEqual(context(ui.session.snapshot()), before);
    await event('mouseDown', 10, 4); await event('mouseUp', 10, 4);
    const attrs = [{fg: 12, bg: 1}, {fg: 3, bg: 6}];
    assert.deepEqual(ui.session.snapshot().state.cells.slice(330, 332), [{blink: false, owner: 330, bytes: [...Buffer.from(keys[0], 'hex')], ...attrs[0]}, {blink: false, owner: 330, bytes: null, ...attrs[1]}]);
    await ok({type: 'undo'}); assert.deepEqual(ui.session.snapshot().state, before.state); await ok({type: 'redo'});
    await require("./tool-controls").selectTool("freehand"); await idle(); const freeBefore = context(ui.session.snapshot());
    await event('mouseDown', 10, 5); await event('mouseMove', 14, 5, true); await event('mouseUp', 14, 5);
    for (const x of [10, 12, 14]) assert.deepEqual(ui.session.snapshot().state.cells.slice(400 + x, 402 + x), [{blink: false, owner: 400 + x, bytes: [...Buffer.from(keys[0], 'hex')], ...attrs[0]}, {blink: false, owner: 400 + x, bytes: null, ...attrs[1]}]);
    await ok({type: 'undo'}); assert.deepEqual(context(ui.session.snapshot()), {...freeBefore, canRedo: true}); await ok({type: 'redo'});
    console.log(`PASS: personal all twelve trusted F keys/glyph insert/empty slots/exact pair aliases ${keys.join(',')}/Split Draw click+drag/history`);
    return {keys};
}
async function gatedChooser() {
    const {ui} = await environment(), {createPanel} = require('../../app/big5/panel');
    const {profile, rendering} = require('../big5/helpers'), p = profile();
    let release; const gate = new Promise(resolve => { release = resolve; });
    const panel = createPanel({profile: p, rendering: rendering(), command: async () => ({ok: true}), finishFreehand: () => gate, strokeBusy: () => true,
        renderer: {glyphStatus: () => ({available: true, reason: null}), renderGlyph: async () => document.createElement('canvas')}});
    try {
        panel.update(ui.session.snapshot());
        const root = [...document.querySelectorAll('#big5-panel')].at(-1);
        openChooser(root);
        assert.equal(panel.chooserOpen(), false, 'Chooser waits for admitted stroke to finish');
        panel.update({...ui.session.snapshot(), documentEpoch: ui.session.snapshot().documentEpoch + 1});
        release(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
        assert.equal(panel.chooserOpen(), false, 'Old-profile deferred chooser cannot reopen on activation');
    } finally { release(); panel.dispose(); }
}
async function persistenceWrite() {
    const {ui, $, click, change, idle, manage, assign, toggleFavourite} = await environment(); await idle();
    assert.equal(ui.session.snapshot().canUndo, false);
    const entries = ui.session.activeResources().profile.entries(), available = entries.filter(e => e.bytes.length === 2 && ui.session.activeResources().renderer.glyphStatus(e.bytes).available);
    const aliases = available.filter(e => e.unicode === '╭');
    const keys = (aliases.length >= 2 ? aliases.slice(0, 2) : available.slice(0, 2)).map(e => Buffer.from(e.bytes).toString('hex'));
    await manage(); $('[data-personal-name]').value = 'Lines'; click('[data-personal-create]'); await idle();
    const id = $('[data-personal-select-bank]').dataset.personalSelectBank;
    await assign(0, keys[0]); await assign(2, keys[1]);
    for (const key of keys) await toggleFavourite(key);
    $('[data-personal-name]').value = 'Other'; click('[data-personal-create]'); await idle();
    const otherId = [...document.querySelectorAll('[data-personal-select-bank]')].find(n => n.textContent === 'Other').dataset.personalSelectBank;
    click(`[data-personal-select-bank="${otherId}"]`); $('[data-personal-name]').value = 'Other renamed'; click('[data-personal-rename]'); await idle(); click('[data-personal-up]'); await idle();
    click('[data-personal-close]'); await chooseCollection('ascii'); change('[data-bank-page-input]', 3); await idle();
    await chooseCollection(`personal:bank:${id}`); await idle();
    assert.equal(ui.session.snapshot().dirty, false); assert.equal(ui.session.snapshot().canUndo, false);
    return {id, otherId, keys, profileHash: ui.session.snapshot().state.profileHash};
}
async function persistenceRead({id, otherId, keys, admitted = false, transferId = null}) {
    const {ui, $, click, change, idle} = await environment(); await idle();
    assert.equal($('[data-script-filter]').value, `personal:bank:${id}`);
    assert.equal($('[data-bank-slot="0"] [data-glyph]').dataset.key, keys[0]);
    assert.equal($('[data-bank-slot="1"] [data-empty-slot]').disabled, true);
    assert.equal($('[data-bank-slot="2"] [data-glyph]').dataset.key, keys[1]);
    assert.equal(ui.session.snapshot().canUndo, false); assert.equal(ui.session.snapshot().dirty, false);
    await chooseCollection('ascii'); assert.equal($('[data-bank-page-input]').value, '3'); await idle();
    openManager(); await idle();
    const banks = [...document.querySelectorAll('[data-personal-select-bank]')].map(n => [n.dataset.personalSelectBank, n.textContent]);
    assert.deepEqual(banks.slice(0, 2), [[otherId, 'Other renamed'], [id, 'Lines']]);
    assert.equal(banks.length, (admitted ? 3 : 2) + Number(!!transferId)); if (admitted) assert.equal(banks[2][1], 'Admitted at Close');
    if (transferId) assert.deepEqual(banks.at(-1), [transferId, 'Restart Cut']);
    assert.deepEqual([...document.querySelectorAll('[data-personal-favourite]')].map(n => n.dataset.personalFavourite), transferId ? [] : keys);
    click('[data-personal-close]'); await chooseCollection(`personal:bank:${id}`); await idle();
    return true;
}
module.exports = {environment, exactInput, gatedChooser, persistenceWrite, persistenceRead, context, toggleFavourite: async (key, options) => environment().then(({toggleFavourite}) => toggleFavourite(key, options))};
