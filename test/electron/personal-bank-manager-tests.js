const assert = require("node:assert/strict");
const {emptyPersonalProfile, reducePersonalBanks, resolvePersonalEntry, captureFavouriteSlots} = require("../../app/big5/personal-banks");
const {loadResourceBundle} = require("../../app/big5/resource-bundle");
const {createPersonalBankClient} = require("../../app/big5/personal-bank-client");
const {createCharacterCatalog} = require("../../app/big5/character-banks");
const {createCharacterBankView} = require("../../app/big5/character-bank-view");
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

async function initialEmptyManagerLayout(catalog) {
    const host = document.createElement("div");
    host.id = "big5-panel";
    const root = document.createElement("div");
    host.append(root);
    document.body.append(host);
    let state = emptyPersonalProfile(), id = 0;
    const manager = createPersonalBankManager({root, catalog, getState: () => state,
        mutate: async operation => {
            state = reducePersonalBanks(state, operation, {createBankId: () => (++id).toString().repeat(32)}).state;
            manager.update();
            return {ok: true};
        }});
    manager.open();
    const query = selector => root.querySelector(selector);
    const compareCloseAlignment = width => {
        root.style.width = `${width}px`;
        const close = query("[data-personal-close]");
        const closeRight = close.getBoundingClientRect().right;
        const footerRight = close.closest("footer").getBoundingClientRect().right;
        assert.ok(Math.abs(closeRight - footerRight) < 0.5,
            `Close aligns with the dialog's padded right edge at ${width}px: ${closeRight} vs ${footerRight}`);
    };
    const compareSidebarAlignment = (width, hasSavedBank = false) => {
        root.style.width = `${width}px`;
        const buttons = [
            query("[data-personal-show-favourites]"),
            query("[data-personal-select-bank]"),
            query("[data-personal-create]")
        ].filter(Boolean);
        assert.equal(buttons.length, hasSavedBank ? 3 : 2, "Favorites and Create remain available");
        const rects = buttons.map(button => button.getBoundingClientRect());
        assert.ok(Math.max(...rects.map(rect => rect.left)) - Math.min(...rects.map(rect => rect.left)) < 0.5,
            `sidebar button left edges align at ${width}px: ${rects.map(rect => rect.left)}`);
        assert.ok(Math.max(...rects.map(rect => rect.right)) - Math.min(...rects.map(rect => rect.right)) < 0.5,
            `sidebar button right edges align at ${width}px: ${rects.map(rect => rect.right)}`);
        const nameField = query("[data-personal-name-field]").getBoundingClientRect();
        assert.ok(buttons.every(button => {
            const rect = button.getBoundingClientRect();
            const style = getComputedStyle(button);
            return Math.abs(rect.left - nameField.left) < 0.5 && Math.abs(rect.right - nameField.right) < 0.5 &&
                style.marginLeft === "0px" && style.marginRight === "0px";
        }), `sidebar button edges align with name field and have no horizontal margins at ${width}px`);
        assert.ok(query("[data-personal-navigation]").scrollWidth <= query("[data-personal-navigation]").clientWidth,
            `sidebar has no horizontal overflow at ${width}px`);
    };
    try {
        assert.equal(query("[data-personal-slots] p")?.textContent, "Create a favorite to get started.");
        const emptyHint = query("[data-personal-slots] p");
        assert.ok(emptyHint, "empty custom-bank pane has a getting-started hint");
        const slots = query("[data-personal-slots]").getBoundingClientRect();
        const hint = emptyHint.getBoundingClientRect();
        assert.ok(hint.width >= slots.width - 1, `empty hint spans slot workspace: ${hint.width}/${slots.width}`);
        const mutedReference = document.createElement("span");
        mutedReference.style.color = "var(--personal-muted)";
        root.append(mutedReference);
        assert.equal(getComputedStyle(emptyHint).color, getComputedStyle(mutedReference).color);
        mutedReference.remove();
        compareCloseAlignment(740);
        compareCloseAlignment(390);
        compareSidebarAlignment(740);
        compareSidebarAlignment(390);
        root.style.width = "";
        query("[data-personal-name]").value = "Saved favorite";
        query("[data-personal-create]").click();
        compareSidebarAlignment(740, true);
        compareSidebarAlignment(390, true);
    } finally {
        manager.dispose();
        host.remove();
    }
}

