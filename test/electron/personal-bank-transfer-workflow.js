const assert = require('node:assert/strict'), {ipcRenderer} = require('electron');
const {openManager, chooseCollection, selectCollection} = require('./chooser-controls');
const {environment, context} = require('./personal-bank-workflow');
const retainedKey = '8264'; // Private-use in shipped UAO, unmapped in the local profile.

async function start(mode) {
    const {click, idle} = await environment();
    openManager(); await idle();
    click('[data-personal-show-favourites]');
    click(`[data-personal-transfer-${mode}]`);
}

async function submit(name) {
    const {$, click} = await environment();
    const input = $('[data-personal-transfer-name]');
    input.value = name; input.dispatchEvent(new Event('input', {bubbles: true}));
    click('[data-personal-transfer-submit]');
}

async function readBank(name) {
    const {ui, $, click, idle} = await environment();
    const before = context(ui.session.snapshot());
    const bank = [...document.querySelectorAll('[data-personal-select-bank]')].find(node => node.textContent === name);
    assert.ok(bank, `Expected saved favorite ${name}`);
    const id = bank.dataset.personalSelectBank;
    bank.click();
    const slots = [...document.querySelectorAll('[data-personal-slot-select]')].map(node => node.getAttribute('aria-label'));
    assert.match(slots[1], /^F2 8264 · unavailable/);
    click('[data-personal-close]');
    await chooseCollection(`personal:bank:${id}`, document, slots[0].split(' ')[1].toLowerCase()); await idle();
    const unavailable = $('[data-bank-slot="1"] [data-glyph]');
    assert.equal(unavailable.dataset.key, retainedKey); assert.equal(unavailable.disabled, true);
    $('#big5-text-input').focus();
    await ipcRenderer.invoke('personal_bank_input', {type: 'keyDown', keyCode: 'F2'});
    await ipcRenderer.invoke('personal_bank_input', {type: 'keyUp', keyCode: 'F2'});
    await idle();
    selectCollection(`personal:bank:${id}`); await idle();
    const tile = $(`[data-grid-entry][data-key="${retainedKey}"]`);
    assert.ok(tile); assert.equal(tile.disabled, true);
    click('[data-chooser-cancel]'); await idle();
    assert.deepEqual(context(ui.session.snapshot()), before);
    return {id, slots};
}

module.exports = {retainedKey, start, submit, readBank};
