const assert = require("node:assert/strict");
const {loadResourceBundle} = require("../../app/big5/resource-bundle");
const {createCharacterCatalog, locateEntry} = require("../../app/big5/character-banks");
const {createCharacterBankView} = require("../../app/big5/character-bank-view");
const {openChooser} = require("./chooser-controls");

async function run({configPath}) {
    const bundle = await loadResourceBundle(configPath), {profile, renderer, rendering} = bundle;
    const catalog = createCharacterCatalog({profile, glyphStatus: renderer.glyphStatus});
    // Exercise the actual document styles and panel margins, not the connecting screen.
    document.querySelector('link[href$="connecting.css"]')?.remove();
    for (const name of ["document", "toolbar"]) {
        await new Promise((resolve, reject) => {
            const link = document.createElement("link"); link.rel = "stylesheet";
            link.href = new URL(`../../app/css/${name}.css`, `file://${__filename}`).href;
            link.onload = resolve; link.onerror = reject; document.head.appendChild(link);
        });
    }
    document.body.dataset.backend = "big5";
    const panel = document.createElement("div"); panel.id = "big5-panel"; document.body.appendChild(panel);
    const host = document.createElement("div"); panel.appendChild(host);
    const activations = [], selections = [], chooserStates = [], focuses = [], requestedAttrs = [], navigationChanges = [];
    let typingColors = {fg: 7, bg: 0};
    const view = createCharacterBankView({root: host, catalog, renderGlyph: request => { requestedAttrs.push(request.attrs); return renderer.renderGlyph(request); }, rendering,
        getTypingColors: () => typingColors, onActivate: value => activations.push(value), onSelect: value => selections.push(value), onNavigation: value => navigationChanges.push(value),
        onChooserState: value => chooserStates.push(value), focusArtwork: () => focuses.push(true)});
    const buttons = selector => [...host.querySelectorAll(selector)];
    const click = selector => { const button = host.querySelector(selector); assert.ok(button, `missing ${selector}`); button.click(); };
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(host.querySelectorAll("[data-bank-slot]").length, 12, "fixed bank has twelve slots");
    assert.equal(host.querySelectorAll("[data-bank-group] option").length, 7, "compact selector lists every group");
    assert.equal(view.snapshot().group, "blocks", "nonempty Blocks group is the default");
    const bankPageInput = host.querySelector("[data-bank-page-input]"), bankPageTotal = host.querySelector("[data-bank-page-total]");
    assert.ok(bankPageTotal, "compact bank selector exposes a visible current-page total");
    assert.equal(bankPageTotal.textContent, "/2", "Blocks total is two banks in the explicit full UAO profile");
    assert.equal(bankPageInput.value, "1");
    assert.equal(bankPageInput.readOnly, false, "current bank number remains editable");
    assert.equal(bankPageTotal.matches("input, button, select"), false, "bank-page total is read-only display text");
    assert.equal(bankPageTotal.getBoundingClientRect().width > 0, true, "bank-page total is visibly rendered");
    assert.equal(bankPageInput.nextElementSibling, bankPageTotal, "read-only total immediately follows the editable number");
    await document.fonts.ready;
    const bankFontFace = [...document.fonts].find(face => face.family === "MoeB5ius Bank Numerals");
    assert.ok(bankFontFace, "bundled bank numeral font face is registered");
    assert.equal(bankFontFace.status, "loaded", "bundled bank numeral font is actually loaded, not merely satisfied by fallback");
    const bankFontRule = [...document.styleSheets].flatMap(sheet => {
        try { return [...sheet.cssRules]; } catch { return []; }
    }).find(rule => rule.type === CSSRule.FONT_FACE_RULE && rule.style.fontFamily.includes("MoeB5ius Bank Numerals"));
    assert.ok(bankFontRule, "bank numeral face has a local @font-face rule");
    const bankFontSource = bankFontRule.style.src.match(/url\(["']?([^"')]+)["']?\)/i)?.[1];
    assert.ok(bankFontSource, "bank numeral face declares a font URL");
    assert.equal(new URL(bankFontSource, bankFontRule.parentStyleSheet.href).protocol, "file:", "bank numeral face loads from a bundled file URL");
    assert.doesNotMatch(bankFontRule.style.src, /local\s*\(|https?:/i, "bank numeral face does not use host fonts or network sources");
    host.style.fontFamily = "serif";
    const assertBankTypography = () => {
        const inputStyle = getComputedStyle(bankPageInput), totalStyle = getComputedStyle(bankPageTotal);
        for (const property of ["fontFamily", "fontSize", "fontWeight", "fontStyle", "lineHeight"]) {
            assert.equal(inputStyle[property], totalStyle[property], `editable number and total share ${property}`);
        }
        assert.equal(inputStyle.fontSize, "20px"); assert.equal(inputStyle.lineHeight, "24px", "ratio uses an explicit shared line height");
        assert.equal(inputStyle.fontFamily, '"MoeB5ius Bank Numerals"', "bank number and total use the bundled platform-stable face");
        const inputRect = bankPageInput.getBoundingClientRect(), totalRect = bankPageTotal.getBoundingClientRect();
        assert.equal(inputRect.top, totalRect.top, "number and total line boxes align vertically");
        assert.equal(inputRect.height, totalRect.height, "number and total line boxes have equal height");
        const controlsRect = bankControlsRect();
        const glyphRect = host.querySelector("[data-glyph]").getBoundingClientRect();
        const glyphCenter = glyphRect.top + glyphRect.height / 2;
        assert.equal(inputRect.top + inputRect.height / 2, glyphCenter, "editable number line box shares the glyph-box vertical centerline");
        assert.equal(totalRect.top + totalRect.height / 2, glyphCenter, "page total line box shares the glyph-box vertical centerline");
        for (const selector of ["[data-bank-previous]", "[data-bank-next]"]) {
            const rect = host.querySelector(selector).getBoundingClientRect();
            assert.equal(rect.top + rect.height / 2, controlsRect.top + controlsRect.height / 2, `${selector} remains vertically centered`);
        }
    };
    const bankControlsRect = () => host.querySelector("[data-bank-previous]").parentElement.getBoundingClientRect();
    assertBankTypography();
    host.style.fontFamily = "sans-serif";
    assertBankTypography();
    host.style.fontFamily = "";
    assert.equal(getComputedStyle(bankPageInput).textAlign, "right", "editable current bank number is right-aligned against its total");
    assert.equal(getComputedStyle(bankPageInput).paddingRight, "0px", "editable current bank number has no trailing inset");
    assert.equal(bankPageInput.getBoundingClientRect().right, bankPageTotal.getBoundingClientRect().left, "editable current number touches its total");
    assert.equal(bankPageTotal.nextElementSibling, host.querySelector("[data-bank-next]"), "read-only total precedes the next arrow");
    const assertBankSpacing = () => {
        assertBankTypography();
        const inputRect = bankPageInput.getBoundingClientRect(), suffixRect = bankPageTotal.getBoundingClientRect();
        const previousRect = host.querySelector("[data-bank-previous]").getBoundingClientRect(), nextRect = host.querySelector("[data-bank-next]").getBoundingClientRect();
        const font = getComputedStyle(bankPageInput), canvas = document.createElement("canvas"), context = canvas.getContext("2d");
        context.font = font.font;
        assert.ok(Math.abs(inputRect.width - context.measureText(bankPageInput.value || "0").width) <= 1, "current number input fits its visible digits");
        assert.ok(Math.abs(previousRect.width - nextRect.width) <= 1, "previous and next arrows have equal width");
        assert.ok(Math.abs((previousRect.right + nextRect.left) / 2 - (inputRect.left + suffixRect.right) / 2) <= 1, "number and total are centered between equally spaced arrows");
    };
    assertBankSpacing();
    assert.match(host.querySelector("[data-bank-page-label]").textContent, /Bank 1 \/ 2/, "accessible bank label retains current and total context");
    const slotsRow = host.querySelector(".big5-bank-slots");
    assert.deepEqual([...slotsRow.children].map(slot => [...slot.children].slice(0, 2).map(child => child.matches("[data-slot-label]") ? "label" : child.matches("[data-glyph]") ? "glyph" : "other")),
        Array.from({length: 12}, (_, i) => i < 10 ? ["label", "glyph"] : ["label", "other"]), "each subdued chooser label precedes its glyph in F1–F12 order");
    const firstSlot = host.querySelector('[data-bank-slot="0"]'), glyphButton = firstSlot.querySelector("[data-glyph]"), doubleCanvas = glyphButton.querySelector("canvas");
    assert.equal(getComputedStyle(doubleCanvas).outlineWidth, "0px", "glyph guides start hidden without a saved preference");
    // The geometry checks below deliberately exercise the enabled-guide state.
    document.documentElement.style.setProperty("--big5-glyph-guide-width", "1px");
    host.style.fontFamily = "serif";
    assert.notEqual(getComputedStyle(firstSlot.querySelector("[data-slot-label]")).fontFamily, '"MoeB5ius Bank Numerals"',
        "F labels retain their UI typography rather than adopting the bank numeral face");
    host.style.fontFamily = "";
    assert.deepEqual([glyphButton.getBoundingClientRect().width, glyphButton.getBoundingClientRect().height], [22, 22], "glyph boxes remain 22x22");
    assert.deepEqual([doubleCanvas.width, doubleCanvas.height, doubleCanvas.getBoundingClientRect().width, doubleCanvas.getBoundingClientRect().height], [20, 20, 20, 20], "double-width canvas retains native 20x20 sizing");
    assert.equal(Math.round(doubleCanvas.getBoundingClientRect().left - glyphButton.getBoundingClientRect().left), 1, "double-width canvas is centered with one-pixel padding");
    const doubleStyle = getComputedStyle(doubleCanvas), doubleButtonRect = glyphButton.getBoundingClientRect(), doubleRect = doubleCanvas.getBoundingClientRect();
    assert.equal(doubleStyle.outlineWidth, "1px", "two-cell guide hugs the native 20x20 canvas");
    assert.equal(doubleStyle.outlineColor, "rgb(176, 232, 255)", "two-cell guide matches the single-cell guide colour");
    assert.ok(doubleRect.left - 1 >= doubleButtonRect.left && doubleRect.right + 1 <= doubleButtonRect.right && doubleRect.top - 1 >= doubleButtonRect.top && doubleRect.bottom + 1 <= doubleButtonRect.bottom,
        "two-cell guide stays within the 22x22 button without clipping");
    const doubleContext = doubleCanvas.getContext("2d"), pixelsBeforeGuideToggle = [...doubleContext.getImageData(0, 0, 20, 20).data];
    doubleCanvas.style.outline = "none";
    assert.deepEqual([...doubleContext.getImageData(0, 0, 20, 20).data], pixelsBeforeGuideToggle, "guide visibility does not alter native glyph pixels");
    doubleCanvas.style.removeProperty("outline");
    assert.equal(getComputedStyle(doubleCanvas).outlineWidth, "1px", "restoring guide style leaves the native glyph unchanged");
    glyphButton.classList.add("chosen"); glyphButton.focus();
    assert.equal(getComputedStyle(glyphButton).outlineColor, "rgb(0, 255, 255)", "selection/focus indicator remains independent from the glyph guide");
    assert.equal(getComputedStyle(doubleCanvas).outlineColor, "rgb(176, 232, 255)", "selection/focus does not replace the glyph guide");
    glyphButton.classList.remove("chosen"); glyphButton.blur();
    glyphButton.click();
    assert.ok(host.querySelector(`[data-glyph][data-key="${glyphButton.dataset.key}"]`).classList.contains("chosen"), "Clicking a bank glyph persistently highlights it");
    assert.deepEqual(selections.at(-1), activations.at(-1), "A glyph click selects the same exact brush bytes it types");
    selections.length = activations.length = 0;
    const firstLabel = firstSlot.querySelector("[data-slot-label]"), labelRect = firstLabel.getBoundingClientRect(), glyphRect = glyphButton.getBoundingClientRect();
    assert.ok(labelRect.right <= glyphRect.left, "F label is beside and before its glyph, not above it");
    assert.equal(labelRect.top + labelRect.height / 2, glyphRect.top + glyphRect.height / 2, "F label and glyph share a vertical center");
    assert.equal(getComputedStyle(glyphButton).borderTopWidth, "0px", "native glyph has no button chrome consuming black padding");
    const bankControls = host.querySelector("[data-bank-previous]").parentElement;
    const lastGlyph = host.querySelector('[data-bank-slot="11"] [data-empty-slot]');
    assert.ok(bankControls.getBoundingClientRect().left >= lastGlyph.getBoundingClientRect().right, "bank selector sits to the right of all twelve slots");
    assert.equal(bankControls.getBoundingClientRect().top + bankControls.getBoundingClientRect().height / 2, glyphRect.top + glyphRect.height / 2, "bank selector shares the glyph row center");
    const narrow = catalog.all.find(entry => entry.key === "20");
    assert.ok(narrow, "profile includes the single-width Space identity");
    host.querySelector('[data-bank-group]').value = "all"; host.querySelector('[data-bank-group]').dispatchEvent(new Event("change", {bubbles: true}));
    await new Promise(resolve => setTimeout(resolve, 0));
    const narrowButton = host.querySelector(`[data-glyph][data-key="${narrow.key}"]`), narrowCanvas = narrowButton.querySelector("canvas");
    assert.match(narrowButton.getAttribute("aria-label"), /Space/, "blank Space preview retains an accessible name");
    assert.equal(narrowButton.title, "Space · 20", "Space retains its exact-byte tooltip without text displacing the native canvas");
    const narrowStyle = getComputedStyle(narrowCanvas);
    assert.deepEqual([narrowCanvas.width, narrowCanvas.height, narrowCanvas.getBoundingClientRect().width, narrowCanvas.getBoundingClientRect().height], [10, 20, 10, 20], "single-width canvas retains native 10x20 sizing");
    assert.equal(narrowStyle.outlineColor, "rgb(176, 232, 255)", "one-cell width marker is pale cyan, distinct from selection cyan");
    assert.equal(narrowStyle.outlineWidth, "1px", "single-width outline hugs its canvas");
    assert.equal(narrowCanvas.getBoundingClientRect().left - narrowButton.getBoundingClientRect().left, 6, "single-width glyph is centered within the shared 22px box");
    assert.ok(bankControls.contains(host.querySelector("[data-bank-page-input]")));
    for (const width of [480, 1024]) {
        document.body.style.width = `${width}px`;
        assert.equal(host.querySelector('[data-bank-slot="0"] [data-glyph]').getBoundingClientRect().width, 22, `glyph boxes do not stretch at ${width}px`);
        const glyphs = [...host.querySelectorAll("[data-glyph], [data-empty-slot]")].map(node => node.getBoundingClientRect());
        assert.ok(glyphs.every(rect => rect.top === glyphs[0].top), `all twelve glyphs stay inline at ${width}px`);
        const stripRect = host.querySelector(".big5-bank-strip").getBoundingClientRect(), hostRect = host.getBoundingClientRect();
        if (width === 1024) assert.equal(stripRect.left + stripRect.width / 2, hostRect.left + hostRect.width / 2, "entire glyph and selector strip is centered in available controls area");
        if (width === 480) assert.ok(panel.scrollWidth > panel.clientWidth, "narrow panel exposes horizontal overflow rather than squeezing glyphs");
        panel.scrollLeft = panel.scrollWidth;
        const controlsRect = bankControls.getBoundingClientRect(), panelRect = panel.getBoundingClientRect();
        assert.ok(controlsRect.left >= panelRect.left && controlsRect.right <= panelRect.right, `scrolling makes the full bank selector reachable at ${width}px`);
        if (width === 480) assert.ok(stripRect.left >= panelRect.left, "narrow strip keeps its left edge reachable instead of centering into negative overflow");
        assert.ok(glyphs.at(-1).width === 22, "last slot retains its full native preview box");
        panel.scrollLeft = 0;
    }
    document.body.style.width = "";
    host.querySelector('[data-bank-group]').value = "blocks"; host.querySelector('[data-bank-group]').dispatchEvent(new Event("change", {bubbles: true}));
    // Changing category schedules fresh asynchronous glyph rendering.
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(getComputedStyle(host.querySelector("[data-glyph]")).backgroundColor, "rgb(0, 0, 0)", "glyph surround is black without changing Typing preview attributes");
    assert.deepEqual(buttons("[data-slot-label]").slice(0, 12).map(button => button.textContent), Array.from({length: 12}, (_, i) => `F${i + 1}:`));
    assert.equal(host.querySelector("[data-bank-page-label]").textContent, `Bank 1 / ${Math.ceil(catalog.groups.blocks.length / 12)}`);
    assert.ok(buttons("[data-bank-slot]").every(button => button.querySelector("[data-empty-slot]") || button.querySelector("canvas")), "only populated active bank glyphs are painted");
    const slotIdentity = view.getBankSlot(0);
    assert.deepEqual(slotIdentity, {bytes: [...catalog.groups.blocks[0].bytes], profileHash: catalog.profileHash});
    assert.equal(view.getBankSlot(-1), null); assert.equal(view.getBankSlot(12), null);
    const saved = view.snapshot();
    const lines = host.querySelector('[data-bank-group]'); lines.value = "ascii"; lines.dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(view.snapshot().group, "ascii");
    assert.equal(bankPageInput.value, "1"); assert.equal(bankPageTotal.textContent, "/8", "ASCII category displays its eight-bank total");
    click("[data-bank-next]");
    assert.equal(bankPageInput.value, "2"); assert.equal(bankPageTotal.textContent, "/8", "arrow navigation updates current page without losing category total");
    bankPageInput.value = "1"; bankPageInput.dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(bankPageInput.value, "1"); assert.equal(bankPageTotal.textContent, "/8", "direct page entry updates current page and keeps total");
    bankPageInput.value = "2"; bankPageInput.dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(bankPageInput.value, "2"); assert.equal(bankPageTotal.textContent, "/8", "direct page entry preserves the remembered ASCII page");
    lines.value = "all"; lines.dispatchEvent(new Event("change", {bubbles: true}));
    bankPageInput.value = "10"; bankPageInput.dispatchEvent(new Event("change", {bubbles: true})); assert.equal(bankPageInput.value, "10"); assertBankSpacing();
    bankPageInput.value = "1657"; bankPageInput.dispatchEvent(new Event("change", {bubbles: true})); assert.equal(bankPageInput.value, "1657"); assertBankSpacing();
    bankPageInput.value = "9"; bankPageInput.dispatchEvent(new Event("change", {bubbles: true}));
    click("[data-bank-next]"); assert.equal(bankPageInput.value, "10"); assertBankSpacing();
    click("[data-bank-previous]"); assert.equal(bankPageInput.value, "9"); assertBankSpacing();
    lines.value = "blocks"; lines.dispatchEvent(new Event("change", {bubbles: true}));
    assertBankSpacing();
    assert.equal(bankPageInput.value, "1"); assert.equal(bankPageTotal.textContent, "/2", "switching categories restores that category's page and total");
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
    openChooser();
    assert.equal(host.querySelector("[data-grid-entry].chosen")?.dataset.key, chosen, "toolbar chooser preserves current selection instead of treating click event as a key");
    assert.match(host.querySelector("[data-entry-details]").textContent, new RegExp(`Bytes ${chosen.toUpperCase()}`));
    const navCountBeforeCancel = navigationChanges.length, navBeforeCancel = view.snapshot();
    click("[data-chooser-cancel]");
    assert.equal(chooserStates.at(-1), false); assert.equal(focuses.length, 2);
    assert.deepEqual({group: view.snapshot().group, pages: view.snapshot().pages}, {group: navBeforeCancel.group, pages: navBeforeCancel.pages});
    assert.equal(navigationChanges.length, navCountBeforeCancel, "cancel does not publish a navigation reset");

    const groupSelect = host.querySelector("[data-bank-group]");
    groupSelect.value = "all"; groupSelect.dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(bankPageInput.value, String(view.snapshot().pages.all + 1));
    assert.equal(bankPageTotal.textContent, "/1657", "All characters total is 1657 banks in the explicit full UAO profile");
    assertBankSpacing();
    bankPageInput.value = "1657"; bankPageInput.dispatchEvent(new Event("input", {bubbles: true}));
    assertBankSpacing();
    bankPageInput.value = ""; bankPageInput.dispatchEvent(new Event("input", {bubbles: true}));
    assert.equal(bankPageInput.getBoundingClientRect().width > 0, true, "empty transient input retains caret width");
    bankPageInput.value = "99999"; bankPageInput.dispatchEvent(new Event("change", {bubbles: true}));
    assertBankSpacing();
    const navBeforeFilter = view.snapshot(), allKey = catalog.all.find(entry => entry.unicode === "十").key;
    openChooser();
    const scriptSelect = host.querySelector("[data-script-filter]");
    assert.equal(scriptSelect.value, "all"); assert.equal(scriptSelect.options.length, 6);
    scriptSelect.value = "han"; scriptSelect.dispatchEvent(new Event("change", {bubbles: true}));
    assert.ok([...host.querySelectorAll("[data-grid-entry]")].every(entry => catalog.scripts.han.some(item => item.key === entry.dataset.key)));
    click("[data-chooser-cancel]");
    assert.deepEqual(view.snapshot(), navBeforeFilter, "script filter is ephemeral and cancel restores saved navigation");
    openChooser(); scriptSelect.value = "han"; scriptSelect.dispatchEvent(new Event("change", {bubbles: true}));
    const filteredIndex = catalog.scripts.han.findIndex(entry => entry.key === allKey);
    host.querySelector("[data-grid-page-input]").value = String(Math.floor(filteredIndex / 96) + 1);
    host.querySelector("[data-grid-page-input]").dispatchEvent(new Event("change", {bubbles: true}));
    const filteredEntry = host.querySelector(`[data-grid-entry][data-key="${allKey}"]`); assert.ok(filteredEntry);
    filteredEntry.click();
    assert.equal(view.snapshot().group, "all"); assert.equal(view.snapshot().pages.all, Math.floor(catalog.all.findIndex(entry => entry.key === allKey) / 12));
    assert.equal(navigationChanges.at(-1).group, "all", "filtered selection publishes complete All navigation");

    const beforeCategoryCancel = view.snapshot();
    openChooser();
    const categorySelect = host.querySelector("[data-bank-group]"); categorySelect.value = "ascii"; categorySelect.dispatchEvent(new Event("change", {bubbles: true}));
    assert.equal(view.snapshot().group, beforeCategoryCancel.group, "group selector is inert while chooser is open");
    click("[data-chooser-cancel]");
    assert.deepEqual(view.snapshot(), beforeCategoryCancel, "cancel restores the previous active category and pages");

    const staleLabel = host.querySelector("[data-slot-label]");
    click("[data-bank-group]");
    groupSelect.value = "all"; groupSelect.dispatchEvent(new Event("change", {bubbles: true}));
    staleLabel.click(); assert.equal(host.querySelector("[data-chooser]").hidden, true, "detached label callback cannot open chooser");
    openChooser();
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
        assert.equal(label?.disabled, false, "empty F-key label preserves chooser access"); assert.equal(label.textContent, `F${Number(slot.dataset.bankSlot) + 1}:`);
        assert.equal(empty.disabled, true, "empty glyph cannot place a character");
    }
    host.querySelector('[data-empty-slot]').closest('[data-bank-slot]').querySelector('[data-slot-label]').click();
    assert.equal(view.snapshot().chooserOpen, true, "an empty label opens the chooser from a partial last bank");
    click('[data-chooser-cancel]');
    assert.equal(host.querySelector('[data-bank-page-input]').value, String(lastBank), "empty-label cancel preserves bank navigation");
    host.querySelector("[data-bank-page-input]").value = "2";
    host.querySelector("[data-bank-page-input]").dispatchEvent(new Event("change", {bubbles: true}));
    const before = view.snapshot();
    openChooser();
    host.querySelector("[data-grid-page-input]").value = "1";
    host.querySelector("[data-grid-page-input]").dispatchEvent(new Event("change", {bubbles: true}));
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
    const focusable = [...host.querySelector("[data-chooser]").querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled])")];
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
    assert.ok([...host.querySelectorAll(".big5-bank-bar button, .big5-bank-controls button, .big5-bank-controls input, [data-glyph], [data-slot-label]")].every(button => button.disabled), "blocked/closed status disables all bank controls");
    view.update({blockedReasons: [], closed: true});
    assert.ok([...host.querySelectorAll(".big5-bank-bar button, .big5-bank-controls button, .big5-bank-controls input, [data-glyph], [data-slot-label]")].every(button => button.disabled), "closed status disables all bank controls");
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
    openChooser(unavailableHost);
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
    openChooser(failureHost);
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
    openChooser(colorHost); await new Promise(resolve => setTimeout(resolve, 0));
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
    const pending = [], raceCatalog = {profileHash: "prototype", all: catalog.all.slice(0, 13), drawing: catalog.drawing.slice(0, 13), groups: {...Object.fromEntries(Object.keys(catalog.groups).map(key => [key, catalog.groups[key].slice(0, 13)])), blocks: catalog.all.slice(0, 13)}};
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
    const blockHost = document.createElement("div"); document.body.appendChild(blockHost);
    const data = require("../big5/helpers").profileData();
    for (const key of Object.keys(data.pairs)) data.pairs[key] = "一";
    Object.assign(data.pairs, {a140: "▁", a141: "▏", a142: "█"});
    const smallCatalog = createCharacterCatalog({profile: require("../../app/big5/profile").createProfile(data), glyphStatus: () => ({available: true, reason: null})});
    const blockView = createCharacterBankView({root: blockHost, catalog: smallCatalog, rendering, getTypingColors: () => ({fg: 7, bg: 0}),
        renderGlyph: async () => ({canvas: document.createElement("canvas")}), onSelect() {}, onActivate() {}, onNavigation() {}, onChooserState() {}, focusArtwork() {}});
    blockView.update({selectionMode: "unit", documentEpoch: 0, blockedReasons: []});
    assert.match(blockHost.querySelector("[data-bank-page-label]").textContent, /2$/, "Sparse profiles retain two separate orientation banks");
    blockHost.querySelector("[data-bank-next]").click();
    assert.equal(blockView.snapshot().pages.blocks, 1);
    assert.deepEqual(blockView.getBankSlot(0).bytes, [161, 65], "Vertical page starts with narrow vertical block");
    assert.equal(blockView.getBankSlot(2), null, "Padding is not implicit Space input");
    openChooser(blockHost);
    assert.equal(blockHost.querySelectorAll("[data-grid-entry]").length, 4, "Grid omits padding, retaining full-block orientation slots");
    const blockCancel = blockHost.querySelector("[data-chooser-cancel]");
    const firstVisibleControl = blockHost.querySelector("[data-grid-previous]");
    assert.equal(blockHost.querySelector("[data-script-filter]").hidden, true);
    blockCancel.focus();
    blockCancel.dispatchEvent(new KeyboardEvent("keydown", {key: "Tab", bubbles: true, cancelable: true}));
    assert.equal(document.activeElement, firstVisibleControl, "Non-All chooser wraps Tab to a visible control, not its hidden filter");
    firstVisibleControl.dispatchEvent(new KeyboardEvent("keydown", {key: "Tab", shiftKey: true, bubbles: true, cancelable: true}));
    assert.equal(document.activeElement, blockCancel, "Non-All chooser wraps Shift+Tab back to Cancel");
    blockHost.querySelector('[data-grid-entry][data-key="a141"]').click();
    assert.equal(blockView.snapshot().pages.blocks, 1, "Chooser selection maps to padded vertical page, not compacted index");
    assert.deepEqual(blockView.getBankSlot(0).bytes, [161, 65]);
    openChooser(blockHost);
    blockHost.querySelector('[data-grid-entry][data-key="a142"]').click();
    assert.equal(blockView.snapshot().pages.blocks, 1, "Shared full-block choice retains current orientation when possible");
    blockView.dispose(); blockHost.remove();
    return "PASS: character bank view navigation, exact-byte prototype activation, chooser/cancel, scoped feedback and disposal";
}
module.exports = {run};
