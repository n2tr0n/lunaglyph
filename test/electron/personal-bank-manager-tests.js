const assert = require("node:assert/strict");
const {emptyPersonalProfile, reducePersonalBanks, resolvePersonalEntry} = require("../../app/big5/personal-banks");
const {loadResourceBundle} = require("../../app/big5/resource-bundle");
const {createPersonalBankClient} = require("../../app/big5/personal-bank-client");
let createPersonalBankManager = null;
try { ({createPersonalBankManager} = require("../../app/big5/personal-bank-manager")); } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
}

async function renamePublications(catalog) {
    const profileHash = "a".repeat(64), subscriptionId = "b".repeat(32);
    const firstId = "1".repeat(32), otherId = "2".repeat(32);
    let saved = {...emptyPersonalProfile(), banks: [
        {id: firstId, name: "Original", slots: Array(12).fill(null)},
        {id: otherId, name: "Other", slots: Array(12).fill(null)}
    ]};
    let changed, manager;
    const requests = [], failures = [];
    const check = (name, expected) => {
        try { assert.equal(input.value, expected); } catch (error) { failures.push(`${name}: ${error.message}`); }
    };
    const client = createPersonalBankClient({profileHash, lookupEntry: key => catalog.all.find(entry => entry.key === key),
        transport: {
            onChanged(callback) { changed = callback; return () => {}; },
            subscribe: async () => ({ok: true, profileHash, subscriptionId, state: saved}),
            unsubscribe: async () => {},
            mutate: request => new Promise(resolve => requests.push({request, resolve}))
        },
        publish() { manager?.update(); }
    });
    await client.start();
    const root = document.createElement("div"); document.body.append(root);
    manager = createPersonalBankManager({root, catalog, getState: () => client.snapshot().effective, mutate: client.submit});
    manager.open();
    const input = root.querySelector("[data-personal-name]");
    const select = id => root.querySelector(`[data-personal-select-bank="${id}"]`).click();
    const rename = name => {
        input.value = name; input.dispatchEvent(new Event("input", {bubbles: true}));
        root.querySelector("[data-personal-rename]").click();
        assert.equal(client.snapshot().phase, "saving", "real client synchronously publishes optimistic rename");
    };
    const finish = async (ok = true) => {
        const {request, resolve} = requests.shift();
        if (ok) saved = reducePersonalBanks(saved, request.operation).state;
        resolve(ok ? {ok: true, profileHash, subscriptionId, requestId: request.requestId, state: saved} : {ok: false, error: {code: "TEST_FAILURE", message: "fixture save rejected"}});
        await client.idle();
        await Promise.resolve();
    };
    const peer = (name, bankId = firstId) => {
        saved = reducePersonalBanks(saved, {type: "renameBank", bankId, name}).state;
        changed({profileHash, subscriptionId, state: saved});
    };
    const reset = () => { select(otherId); select(firstId); };

    rename("Committed"); await finish();
    assert.equal(client.snapshot().phase, "ready");
    peer("Peer renamed");
    check("saved local rename becomes clean before peer publication", "Peer renamed");
    reset();
    rename("  Trimmed  "); await finish();
    check("saved canonical name replaces clean submitted whitespace", "Trimmed");
    peer("Peer trimmed");
    check("canonicalized local rename remains clean", "Peer trimmed");
    reset();
    rename("Pending draft");
    input.value = "Newer draft"; input.dispatchEvent(new Event("input", {bubbles: true}));
    await finish(); peer("Peer after draft");
    check("real publishing client preserves newer pending draft", "Newer draft");
    reset();
    const priorName = input.value;
    rename("Changed while saving");
    input.value = priorName; input.dispatchEvent(new Event("input", {bubbles: true}));
    await finish(); peer("Peer after reverted draft");
    check("newer pending draft may intentionally return to prior baseline", priorName);
    reset();
    rename("Closed save"); manager.close(); manager.open();
    input.value = "Closed save"; await finish(); peer("Peer after reopen");
    check("old rename must not mark reopened-session draft clean", "Closed save");
    reset();
    rename("Other bank draft"); select(otherId);
    input.value = "Other bank draft"; await finish(); peer("Other peer", otherId);
    check("rename completion must not clean a different bank's draft", "Other bank draft");
    reset();
    rename("Rejected"); await finish(false); client.discard(); peer("Peer after rejection");
    check("rejected rename remains an unsaved draft", "Rejected");
    reset();
    rename("Disposed save"); manager.dispose(); await finish();
    assert.equal(root.childElementCount, 0, "late saved publication must not resurrect disposed manager");
    client.dispose(); await client.idle(); root.remove();
    if (failures.length) assert.fail(`real-client rename publications:\n${failures.join("\n")}`);
}

