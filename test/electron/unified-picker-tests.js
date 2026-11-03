const assert = require("node:assert/strict");
const {createCharacterBankView} = require("../../app/big5/character-bank-view");
const {emptyPersonalProfile} = require("../../app/big5/personal-banks");
const {openChooser, selectCollection, commitCollection} = require("./chooser-controls");

async function run({catalog, profile, renderer, rendering}) {
    const root = document.createElement("div"); document.body.append(root);
    const id = "a".repeat(32), chosen = [], nav = [], personalNav = [], assigned = [];
    const personal = {...emptyPersonalProfile(), favourites: [...Array.from({length: 110}, (_, i) => catalog.all[i].key)],
        banks: [{id, name: "Sparse", slots: [null, "41", ...Array(10).fill(null)]}]};
    const view = createCharacterBankView({root, catalog, rendering, personalState: personal,
        renderGlyph: async () => ({canvas: document.createElement("canvas")}),
        onSelect: item => chosen.push(item), onNavigation: item => nav.push(item), onPersonalNavigation: item => personalNav.push(item)});
    const changePage = value => { const input = root.querySelector("[data-grid-page-input]"); input.value = String(value); input.dispatchEvent(new Event("change")); };
    const cancel = () => root.querySelector("[data-chooser-cancel]").click();
    const origin = view.snapshot();
    selectCollection("all", root);
    // Independent profile byte identities, not the catalogue builder under test.
    const expected = profile.entries().map(entry => Buffer.from(entry.bytes).toString("hex")), seen = [];
    const max = Number(root.querySelector("[data-grid-page-input]").max);
    for (let page = 1; page <= max; page++) {
        changePage(page);
        for (const node of root.querySelectorAll("[data-grid-entry]")) {
            seen.push(node.dataset.key);
            assert.equal(node.disabled, !renderer.glyphStatus([...Buffer.from(node.dataset.key, "hex")]).available, `All characters retains independent font availability for ${node.dataset.key}`);
        }
    }
    assert.deepEqual(seen, expected, "All characters exposes every active-profile encoded identity across all pages, including unavailable glyphs and byte aliases");
    const menu = root.querySelector("[data-bank-group]");
    assert.equal([...menu.options].filter(option => option.textContent === "All characters").length, 1);
    assert.equal([...menu.options].some(option => option.textContent === "All scripts"), false);
    for (const value of ["blocks", "lines", "triangles", "symbols", "punctuation", "ascii", "han", "hiragana", "katakana", "bopomofo", "other", "personal:favourites", `personal:bank:${id}`]) {
        selectCollection(value, root);
        assert.equal(menu.value, value, `one live selector browses ${value}`);
    }
    assert.deepEqual(nav, []); assert.deepEqual(personalNav, []); assert.deepEqual(chosen, []);
    cancel(); assert.deepEqual(view.snapshot(), origin, "Cancel restores origin after browsing all collection types");
    commitCollection("personal:favourites", root, "30");
    assert.equal(root.querySelector("[data-bank-page-input]").value, "2");
    commitCollection(`personal:bank:${id}`, root, "41");
    assert.equal(view.snapshot().chooserOpen, false, "choosing a sparse custom entry closes and commits the chooser");
    assert.deepEqual(view.getBankSlot(1).bytes, [65], "personal choice preserves null-slot positions");
    assert.equal(view.getBankSlot(0), null); assert.equal(personalNav.at(-1).bankId, id);
    selectCollection("personal:favourites", root);
    assert.equal(root.querySelector("[data-bank-page-input]").value, "2", "choosing a custom slot must not reset the remembered favourites page");
    cancel();
    const before = {snapshot: view.snapshot(), source: view.getActiveSource(), nav: nav.length, personalNav: personalNav.length, chosen: chosen.length};
    assert.equal(view.openAssignmentChooser({onChoose: key => assigned.push(key)}), true);
    selectCollection("personal:favourites", root); changePage(2);
    selectCollection(`personal:bank:${id}`, root);
    root.querySelector('[data-grid-entry][data-key="41"]').click();
    assert.deepEqual(assigned, ["41"], "assignment can choose exact personal encoded entries without changing artwork navigation");
    assert.equal(view.getActiveSource(), before.source); assert.deepEqual(view.snapshot(), before.snapshot);
    assert.equal(nav.length, before.nav); assert.equal(personalNav.length, before.personalNav); assert.equal(chosen.length, before.chosen, "assignment invokes only its callback");
    // High All page must never leak into a one-grid personal source.
    selectCollection("all", root); changePage(max);
    selectCollection("personal:favourites", root); changePage(2);
    view.updatePersonal({...personal, favourites: ["41"], banks: []});
    assert.equal(root.querySelector("[data-grid-page-input]").value, "1", "peer shrink clamps chooser page");
    selectCollection("personal:favourites", root);
    view.updatePersonal({...personal, favourites: [], banks: []});
    assert.equal(root.querySelectorAll("[data-grid-entry]").length, 0);
    assert.equal(root.querySelector("[data-bank-group]").disabled, false, "empty personal source retains collection access");
    root.querySelector("[data-bank-page-input]").focus();
    assert.ok(root.querySelector("[data-chooser]").contains(document.activeElement), "empty chooser still traps focus");
    cancel();
    assert.equal(view.getActiveSource(), "personal:favourites", "cancel cannot restore a peer-deleted bank");
    openChooser(root); selectCollection("all", root); cancel();
    view.dispose(); root.remove();

    const shrinkRoot = document.createElement("div"); document.body.append(shrinkRoot);
    let shrinking = {...emptyPersonalProfile(), favourites: Array.from({length: 13}, (_, i) => (32 + i).toString(16))};
    const shrinkView = createCharacterBankView({root: shrinkRoot, catalog, rendering, personalState: shrinking,
        renderGlyph: async () => ({canvas: document.createElement("canvas")}),
        onPersonalOperation: async operation => {
            shrinking = {...shrinking, favourites: shrinking.favourites.filter(key => key !== operation.key)};
            return {ok: true, state: shrinking};
        }});
    commitCollection("personal:favourites", shrinkRoot, "2c");
    assert.equal(shrinkRoot.querySelector("[data-bank-page-input]").value, "2");
    openChooser(shrinkRoot);
    shrinkRoot.querySelector('[data-favourite-action="2c"]').click();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(shrinkRoot.querySelector("[data-bank-page-input]").value, "1", "removing the last favourite on a bank page repairs the active page before repainting");
    shrinkRoot.querySelector("[data-chooser-cancel]").click();
    assert.equal(shrinkRoot.querySelector("[data-bank-page-input]").value, "1", "Cancel cannot restore a now-out-of-range personal page");
    shrinkView.dispose(); shrinkRoot.remove();
}
module.exports = {run};
