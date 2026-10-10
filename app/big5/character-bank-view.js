const {CHARACTER_BANK_GROUPS, ALL_SCRIPT_FILTERS, scriptOf, bankPage, gridPage, locateEntry, stepPage} = require("./character-banks");

function createCharacterBankView({root, catalog, renderGlyph, rendering, getTypingColors, onActivate, onSelect, onNavigation, onChooserState, focusArtwork}) {
    if (!root || !catalog || !Array.isArray(catalog.drawing) || !Array.isArray(catalog.all)) throw new TypeError("Invalid character bank view inputs");
    const groupIds = CHARACTER_BANK_GROUPS.map(item => item.id), drawingIds = groupIds.slice(0, 6);
    if (!catalog.groups || drawingIds.some(id => !Array.isArray(catalog.groups[id]))) throw new TypeError("Invalid character bank groups");
    let group = catalog.groups.blocks.some(Boolean) ? "blocks" : (drawingIds.find(id => catalog.groups[id].some(Boolean)) || "all");
    let pages = Object.fromEntries(groupIds.map(id => [id, 0])), gridPages = Object.fromEntries(groupIds.map(id => [id, 0]));
    let chooserOpen = false, chooserOrigin = null, selectedKey = null, scriptFilter = "all", disposed = false, generation = 0;
    const renderFailures = new Map();
    let status = {};
    const el = (tag, text, parent) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; (parent || root).appendChild(node); return node; };
    root.replaceChildren(); root.classList.add("big5-bank-view");
    const bar = el("section"); bar.className = "big5-bank-bar";
    const groupSelect = el("select", undefined, bar); groupSelect.dataset.bankGroup = ""; groupSelect.dataset.focusKey = "bank-group"; groupSelect.setAttribute("aria-label", "Character group");
    for (const item of CHARACTER_BANK_GROUPS) { const option = el("option", item.label, groupSelect); option.value = item.id; }
    const previous = el("button", "‹", bar); previous.type = "button"; previous.dataset.bankPrevious = ""; previous.dataset.focusKey = "bank-previous"; previous.setAttribute("aria-label", "Previous bank");
    const bankInput = el("input", undefined, bar); bankInput.type = "number"; bankInput.min = "1"; bankInput.step = "1"; bankInput.dataset.bankPageInput = ""; bankInput.dataset.focusKey = "bank-page"; bankInput.setAttribute("aria-label", "Bank number");
    const bankLabel = el("span", undefined, bar); bankLabel.dataset.bankPageLabel = "";
    const next = el("button", "›", bar); next.type = "button"; next.dataset.bankNext = ""; next.dataset.focusKey = "bank-next"; next.setAttribute("aria-label", "Next bank");
    const openChooser = el("button", "Choose character…", bar); openChooser.type = "button"; openChooser.dataset.chooserOpen = ""; openChooser.dataset.focusKey = "chooser-open";
    const slots = el("div"); slots.className = "big5-bank-slots"; slots.setAttribute("role", "list");
    const feedback = el("div"); feedback.dataset.viewFeedback = ""; feedback.setAttribute("role", "status"); feedback.setAttribute("aria-live", "polite");
    const chooser = el("section"); chooser.dataset.chooser = ""; chooser.hidden = true; chooser.setAttribute("aria-label", "Character chooser"); chooser.setAttribute("role", "dialog"); chooser.tabIndex = -1;
    const gridBar = el("div", undefined, chooser); gridBar.className = "big5-character-grid-controls";
    const scriptSelect = el("select", undefined, gridBar); scriptSelect.dataset.scriptFilter = ""; scriptSelect.setAttribute("aria-label", "Filter All characters by script");
    for (const [id, label] of Object.entries(ALL_SCRIPT_FILTERS)) { const option = el("option", label, scriptSelect); option.value = id; }
    const gridPrevious = el("button", "‹", gridBar); gridPrevious.type = "button"; gridPrevious.dataset.gridPrevious = ""; gridPrevious.dataset.focusKey = "grid-previous"; gridPrevious.setAttribute("aria-label", "Previous grid page");
    const gridInput = el("input", undefined, gridBar); gridInput.type = "number"; gridInput.min = "1"; gridInput.step = "1"; gridInput.dataset.gridPageInput = ""; gridInput.dataset.focusKey = "grid-page"; gridInput.setAttribute("aria-label", "Grid page number");
    const gridLabel = el("span", undefined, gridBar); gridLabel.dataset.gridPageLabel = "";
    const gridNext = el("button", "›", gridBar); gridNext.type = "button"; gridNext.dataset.gridNext = ""; gridNext.dataset.focusKey = "grid-next"; gridNext.setAttribute("aria-label", "Next grid page");
    const counts = el("span", undefined, gridBar); counts.dataset.gridCounts = "";
    const gridNode = el("div", undefined, chooser); gridNode.className = "big5-character-grid"; gridNode.setAttribute("role", "grid");
    const detail = el("div", undefined, chooser); detail.dataset.entryDetails = ""; detail.setAttribute("aria-live", "polite");
    const cancel = el("button", "Cancel", chooser); cancel.type = "button"; cancel.dataset.chooserCancel = ""; cancel.dataset.focusKey = "chooser-cancel";
    const entries = () => group === "all" ? catalog.all : group === "blocks" && catalog.blockBanks ? catalog.groups.blocks.filter(Boolean) : catalog.groups[group].filter(Boolean);
    const gridEntries = () => group === "all" && scriptFilter !== "all" ? (catalog.scripts?.[scriptFilter] || catalog.all.filter(entry => scriptOf(entry) === scriptFilter)) : entries();
    const isBlocked = () => disposed || !!status.closed || !!status.blockedReasons?.length;
    const placementBlocked = () => isBlocked() || status.selectionMode === "rectangle" || status.selectionMode === "preview";
    const totalBanks = () => group === "blocks" && catalog.blockBanks ? catalog.blockBanks.length : Math.ceil(entries().length / 12);
    const totalGrids = () => Math.ceil(entries().length / 96);
    const navigation = () => ({group, pages: {...pages}});
    function publishNavigation() { onNavigation?.(navigation()); }
    function setGroup(value) { if (isBlocked() || chooserOpen || !groupIds.includes(value)) return; group = value; render(); publishNavigation(); }
    function open(key) {
        if (chooserOpen || disposed || isBlocked()) return;
        chooserOrigin = {navigation: navigation(), selectedKey, gridPages: {...gridPages}}; scriptFilter = "all";
        if (key) {
            selectedKey = key;
            const location = locateEntry(entries(), key);
            if (location) gridPages[group] = location.gridPage;
        }
        chooserOpen = true; document.addEventListener("focusin", onFocusIn, true); document.addEventListener("keydown", onKeyDown, true);
        chooser.hidden = false; onChooserState?.(true); render();
        const selected = gridNode.querySelector("[data-grid-entry].chosen:not([disabled])");
        (selected || gridNode.querySelector("[data-grid-entry]:not([disabled])") || chooser).focus();
    }
    function close(restore) {
        if (!chooserOpen) return;
        if (restore && chooserOrigin) { group = chooserOrigin.navigation.group; pages = {...chooserOrigin.navigation.pages}; selectedKey = chooserOrigin.selectedKey; gridPages = {...chooserOrigin.gridPages}; }
        chooserOpen = false; document.removeEventListener("focusin", onFocusIn, true); document.removeEventListener("keydown", onKeyDown, true); chooser.hidden = true; onChooserState?.(false); render();
        if (restore) focusArtwork?.();
        chooserOrigin = null;
    }
    function choose(entry) {
        if (!chooserOpen || !entry || !entry.available || isBlocked() || renderFailures.has(entry.key)) return;
        const source = group === "all" ? catalog.all : entries();
        let loc = locateEntry(source, entry.key);
        if (loc && group === "blocks" && catalog.blockBanks) {
            const current = catalog.blockBanks[pages.blocks];
            const page = current.some(item => item?.key === entry.key) ? pages.blocks : catalog.blockBanks.findIndex(items => items.some(item => item?.key === entry.key));
            if (page < 0) return;
            loc = {...loc, bankPage: page};
        }
        // Selection can be in another group only when a future group selector is added;
        // this fixed prototype's grid always represents the active group.
        if (!loc) return;
        pages[group] = loc.bankPage; gridPages[group] = loc.gridPage; selectedKey = entry.key; if (group === "all") scriptFilter = "all"; render();
        onSelect?.({bytes: [...entry.bytes], profileHash: catalog.profileHash});
        publishNavigation(); close(false); focusArtwork?.();
    }
    function paint(node, entry, token) {
        if (!entry.available) { node.title = "Unavailable: pinned font has no glyph"; node.setAttribute("aria-label", `${entry.unicode} unavailable: pinned font has no glyph`); return; }
        if (renderFailures.has(entry.key)) { node.disabled = true; node.title = `Preview unavailable: ${renderFailures.get(entry.key)}`; return; }
        node.disabled = false;
        const colors = getTypingColors?.() || {fg: 7, bg: 0};
        const attrs = Array.from({length: entry.width}, () => ({fg: colors.fg, bg: colors.bg}));
        Promise.resolve().then(() => renderGlyph({bytes: entry.bytes, rendering, attrs})).then(result => {
            if (disposed || token !== generation || !node.isConnected) return;
            const canvas = result.canvas || result;
            canvas.classList.add("big5-bank-glyph-preview"); canvas.setAttribute("aria-hidden", "true");
            node.prepend(canvas);
        }).catch(error => {
            if (disposed || token !== generation || !node.isConnected) return;
            const message = error?.message || "render failed"; renderFailures.set(entry.key, message);
            root.querySelectorAll(`[data-key="${entry.key}"]`).forEach(control => { control.disabled = true; control.dataset.renderError = "true"; control.title = `Preview unavailable: ${message}`; });
            refreshFeedback(); applyControlState();
        });
    }
    function renderSlots(token) {
        slots.replaceChildren();
        const page = group === "blocks" && catalog.blockBanks ? {entries: catalog.blockBanks[pages[group]]} : bankPage(entries(), pages[group]);
        for (let i = 0; i < 12; i++) {
            const entry = page.entries[i], item = el("div", undefined, slots); item.dataset.bankSlot = String(i); item.setAttribute("role", "listitem");
            if (!entry) {
                const empty = el("button", "—", item); empty.disabled = true; empty.setAttribute("aria-label", `F${i + 1} empty`); empty.dataset.emptySlot = "";
                const label = el("button", `F${i + 1}`, item); label.type = "button"; label.disabled = true; label.dataset.slotLabel = ""; label.setAttribute("aria-label", `F${i + 1} empty`); continue;
            }
            const glyph = el("button", undefined, item); glyph.type = "button"; glyph.dataset.glyph = ""; glyph.classList.add("big5-bank-glyph-surround"); glyph.dataset.key = entry.key; glyph.dataset.focusKey = `glyph-${entry.key}`;
            glyph.setAttribute("aria-label", `F${i + 1} ${entry.unicode === " " ? "Space" : entry.unicode}${entry.available ? "" : " unavailable"}`);
            if (entry.unicode === " ") glyph.textContent = "Space";
            glyph.title = `${entry.unicode === " " ? "Space" : entry.unicode} · ${entry.key.toUpperCase()}`;
            if (entry.key === selectedKey) glyph.classList.add("chosen");
            glyph.onclick = () => { if (glyph.isConnected && entry.available && !placementBlocked() && !chooserOpen && !renderFailures.has(entry.key)) onActivate?.({bytes: [...entry.bytes], profileHash: catalog.profileHash}); };
            paint(glyph, entry, token);
            const label = el("button", `F${i + 1}`, item); label.type = "button"; label.dataset.slotLabel = ""; label.dataset.focusKey = `slot-label-${i}`; label.setAttribute("aria-label", `Choose character for F${i + 1}`); label.onclick = () => { if (label.isConnected) open(entry.key); };
        }
        bankInput.value = String(pages[group] + 1); bankInput.max = String(Math.max(1, totalBanks()));
        bankLabel.textContent = `Bank ${pages[group] + 1} / ${totalBanks()}`;
        groupSelect.value = group;
        if (!entries().length) feedback.textContent = group === "all" ? "No characters are available in this profile." : `No ${CHARACTER_BANK_GROUPS.find(item => item.id === group).label} characters are available. Browse All characters.`;
    }
    function renderGrid(token) {
        gridNode.replaceChildren();
        const source = gridEntries(), page = gridPage(source, gridPages[group]);
        scriptSelect.value = group === "all" ? scriptFilter : "all"; scriptSelect.hidden = group !== "all";
        for (const entry of page.entries) {
            const button = el("button", entry.available ? (entry.unicode === " " ? "Space" : "") : "Unavailable", gridNode); button.type = "button"; button.dataset.gridEntry = ""; button.dataset.key = entry.key; button.dataset.focusKey = `grid-entry-${entry.key}`;
            button.setAttribute("role", "gridcell"); button.disabled = !entry.available; button.classList.toggle("chosen", entry.key === selectedKey);
            button.setAttribute("aria-label", `${entry.unicode === " " ? "Space" : entry.unicode} · ${entry.key.toUpperCase()}${entry.available ? "" : " · unavailable: pinned font has no glyph"}`);
            button.title = `${entry.unicode === " " ? "Space" : entry.unicode} · ${entry.key.toUpperCase()}${entry.available ? "" : " · unavailable: pinned font has no glyph"}`;
            button.onfocus = button.onmouseenter = () => updateDetails(entry);
            button.onclick = () => { if (!button.isConnected || !chooserOpen || isBlocked()) return; selectedKey = entry.key; updateDetails(entry); if (entry.available && !renderFailures.has(entry.key)) choose(entry); };
            paint(button, entry, token);
        }
        const grids = Math.ceil(source.length / 96);
        gridInput.value = String(gridPages[group] + 1); gridInput.max = String(Math.max(1, grids)); gridLabel.textContent = `Grid page ${gridPages[group] + 1} / ${grids}`;
        counts.textContent = `${source.length} characters · ${group === "all" ? Math.ceil(source.length / 12) : totalBanks()} banks`;
        const selected = source.find(entry => entry.key === selectedKey);
        updateDetails(selected);
    }
    function updateDetails(entry) {
        if (!entry) { detail.textContent = "Select a character to see its details."; return; }
        detail.textContent = `Bytes ${entry.key.toUpperCase()} · Unicode U+${entry.unicode.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")} · width ${entry.width} cell${entry.width === 1 ? "" : "s"}`;
    }
    function refreshFeedback() {
        const messages = [];
        if (status.feedback) messages.push(...(Array.isArray(status.feedback) ? status.feedback : [status.feedback]));
        for (const [key, message] of renderFailures) messages.push(`Preview unavailable for ${key.toUpperCase()}: ${message}`);
        feedback.textContent = messages.join(" · ");
    }
    function applyControlState() {
        const blocked = isBlocked();
        bar.querySelectorAll("button, input, select").forEach(control => { control.disabled = blocked || chooserOpen; });
        slots.querySelectorAll("[data-glyph]").forEach(control => {
            control.disabled = blocked || chooserOpen || status.selectionMode === "rectangle" || status.selectionMode === "preview" ||
                !entries().some(entry => entry.key === control.dataset.key && entry.available) || renderFailures.has(control.dataset.key);
        });
        slots.querySelectorAll("[data-slot-label]").forEach(control => { control.disabled = blocked || chooserOpen || !!control.closest("[data-bank-slot]")?.querySelector("[data-empty-slot]"); });
        chooser.querySelectorAll("button, input, select").forEach(control => { control.disabled = blocked || (control.dataset.gridEntry !== undefined && (!gridEntries().find(entry => entry.key === control.dataset.key)?.available || renderFailures.has(control.dataset.key))); });
    }
    function render() {
        const focusKey = chooserOpen && chooser.contains(document.activeElement) ? document.activeElement.dataset.focusKey : null;
        const token = ++generation; refreshFeedback();
        renderSlots(token); if (chooserOpen) renderGrid(token);
        applyControlState();
        if (focusKey && chooserOpen) {
            const target = [...root.querySelectorAll("[data-focus-key]")].find(node => node.dataset.focusKey === focusKey);
            if (target && !target.disabled) target.focus(); else chooser.focus();
        }
    }
    function changePage(input, count, assign) {
        const number = Number(input.value);
        if (isBlocked() || (input === bankInput && chooserOpen) || (input === gridInput && !chooserOpen)) return;
        if (!Number.isSafeInteger(number) || number < 1 || number > Math.max(1, count())) { input.value = String((input === bankInput ? pages[group] : gridPages[group]) + 1); return; }
        assign(number - 1); render(); publishNavigation();
    }
    groupSelect.onchange = () => setGroup(groupSelect.value);
    previous.onclick = () => { if (isBlocked() || chooserOpen) return; pages[group] = stepPage(pages[group], -1, totalBanks()); render(); publishNavigation(); };
    next.onclick = () => { if (isBlocked() || chooserOpen) return; pages[group] = stepPage(pages[group], 1, totalBanks()); render(); publishNavigation(); };
    bankInput.onchange = () => changePage(bankInput, totalBanks, value => { pages[group] = value; });
    openChooser.onclick = () => open(); cancel.onclick = () => close(true);
    const gridPageCount = () => Math.ceil(gridEntries().length / 96);
    gridPrevious.onclick = () => { if (isBlocked() || !chooserOpen) return; gridPages[group] = stepPage(gridPages[group], -1, gridPageCount()); render(); };
    gridNext.onclick = () => { if (isBlocked() || !chooserOpen) return; gridPages[group] = stepPage(gridPages[group], 1, gridPageCount()); render(); };
    gridInput.onchange = () => changePage(gridInput, gridPageCount, value => { gridPages[group] = value; });
    scriptSelect.onchange = () => { if (!chooserOpen || group !== "all") return; scriptFilter = scriptSelect.value; gridPages.all = 0; render(); };
    function onKeyDown(event) {
        if (!chooserOpen) return;
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); }
        else if (event.key === "Tab") {
            const focusable = [...chooser.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled])")].filter(control => !control.closest("[hidden]"));
            if (!focusable.length) { event.preventDefault(); chooser.focus(); return; }
            const first = focusable[0], last = focusable.at(-1);
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
    }
    function onFocusIn(event) { if (chooserOpen && !chooser.contains(event.target)) {
        const selected = gridNode.querySelector("[data-grid-entry].chosen:not([disabled])"); (selected || chooser).focus();
    } }
    render();
    return {
        update(next = {}) {
            if (disposed) return;
            if (status.documentEpoch !== undefined && next.documentEpoch !== undefined && status.documentEpoch !== next.documentEpoch && chooserOpen) close(true);
            status = {...status, ...next}; render();
        },
        restoreNavigation(record) {
            if (disposed || !record || !groupIds.includes(record.group) || !record.pages ||
                Object.keys(record.pages).length !== groupIds.length || groupIds.some(key => !Object.hasOwn(record.pages, key) || !Number.isSafeInteger(record.pages[key]) || record.pages[key] < 0 || record.pages[key] >= Math.max(1, Math.ceil((key === "all" ? catalog.all : catalog.groups[key]).length / 12)))) return false;
            group = record.group; pages = Object.fromEntries(groupIds.map(key => [key, record.pages[key]])); render(); return true;
        },
        snapshot: () => ({...navigation(), chooserOpen}),
        getBankSlot(index) {
            if (!Number.isSafeInteger(index) || index < 0 || index >= 12 || disposed || isBlocked() || placementBlocked() || chooserOpen) return null;
            const entry = group === "blocks" && catalog.blockBanks ? catalog.blockBanks[pages[group]][index] : entries()[pages[group] * 12 + index];
            if (!entry || !entry.available || renderFailures.has(entry.key)) return null;
            return {bytes: [...entry.bytes], profileHash: catalog.profileHash};
        },
        dispose() { if (disposed) return; const wasOpen = chooserOpen; disposed = true; chooserOpen = false; generation++; document.removeEventListener("focusin", onFocusIn, true); document.removeEventListener("keydown", onKeyDown, true); root.replaceChildren(); if (wasOpen) onChooserState?.(false); }
    };
}

module.exports = {createCharacterBankView};