async function integrationCorrections(resources, catalog) {
    const failures = [];
    const check = (name, test) => { try { test(); } catch (error) { failures.push(`${name}: ${error.message}`); } };
    const settle = () => new Promise(resolve => setTimeout(resolve, 0));
    const firstId = "1".repeat(32);
    let state = {...emptyPersonalProfile(), favourites: ["41", "43", "8140", "a440"], banks: [
        {id: firstId, name: "Original", slots: ["41", "43", "8140", ...Array(9).fill(null)]}
    ]};
    let id = 2;
    let holdRename = false, releaseRename;
    const choices = [];
    const root = document.createElement("div"); document.body.append(root);
    const manager = createPersonalBankManager({root, catalog, rendering: resources.rendering,
        renderGlyph: async args => {
            if (args.bytes[0] === 0x81) throw Error("fixture preview failure");
            return resources.renderer.renderGlyph({...args, rendering: resources.rendering});
        }, getState: () => state,
        mutate: async operation => {
            state = reducePersonalBanks(state, operation, {createBankId: () => String(id++).repeat(32), lookupEntry: key => catalog.all.find(entry => entry.key === key)}).state;
            if (operation.type === "renameBank" && holdRename) await new Promise(resolve => { releaseRename = resolve; });
            return {ok: true, state};
        }, chooseCharacter: args => choices.push(args)});
    const query = selector => root.querySelector(selector);
    const click = selector => query(selector).click();
    manager.open(); await settle();
    check("Favorites manager presentation and actions", () => {
        assert.equal(root.getAttribute("aria-label"), "Favorites manager");
        assert.equal(query("h2").textContent, "Favorites manager");
        assert.equal(query("[data-personal-show-favourites]").textContent, "Favorites");
        assert.equal(query("[data-personal-create]").textContent, "+ New favorite");
        assert.equal(query("[data-personal-name]").getAttribute("aria-label"), "Favorite name");
        assert.equal(query("[data-personal-rename]").textContent, "Rename");
        assert.equal(query("[data-personal-delete]").textContent, "Delete");
        assert.equal(query("[data-personal-actions]").querySelectorAll("button").length, 2);
        assert.doesNotMatch(root.textContent, /copy|cut/i, "manager has no transfer action or placeholder copy");
        assert.ok(query("[data-personal-collection-actions]").contains(query("[data-personal-rename]")));
        assert.ok(query("[data-personal-slot-actions]").contains(query("[data-personal-choose]")));
    });
    check("compact content-sized modal", () => {
        const rect = root.getBoundingClientRect();
        assert.ok(rect.width <= 740 && rect.height < innerHeight - 48, JSON.stringify(rect.toJSON()));
        assert.equal(getComputedStyle(query("[data-personal-slots]")).gridTemplateColumns.split(" ").length, 6);
        const heading = query("[data-personal-editor-header]").getBoundingClientRect();
        const name = query("[data-personal-editor-header] h3").getBoundingClientRect();
        assert.ok(query("[data-personal-navigation]").getBoundingClientRect().left < query("[data-personal-editor]").getBoundingClientRect().left);
        assert.ok(query("[data-personal-collection-actions]").getBoundingClientRect().top <= name.bottom,
            `collection actions align with selected name: ${JSON.stringify({actions: query("[data-personal-collection-actions]").getBoundingClientRect().toJSON(), name: name.toJSON(), header: heading.toJSON()})}`);
        assert.ok(query("[data-personal-slot-actions]").getBoundingClientRect().top >= query("[data-personal-slots]").getBoundingClientRect().bottom);
        assert.ok(heading.height > 0);
    });
    const longName = "X".repeat(64);
    state = {...state, banks: state.banks.map(bank => ({...bank, name: longName}))}; manager.update(); await settle();
    check("unbroken maximum-length favorite name wraps in sidebar and editor", () => {
        const navigation = query("[data-personal-navigation]"), row = query("[data-personal-banks] li");
        const heading = query("[data-personal-editor-header] h3");
        assert.equal(heading.textContent, longName);
        assert.ok(navigation.scrollWidth <= navigation.clientWidth, `sidebar overflow ${navigation.scrollWidth}/${navigation.clientWidth}`);
        assert.ok(row.scrollWidth <= row.clientWidth, `favorite row overflow ${row.scrollWidth}/${row.clientWidth}`);
        assert.ok(heading.scrollWidth <= heading.clientWidth, `editor heading overflow ${heading.scrollWidth}/${heading.clientWidth}`);
    });
    check("native preview inside labelled slot value", () => {
        const button = query('[data-personal-slot-select="0"]');
        assert.ok(button.querySelector('[data-personal-slot-value="0"] canvas'));
        assert.equal(button.querySelector("small").textContent, "F1");
        assert.equal(button.textContent.trim(), "F1", "available slots contain no byte/status prose");
        assert.deepEqual([button.querySelector("canvas").getBoundingClientRect().width, button.querySelector("canvas").getBoundingClientRect().height], [10, 20]);
    });
    for (const [index, reason] of [[1, "UNMAPPED_CHARACTER"], [2, "fixture preview failure"]]) {
        await settle();
        check(`retained slot ${index} selectable`, () => {
            const button = query(`[data-personal-slot-select="${index}"]`);
            assert.equal(button.disabled, false);
            assert.match(button.textContent, new RegExp(reason));
            button.click();
            assert.equal(query(`[data-personal-slot-select="${index}"]`).getAttribute("aria-pressed"), "true");
            assert.equal(query("[data-personal-clear]").disabled, false);
            assert.match(query("[data-personal-choose]").textContent, /Replace/);
        });
    }
    const input = query("[data-personal-name]");
    state = {...state, banks: state.banks.map(bank => ({...bank, name: "Peer rename"}))}; manager.update();
    check("clean input follows peer rename", () => assert.equal(input.value, "Peer rename"));
    input.value = "Draft"; input.dispatchEvent(new Event("input", {bubbles: true}));
    manager.update();
    check("dirty input survives publication", () => assert.equal(input.value, "Draft"));
    holdRename = true;
    input.value = "Committed"; click("[data-personal-rename]");
    input.value = "Newer draft"; input.dispatchEvent(new Event("input", {bubbles: true}));
    releaseRename(); await settle(); holdRename = false;
    check("pending rename preserves newer typing", () => assert.equal(input.value, "Newer draft"));
    input.value = "Draft";
    click("[data-personal-create]"); await settle();
    check("create preserves current edit target", () => assert.equal(query(`[data-personal-select-bank="${firstId}"]`).getAttribute("aria-pressed"), "true"));
    click(`[data-personal-select-bank="${firstId}"]`);
    click('[data-personal-slot-select="3"]'); click("[data-personal-choose]");
    const staleChoice = choices.shift();
    click("[data-personal-delete]"); click("[data-personal-show-favourites]");
    check("favourites retires delete", () => assert.equal(query("[data-personal-delete-confirmation]").hidden, true));
    staleChoice.onChoose("41"); await settle();
    check("favourites retires assignment", () => assert.equal(state.banks[0].slots[3], null));
    check("creation input visible in favourites", () => assert.equal(input.closest("[hidden]"), null));
    await settle();
    check("compact available favourites", () => {
        const tile = query('[data-personal-favourite="41"]');
        assert.equal(tile.textContent, "");
        assert.equal(tile.querySelector("[data-personal-favourite-remove]"), null);
        assert.equal(getComputedStyle(tile.querySelector("canvas")).filter, "invert(1)");
        assert.ok(tile.getBoundingClientRect().width <= 40);
    });
    check("unavailable and failed favourites explicitly removable", () => {
        for (const [key, reason] of [["43", "UNMAPPED_CHARACTER"], ["8140", "fixture preview failure"]]) {
            const tile = query(`[data-personal-favourite="${key}"]`);
            assert.match(tile.textContent, new RegExp(key.toUpperCase()));
            assert.match(tile.textContent, new RegExp(reason));
            assert.ok(tile.querySelector(`[data-personal-favourite-remove="${key}"]`));
        }
    });
    const lastTile = query('[data-personal-favourite="a440"]');
    lastTile.focus();
    const tab = new KeyboardEvent("keydown", {key: "Tab", bubbles: true, cancelable: true});
    lastTile.dispatchEvent(tab);
    check("tile participates in modal keyboard trap", () => {
        assert.equal(tab.defaultPrevented, true);
        assert.equal(document.activeElement, query("[data-personal-close]"));
        document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {key: "Tab", bubbles: true, cancelable: true}));
        assert.equal(document.activeElement, query("[data-personal-show-favourites]"));
    });
    const firstTile = query('[data-personal-favourite="41"]'); firstTile.focus();
    firstTile.dispatchEvent(new KeyboardEvent("keydown", {key: "ContextMenu", bubbles: true, cancelable: true}));
    await settle();
    check("removal restores useful focus", () => {
        assert.equal(state.favourites.includes("41"), false);
        assert.equal(document.activeElement?.dataset.personalFavourite, "43");
    });
    state = {...state, banks: []}; manager.update();
    input.value = "From favourites"; click("[data-personal-create]"); await settle();
    check("single-click create works with no banks in favourites", () => {
        assert.equal(state.banks[0].name, "From favourites");
        assert.equal(input.closest("[hidden]"), null);
    });
    const toolbarPreview = document.createElement("canvas"); toolbarPreview.className = "big5-bank-glyph-preview"; document.body.append(toolbarPreview);
    check("toolbar preview style isolated", () => assert.equal(getComputedStyle(toolbarPreview).maxWidth, "20px"));
    toolbarPreview.remove();
    manager.dispose(); root.remove();
    if (failures.length) assert.fail(`manager integration corrections:\n${failures.join("\n")}`);
}