async function stableFavoritesManagerLayout(catalog) {
    let state = {...emptyPersonalProfile(), favourites: ["41"], banks: [
        {id: "f".repeat(32), name: "Last favorite", slots: Array(12).fill(null)}
    ]};
    const root = document.createElement("div"); document.body.append(root);
    const manager = createPersonalBankManager({root, catalog, getState: () => state,
        mutate: async operation => {
            state = reducePersonalBanks(state, operation).state;
            manager.update();
            return {ok: true};
        }});
    const click = selector => {
        const control = root.querySelector(selector);
        assert.ok(control, `missing ${selector}`);
        assert.equal(control.disabled, false, `${selector} is enabled`);
        assert.equal(control.closest("[hidden]"), null, `${selector} is visible`);
        control.click();
        return control;
    };
    const bounds = () => {
        const {left, top, width, height} = root.getBoundingClientRect();
        return {left, top, width, height};
    };
    const sameBounds = (expected, context) => {
        const actual = bounds();
        for (const key of ["left", "top", "width", "height"])
            assert.ok(Math.abs(actual[key] - expected[key]) < 0.5, `${context} changes dialog ${key}: ${expected[key]} -> ${actual[key]}`);
    };
    const wasDark = document.body.classList.contains("dark");
    try {
        manager.open();
        const baseline = bounds();
        assert.equal(baseline.height, Math.min(560, innerHeight - 48),
            `wide manager opens at 560px when the viewport allows: ${JSON.stringify(baseline)}`);
        assert.ok(baseline.left >= 0 && baseline.top >= 0 && baseline.left + baseline.width <= innerWidth &&
            baseline.top + baseline.height <= innerHeight, `manager stays inside viewport: ${JSON.stringify(baseline)}`);
        const empty = root.querySelector("[data-personal-slot-value='1']");
        for (const dark of [true, false]) {
            document.body.classList.toggle("dark", dark);
            const background = getComputedStyle(root).backgroundColor;
            assert.equal(getComputedStyle(empty.closest("[data-personal-slot-select]")).backgroundColor, background,
                `${dark ? "dark" : "light"} empty slot background matches the manager: manager=${background}, slot=${getComputedStyle(empty.closest("[data-personal-slot-select]")).backgroundColor}, empty=${empty.outerHTML}`);
        }
        document.body.classList.add("dark");
        click(`[data-personal-select-bank="${"f".repeat(32)}"]`);
        assert.equal(root.querySelector("[data-personal-editor]").hidden, false, "named favorite editor is visible before Delete");
        click("[data-personal-delete]");
        sameBounds(baseline, "opening Delete confirmation");
        click("[data-personal-cancel-delete]");
        assert.equal(state.banks.length, 1, "cancel leaves the named favorite persisted");
        assert.equal(document.activeElement, root.querySelector("[data-personal-delete]"), "cancel restores focus to Delete");
        sameBounds(baseline, "canceling Delete confirmation");
        click("[data-personal-delete]");
        const confirm = root.querySelector("[data-personal-confirm-delete]");
        assert.ok(confirm && !confirm.disabled && !confirm.closest("[hidden]"), "Delete confirmation is available");
        confirm.focus();
        assert.equal(document.activeElement, confirm, "confirm action receives keyboard focus before activation");
        confirm.click();
        await new Promise(resolve => setTimeout(resolve, 0));
        assert.equal(state.banks.length, 0, "confirm deletes the final named favorite");
        assert.equal(root.querySelector("[data-personal-editor]").hidden, false, "empty named-favorite state remains visible");
        assert.equal(root.querySelector("[data-personal-slots] p")?.textContent, "Create a favorite to get started.");
        assert.equal(document.activeElement, root.querySelector("[data-personal-show-favourites]"),
            "confirming deletion moves focus to a stable visible manager control");
        sameBounds(baseline, "deleting the final named favorite");
        click("[data-personal-show-favourites]");
        sameBounds(baseline, "switching to Favorites");
        click("[data-personal-transfer-copy]");
        sameBounds(baseline, "opening Copy form");
        click("[data-personal-transfer-cancel]");
        sameBounds(baseline, "canceling Copy form");
        click("[data-personal-transfer-cut]");
        sameBounds(baseline, "opening Cut form");
        click("[data-personal-transfer-cancel]");
        sameBounds(baseline, "canceling Cut form");
        state = reducePersonalBanks(state, {type: "createBank", name: "After transfers"},
            {createBankId: () => "e".repeat(32)}).state;
        manager.update();
        click(`[data-personal-select-bank="${state.banks[0].id}"]`);
        click("[data-personal-delete]");
        for (const selector of ["[data-personal-cancel-delete]", "[data-personal-confirm-delete]"]) {
            const control = root.querySelector(selector);
            assert.equal(control.disabled, false, `${selector} is enabled after canceling Copy/Cut`);
            assert.equal(control.closest("[hidden]"), null, `${selector} is visible after opening Delete`);
        }
        click("[data-personal-confirm-delete]");
        await new Promise(resolve => setTimeout(resolve, 0));
        assert.equal(state.banks.length, 0, "confirmation deletes the named favorite after canceled transfers");
    } finally {
        document.body.classList.toggle("dark", wasDark);
        manager.dispose(); root.remove();
    }
}

