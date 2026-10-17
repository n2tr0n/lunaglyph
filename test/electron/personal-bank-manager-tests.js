const assert = require("node:assert/strict");
const {emptyPersonalProfile, reducePersonalBanks, resolvePersonalEntry} = require("../../app/big5/personal-banks");
let createPersonalBankManager = null;
try { ({createPersonalBankManager} = require("../../app/big5/personal-bank-manager")); } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
}

async function run() {
    assert.equal(typeof createPersonalBankManager, "function", "manager must export createPersonalBankManager before DOM behavior can run");
    console.log("manager test entered");
    const catalog = {all: [
        {key: "41", bytes: [0x41], width: 1, unicode: "A", available: true},
        {key: "8140", bytes: [0x81, 0x40], width: 2, unicode: "中", available: true}
    ]};
    let state = emptyPersonalProfile(), id = 0;
    const lookupEntry = key => catalog.all.find(entry => entry.key === key) || null;
    const mutate = async operation => {
        try {
            const result = reducePersonalBanks(state, operation, {createBankId: () => (++id).toString(16).padStart(32, "0"), lookupEntry});
            state = result.state;
            return {ok: true, state};
        } catch (error) { return {ok: false, error: {message: error.message}, state}; }
    };
    const root = document.createElement("div"); document.body.append(root);
    const pendingChoices = [];
    const calls = [];
    const manager = createPersonalBankManager({root, catalog, rendering: {}, renderGlyph: async ({bytes}) => {
        calls.push(bytes.join("")); if (bytes.length === 2) throw Error("fixture preview failure");
        const canvas = document.createElement("canvas"); canvas.width = 2; canvas.height = 2; return canvas;
    }, getTypingColors: () => ({fg: 7, bg: 0}), getState: () => state, mutate,
    chooseCharacter: args => { pendingChoices.push(args); return true; }, focusArtwork: () => calls.push("focus"), onModalState: value => calls.push(`modal:${value}`)});

    manager.open();
    const click = selector => { const node = root.querySelector(selector); assert.ok(node, `missing ${selector}`); node.click(); return node; };
    root.querySelector('[data-personal-name]').value = '<img>';
    click('[data-personal-create]'); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(state.banks.length, 1); assert.equal(state.banks[0].name, '<img>');
    assert.equal(root.querySelectorAll('img').length, 0); assert.equal(root.querySelector('[data-personal-bank]').textContent.includes('<img>'), true);
    for (const slot of [0, 1]) {
        const control = root.querySelector(`[data-personal-slot-select="${slot}"]`), rect = control.getBoundingClientRect();
        const hit = document.elementFromPoint((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2);
        assert.ok(control === hit || control.contains(hit), `F${slot + 1} manager selector must be hit-testable; rect=${JSON.stringify(rect.toJSON())} hit=${hit?.outerHTML}`);
    }
    const bankId = state.banks[0].id;
    click('[data-personal-rename]'); // rename control consumes the name input
    root.querySelector('[data-personal-name]').value = 'Renamed';
    click('[data-personal-rename]'); await new Promise(resolve => setTimeout(resolve, 0));
    root.querySelector('[data-personal-name]').value = 'Second'; click('[data-personal-create]'); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(state.banks.length, 2);
    click('[data-personal-down]'); await new Promise(resolve => setTimeout(resolve, 0)); assert.equal(state.banks[1].id, bankId);
    click('[data-personal-up]'); await new Promise(resolve => setTimeout(resolve, 0)); assert.equal(state.banks[0].id, bankId);
    click('[data-personal-slot-select="1"]'); click('[data-personal-choose]');
    assert.equal(pendingChoices.length, 1);
    pendingChoices.shift().onChoose("41"); await new Promise(resolve => setTimeout(resolve, 0));
    click('[data-personal-slot-select="2"]'); click('[data-personal-choose]');
    const stale = pendingChoices.shift();
    manager.close(); manager.open(); stale.onChoose("8140"); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(state.banks[0].slots[2], null, "late nested selection must not target reopened manager");
    click('[data-personal-slot-select="2"]'); assert.match(root.querySelector('[data-personal-choose]').textContent, /Choose character/);
    click('[data-personal-choose]'); pendingChoices.shift().onChoose("8140"); await new Promise(resolve => setTimeout(resolve, 0));
    click('[data-personal-slot-select="2"]'); assert.match(root.querySelector('[data-personal-choose]').textContent, /Replace/);
    click('[data-personal-slot-select="1"]'); click('[data-personal-clear]'); await new Promise(resolve => setTimeout(resolve, 0));
    const managedBank = state.banks.find(bank => bank.id === bankId);
    assert.equal(managedBank.slots[1], null); assert.equal(managedBank.slots[2], "8140");
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.match(root.querySelector('[data-personal-feedback]').textContent, /fixture preview failure/);

    // Retained unavailable entries remain removable; deletion is retired on blur.
    state = {...state, favourites: ["43"]}; manager.update();
    click('[data-personal-favourite-remove="43"]'); await new Promise(resolve => setTimeout(resolve, 0));
    click('[data-personal-delete]'); assert.ok(root.querySelector('[data-personal-confirm-delete]'));
    window.dispatchEvent(new Event("blur")); click('[data-personal-confirm-delete]'); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(state.banks.length, 2, "blurred confirmation must not delete");
    click('[data-personal-delete]');
    assert.equal(document.activeElement, root.querySelector('[data-personal-cancel-delete]'), "Deletion defaults to the safe Cancel action");
    click('[data-personal-cancel-delete]'); assert.equal(state.banks.length, 2);
    click('[data-personal-delete]'); click('[data-personal-confirm-delete]'); await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(state.banks.map(bank => bank.name), ['Second']);
    assert.ok(calls.includes("65"));
    manager.dispose(); root.remove();
    console.log("PASS personal manager create/rename/reorder, safe labels, stable slots, stale chooser, unavailable favourite, blur confirmation and previews");
    return true;
}
module.exports = {run};
