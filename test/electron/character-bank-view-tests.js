const assert = require("node:assert/strict");
const {loadResourceBundle} = require("../../app/big5/resource-bundle");
const {createCharacterCatalog, locateEntry} = require("../../app/big5/character-banks");
const {createCharacterBankView} = require("../../app/big5/character-bank-view");

async function run({configPath}) {
    const bundle = await loadResourceBundle(configPath), {profile, renderer, rendering} = bundle;
    const catalog = createCharacterCatalog({profile, glyphStatus: renderer.glyphStatus});
    const host = document.createElement("div"); document.body.appendChild(host);
    const activations = [], chooserStates = [], focuses = [], requestedAttrs = [], navigationChanges = [];
    let typingColors = {fg: 7, bg: 0};
    const view = createCharacterBankView({root: host, catalog, renderGlyph: request => { requestedAttrs.push(request.attrs); return renderer.renderGlyph(request); }, rendering,
        getTypingColors: () => typingColors, onActivate: value => activations.push(value), onNavigation: value => navigationChanges.push(value),
        onChooserState: value => chooserStates.push(value), focusArtwork: () => focuses.push(true)});
    const buttons = selector => [...host.querySelectorAll(selector)];
    const click = selector => { const button = host.querySelector(selector); assert.ok(button, `missing ${selector}`); button.click(); };
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(host.querySelectorAll("[data-bank-slot]").length, 12, "fixed bank has twelve slots");
    assert.equal(host.querySelectorAll("[data-bank-group] option").length, 7, "compact selector lists every group");
    assert.equal(view.snapshot().group, "blocks", "nonempty Blocks group is the default");
    assert.equal(getComputedStyle(host.querySelector(".big5-bank-slots")).display, "grid", "harness loads tracked production CSS");
    assert.deepEqual(buttons("[data-slot-label]").slice(0, 12).map(button => button.textContent), Array.from({length: 12}, (_, i) => `F${i + 1}`));
    assert.equal(host.querySelector("[data-bank-page-label]").textContent, `Bank 1 / ${Math.ceil(catalog.groups.blocks.length / 12)}`);
    assert.ok(buttons("[data-bank-slot]").every(button => button.querySelector("canvas")), "only active bank glyphs are painted");
    const slotIdentity = view.getBankSlot(0);
    assert.deepEqual(slotIdentity, {bytes: [...catalog.groups.blocks[0].bytes], profileHash: catalog.profileHash});
    assert.equal(view.getBankSlot(-1), null); assert.equal(view.getBankSlot(12), null);
    const saved = view.snapshot();
    const lines = host.querySelector('[data-bank-group]'); lines.value = "ascii"; lines.dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(view.snapshot().group, "ascii");
    click("[data-bank-next]");
    lines.value = "blocks"; lines.dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(view.snapshot().pages.blocks, saved.pages.blocks, "category page state remains independent");
    lines.value = "ascii"; lines.dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(view.snapshot().pages.ascii, 1, "each category retains its own bank page");
    lines.value = "blocks"; lines.dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(view.getBankSlot(0).profileHash, catalog.profileHash);
    const allPages = Object.fromEntries(["blocks", "lines", "triangles", "symbols", "punctuation", "ascii", "all"].map(key => [key, 0]));
    assert.equal(view.restoreNavigation({group: "blocks", pages: {...allPages, unexpected: 0}}), false, "restore rejects extra page keys");
    click("[data-bank-next]"); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(host.querySelector("[data-bank-page-label]").textContent, "Bank 2 / " + Math.ceil(catalog.groups.blocks.length / 12));
    click("[data-bank-previous]"); click("[data-bank-previous]");
    assert.equal(host.querySelector("[data-bank-page-label]").textContent, `Bank ${Math.ceil(catalog.groups.blocks.length / 12)} / ${Math.ceil(catalog.groups.blocks.length / 12)}`, "bank arrows wrap backward");
    click("[data-bank-next]"); click("[data-bank-next]");
    assert.equal(host.querySelector("[data-bank-page-label]").textContent, "Bank 2 / " + Math.ceil(catalog.groups.blocks.length / 12), "bank arrows wrap forward");
    const first = catalog.groups.blocks[12];
    click(`[data-bank-slot="0"] [data-glyph]`);
    assert.deepEqual(activations[0].bytes, first.bytes);
    assert.equal(activations[0].profileHash, catalog.profileHash);
    click(`[data-bank-slot="0"] [data-slot-label]`);
    assert.equal(host.querySelector("[data-chooser]").hidden, false);
    assert.equal(host.querySelector("[data-grid-entry].chosen").dataset.key, first.key);
    assert.match(host.querySelector("[data-entry-details]").textContent, new RegExp(`Bytes ${first.key.toUpperCase()} · Unicode U\\+`));
    assert.match(host.querySelector("[data-entry-details]").textContent, new RegExp(`width ${first.width} cell`));
    const focusStableEntry = host.querySelector("[data-grid-entry].chosen"), focusStableKey = focusStableEntry.dataset.key;
    focusStableEntry.focus(); typingColors = {fg: 9, bg: 1}; view.update({});
    assert.equal(document.activeElement.dataset.key, focusStableKey, "colour/status rerender preserves focused encoded grid entry");
    assert.equal(chooserStates.at(-1), true);
    click("[data-grid-entry]:not([disabled])"); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(host.querySelector("[data-chooser]").hidden, true);
    assert.equal(activations.length, 1, "choosing navigates but does not type");
    assert.equal(chooserStates.at(-1), false); assert.equal(focuses.length, 1);
    const selectedSlot = host.querySelector("[data-glyph].chosen");
    const chosen = catalog.groups.blocks[0].key;
    assert.equal(selectedSlot?.dataset.key, chosen, "chosen item highlights its exact fixed bank slot");
    click("[data-chooser-open]");
    assert.equal(host.querySelector("[data-grid-entry].chosen")?.dataset.key, chosen, "toolbar chooser preserves current selection instead of treating click event as a key");
    assert.match(host.querySelector("[data-entry-details]").textContent, new RegExp(`Bytes ${chosen.toUpperCase()}`));
    const navCountBeforeCancel = navigationChanges.length, navBeforeCancel = view.snapshot();
    click("[data-chooser-cancel]");
    assert.equal(chooserStates.at(-1), false); assert.equal(focuses.length, 2);
    assert.deepEqual({group: view.snapshot().group, pages: view.snapshot().pages}, {group: navBeforeCancel.group, pages: navBeforeCancel.pages});
    assert.equal(navigationChanges.length, navCountBeforeCancel, "cancel does not publish a navigation reset");

    const beforeCategoryCancel = view.snapshot();
    click("[data-chooser-open]");
    const categorySelect = host.querySelector("[data-bank-group]"); categorySelect.value = "ascii"; categorySelect.dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(view.snapshot().group, beforeCategoryCancel.group, "group selector is inert while chooser is open");
    click("[data-chooser-cancel]");
    assert.deepEqual(view.snapshot(), beforeCategoryCancel, "cancel restores the previous active category and pages");

    const staleLabel = host.querySelector("[data-slot-label]");
    click("[data-bank-group]");
    const groupSelect = host.querySelector("[data-bank-group]");
    groupSelect.value = "all"; groupSelect.dispatchEvent(new Event("change", {bubbles: true}));
    staleLabel.click(); assert.equal(host.querySelector("[data-chooser]").hidden, true, "detached label callback cannot open chooser");
    click("[data-chooser-open]");
    const spaceLocation = locateEntry(catalog.all, "20"); assert.ok(spaceLocation);
    host.querySelector("[data-grid-page-input]").value = String(spaceLocation.gridPage + 1);
    host.querySelector("[data-grid-page-input]").dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(host.querySelector(`[data-grid-entry][data-key="20"]`).textContent, "Space", "All group provides a labelled visible space placeholder");
    click("[data-chooser-cancel]");

    groupSelect.value = "all"; groupSelect.dispatchEvent(new Event("change", {bubbles: true}));
    click("[data-bank-page-input]");
    host.querySelector("[data-bank-page-input]").value = "2";
    host.querySelector("[data-bank-page-input]").dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(view.snapshot().pages.all, 1);
    const lastBank = Math.ceil(catalog.all.length / 12);
    host.querySelector("[data-bank-page-input]").value = String(lastBank);
    host.querySelector("[data-bank-page-input]").dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(host.querySelectorAll("[data-empty-slot]").length, 12 - (catalog.all.length % 12 || 12), "partial last bank has explicit disabled empty slots");
    for (const empty of host.querySelectorAll("[data-empty-slot]")) {
        const slot = empty.closest("[data-bank-slot]"), label = slot.querySelector("[data-slot-label]");
        assert.ok(label?.disabled, "empty F-key label remains visibly disabled"); assert.equal(label.textContent, `F${Number(slot.dataset.bankSlot) + 1}`);
    }
    host.querySelector("[data-bank-page-input]").value = "2";
    host.querySelector("[data-bank-page-input]").dispatchEvent(new Event("change", {bubbles: true}));
    const before = view.snapshot();
    click("[data-chooser-open]");
    assert.equal(host.querySelectorAll("[data-grid-entry]").length, 96, "chooser paints only the active 96-entry grid page");
    assert.match(host.querySelector("[data-grid-counts]").textContent, /characters · .* banks/);
    const navCountAtOpen = navigationChanges.length, activationsAtOpen = activations.length;
    for (const selector of ["[data-bank-group]", "[data-bank-previous]", "[data-bank-next]", "[data-bank-page-input]", "[data-slot-label]", "[data-glyph]"]) {
        const control = host.querySelector(selector); assert.ok(control.disabled, `${selector} is inert while chooser is open`);
    }
    host.querySelector("[data-bank-group]").click(); host.querySelector("[data-bank-next]").click();
    host.querySelector("[data-slot-label]").click(); host.querySelector("[data-glyph]").click();
    assert.equal(navigationChanges.length, navCountAtOpen); assert.equal(activations.length, activationsAtOpen);
    view.update({blockedReasons: ["blocked"]});
    assert.equal(view.getBankSlot(0), null, "blocked view exposes no placement identity");
    assert.ok([...host.querySelectorAll("[data-grid-previous], [data-grid-next], [data-grid-page-input], [data-grid-entry]")].every(control => control.disabled), "blocked status disables chooser controls");
    view.update({blockedReasons: []});
    click("[data-grid-next]");
    assert.equal(host.querySelector("[data-grid-page-label]").textContent, "Grid page 2 / " + Math.ceil(catalog.all.length / 96));
    host.querySelector("[data-grid-page-input]").value = "1";
    host.querySelector("[data-grid-page-input]").dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(host.querySelector("[data-grid-page-label]").textContent, "Grid page 1 / " + Math.ceil(catalog.all.length / 96));
    host.querySelector("[data-grid-page-input]").value = "99999";
    host.querySelector("[data-grid-page-input]").dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(host.querySelector("[data-grid-page-input]").value, "1", "invalid direct chooser page is rejected");
    click("[data-grid-previous]");
    assert.equal(host.querySelector("[data-grid-page-label]").textContent, `Grid page ${Math.ceil(catalog.all.length / 96)} / ${Math.ceil(catalog.all.length / 96)}`, "grid arrows wrap independently");
    click("[data-grid-next]");
    host.querySelector("[data-bank-group]").focus();
    assert.ok(host.querySelector("[data-chooser]").contains(document.activeElement), "forced focus escape is redirected into chooser");
    const updateTarget = host.querySelector("[data-grid-entry].chosen:not([disabled])") || host.querySelector("[data-grid-entry]:not([disabled])");
    const focusKeyBeforeUpdate = updateTarget.dataset.key; updateTarget.focus();
    const focusable = [...host.querySelector("[data-chooser]").querySelectorAll("button:not([disabled]), input:not([disabled])")];
    focusable.at(-1).focus();
    const tab = new KeyboardEvent("keydown", {key: "Tab", bubbles: true, cancelable: true}); document.activeElement.dispatchEvent(tab);
    assert.equal(tab.defaultPrevented, true, "Tab navigation is trapped at chooser boundary");
    assert.equal(document.activeElement, focusable[0], "Tab wraps actual DOM focus to the first chooser control");
    updateTarget.focus();
    typingColors = {fg: 10, bg: 2}; view.update({typingColors});
    assert.equal(document.activeElement.dataset.key, focusKeyBeforeUpdate, "chooser update preserves focused encoded entry");
    host.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", bubbles: true}));
    assert.equal(host.querySelector("[data-chooser]").hidden, true);
    assert.deepEqual(view.snapshot(), before, "escape restores pre-chooser navigation");

    view.update({feedback: ["scoped view warning"]});
    assert.match(host.querySelector("[data-view-feedback]").textContent, /scoped view warning/);
    typingColors = {fg: 12, bg: 3}; view.update({feedback: ["still scoped"]}); await new Promise(resolve => setTimeout(resolve, 0));
    assert.ok(requestedAttrs.some(attrs => attrs[0].fg === 12 && attrs[0].bg === 3), "typing colour refresh repaints previews only");
    assert.equal(view.restoreNavigation({group: "bogus", pages: {drawing: 0, all: 0}}), false);
    const allInput = host.querySelector("[data-bank-page-input]");
    allInput.value = "99999"; allInput.dispatchEvent(new Event("change", {bubbles: true})); assert.equal(allInput.value, String(view.snapshot().pages.all + 1), "invalid direct bank page is rejected");
    view.update({blockedReasons: ["blocked"]});
    assert.ok([...host.querySelectorAll(".big5-bank-bar button, .big5-bank-bar input, [data-glyph], [data-slot-label]")].every(button => button.disabled), "blocked/closed status disables all bank controls");
    view.update({blockedReasons: [], closed: true});
    assert.ok([...host.querySelectorAll(".big5-bank-bar button, .big5-bank-bar input, [data-glyph], [data-slot-label]")].every(button => button.disabled), "closed status disables all bank controls");
    view.update({blockedReasons: [], closed: false, selectionMode: "rectangle"});
    assert.ok([...host.querySelectorAll("[data-glyph]")].every(button => button.disabled), "selection mode disables placement glyphs");
    assert.equal(host.querySelector("[data-bank-next]").disabled, false, "selection mode leaves bank navigation available");
    view.update({selectionMode: "preview"});
    assert.ok([...host.querySelectorAll("[data-glyph]")].every(button => button.disabled), "preview mode disables placement glyphs");
    assert.equal(host.querySelector("[data-bank-next]").disabled, false, "preview mode leaves navigation available");
    view.update({selectionMode: null});
    if (catalog.all.some(entry => !entry.available)) {
        const missing = catalog.all.find(entry => !entry.available);
        const page = Math.floor(catalog.all.indexOf(missing) / 12);
        const savedPages = Object.fromEntries(["blocks", "lines", "triangles", "symbols", "punctuation", "ascii", "all"].map(key => [key, key === "all" ? page : 0]));
        assert.equal(view.restoreNavigation({group: "all", pages: savedPages}), true);
        click(`[data-bank-slot="${catalog.all.indexOf(missing) % 12}"] [data-slot-label]`);
        assert.equal(host.querySelector(`[data-grid-entry][data-key="${missing.key}"]`).disabled, true);
        assert.match(host.querySelector(`[data-grid-entry][data-key="${missing.key}"]`).getAttribute("aria-label"), /unavailable/);
        host.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", bubbles: true}));
    }
    view.dispose(); assert.equal(host.childElementCount, 0);

    const unavailable = catalog.all[0], unavailableCatalog = {...catalog,
        all: catalog.all.map((entry, index) => index ? entry : {...entry, available: false, reason: "MISSING_GLYPH"})};
    const unavailableHost = document.createElement("div"); document.body.appendChild(unavailableHost);
    const unavailableView = createCharacterBankView({root: unavailableHost, catalog: unavailableCatalog, rendering, getTypingColors: () => ({fg: 7, bg: 0}),
        renderGlyph: renderer.renderGlyph, onActivate() {}, onNavigation() {}, onChooserState() {}, focusArtwork() {}});
    unavailableHost.querySelector('[data-bank-group] option[value="all"]'); unavailableHost.querySelector("[data-bank-group]").value = "all"; unavailableHost.querySelector("[data-bank-group]").dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(unavailableHost.querySelector("[data-glyph]").disabled, true, "synthetic unavailable identity cannot be activated from bank");
    unavailableHost.querySelector("[data-chooser-open]").click();
    assert.equal(unavailableHost.querySelector(`[data-grid-entry][data-key="${unavailable.key}"]`).disabled, true);
    assert.match(unavailableHost.querySelector(`[data-grid-entry][data-key="${unavailable.key}"]`).getAttribute("aria-label"), /unavailable: pinned font/);
    unavailableView.dispose();

    const failureHost = document.createElement("div"); document.body.appendChild(failureHost); const failedActivations = [];
    const failureView = createCharacterBankView({root: failureHost, catalog, rendering, getTypingColors: () => ({fg: 7, bg: 0}),
        renderGlyph: () => Promise.reject(Error("fixture raster failure")), onActivate: value => failedActivations.push(value), onNavigation() {}, onChooserState() {}, focusArtwork() {}});
    await new Promise(resolve => setTimeout(resolve, 0)); await new Promise(resolve => setTimeout(resolve, 0));
    const failedGlyph = failureHost.querySelector("[data-glyph]");
    assert.equal(failedGlyph.disabled, true, "failed rasterization disables placement glyph");
    assert.match(failureHost.querySelector("[data-view-feedback]").textContent, /fixture raster failure/);
    failedGlyph.click(); assert.equal(failedActivations.length, 0);
    failureHost.querySelector("[data-chooser-open]").click();
    const failedLocation = locateEntry(catalog.drawing, failedGlyph.dataset.key); assert.ok(failedLocation);
    failureHost.querySelector("[data-grid-page-input]").value = String(failedLocation.gridPage + 1);
    failureHost.querySelector("[data-grid-page-input]").dispatchEvent(new Event("change", {bubbles: true}));
    const failedGridEntry = failureHost.querySelector(`[data-grid-entry][data-key="${failedGlyph.dataset.key}"]`);
    assert.equal(failedGridEntry.disabled, true, "failed rasterization also disables chooser entry");
    assert.match(failedGridEntry.title, /Preview unavailable: fixture raster failure/);
    failureView.dispose();

    const colorHost = document.createElement("div"); document.body.appendChild(colorHost); let color = 7; const delayed = [];
    const colorView = createCharacterBankView({root: colorHost, catalog, rendering, getTypingColors: () => ({fg: color, bg: 0}),
        renderGlyph: request => new Promise(resolve => delayed.push({fg: request.attrs[0].fg, resolve})), onActivate() {}, onNavigation() {}, onChooserState() {}, focusArtwork() {}});
    await new Promise(resolve => setTimeout(resolve, 0));
    colorHost.querySelector("[data-chooser-open]").click(); await new Promise(resolve => setTimeout(resolve, 0));
    const staleGridButton = colorHost.querySelector(`[data-grid-entry][data-key="${catalog.drawing[0].key}"]`);
    color = 12; colorView.update({}); await new Promise(resolve => setTimeout(resolve, 0));
    const resolveColor = fg => delayed.filter(item => item.fg === fg).forEach(item => {
        const canvas = document.createElement("canvas"); canvas.dataset.previewColor = String(fg); item.resolve({canvas});
    });
    resolveColor(12); await new Promise(resolve => setTimeout(resolve, 0));
    resolveColor(7); await new Promise(resolve => setTimeout(resolve, 0));
    const currentGridKey = catalog.drawing[0].key;
    assert.equal(colorHost.querySelector(`[data-grid-entry][data-key="${currentGridKey}"] canvas`)?.dataset.previewColor, "12", "out-of-order old-colour completion cannot replace current preview");
    assert.equal(staleGridButton.querySelector("canvas"), null, "superseded preview promise is not published to stale view node");
    colorView.dispose();

    const raceHost = document.createElement("div"); document.body.appendChild(raceHost);
    const pending = [], raceCatalog = {profileHash: "prototype", all: catalog.all.slice(0, 13), drawing: catalog.drawing.slice(0, 13), groups: Object.fromEntries(Object.keys(catalog.groups).map(key => [key, catalog.groups[key].slice(0, 13)]))};
    const raceView = createCharacterBankView({root: raceHost, catalog: raceCatalog, rendering, getTypingColors: () => ({fg: 7, bg: 0}),
        renderGlyph: () => new Promise(resolve => pending.push(resolve)), onActivate() {}, onNavigation() {}, onChooserState() {}, focusArtwork() {}});
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(pending.length, 12);
    raceHost.querySelector("[data-bank-next]").click(); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(pending.length, 13);
    for (const resolve of pending.slice(0, 12)) resolve({canvas: document.createElement("canvas")});
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(raceHost.querySelectorAll("canvas").length, 0, "stale page previews cannot publish");
    raceView.dispose(); pending[12]({canvas: document.createElement("canvas")}); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(raceHost.childElementCount, 0, "disposed view ignores late preview results");
    return "PASS: character bank view navigation, exact-byte prototype activation, chooser/cancel, scoped feedback and disposal";
}
module.exports = {run};
