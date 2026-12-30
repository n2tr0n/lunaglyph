const assert = require("node:assert/strict");
const {loadResourceBundle} = require("../../app/big5/resource-bundle");
const {createCharacterCatalog} = require("../../app/big5/character-banks");
const {createCharacterBankView} = require("../../app/big5/character-bank-view");
const {emptyPersonalProfile, reducePersonalBanks} = require("../../app/big5/personal-banks");
const {commitCollection, selectCollection, toggleFavourite} = require("./chooser-controls");
async function run({configPath}) {
    const bundle = await loadResourceBundle(configPath), {profile, renderer, rendering} = bundle;
    const complete = createCharacterCatalog({profile, glyphStatus: renderer.glyphStatus});
    // Simulate a retained identity absent from this view's catalogue; default UAO maps every structural pair.
    const privateFixture = {...complete.all.find(entry => entry.key === "43"), privateSlot: true};
    const catalog = {...complete, all: complete.all.filter(entry => entry.key !== "8140").map(entry => entry.key === "43" ? privateFixture : entry),
        privateSlots: [privateFixture]};
    const host = document.createElement("div"); document.body.append(host);
    const id = "a".repeat(32), activations = [], selections = [], navigation = [], operations = [];
    let personal = emptyPersonalProfile();
    personal = reducePersonalBanks(personal, {type: "createBank", name: "My lines"}, {createBankId: () => id}).state;
    personal = reducePersonalBanks(personal, {type: "assignSlot", bankId: id, slot: 1, key: "41"}).state;
    const deferredHost = document.createElement("div"); document.body.append(deferredHost);
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    const deferredView = createCharacterBankView({root: deferredHost, catalog, renderGlyph: renderer.renderGlyph, rendering,
        personalState: personal, beforeOpen: () => gate});
    try {
        deferredView.requestChooser();
        deferredView.browseFavorites();
        release(true);
        await gate;
        assert.equal(deferredHost.querySelector("[data-script-filter]").value, "personal:favourites",
            "the direct Favorites request wins over a regular picker waiting on the same edit");
        deferredHost.querySelector("[data-chooser-cancel]").click();
        assert.equal(deferredHost.querySelector("[data-bank-group]").value, "all");
    } finally {
        deferredView.dispose(); deferredHost.remove();
    }
    const view = createCharacterBankView({root: host, catalog, renderGlyph: renderer.renderGlyph, rendering,
        personalState: personal, onPersonalOperation: async operation => {
            operations.push(operation); personal = reducePersonalBanks(personal, operation).state; return {ok: true, state: personal};
        }, onPersonalNavigation: nav => navigation.push(nav), onSelect: value => selections.push(value), onActivate: value => activations.push(value)});
    const assertSlotHitLayout = width => {
        host.style.width = `${width}px`; host.style.height = "auto"; host.style.margin = "0";
        host.style.position = "absolute"; host.style.left = "0"; host.style.top = "0";
        const slots = [...host.querySelectorAll("[data-bank-slot]")];
        assert.equal(slots.length, 12);
        const rects = slots.map(slot => slot.getBoundingClientRect());
        const intersects = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        for (let i = 0; i < slots.length; i++) {
            const slot = slots[i], rect = rects[i];
            assert.ok(rect.width > 0 && rect.height > 0, `F${i + 1} slot must be visible at ${width}px`);
            const controls = [...slot.querySelectorAll("[data-glyph], [data-slot-label]")];
            assert.equal(controls.length, 2, `F${i + 1} must show glyph and label controls`);
            for (const control of controls) {
                const r = control.getBoundingClientRect();
                assert.ok(r.width > 0 && r.height > 0 && r.left >= rect.left && r.right <= rect.right && r.top >= rect.top && r.bottom <= rect.bottom,
                    `F${i + 1} control must be visible inside its own slot at ${width}px`);
                const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
                assert.ok(control === hit || control.contains(hit), `F${i + 1} control center must hit the control at ${width}px; host=${JSON.stringify(host.getBoundingClientRect().toJSON())} slot=${JSON.stringify(rect.toJSON())} control=${JSON.stringify(r.toJSON())} hit=${hit?.outerHTML}`);
            }
            for (let j = 0; j < i; j++) assert.equal(intersects(rect, rects[j]), false, `F${i + 1} must not overlap F${j + 1} at ${width}px`);
        }
    };
    const select = value => commitCollection(value, host);
    const click = selector => { const node = host.querySelector(selector); assert.ok(node, `Missing ${selector}`); assert.equal(node.disabled, false, `${selector}: ${node.title}`); node.click(); };
    const turn = () => new Promise(resolve => setTimeout(resolve, 0));
    select("all"); await turn();
    assertSlotHitLayout(800); assertSlotHitLayout(1280);
    assert.ok(host.querySelector('option[value="personal:favourites"]'), "Personal favourites must be an explicit source alongside fixed categories");
    select(`personal:bank:${id}`); await turn();
    assert.equal(view.getActiveSource(), `personal:bank:${id}`);
    assert.equal(view.getBankSlot(0), null); assert.deepEqual(view.getBankSlot(1), {bytes: [65], profileHash: profile.fingerprint});
    assert.equal(host.querySelectorAll("[data-bank-slot]").length, 12);
    assert.deepEqual(selections.at(-1), {bytes: [65], profileHash: profile.fingerprint}, "committing a source chooses its exact glyph without typing");
    selections.length = 0;
    selectCollection("ascii", host);
    assert.equal(selections.length, 0, "browsing a source does not change the brush");
    click('[data-chooser-cancel]');
    click('[data-bank-slot="1"] [data-glyph]'); assert.deepEqual(activations[0].bytes, [65]);
    assert.deepEqual(selections.pop(), {bytes: [65], profileHash: profile.fingerprint}, "toolbar glyph selects the exact brush it activates");
    click('[data-bank-slot="1"] [data-slot-label]');
    assert.equal(host.querySelector("[data-chooser]").hidden, false);
    assert.equal(host.querySelector('[data-grid-entry].chosen').dataset.key, "41");
    toggleFavourite("41", host); await turn();
    assert.deepEqual(personal.favourites, ["41"]); assert.equal(activations.length, 1); assert.equal(selections.length, 0);
    assert.equal(host.querySelector("[data-chooser]").hidden, false, "Favourite action does not close chooser");
    click('[data-chooser-cancel]'); assert.equal(view.getActiveSource(), `personal:bank:${id}`);
    personal = {...personal, favourites: ["41", "a440"]};
    view.updatePersonal(personal);
    selectCollection("ascii", host);
    assert.equal(host.querySelector("[data-script-filter]").value, "ascii", "the chooser is open on its ASCII Type filter");
    assert.equal(host.querySelector('[data-grid-entry][data-key="a440"]'), null, "the non-ASCII favorite is outside the current filter");
    selectCollection("personal:favourites", host);
    assert.equal(host.querySelector("[data-script-filter]").disabled, false, "Favorites enables the bank Type list");
    assert.deepEqual([...host.querySelectorAll("[data-script-filter] option")].map(option => option.textContent), ["Favorites", "My lines"]);
    assert.deepEqual([...host.querySelectorAll("[data-grid-entry]")].map(entry => entry.dataset.key), ["41", "a440"],
        "switching from ASCII Type to Favorites shows the mixed saved collection");
    click("[data-chooser-cancel]");
    personal = {...personal, favourites: ["41"]};
    view.updatePersonal(personal);
    const before = view.snapshot(), assignments = [], cancellations = [];
    assert.equal(view.openAssignmentChooser({initialKey: "41", onChoose: key => assignments.push(key), onCancel: () => cancellations.push(true)}), true);
    click('[data-grid-entry][data-key="42"]');
    assert.deepEqual(assignments, ["42"]); assert.equal(selections.length, 0); assert.equal(activations.length, 1);
    assert.deepEqual(view.snapshot(), before, "Assignment restores browsing/brush navigation instead of selecting artwork");
    view.openAssignmentChooser({initialKey: "41", onChoose: key => assignments.push(key), onCancel: () => cancellations.push(true)});
    click('[data-chooser-cancel]'); assert.deepEqual(assignments, ["42"]); assert.equal(cancellations.length, 1);
    select("personal:favourites"); await turn(); assert.deepEqual(view.getBankSlot(0).bytes, [65]);
    select("ascii"); await turn();
    select("personal:favourites"); await turn();
    assert.equal(host.querySelector("[data-script-filter]").value, "personal:favourites", "personal sources replace the built-in type filter");
    assert.equal(host.querySelectorAll("[data-grid-entry]").length, 1, "Favorites shows its eligible entries without the built-in filter");
    select(`personal:bank:${id}`); await turn();
    assert.equal(host.querySelector("[data-script-filter]").value, `personal:bank:${id}`, "Type identifies the active named bank");
    select("all"); await turn();
    assert.equal(host.querySelector("[data-script-filter]").disabled, false, "Type is enabled again in the built-in collection");
    select("personal:favourites"); await turn();
    const privateKey = catalog.privateSlots[0].key;
    view.updatePersonal({...personal, favourites: [privateKey]});
    view.requestChooser(privateKey); await turn();
    assert.equal(host.querySelector("[data-script-filter]").value, "personal:favourites", "opening a personal source with an initial private key keeps the Favorites type");
    assert.ok(host.querySelector(`[data-grid-entry][data-key="${privateKey}"]`), "saved private-slot identity remains eligible in its personal source");
    click("[data-chooser-cancel]");
    view.updatePersonal({...personal, favourites: ["8140"]}); await turn();
    assert.equal(view.getBankSlot(0), null); assert.match(host.querySelector('[data-glyph]').title, /unmapped|not declared|UNMAPPED/i);
    select(`personal:bank:${id}`);
    view.openAssignmentChooser({initialKey: "41", onChoose() {}, onCancel() {}});
    view.updatePersonal({...personal, banks: [], navigation: {kind: "fixed", bankId: null, page: 0}});
    click('[data-chooser-cancel]');
    assert.equal(view.getActiveSource(), "personal:favourites", "Cancel must not restore a bank deleted while its chooser was open");
    assert.equal(view.restorePersonalNavigation({kind: "custom", bankId: id, page: 0}), false);
    select("ascii"); assert.equal(view.getActiveSource(), "ascii");
    assert.ok(navigation.some(nav => nav.kind === "favourites")); assert.equal(operations.length, 1);
    const favourites = ["41", "42", "43", "44", "45", "46", "47", "48", "49", "4a", "4b", "4c", "4d"];
    const named = [{id, name: "First", slots: ["41", ...Array(11).fill(null)]},
        {id: "b".repeat(32), name: "Second", slots: ["42", ...Array(11).fill(null)]}];
    view.updatePersonal({...personal, favourites, banks: named});
    assert.equal(view.selectNamedBank(1), true);
    assert.deepEqual(view.getBankSlot(0).bytes, [66]);
    selectCollection("personal:favourites", host);
    const visible = () => [...host.querySelectorAll("[data-grid-entry]")].map(entry => entry.dataset.key);
    assert.deepEqual(visible(), favourites.slice(0, 12));
    click("[data-grid-next]");
    assert.deepEqual(visible(), ["4d"]);
    click("[data-grid-next]");
    assert.deepEqual(visible(), favourites.slice(0, 12), "Regular Favorites only wraps among its own pages");
    selectCollection(`personal:bank:${id}`, host);
    click("[data-grid-next]");
    assert.deepEqual(visible(), ["42"]);
    click("[data-grid-previous]");
    assert.deepEqual(visible(), ["41"]);
    click("[data-chooser-cancel]");
    assert.deepEqual(view.getBankSlot(0).bytes, [66], "Browsing does not commit the new named bank");
    click("[data-bank-previous]");
    assert.deepEqual(view.getBankSlot(0).bytes, [65]);
    view.updatePersonal({...personal, favourites, banks: named.toReversed()});
    assert.deepEqual(view.getBankSlot(0).bytes, [65], "Reordering keeps the active bank by ID");
    assert.equal(view.selectNamedBank(0), true);
    assert.deepEqual(view.getBankSlot(0).bytes, [66], "Shortcut order follows the reordered list");
    assert.equal(view.selectNamedBank(11), false);
    assert.equal(view.selectActiveBank(null), true);
    click("[data-bank-next]");
    view.updatePersonal({...personal, favourites: favourites.slice(0, 12), banks: named});
    assert.equal(host.querySelector("[data-bank-page-input]").value, "1", "Removing the last character on a page clamps its index");
    assert.equal(view.getActiveSource(), "personal:favourites");
    assert.equal(view.selectNamedBank(0), true);
    selectCollection("ascii", host);
    const savedId = "c".repeat(32);
    view.updatePersonal({...personal, favourites, banks: [{...named[0], id: savedId}, named[1]]});
    view.restorePersonalNavigation({kind: "custom", bankId: savedId, page: 0});
    assert.equal(host.querySelector("[data-script-filter]").value, "ascii", "A save does not interrupt picker browsing");
    click("[data-chooser-cancel]");
    assert.equal(view.getActiveSource(), `personal:bank:${savedId}`, "Cancel restores the saved ID after the draft bank is committed");
    const olderBanks = Array.from({length: 13}, (_, index) => ({
        id: index.toString(16).padStart(32, "0"), name: `Saved ${index + 1}`, slots: named[0].slots
    }));
    view.updatePersonal({...personal, favourites, banks: olderBanks});
    assert.equal(view.selectNamedBank(11), true);
    assert.equal(view.getActiveSource(), `personal:bank:${olderBanks[11].id}`);
    assert.equal(view.selectNamedBank(12), false);
    click("[data-bank-next]");
    assert.equal(view.getActiveSource(), `personal:bank:${olderBanks[12].id}`, "A legacy bank beyond the shortcuts is still accessible");
    view.dispose(); host.remove();
    console.log("PASS: personal source stable slots, exact activation, favourite isolation, assignment/cancel, unavailable identities and fixed compatibility");
    const fs = require("node:fs"), prototypeFile = require("node:path").resolve(__dirname, "personal-bank-prototype.js");
    const prototype = fs.existsSync(prototypeFile) ? require(prototypeFile) : {};
    assert.equal(typeof prototype.run, "function", "The early-feedback demonstrator must connect real manager and chooser components");
    const demo = await prototype.run({configPath});
    document.querySelector("[data-prototype-favourite]").click(); await turn();
    assert.equal(demo.getState().favourites.length, 1);
    document.querySelector("[data-prototype-manage]").click();
    document.querySelector("[data-personal-name]").value = "Test bank";
    document.querySelector("[data-personal-create]").click(); await turn();
    document.querySelector('[data-personal-slot-select="1"]').click();
    document.querySelector("[data-personal-choose]").click();
    assert.equal(document.querySelector("[data-chooser]").hidden, false);
    document.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", bubbles: true, cancelable: true}));
    assert.equal(demo.manager.isOpen(), true, "Escape closes nested chooser, not its manager");
    assert.equal(document.querySelector("[data-chooser]").hidden, true);
    document.querySelector("[data-personal-choose]").click();
    toggleFavourite("41"); await turn();
    document.querySelector('[data-grid-entry][data-key="41"]').click(); await turn();
    assert.equal(demo.getState().banks[0].slots[1], "41", "Favouriting inside the nested chooser must not invalidate its unchanged assignment target");
    assert.equal(demo.getState().banks[0].slots[0], null);
    demo.dispose();
    console.log("PASS: non-persistent demonstrator connects brush favourite, manager, nested chooser and exact slot assignment");
    console.log(`PASS: personal view resources ${JSON.stringify({profileHash: profile.fingerprint, rendering})}`);
    return true;
}
module.exports = {run};