async function favoritesScrollIndependently() {
    const entries = Array.from({length: 94}, (_, index) => {
        const byte = 0x21 + index;
        return {key: byte.toString(16), bytes: [byte], width: 1, available: true};
    });
    let state = {
        ...emptyPersonalProfile(),
        favourites: entries.map(entry => entry.key),
        banks: Array.from({length: 12}, (_, index) => ({
            id: index.toString(16).padStart(32, "0"),
            name: `Favorite ${index + 1}`,
            slots: Array(12).fill(null)
        }))
    };
    const root = document.createElement("div");
    root.style.height = "390px";
    document.body.append(root);
    const manager = createPersonalBankManager({root, catalog: {all: entries}, getState: () => state,
        renderGlyph: ({bytes}) => {
            if (bytes[0] % 8 === 0) throw Error("Preview failed");
            return document.createElement("canvas");
        }, mutate: async () => ({ok: true}),
        selectActiveBank: () => true});
    const query = selector => root.querySelector(selector);
    const tops = selectors => selectors.map(selector => query(selector).getBoundingClientRect().top);
    const settle = () => new Promise(resolve => setTimeout(resolve, 0));
    const fixed = ["h2", "[data-personal-show-favourites]", "[data-personal-banks-heading]", "[data-personal-name]", "[data-personal-create]", "footer"];
    try {
        manager.open();
        await settle();
        const banks = query("[data-personal-banks]");
        const heading = query("[data-personal-banks-heading]");
        assert.equal(heading?.textContent, "Named favorites");
        assert.equal(heading.previousElementSibling, query("[data-personal-show-favourites]"));
        assert.equal(heading.nextElementSibling, banks, "The heading is above and outside the scroll area");
        const thumb = getComputedStyle(banks, "::-webkit-scrollbar-thumb");
        assert.equal(thumb.borderInlineStartWidth, "6px", "The scrollbar thumb has a gap beside the favorite buttons");
        assert.equal(thumb.borderInlineStartColor, "rgba(0, 0, 0, 0)");
        assert.equal(thumb.backgroundClip, "padding-box");
        const wasDark = document.body.classList.contains("dark");
        try {
            for (const [dark, color] of [[true, "rgb(150, 157, 168)"], [false, "rgb(96, 105, 118)"]]) {
                document.body.classList.toggle("dark", dark);
                assert.equal(getComputedStyle(banks, "::-webkit-scrollbar-thumb").backgroundColor, color);
                assert.equal(getComputedStyle(banks, "::-webkit-scrollbar-track").backgroundColor, "rgba(0, 0, 0, 0)");
            }
        } finally {
            document.body.classList.toggle("dark", wasDark);
        }
        const glyph = query("[data-personal-favourite]");
        const glyphs = glyph.parentElement;
        const common = [...fixed, "[data-personal-transfer-copy]", "[data-personal-transfer-cut]", "[data-personal-activate]"];
        const before = tops(common);
        const glyphTop = glyph.getBoundingClientRect().top;
        banks.lastElementChild.firstElementChild.focus();
        assert.ok(banks.scrollTop > 0, "Keyboard focus reveals the 12th named favorite inside the sidebar");
        assert.equal(glyph.getBoundingClientRect().top, glyphTop, "The glyph grid does not move when named favorites scroll");
        assert.deepEqual(tops(common), before, "Controls remain fixed when named favorites scroll");

        glyphs.lastElementChild.focus();
        assert.ok(glyphs.scrollTop > 0, "Keyboard focus reveals the last glyph inside its list");
        const scrollPositions = [banks.scrollTop, glyphs.scrollTop];
        assert.ok(glyph.getBoundingClientRect().top < glyphTop, "Glyph rows scroll inside the list");
        assert.deepEqual(tops(common), before, "Controls remain fixed when glyphs scroll");
        query("[data-personal-close]").focus();
        manager.update();
        await settle();
        assert.deepEqual([banks.scrollTop, glyphs.scrollTop], scrollPositions, "A live update keeps both list positions");

        state = {...state, banks: state.banks.slice(0, 11)};
        manager.update();
        const closeTop = query("[data-personal-close]").getBoundingClientRect().top;
        query("[data-personal-transfer-copy]").click();
        const form = query("[data-personal-transfer-form]");
        assert.equal(form.hidden, false, "Copy opens the transfer form");
        assert.ok(form.getBoundingClientRect().bottom <= glyphs.getBoundingClientRect().top, "The transfer form is above the scrolling glyphs");
        const formTop = form.getBoundingClientRect().top;
        glyphs.scrollTop = 0;
        glyphs.scrollTop = glyphs.scrollHeight;
        assert.ok(glyphs.scrollTop > 0, "The glyph list can still scroll while the transfer form is open");
        assert.equal(form.getBoundingClientRect().top, formTop, "Scrolling the glyphs keeps the transfer form fixed");
        assert.equal(query("[data-personal-close]").getBoundingClientRect().top, closeTop);
        assert.ok(query("[data-personal-close]").getBoundingClientRect().bottom <= root.getBoundingClientRect().bottom,
            "Close stays visible in a short dialog");
        query("[data-personal-transfer-cancel]").click();
        query("[data-personal-select-bank]").click();
        root.style.height = "300px";
        const activate = query("[data-personal-activate]");
        activate.focus();
        assert.ok(activate.getBoundingClientRect().bottom <= query("footer").getBoundingClientRect().top,
            "Keyboard focus reveals bank editor actions above the footer in a very short dialog");
    } finally {
        manager.dispose();
        root.remove();
    }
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
    assert.equal(query("[data-personal-show-favourites]").getAttribute("aria-pressed"), "true", "First open selects Favorites even with existing banks");
    click(`[data-personal-select-bank="${firstId}"]`); await settle();
    check("Favorites manager presentation and actions", () => {
        assert.equal(root.getAttribute("aria-label"), "Favorites manager");
        assert.equal(query("h2").textContent, "Favorites manager");
        assert.equal(query("[data-personal-show-favourites]").textContent, "Favorites");
        assert.equal(query("[data-personal-create]").textContent, "+ New favorite");
        assert.equal(query("[data-personal-name]").getAttribute("aria-label"), "Favorite name");
        assert.equal(query("[data-personal-rename]").textContent, "Rename");
        assert.equal(query("[data-personal-delete]").textContent, "Delete");
        assert.equal(query("[data-personal-actions]").querySelectorAll("button").length, 2);
        assert.equal(query("[data-personal-transfer-copy]").closest("[hidden]") !== null, true, "transfer actions stay hidden outside Favorites");
        assert.equal(query("[data-personal-transfer-cut]").closest("[hidden]") !== null, true, "transfer actions stay hidden outside Favorites");
        assert.ok(query("[data-personal-collection-actions]").contains(query("[data-personal-rename]")));
        assert.ok(query("[data-personal-slot-actions]").contains(query("[data-personal-choose]")));
    });
    check("bounded modal with a two-column workspace", () => {
        const rect = root.getBoundingClientRect();
        assert.ok(rect.width <= 740 && rect.height <= innerHeight - 48, JSON.stringify(rect.toJSON()));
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
        assert.equal(getComputedStyle(tile.querySelector("canvas")).filter, "none", "Manager glyphs keep their original colors");
        assert.equal(getComputedStyle(tile).backgroundColor, "rgb(0, 0, 0)");
        assert.equal(getComputedStyle(tile, "::after").content, "none", "Manager glyphs do not need a favorite marker");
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
    check("modal keyboard trap follows the visible layout", () => {
        query("[data-personal-transfer-copy]").focus();
        for (const next of ["[data-personal-transfer-cut]", "[data-personal-clear-all]", '[data-personal-favourite="41"]']) {
            const tab = new KeyboardEvent("keydown", {key: "Tab", bubbles: true, cancelable: true});
            document.activeElement.dispatchEvent(tab);
            assert.equal(tab.defaultPrevented, true);
            assert.equal(document.activeElement, query(next));
        }
        query('[data-personal-favourite="a440"]').focus();
        for (const next of ["[data-personal-close]", "[data-personal-show-favourites]"]) {
            document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {key: "Tab", bubbles: true, cancelable: true}));
            assert.equal(document.activeElement, query(next));
        }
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

async function favouriteTransferManager(catalog) {
    const original = ["41", "8140", "a440"];
    let state = {...emptyPersonalProfile(), favourites: original.slice(), banks: []};
    let resolveTransfer, submitted = [];
    let transferStatus = {phase: "ready", pendingOperation: null, uncertainTransfer: false};
    const root = document.createElement("div"); document.body.append(root);
    const manager = createPersonalBankManager({root, catalog, getState: () => state, getTransferStatus: () => transferStatus,
        mutate: operation => {
            submitted.push(operation);
            if (operation.type === "transferFavourites") return new Promise(resolve => { resolveTransfer = resolve; });
            return Promise.resolve({ok: true});
        }});
    manager.open();
    const click = selector => { const element = root.querySelector(selector); assert.ok(element, `missing ${selector}`); element.click(); return element; };
    click("[data-personal-show-favourites]");
    assert.ok(root.querySelector("[data-personal-transfer-copy]"));
    assert.ok(root.querySelector("[data-personal-transfer-cut]"));
    assert.equal(root.querySelector("[data-personal-transfer-copy]").textContent, "Copy to new favorite");
    assert.equal(root.querySelector("[data-personal-transfer-cut]").textContent, "Cut to new favorite");
    const normalName = root.querySelector("[data-personal-name]");
    normalName.value = "Unsubmitted creation"; normalName.dispatchEvent(new Event("input", {bubbles: true}));
    click("[data-personal-transfer-copy]");
    const form = root.querySelector("[data-personal-transfer-form]");
    const name = root.querySelector("[data-personal-transfer-name]");
    assert.ok(form && name && document.activeElement === name, "opening transfer focuses its name-only form");
    assert.equal(form.querySelectorAll("input").length, 1);
    assert.equal(root.querySelector("[data-personal-transfer-submit]").textContent, "Copy to new favorite");
    assert.equal(root.querySelector("[data-personal-transfer-cancel]").textContent, "Cancel");
    assert.deepEqual(captureFavouriteSlots(state.favourites), ["41", "8140", "a440", ...Array(9).fill(null)]);
    name.value = "Transferred"; name.dispatchEvent(new Event("input", {bubbles: true}));
    state = {...state, revision: state.revision + 1}; manager.update();
    assert.equal(name.value, "Transferred", "publication preserves transfer name");
    name.dispatchEvent(new KeyboardEvent("keydown", {key: "Tab", bubbles: true, cancelable: true}));
    assert.equal(document.activeElement, root.querySelector("[data-personal-transfer-submit]"), "Tab advances through the name-only form");
    manager.update();
    assert.equal(document.activeElement, root.querySelector("[data-personal-transfer-submit]"), "peer renders preserve focus on Submit");
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {key: "Tab", shiftKey: true, bubbles: true, cancelable: true}));
    assert.equal(document.activeElement, name, "Shift+Tab returns to the transfer name");
    name.dispatchEvent(new KeyboardEvent("keydown", {key: "Enter", bubbles: true, cancelable: true}));
    assert.equal(submitted.length, 1);
    assert.deepEqual(submitted[0], {type: "transferFavourites", mode: "copy", name: "Transferred",
        sourceSlots: ["41", "8140", "a440", ...Array(9).fill(null)]});
    assert.equal(document.activeElement, root.querySelector("[data-personal-close]"), "submitting leaves a usable keyboard target while save is pending");
    assert.equal(root.querySelector("[data-personal-create]").disabled, false, "submit restores existing Create action");
    manager.close(); manager.open();
    resolveTransfer({ok: false, error: {message: "late result"}});
    await Promise.resolve(); await Promise.resolve();
    assert.equal(root.querySelector("[data-personal-transfer-form]").hidden, true, "late completion cannot affect a reopened manager");

    click("[data-personal-show-favourites]");
    click("[data-personal-transfer-cut]");
    const cutName = root.querySelector("[data-personal-transfer-name]");
    cutName.value = "Cancelled"; cutName.dispatchEvent(new Event("input", {bubbles: true}));
    cutName.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", bubbles: true, cancelable: true}));
    assert.equal(root.querySelector("[data-personal-transfer-form]").hidden, true);
    assert.equal(document.activeElement, root.querySelector("[data-personal-transfer-cut]"), "Escape restores initiating-action focus");
    assert.equal(root.querySelector("[data-personal-create]").disabled, false, "Cancel restores existing Create action");
    assert.equal(normalName.value, "Unsubmitted creation", "Cancel preserves the unrelated name draft");
    click("[data-personal-transfer-cut]");
    root.querySelector("[data-personal-transfer-name]").value = "  ";
    click("[data-personal-transfer-submit]");
    assert.equal(submitted.length, 1, "blank name is rejected locally");
    assert.ok(root.querySelector("[data-personal-transfer-form]").textContent.length);
    state = {...state, favourites: [...original, "43"]};
    root.querySelector("[data-personal-transfer-name]").value = "Changed source";
    click("[data-personal-transfer-submit]");
    assert.equal(submitted.length, 1, "changed captured source is refused locally");
    assert.equal(root.querySelector("[data-personal-transfer-form]").hidden, false, "source conflict keeps form open");
    state = {...state, favourites: original.slice()};
    state = {...state, banks: [{id: "9".repeat(32), name: "Existing", slots: Array(12).fill(null)}]};
    root.querySelector("[data-personal-transfer-name]").value = "bad\u0001name";
    click("[data-personal-transfer-submit]");
    assert.equal(submitted.length, 1, "malformed name is rejected locally");
    assert.equal(root.querySelector("[data-personal-transfer-form]").hidden, false, "local validation keeps form open");
    root.querySelector("[data-personal-transfer-name]").value = "Existing";
    click("[data-personal-transfer-submit]");
    assert.equal(submitted.length, 1, "exact normalized duplicate is rejected");
    root.querySelector("[data-personal-transfer-name]").value = "existing";
    click("[data-personal-transfer-submit]");
    assert.equal(submitted.length, 2, "name uniqueness remains case-sensitive");
    assert.equal(submitted[1].name, "existing");

    const previousBanks = state.banks;
    click("[data-personal-transfer-cut]");
    name.value = "Pending cut";
    state = {...state, banks: Array.from({length: 12}, (_, index) =>
        ({id: index.toString(16).padStart(32, "0"), name: `Bank ${index + 1}`, slots: Array(12).fill(null)}))};
    manager.update();
    assert.equal(root.querySelector("[data-personal-transfer-submit]").disabled, false);
    assert.equal(root.querySelector("[data-personal-limit]").hidden, true, "A peer filling the bank does not show a warning by itself");
    name.dispatchEvent(new KeyboardEvent("keydown", {key: "Enter", bubbles: true, cancelable: true}));
    assert.equal(submitted.length, 2, "Enter cannot submit a Cut after another window fills the last slot");
    assert.equal(root.querySelector("[data-personal-limit]").hidden, false, "The blocked submit shows the limit");
    assert.equal(form.hidden, false);
    click("[data-personal-transfer-cancel]");
    assert.equal(document.activeElement, root.querySelector("[data-personal-transfer-cut]"), "Cancel restores focus to Cut");
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", bubbles: true, cancelable: true}));
    assert.equal(manager.isOpen(), false, "Escape still closes the manager after canceling at the limit");
    state = {...state, banks: previousBanks};
    manager.open();

    transferStatus = {phase: "unsaved", pendingOperation: {type: "transferFavourites"}, uncertainTransfer: true};
    click('[data-personal-select-bank]');
    manager.update();
    const directions = root.querySelector("[data-personal-transfer-directions]");
    assert.equal(directions.hidden, false, "recovery instructions remain visible on a custom bank");
    assert.match(directions.textContent, /close.*recovery/i);
    manager.dispose(); root.remove();
}

async function reorderFavorites({profile, renderer, rendering}) {
    const catalog = createCharacterCatalog({profile, glyphStatus: renderer.glyphStatus, rendering});
    let state = {
        ...emptyPersonalProfile(), favourites: ["41", "42", "43"],
        banks: ["41", "42", "43"].map((key, index) => ({
            id: String(index + 1).repeat(32), name: `Bank ${index + 1}`, slots: [key, ...Array(11).fill(null)]
        }))
    };
    const root = document.body.appendChild(document.createElement("div"));
    const picker = document.body.appendChild(document.createElement("div"));
    const view = createCharacterBankView({root: picker, catalog, renderGlyph: renderer.renderGlyph, rendering, personalState: state});
    const writes = [];
    const manager = createPersonalBankManager({root, catalog, renderGlyph: renderer.renderGlyph, rendering, getState: () => state,
        async mutate(operation) {
            writes.push(operation);
            state = reducePersonalBanks(state, operation).state;
            view.updatePersonal(state);
            manager.update();
            return {ok: true};
        }});
    const query = selector => root.querySelector(selector);
    const send = (target, type, x, y, button = 0, buttons = type === "pointerup" ? 0 : 1) =>
        target.dispatchEvent(new PointerEvent(type,
            {bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button, buttons, clientX: x, clientY: y}));
    const start = (source, target, axis) => {
        const from = source.getBoundingClientRect(), to = target.getBoundingClientRect();
        const x = axis === "x" ? to.right - 2 : to.left + to.width / 2;
        const y = axis === "y" ? to.bottom - 2 : to.top + to.height / 2;
        send(source, "pointerdown", from.left + from.width / 2, from.top + from.height / 2);
        send(root, "pointermove", x, y);
        assert.equal(writes.length, 0, "Dragging previews the order without saving");
        const gap = query("[data-reorder-drop]");
        assert.ok(gap, "Dragging shows an insertion gap");
        const preview = query("[data-reorder-preview]");
        assert.ok(preview, "A lifted copy follows the pointer while dragging");
        for (const element of [gap, preview]) {
            const {width, height} = element.getBoundingClientRect();
            assert.deepEqual([width, height], [from.width, from.height], "The gap and lifted copy keep the source size");
        }
        assert.equal(gap, source.closest("li") || source, "The gap moves with the dragged item");
        assert.equal(gap.previousElementSibling, target.closest("li") || target, "The gap moves after the hovered item");
        const shifted = (target.closest("li") || target).getAnimations().length;
        assert.equal(shifted > 0, !matchMedia("(prefers-reduced-motion: reduce)").matches,
            "Neighboring items animate unless reduced motion is enabled");
        return [x, y];
    };
    try {
        manager.open();
        const bank = digit => query(`[data-personal-select-bank="${digit.repeat(32)}"]`);
        const glyph = key => query(`[data-personal-favourite="${key}"]`);
        bank("1").focus();
        start(bank("1"), bank("3"), "y");
        document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", bubbles: true}));
        assert.equal(manager.isOpen(), true, "Escape cancels the drag instead of closing the manager");
        assert.equal(query("[data-reorder-drop]"), null);
        assert.equal(query("[data-reorder-preview]"), null);
        assert.equal(bank("1").closest("li").previousElementSibling, null, "Cancel restores the original visual order");
        send(root, "pointerup", ...start(bank("1"), bank("3"), "y"), 2);
        assert.equal(writes.length, 0, "Releasing a secondary button does not save a reorder");
        const chordDrop = start(bank("1"), bank("3"), "y");
        send(root, "pointermove", ...chordDrop, 0, 2);
        assert.equal(query("[data-reorder-drop]"), null, "Releasing the primary button during a chord cancels the drag");
        const bankDrop = start(bank("1"), bank("3"), "y");
        send(root, "pointerup", ...bankDrop);
        assert.equal(writes.length, 1);
        assert.deepEqual(state.banks.map(item => item.name), ["Bank 2", "Bank 3", "Bank 1"]);
        assert.equal(view.selectNamedBank(0), true);
        assert.deepEqual(view.getBankSlot(0).bytes, [66], "The first shortcut position follows the new order");
        writes.length = 0;
        glyph("41").focus();
        const glyphDrop = start(glyph("41"), glyph("43"), "x");
        send(root, "pointerup", ...glyphDrop);
        assert.equal(writes.length, 1);
        assert.deepEqual(state.favourites, ["42", "43", "41"]);
        assert.equal(view.selectActiveBank(null), true);
        assert.deepEqual(view.getBankSlot(0).bytes, [66], "The Favorites picker follows the new glyph order");
        assert.equal(document.activeElement, glyph("41"));
        glyph("41").dispatchEvent(new KeyboardEvent("keydown", {key: "ArrowUp", altKey: true, bubbles: true, cancelable: true}));
        assert.deepEqual(state.favourites, ["42", "41", "43"]);
        manager.close();
        manager.open();
        assert.deepEqual([...root.querySelectorAll("[data-personal-favourite]")].map(tile => tile.dataset.personalFavourite), ["42", "41", "43"]);

        root.style.height = "350px";
        state = {...state, favourites: Array.from({length: 94}, (_, index) => (0x21 + index).toString(16))};
        manager.update();
        const tile = glyph("21"), first = tile.getBoundingClientRect();
        const list = tile.parentElement, rect = list.getBoundingClientRect();
        send(tile, "pointerdown", first.left + 10, first.top + 10);
        send(root, "pointermove", rect.left + 10, rect.bottom - 2);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        assert.ok(list.scrollTop > 0, "Holding the drag near the edge scrolls the glyph list");
        send(root, "pointerup", rect.right + 10, rect.bottom - 2);
        assert.equal(writes.length, 2, "Dropping outside the list does not save");

        root.style.height = "";
        bank("1").click();
        const slotButton = index => query(`[data-personal-slot-select="${index}"]`);
        const center = element => {
            const {left, top, width, height} = element.getBoundingClientRect();
            return [left + width / 2, top + height / 2];
        };
        const emptyTarget = center(slotButton(7));
        send(slotButton(0), "pointerdown", ...center(slotButton(0)));
        send(root, "pointermove", ...emptyTarget);
        const slotGap = query("[data-reorder-drop]");
        assert.ok(slotGap, "Dragging inside a named bank opens a full-size gap");
        assert.equal([...slotGap.parentElement.children].indexOf(slotGap), 7, "The gap occupies the exact destination slot");
        assert.deepEqual([...slotGap.parentElement.querySelectorAll("small")].map(label => label.textContent),
            Array.from({length: 12}, (_, index) => `F${index + 1}`), "Function-key labels stay tied to their positions");
        assert.equal(writes.length, 2);
        send(root, "pointerup", ...emptyTarget);
        assert.equal(writes.length, 3);
        assert.equal(document.activeElement, slotButton(7));
        assert.equal(view.selectNamedBank(2), true);
        assert.equal(view.getBankSlot(0), null);
        assert.deepEqual(view.getBankSlot(7).bytes, [65], "F8 now selects the moved glyph");
        send(slotButton(0), "pointerdown", ...center(slotButton(0)));
        send(root, "pointermove", ...center(slotButton(7)));
        send(root, "pointerup", ...center(slotButton(7)));
        assert.equal(writes.length, 3, "Empty slots accept drops but are not draggable");
    } finally {
        manager.dispose();
        view.dispose();
        root.remove();
        picker.remove();
    }
}

function clearAllFavorites() {
    const bank = {id: "1".repeat(32), name: "Keep", slots: ["41", ...Array(11).fill(null)]};
    const original = {...emptyPersonalProfile(), favourites: ["41", "42"], banks: [bank]};
    let state = original, writes = 0;
    const root = document.body.appendChild(document.createElement("div"));
    const manager = createPersonalBankManager({root, catalog: {all: []}, getState: () => state,
        async mutate(operation) {
            writes++;
            state = reducePersonalBanks(state, operation).state;
            manager.update();
            return {ok: true};
        }});
    const query = selector => root.querySelector(selector);
    const key = name => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {key: name, bubbles: true, cancelable: true}));
    try {
        manager.open();
        const clear = query("[data-personal-clear-all]");
        const dialog = query("[role='alertdialog']");
        const cancel = query("[data-personal-cancel-clear]");
        const confirm = query("[data-personal-confirm-clear]");
        assert.ok(clear && !clear.disabled, "Favorites Manager offers Clear all when it has glyphs");
        clear.click();
        assert.equal(dialog.closest("[hidden]"), null);
        const glyphList = query("[data-personal-favourite-list]");
        assert.equal(dialog.nextElementSibling, glyphList, "The confirmation is inline above the glyph grid");
        assert.ok(dialog.getBoundingClientRect().bottom <= glyphList.getBoundingClientRect().top,
            "The confirmation leaves the glyph grid visible below it");
        const barStyle = element => {
            const {backgroundColor, padding, borderRadius} = getComputedStyle(element);
            return {backgroundColor, padding, borderRadius};
        };
        const clearStyle = barStyle(dialog);
        const confirmColor = getComputedStyle(confirm).color;
        assert.equal(document.activeElement, cancel, "The safe choice has initial focus");
        key("Tab");
        assert.equal(document.activeElement, confirm);
        key("Tab");
        assert.equal(document.activeElement, cancel, "Tab stays in the confirmation");
        key("Escape");
        assert.ok(dialog.closest("[hidden]"));
        assert.equal(document.activeElement, clear);
        assert.equal(writes, 0);
        assert.deepEqual(state.favourites, original.favourites);
        clear.click();
        confirm.click();
        assert.equal(writes, 1, "Confirming clears the collection with one save");
        assert.deepEqual(state.favourites, []);
        assert.deepEqual(state.banks, [bank]);
        assert.equal(query("[data-personal-favourite]"), null);
        assert.ok(clear.disabled);
        assert.equal(document.activeElement, query("[data-personal-show-favourites]"));
        query("[data-personal-select-bank]").click();
        assert.ok(clear.closest("[hidden]"), "Clear all is only visible in Favorites");
        query("[data-personal-delete]").click();
        assert.deepEqual(barStyle(query("[data-personal-delete-confirmation]")), clearStyle);
        assert.equal(getComputedStyle(query("[data-personal-confirm-delete]")).color, confirmColor);
    } finally {
        manager.dispose();
        root.remove();
    }
}

