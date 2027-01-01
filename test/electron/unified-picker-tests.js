const assert = require("node:assert/strict");
const {createCharacterBankView} = require("../../app/big5/character-bank-view");
const {emptyPersonalProfile} = require("../../app/big5/personal-banks");
const {openChooser, selectCollection, commitCollection, toggleFavourite} = require("./chooser-controls");

// Catches choice-on-hover, stale preview publication and stale mutation state rollback.
async function interactionChecks({catalog, rendering}) {
    const root = document.createElement("div"); document.body.append(root);
    const pending = [], operations = [], choices = [], activations = [];
    const state = {...emptyPersonalProfile(), favourites: ["41"]};
    const view = createCharacterBankView({root, catalog, rendering, personalState: state,
        renderGlyph: request => new Promise(resolve => pending.push({request, resolve})),
        onSelect: choice => choices.push(choice), onActivate: choice => activations.push(choice),
        onPersonalOperation: operation => new Promise(resolve => operations.push({operation, resolve}))});
    const turn = () => new Promise(resolve => setTimeout(resolve, 0));
    selectCollection("all", root); await turn();
    assert.equal(root.querySelectorAll("[data-favourite-action]").length, 0, "glyphs have no separate star-button column");
    const tile = key => root.querySelector(`[data-grid-entry][data-key="${key}"]`);
    const marker = element => getComputedStyle(element, "::after");
    assert.equal(marker(tile("42")).content, "none", "Unfavorited glyphs have no marker");
    assert.equal(tile("41").hasAttribute("title"), false, "ordinary modal glyphs omit redundant native tooltips");
    assert.match(tile("41").getAttribute("aria-label"), /41/, "ordinary glyph keeps accessible exact identity");
    assert.ok([...root.querySelectorAll("[data-glyph]")].some(node => node.title.length > 0), "toolbar glyph titles remain unchanged");
    tile("41").dispatchEvent(new Event("mouseenter")); await turn();
    const old = pending.at(-1);
    tile("42").focus(); await turn();
    const latest = pending.at(-1);
    const canvas = key => { const c = document.createElement("canvas"); c.width = 10; c.height = 20; c.dataset.identity = key; c.getContext("2d").fillRect(0, 0, 1, 1); return c; };
    latest.resolve({canvas: canvas("42")}); await turn();
    old.resolve({canvas: canvas("41")}); await turn();
    assert.equal(root.querySelector("[data-entry-preview] canvas")?.dataset.identity, "42", "old hover cannot overwrite newer focused preview");
    assert.deepEqual(choices, []); assert.deepEqual(activations, []);
    assert.equal(root.querySelector("[data-entry-details]").textContent, "Bytes 42");
    const before = view.snapshot();
    toggleFavourite("42", root); toggleFavourite("42", root);
    assert.equal(operations.length, 1, "duplicate in-flight toggles submit only once");
    assert.deepEqual(operations[0].operation, {type: "favouriteAdd", key: "42"});
    operations[0].resolve({ok: true, state: {...state, favourites: ["41", "42"]}}); await turn();
    assert.equal(tile("42").dataset.favourite, "true");
    tile("42").dispatchEvent(new Event("mouseenter"));
    await Promise.resolve();
    pending.at(-1).resolve({canvas: canvas("42")});
    const preview = root.querySelector("[data-entry-preview]");
    assert.equal(preview.dataset.favourite, "true");
    // Drain the renderer promise before native pointer movement can change the preview.
    for (let i = 0; i < 8 && !preview.querySelector("canvas"); i++) await Promise.resolve();
    const favouriteCanvas = preview.querySelector("canvas");
    assert.equal(favouriteCanvas?.dataset.identity, "42");
    for (const surface of [tile("42"), preview]) {
        assert.equal(getComputedStyle(surface).backgroundColor, "rgb(0, 0, 0)", "The favorite keeps the usual dark tile");
        assert.equal(marker(surface).backgroundColor, "rgb(255, 208, 128)", "The favorite has an amber corner marker");
        assert.match(marker(surface).clipPath, /^polygon\(/, "The marker has a distinct silhouette");
        assert.equal(marker(surface).pointerEvents, "none", "The marker never intercepts a right-click");
    }
    assert.match(tile("42").getAttribute("aria-label"), /favorite/i);
    assert.equal(getComputedStyle(favouriteCanvas).filter, "none", "Favoriting does not invert glyph colors");
    assert.deepEqual(pending.at(-1).request.attrs, [{fg: 7, bg: 0}], "Favoriting does not swap renderer attrs");
    assert.deepEqual(view.snapshot(), before);
    tile("41").dispatchEvent(new KeyboardEvent("keydown", {key: "F10", shiftKey: true, bubbles: true, cancelable: true}));
    assert.deepEqual(operations[1].operation, {type: "favouriteRemove", key: "41"});
    root.querySelector("[data-chooser-cancel]").click();
    selectCollection("all", root);
    operations[1].resolve({ok: true, state: {...state, favourites: []}}); await turn();
    assert.equal(tile("41").dataset.favourite, "true", "closed/reopened chooser rejects old mutation completion");
    toggleFavourite("42", root);
    view.updatePersonal({...state, favourites: ["41", "43"]});
    operations[2].resolve({ok: true, state: {...state, favourites: ["41", "42"]}}); await turn();
    assert.equal(tile("43").dataset.favourite, "true", "peer update is not rolled back by old mutation result");
    view.update({blockedReasons: ["fixture"]}); toggleFavourite("44", root);
    assert.equal(operations.length, 3, "blocked synthetic context menu cannot mutate");
    view.update({blockedReasons: []}); toggleFavourite("44", root);
    view.dispose(); operations[3].resolve({ok: true, state}); await turn();
    assert.equal(root.childElementCount, 0, "late mutation cannot resurrect disposed picker");
    root.remove();

    const aliasRoot = document.createElement("div"); document.body.append(aliasRoot);
    const a = {key: "a140", bytes: [161, 64], width: 2, unicode: "一", available: true};
    const b = {...a, key: "a141", bytes: [161, 65]};
    const missing = {...a, key: "a142", bytes: [161, 66], available: false, reason: "MISSING_GLYPH"};
    const failed = {...a, key: "a143", bytes: [161, 67]};
    const aliases = {...catalog, all: [a, b, missing, failed], drawing: [a, b], blockBanks: null,
        groups: Object.fromEntries(Object.keys(catalog.groups).map(key => [key, [a, b]]))};
    let aliasState = {...emptyPersonalProfile(), favourites: [a.key, missing.key]};
    const aliasOperations = [], aliasChoices = [];
    const aliasView = createCharacterBankView({root: aliasRoot, catalog: aliases, rendering, personalState: aliasState,
        renderGlyph: async ({bytes}) => {
            if (bytes[1] === 67) throw Error("fixture modal raster failure");
            const c = document.createElement("canvas"); c.width = 20; c.height = 20; return {canvas: c};
        },
        onSelect: choice => aliasChoices.push(choice),
        onPersonalOperation: async operation => {
            aliasOperations.push(operation);
            aliasState = {...aliasState, favourites: [...aliasState.favourites, operation.key]};
            return {ok: true, state: aliasState};
        }});
    selectCollection("all", aliasRoot); await turn();
    const aliasTile = key => aliasRoot.querySelector(`[data-grid-entry][data-key="${key}"]`);
    assert.equal(aliasTile(a.key).dataset.favourite, "true");
    assert.equal(aliasTile(b.key).dataset.favourite, "false", "Unicode aliases retain independent exact-byte favourite status");
    aliasTile(a.key).classList.add("chosen");
    assert.equal(getComputedStyle(aliasTile(a.key)).outlineColor, "rgb(103, 182, 222)", "Blue selection is independent of the favorite marker");
    toggleFavourite(missing.key, aliasRoot); await turn();
    assert.deepEqual(aliasOperations, [], "unavailable retained identity cannot be re-added or made placeable by picker context menu");
    assert.equal(aliasTile(missing.key).disabled, true);
    assert.match(aliasTile(missing.key).title, /Unavailable: pinned font has no glyph/, "real unavailable diagnostics remain");
    assert.match(aliasTile(failed.key).title, /Preview unavailable: fixture modal raster failure/, "real raster-failure diagnostics remain");
    toggleFavourite(b.key, aliasRoot); await turn();
    assert.deepEqual(aliasOperations, [{type: "favouriteAdd", key: "a141"}]);
    assert.equal(aliasTile(a.key).dataset.favourite, "true", "adding a byte alias never toggles its Unicode twin");
    aliasTile(b.key).click();
    assert.deepEqual(aliasChoices, [{bytes: [161, 65], profileHash: catalog.profileHash}]);
    assert.equal(aliasView.snapshot().chooserOpen, false);
    aliasView.dispose(); aliasRoot.remove();
}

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
    changePage(2);
    const list = root.querySelector("[data-type-list]");
    assert.ok(list, "Type is always visible in a fixed list");
    const menuKey = (key, repeat = false) => list.dispatchEvent(new KeyboardEvent("keydown", {key, repeat, bubbles: true, cancelable: true}));
    const chooser = root.querySelector("[data-chooser]");
    const grid = root.querySelector(".big5-character-grid");
    const previewSwatch = root.querySelector("[data-entry-preview]");
    assert.ok(previewSwatch.getBoundingClientRect().top >= grid.getBoundingClientRect().bottom, "the swatch sits below the grid");
    const sectionHeading = list.querySelector("[data-type-heading]");
    const headingStyle = getComputedStyle(sectionHeading);
    const optionStyle = getComputedStyle(list.querySelector("[data-type-option]"));
    assert.equal(headingStyle.position, "sticky");
    assert.ok(parseFloat(headingStyle.fontSize) >= parseFloat(optionStyle.fontSize));
    assert.ok(Number(headingStyle.fontWeight) > Number(optionStyle.fontWeight), "section headings are visually stronger than options");
    const selectedTypeStyle = getComputedStyle(list.querySelector('[data-type-option][aria-selected="true"]'));
    assert.equal(selectedTypeStyle.fontWeight, getComputedStyle(list.querySelector('[data-type-option][aria-selected="false"]')).fontWeight,
        "selecting a type does not change its text weight");
    assert.notEqual(selectedTypeStyle.backgroundColor, "rgba(0, 0, 0, 0)", "the color highlight still marks the selected type");
    const closeButton = root.querySelector("[data-chooser-cancel]");
    assert.ok(closeButton.getBoundingClientRect().right >= list.getBoundingClientRect().right, "Close aligns with the right edge of the sidebar");
    chooser.style.width = "min(360px, calc(100vw - 48px))";
    const listBounds = list.getBoundingClientRect(), gridBounds = grid.getBoundingClientRect();
    assert.ok(listBounds.width > 0 && listBounds.left >= gridBounds.right, "the rail cannot cover the grid");
    assert.equal(list.scrollWidth, list.clientWidth, "the narrow Type list does not need horizontal scrolling");
    assert.ok(list.scrollHeight > list.clientHeight, "all the grouped choices remain reachable by scrolling");
    assert.ok(listBounds.bottom <= root.querySelector("[data-chooser-cancel]").getBoundingClientRect().top);
    list.focus();
    const typeOption = id => root.querySelector(`[data-type-option="${id}"]`);
    assert.equal(typeOption("cantonese").closest('[role="group"]').getAttribute("aria-label"), "Han");
    assert.equal(typeOption("cantonese").textContent, "Written Cantonese");
    typeOption("ascii").dispatchEvent(new Event("pointerenter"));
    assert.equal(root.querySelector("[data-type-preview]").textContent, "Preview: ASCII");
    assert.equal(grid.getBoundingClientRect().top, gridBounds.top, "preview must not shift the grid");
    assert.equal(root.querySelector("[data-script-filter]").value, "all");
    assert.equal(root.querySelector("[data-grid-entry]").dataset.key, "20");
    root.querySelector('[data-grid-entry][data-key="41"]').click();
    assert.deepEqual(chosen, [], "a preview cannot select a glyph");
    menuKey("Escape");
    menuKey("Escape", true);
    assert.ok(view.snapshot().chooserOpen, "Escape clears the preview before closing the chooser");
    assert.equal(root.querySelector("[data-grid-page-input]").value, "2", "dismissing a preview restores the active page");
    assert.equal(document.activeElement, list);
    typeOption("all").dispatchEvent(new Event("pointerenter"));
    assert.equal(root.querySelector("[data-type-preview]").textContent, "Preview: All types");
    assert.equal(root.querySelector("[data-grid-page-input]").value, "1");
    typeOption("all").click();
    assert.equal(root.querySelector("[data-grid-page-input]").value, "2", "confirming the current type preserves its page");
    const gridColumns = getComputedStyle(grid).gridTemplateColumns;
    menuKey("ArrowDown");
    assert.match(root.querySelector("[data-type-preview]").textContent, /Drawing glyphs/);
    typeOption("cantonese").dispatchEvent(new Event("pointerenter"));
    assert.equal(getComputedStyle(grid).gridTemplateColumns, gridColumns, "short and long previews use the same grid columns");
    list.dispatchEvent(new Event("pointerleave"));
    menuKey("ArrowDown");
    assert.ok(list.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING, "the Type list comes before glyphs in keyboard order");
    menuKey("Tab");
    assert.equal(grid.inert, false, "Tab restores the grid before the browser advances focus");
    menuKey("ArrowDown");
    menuKey("Enter");
    assert.equal(root.querySelector("[data-script-filter]").value, "drawing");
    typeOption("ascii").click();
    assert.equal(root.querySelector("[data-script-filter]").value, "ascii");
    const allButton = root.querySelector('[data-collection-choice="all"]');
    const favoritesButton = root.querySelector('[data-collection-choice="personal:favourites"]');
    assert.equal(allButton.getAttribute("aria-pressed"), "true");
    const wasDark = document.body.classList.contains("dark");
    document.body.classList.remove("dark");
    assert.equal(getComputedStyle(allButton).backgroundColor, "rgb(52, 80, 100)", "the selected collection remains legible in light mode");
    document.body.classList.toggle("dark", wasDark);
    const focusedGlyph = grid.querySelector('[data-grid-entry][data-key="41"]');
    focusedGlyph.focus();
    typeOption("drawing").dispatchEvent(new Event("pointerenter"));
    list.dispatchEvent(new Event("pointerleave"));
    assert.equal(document.activeElement.dataset.key, "41", "leaving the preview restores glyph focus");
    favoritesButton.click();
    assert.equal(favoritesButton.getAttribute("aria-pressed"), "true");
    assert.equal(list.getAttribute("aria-label"), "Banks");
    assert.deepEqual([...list.querySelectorAll("[data-type-option]")].map(node => node.textContent), ["Favorites", "Sparse"]);
    list.focus();
    menuKey("ArrowDown");
    favoritesButton.focus();
    list.focus();
    menuKey("Enter");
    assert.equal(root.querySelector("[data-script-filter]").value, "personal:favourites", "returning to Banks does not apply a stale highlight");
    typeOption(`personal:bank:${id}`).click();
    assert.deepEqual([...grid.querySelectorAll("[data-grid-entry]")].map(node => node.dataset.key), ["41"]);
    view.updatePersonal({...personal, banks: [{...personal.banks[0], name: "LongBankName".repeat(5)}]});
    const status = root.querySelector(".big5-character-status");
    assert.ok(status.scrollWidth <= status.clientWidth, "a long bank name wraps within the narrow status row");
    view.updatePersonal(personal);
    allButton.click();
    assert.equal(list.getAttribute("aria-label"), "Type");
    chooser.style.removeProperty("width");
    selectCollection("all", root);
    // Enumerate profile bytes independently; private slots have their own group.
    const {isRetiredPrivatePair} = require("../../app/big5/supplement-policy");
    const privateKeys = new Set(catalog.privateSlots.map(entry => entry.key));
    const expected = profile.entries().filter(entry => !isRetiredPrivatePair(entry))
        .map(entry => Buffer.from(entry.bytes).toString("hex")).filter(key => !privateKeys.has(key));
    const seen = [];
    const max = Number(root.querySelector("[data-grid-page-input]").max);
    for (let page = 1; page <= max; page++) {
        changePage(page);
        for (const node of root.querySelectorAll("[data-grid-entry]")) {
            seen.push(node.dataset.key);
            assert.equal(node.disabled, !renderer.glyphStatus([...Buffer.from(node.dataset.key, "hex")]).available, `All characters retains independent font availability for ${node.dataset.key}`);
        }
    }
    assert.deepEqual(seen, expected, "All characters exposes ordinary encoded identities across all pages, including unavailable glyphs and byte aliases");
    const menu = root.querySelector("[data-bank-group]");
    assert.equal([...menu.options].filter(option => option.textContent === "All characters").length, 1);
    assert.equal([...menu.options].some(option => option.textContent === "All scripts"), false);
    for (const value of ["drawing", "arrows", "punctuation", "ascii", "fullwidth", "math", "decorative", "han", "hiragana", "katakana", "bopomofo", "other", "personal:favourites", `personal:bank:${id}`]) {
        selectCollection(value, root);
        assert.equal(menu.value, value.startsWith("personal:") ? "personal:favourites" : "all", `Bank browses ${value}`);
        assert.equal(root.querySelector("[data-script-filter]").value, value, `Type browses ${value}`);
    }
    assert.deepEqual(nav, []); assert.deepEqual(personalNav, []); assert.deepEqual(chosen, []);
    cancel(); assert.deepEqual(view.snapshot(), origin, "Cancel restores origin after browsing all collection types");
    const hanOption = () => root.querySelector('[data-type-option="han"]');
    openChooser(root);
    hanOption().click();
    changePage(2);
    assert.equal(root.querySelector("[data-grid-page-input]").value, "2", "the user can browse beyond the first grid page");
    menuKey("Escape");
    assert.deepEqual(view.snapshot(), origin, "Escape discards the chosen Type");
    assert.deepEqual(nav, []);
    openChooser(root);
    hanOption().click();
    changePage(2);
    closeButton.click();
    assert.equal(view.getActiveSource(), "han", "Close applies the chosen Type without a glyph");
    assert.equal(root.querySelector("[data-bank-page-input]").value, "1", "Close uses the first bank row even after browsing another grid page");
    assert.equal(nav.length, 1);
    assert.equal(nav[0].group, "han");
    assert.equal(nav[0].pages.han, 0);
    assert.deepEqual(chosen, [], "Type-only navigation does not choose a glyph");
    root.querySelector("[data-bank-next]").click();
    openChooser(root);
    root.querySelector('[data-type-option="ascii"]').dispatchEvent(new Event("pointerenter"));
    closeButton.click();
    assert.equal(view.getActiveSource(), "han", "Close does not apply a hover preview");
    assert.equal(root.querySelector("[data-bank-page-input]").value, "2");
    openChooser(root);
    hanOption().click();
    closeButton.click();
    assert.equal(root.querySelector("[data-bank-page-input]").value, "1", "Confirming the current Type also returns to its first bank");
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
    const type = root.querySelector("[data-script-filter]");
    assert.equal(type.disabled, false, "Type can switch between saved personal banks");
    assert.deepEqual([...root.querySelectorAll("[data-grid-entry]")].map(node => node.dataset.key), ["41"]);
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
    toggleFavourite("2c", shrinkRoot);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(shrinkRoot.querySelector("[data-bank-page-input]").value, "1", "removing the last favourite on a bank page repairs the active page before repainting");
    shrinkRoot.querySelector("[data-chooser-cancel]").click();
    assert.equal(shrinkRoot.querySelector("[data-bank-page-input]").value, "1", "Cancel cannot restore a now-out-of-range personal page");
    shrinkView.dispose(); shrinkRoot.remove();
}
module.exports = {run, interactionChecks};