async function run() {
    assert.equal(typeof createPersonalBankManager, "function", "manager must export createPersonalBankManager before DOM behavior can run");
    console.log("manager test entered");
    const catalog = {all: [
        {key: "41", bytes: [0x41], width: 1, unicode: "A", available: true},
        {key: "8140", bytes: [0x81, 0x40], width: 2, unicode: "中", available: true},
        {key: "a440", bytes: [0xa4, 0x40], width: 2, unicode: "中", available: true}
    ]};
    const resources = await loadResourceBundle(process.env.MOEB5_LOCAL_CONFIG);
    await renamePublications(catalog);
    await integrationCorrections(resources, catalog);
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
    const manager = createPersonalBankManager({root, catalog, rendering: resources.rendering, renderGlyph: async ({bytes, attrs}) => {
        calls.push(bytes.join(""));
        if (bytes[0] === 0x81) throw Error("fixture preview failure");
        return resources.renderer.renderGlyph({bytes: bytes[0] === 0x81 ? [0xa4, 0x40] : bytes, attrs, rendering: resources.rendering});
    }, getTypingColors: () => ({fg: 7, bg: 0}), getState: () => state, mutate,
    chooseCharacter: args => { pendingChoices.push(args); return true; }, focusArtwork: () => calls.push("focus"), onModalState: value => calls.push(`modal:${value}`)});

    manager.open();
    const click = selector => { const node = root.querySelector(selector); assert.ok(node, `missing ${selector}`); node.click(); return node; };
    root.querySelector('[data-personal-name]').value = '<img>';
    click('[data-personal-create]'); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(state.banks.length, 1); assert.equal(state.banks[0].name, '<img>');
    assert.equal(root.querySelectorAll('img').length, 0); assert.equal(root.querySelector('[data-personal-bank]').textContent.includes('<img>'), true);
    assert.equal(root.querySelector('[data-personal-select-bank]').getAttribute('aria-pressed'), 'true', "new bank is selected");
    assert.equal(root.querySelector('[data-personal-name]').value, '<img>', "selected bank name is reflected in the editor");
    root.querySelector('[data-personal-name]').value = 'In progress';
    manager.update();
    assert.equal(root.querySelector('[data-personal-name]').value, 'In progress', "unrelated publication preserves an active name edit");
    state = {...state, favourites: ["41", "43", "a440"]}; manager.update();
    await new Promise(resolve => setTimeout(resolve, 0));
    const favourite = root.querySelector('[data-personal-favourite="41"]');
    assert.ok(favourite?.querySelector("canvas"), "available favourite renders a native glyph preview");
    assert.equal(favourite.querySelector("canvas").classList.contains("big5-bank-glyph-preview"), true);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual([favourite.querySelector("canvas").width, favourite.querySelector("canvas").height], [10, 20], "single-cell manager preview uses the actual native renderer size");
    const favouriteNavigation = root.querySelector('[data-personal-show-favourites]');
    assert.equal(favouriteNavigation.getAttribute("aria-pressed"), "false", "bank navigation is distinctly selected initially");
    favouriteNavigation.click();
    assert.equal(favouriteNavigation.getAttribute("aria-pressed"), "true", "Favorites is a selectable navigation destination");
    const contextFavourite = root.querySelector('[data-personal-favourite="41"]');
    contextFavourite.dispatchEvent(new MouseEvent("contextmenu", {bubbles: true, cancelable: true}));
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(state.favourites.includes("41"), false, "right-click removes a favourite without a browser menu");
    state = {...state, favourites: ["41", "43", "a440"]}; manager.update();
    const keyboardFavourite = root.querySelector('[data-personal-favourite="41"]');
    keyboardFavourite.dispatchEvent(new KeyboardEvent("keydown", {key: "F10", shiftKey: true, bubbles: true, cancelable: true}));
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(state.favourites.includes("41"), false, "Shift+F10 is a keyboard equivalent for favourite removal");
    state = {...state, favourites: ["41", "43", "a440"]}; manager.update();
    assert.ok(root.querySelector('[data-personal-favourite-remove="43"]'), "unavailable favourite remains identifiable and removable");
    click(`[data-personal-select-bank="${state.banks[0].id}"]`);
    const slots = [...root.querySelectorAll('[data-personal-slot-select]')];
    assert.equal(slots.length, 12, "manager exposes all twelve slots");
    for (const control of slots) {
        const rect = control.getBoundingClientRect();
        const hit = document.elementFromPoint((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2);
        assert.ok(control === hit || control.contains(hit), `${control.textContent.trim()} manager selector must be hit-testable; rect=${JSON.stringify(rect.toJSON())} hit=${hit?.outerHTML}`);
    }
    const bankId = state.banks[0].id;
    click('[data-personal-rename]'); // rename control consumes the name input
    root.querySelector('[data-personal-name]').value = 'Renamed';
    click('[data-personal-rename]'); await new Promise(resolve => setTimeout(resolve, 0));
    root.querySelector('[data-personal-name]').value = 'Second'; click('[data-personal-create]'); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(state.banks.length, 2);
    assert.equal(root.querySelector(`[data-personal-select-bank="${bankId}"]`).getAttribute("aria-pressed"), 'true', "creating another bank preserves the current bank selection");
    click(`[data-personal-select-bank="${bankId}"]`);
    click('[data-personal-down]'); await new Promise(resolve => setTimeout(resolve, 0)); assert.equal(state.banks[1].id, bankId);
    click('[data-personal-up]'); await new Promise(resolve => setTimeout(resolve, 0)); assert.equal(state.banks[0].id, bankId);
    click('[data-personal-slot-select="1"]'); click('[data-personal-choose]');
    assert.equal(pendingChoices.length, 1);
    pendingChoices.shift().onChoose("41"); await new Promise(resolve => setTimeout(resolve, 0));
    click('[data-personal-slot-select="2"]'); click('[data-personal-choose]');
    const stale = pendingChoices.shift();
    manager.close(); manager.open(); stale.onChoose("8140"); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(state.banks[0].slots[2], null, "late nested selection must not target reopened manager");
    click('[data-personal-slot-select="2"]'); assert.equal(root.querySelector('[data-personal-choose]').textContent, "Choose F3");
    click('[data-personal-choose]'); pendingChoices.shift().onChoose("8140"); await new Promise(resolve => setTimeout(resolve, 0));
    click('[data-personal-slot-select="2"]'); assert.equal(root.querySelector('[data-personal-choose]').textContent, "Replace F3");
    click('[data-personal-slot-select="1"]'); click('[data-personal-clear]'); await new Promise(resolve => setTimeout(resolve, 0));
    const managedBank = state.banks.find(bank => bank.id === bankId);
    assert.equal(managedBank.slots[1], null); assert.equal(managedBank.slots[2], "8140");
    await new Promise(resolve => setTimeout(resolve, 0));
    const currentDoubleWidthFavourite = root.querySelector('[data-personal-favourite="a440"]');
    assert.deepEqual([currentDoubleWidthFavourite.querySelector("canvas").width, currentDoubleWidthFavourite.querySelector("canvas").height], [20, 20], "double-cell manager preview uses the actual native renderer size");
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