async function selectActiveBank({profile, renderer, rendering}) {
    const catalog = createCharacterCatalog({profile, glyphStatus: renderer.glyphStatus, rendering});
    const bankId = "1".repeat(32);
    const bank = {id: bankId, name: "Test row", slots: ["41", "42", ...Array(10).fill(null)]};
    let state = {...emptyPersonalProfile(), favourites: ["43"], banks: [bank]};
    const bankRoot = document.body.appendChild(document.createElement("div"));
    bankRoot.tabIndex = -1;
    const managerRoot = document.body.appendChild(document.createElement("div"));
    const view = createCharacterBankView({root: bankRoot, catalog, renderGlyph: renderer.renderGlyph, rendering, personalState: state});
    const managerOptions = {root: managerRoot, catalog, renderGlyph: renderer.renderGlyph, rendering,
        getState: () => state, focusArtwork: () => bankRoot.focus(), selectActiveBank: view.selectActiveBank,
        async mutate(operation) {
            assert.equal(operation.type, "createBank", "Selecting a bank must not edit its contents");
            try { return reducePersonalBanks(state, operation); }
            catch (error) { return {ok: false, error}; }
        }};
    const defaultManager = createPersonalBankManager(managerOptions);
    defaultManager.open();
    managerRoot.querySelector(`[data-personal-select-bank="${bankId}"]`).click();
    managerRoot.querySelector("[data-personal-activate]").click();
    try {
        assert.equal(defaultManager.isOpen(), false, "Selecting a bank closes the manager by default");
        assert.equal(document.activeElement, bankRoot, "Closing restores artwork focus");
        assert.deepEqual(view.getBankSlot(0)?.bytes, [65], "The selected bank is active when the manager closes");
    } finally { defaultManager.dispose(); }
    const manager = createPersonalBankManager({...managerOptions, closeFavoritesOnBankSelect: () => false});
    const {setTimeout, clearTimeout} = window;
    const scheduled = new Map();
    let nextTimer = 0;
    let latestTimer;
    const updateBank = slots => {
        state = {...state, banks: [{...bank, slots}]};
        view.updatePersonal(state);
        manager.update();
    };
    const row = () => [...bankRoot.querySelectorAll("[data-bank-slot]")].map(slot => slot.querySelector("[data-glyph]")?.dataset.key ?? null);
    try {
        manager.open();
        const activate = managerRoot.querySelector("[data-personal-activate]");
        assert.equal(activate.textContent, "Select as Active Bank");
        assert.equal(managerRoot.querySelector("[data-personal-push-selected]"), null);
        activate.click();
        assert.deepEqual(row(), ["43", ...Array(11).fill(null)]);
        assert.equal(manager.isOpen(), true, "Turning the setting off keeps the manager open");
        const feedback = managerRoot.querySelector("[data-personal-feedback]");
        assert.equal(feedback.textContent, "Active bank: Favorites.");
        manager.close();
        view.selectActiveBank(bankId);
        manager.open();
        assert.doesNotMatch(feedback.textContent, /Active bank: Favorites/, "Reopening does not announce a stale selection");
        managerRoot.querySelector(`[data-personal-select-bank="${bankId}"]`).click();
        activate.click();
        assert.deepEqual(row(), bank.slots, "A named favorite loads its exact saved slots");
        activate.focus();
        updateBank(["44", "42", ...Array(10).fill(null)]);
        assert.equal(document.activeElement, activate, "A live update preserves the activation button's focus");
        assert.deepEqual(row().slice(0, 2), ["44", "42"], "The active row reflects saved edits to that bank");
        updateBank(Array(12).fill(null));
        assert.deepEqual(row(), Array(12).fill(null), "Clearing the saved slots clears the active row");
        const close = managerRoot.querySelector("[data-personal-close]");
        const pickerClose = bankRoot.querySelector("[data-chooser-cancel]");
        for (const dark of [false, true]) {
            document.body.classList.toggle("dark", dark);
            for (const property of ["backgroundColor", "borderColor", "borderWidth", "fontSize", "padding"]) {
                assert.equal(getComputedStyle(close)[property], getComputedStyle(pickerClose)[property], `Close buttons share ${property}`);
            }
        }
        document.body.classList.remove("dark");
        const dialog = managerRoot.getBoundingClientRect(), button = close.getBoundingClientRect();
        assert.ok(dialog.right - button.right <= 18, "Close aligns with the right edge");
        assert.ok(dialog.bottom - button.bottom <= 12, "Close has a compact bottom inset");
        const name = managerRoot.querySelector("[data-personal-name]");
        name.value = bank.name;
        managerRoot.querySelector("[data-personal-create]").click();
        await Promise.resolve();
        assert.match(feedback.textContent, /already exists/);
        const banks = Array.from({length: 12}, (_, index) => ({...bank, id: index.toString(16).padStart(32, "0"), name: `Bank ${index + 1}`}));
        state = {...state, banks};
        manager.update();
        const limit = managerRoot.querySelector("footer [data-personal-limit]");
        assert.equal(limit.hidden, true, "Being at the limit does not show a warning");
        window.setTimeout = (callback, delay, ...args) => {
            if (delay !== 30000) return setTimeout(callback, delay, ...args);
            latestTimer = --nextTimer;
            scheduled.set(latestTimer, callback);
            return latestTimer;
        };
        window.clearTimeout = id => { if (id < 0) scheduled.delete(id); else clearTimeout(id); };
        managerRoot.querySelector("[data-personal-create]").click();
        assert.equal(scheduled.size, 1, "Trying New schedules the standard 30-second warning");
        assert.ok(limit?.getClientRects().length, "The 12-bank limit is visible in the footer");
        assert.ok(limit.getBoundingClientRect().bottom <= managerRoot.getBoundingClientRect().bottom,
            "The limit is visible without scrolling through the named banks");
        assert.match(feedback.textContent, /already exists/, "The limit and another error can be shown together");
        for (const [dark, color] of [[false, "rgb(128, 85, 0)"], [true, "rgb(255, 208, 128)"]]) {
            document.body.classList.toggle("dark", dark);
            assert.equal(getComputedStyle(limit).color, color);
            assert.equal(getComputedStyle(limit).color, getComputedStyle(feedback).color, "The limit shares the error color");
        }
        document.body.classList.remove("dark");
        managerRoot.querySelector("[data-personal-show-favourites]").click();
        for (const action of ["create", "transfer-copy", "transfer-cut"]) {
            const control = managerRoot.querySelector(`[data-personal-${action}]`);
            assert.equal(control.disabled, false, "The control can report a blocked attempt");
            const previousTimer = latestTimer;
            control.click();
            assert.notEqual(latestTimer, previousTimer, "Another attempt restarts the warning");
            assert.equal(scheduled.has(previousTimer), false);
            assert.equal(limit.hidden, false);
            assert.equal(managerRoot.querySelector("[data-personal-transfer-form]").hidden, true);
        }
        assert.equal(activate.disabled, false, "Activating a bank remains available at the creation limit");
        const expire = scheduled.get(latestTimer);
        scheduled.delete(latestTimer);
        expire();
        assert.equal(limit.hidden, true, "The warning expires even while the bank is full");
        managerRoot.querySelector("[data-personal-create]").click();
        manager.close();
        manager.open();
        assert.equal(limit.hidden, true, "Reopening at the limit starts with no warning");
        assert.equal(scheduled.size, 0, "Closing cancels the warning timer");
        managerRoot.querySelector("[data-personal-create]").click();
        state = {...state, banks: banks.slice(0, 11)};
        manager.update();
        assert.equal(limit.getClientRects().length, 0, "The limit message clears below 12");
        assert.equal(scheduled.size, 0, "Removing a bank cancels the warning timer");
    } finally {
        manager.dispose();
        window.setTimeout = setTimeout;
        window.clearTimeout = clearTimeout;
        view.dispose();
        managerRoot.remove();
        bankRoot.remove();
    }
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
    clearAllFavorites();
    await reorderFavorites(resources);
    await selectActiveBank(resources);
    await initialEmptyManagerLayout(catalog);
    await favoritesScrollIndependently();
    await stableFavoritesManagerLayout(catalog);
    await renamePublications(catalog);
    await integrationCorrections(resources, catalog);
    await favouriteTransferManager(catalog);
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
    assert.equal(root.querySelector("[data-personal-show-favourites]").getAttribute("aria-pressed"), "true", "Reopening defaults to Favorites even after editing a bank");
    assert.ok(!root.querySelector('[data-personal-favourite="a440"]').closest("[hidden]"), "Saved Favorites are visible on reopen");
    assert.equal(root.querySelector(`[data-personal-select-bank="${bankId}"]`).getAttribute("aria-pressed"), "false");
    click(`[data-personal-select-bank="${bankId}"]`);
    click('[data-personal-slot-select="2"]'); assert.equal(root.querySelector('[data-personal-choose]').textContent, "Choose");
    assert.equal(root.querySelector('[data-personal-choose]').getAttribute("aria-label"), "Choose character for slot F3");
    click('[data-personal-choose]'); pendingChoices.shift().onChoose("8140"); await new Promise(resolve => setTimeout(resolve, 0));
    click('[data-personal-slot-select="2"]'); assert.equal(root.querySelector('[data-personal-choose]').textContent, "Replace");
    assert.equal(root.querySelector('[data-personal-choose]').getAttribute("aria-label"), "Replace character in slot F3");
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
function startTrustedBankDrag() {
    const root = document.body.appendChild(document.createElement("div"));
    let state = {...emptyPersonalProfile(), banks: ["First", "Second", "Third"].map((name, index) => ({
        id: String(index + 1).repeat(32), name, slots: Array(12).fill(null)
    }))};
    let writes = 0;
    const manager = createPersonalBankManager({root, catalog: {all: []}, getState: () => state,
        async mutate(operation) {
            writes++;
            state = reducePersonalBanks(state, operation).state;
            manager.update();
            return {ok: true};
        }});
    manager.open();
    const rows = [...root.querySelectorAll("[data-personal-select-bank]")];
    const points = [rows[0], rows[2]].map((row, index) => {
        const {left, top, width, height} = row.getBoundingClientRect();
        return {x: Math.round(left + width / 2), y: Math.round(top + height * (index ? .75 : .5))};
    });
    return {
        points,
        marked: () => !!root.querySelector("[data-reorder-drop]"),
        finish() {
            const showingGlyphs = root.querySelector("[data-personal-show-favourites]").getAttribute("aria-pressed") === "true";
            manager.dispose();
            root.remove();
            return {banks: state.banks.map(bank => bank.name), writes, showingGlyphs};
        }
    };
}

async function runReducedMotionReorder() {
    assert.ok(matchMedia("(prefers-reduced-motion: reduce)").matches, "Reduced motion is active in the renderer");
    await reorderFavorites(await loadResourceBundle(process.env.MOEB5_LOCAL_CONFIG));
}

module.exports = {run, startTrustedBankDrag, runReducedMotionReorder};
