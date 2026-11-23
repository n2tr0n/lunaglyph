const {CHARACTER_BANK_GROUPS, ALL_SCRIPT_FILTERS, scriptOf, bankPage, gridPage, locateEntry, stepPage} = require("./character-banks");
const {capturePersonalProfile, resolvePersonalEntry} = require("./personal-banks");

function createCharacterBankView({root, catalog, renderGlyph, rendering, getTypingColors, onActivate, onSelect, onNavigation, onChooserState, focusArtwork,
    personalState, onPersonalOperation, onPersonalNavigation, personalFeedbackHandled = () => false, beforeOpen, compact = false}) {
    if (!root || !catalog || !Array.isArray(catalog.drawing) || !Array.isArray(catalog.all)) throw new TypeError("Invalid character bank view inputs");
    const groupIds = CHARACTER_BANK_GROUPS.map(item => item.id), drawingIds = groupIds.slice(0, 6);
    if (!catalog.groups || drawingIds.some(id => !Array.isArray(catalog.groups[id]))) throw new TypeError("Invalid character bank groups");
    let group = catalog.groups.blocks.some(Boolean) ? "blocks" : (drawingIds.find(id => catalog.groups[id].some(Boolean)) || "all");
    let pages = Object.fromEntries(groupIds.map(id => [id, 0])), gridPages = Object.fromEntries(groupIds.map(id => [id, 0]));
    let chooserOpen = false, chooserOrigin = null, selectedKey = null, scriptFilter = "all", disposed = false, generation = 0;
    let hiraganaActive = false, hiraganaPage = 0;
    let personal = personalState ? capturePersonalProfile(personalState) : null, personalSource = null, favouritePage = 0, assignment = null;
    const renderFailures = new Map();
    const pendingFavourites = new Set();
    let previewGeneration = 0, previewKey = null, personalRevision = 0;
    let status = {}, renderedColors;
    const el = (tag, text, parent) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; (parent || root).appendChild(node); return node; };
    root.replaceChildren(); root.classList.add("big5-bank-view");
    const bankControls = document.createElement("div"); bankControls.className = "big5-bank-controls";
    const previous = el("button", "‹", bankControls); previous.type = "button"; previous.dataset.bankPrevious = ""; previous.dataset.focusKey = "bank-previous"; previous.setAttribute("aria-label", "Previous bank");
    const bankInput = el("input", undefined, bankControls); bankInput.type = "number"; bankInput.min = "1"; bankInput.step = "1"; bankInput.dataset.bankPageInput = ""; bankInput.dataset.focusKey = "bank-page"; bankInput.setAttribute("aria-label", "Bank number");
    const updateBankInputWidth = () => { bankInput.style.width = `${Math.max(1, bankInput.value.length)}ch`; };
    const bankPageTotal = el("span", undefined, bankControls); bankPageTotal.dataset.bankPageTotal = ""; bankPageTotal.setAttribute("aria-hidden", "true");
    const next = el("button", "›", bankControls); next.type = "button"; next.dataset.bankNext = ""; next.dataset.focusKey = "bank-next"; next.setAttribute("aria-label", "Next bank");
    const bankLabel = el("span", undefined, bankControls); bankLabel.dataset.bankPageLabel = "";
    const strip = el("div"); strip.className = "big5-bank-strip";
    const slots = el("div", undefined, strip); slots.className = "big5-bank-slots"; slots.setAttribute("role", "list");
    strip.appendChild(bankControls);
    const feedback = el("div"); feedback.dataset.viewFeedback = ""; feedback.setAttribute("role", "status"); feedback.setAttribute("aria-live", "polite");
    const chooser = el("section"); chooser.dataset.chooser = ""; chooser.hidden = true; chooser.setAttribute("aria-label", "Character chooser"); chooser.setAttribute("role", "dialog"); chooser.tabIndex = -1;
    const chooserHeader = el("div", undefined, chooser); chooserHeader.className = "big5-character-chooser-header";
    el("span", "Choose character", chooserHeader);
    let manageControl = null;
    const gridBar = el("div", undefined, chooser); gridBar.className = "big5-character-grid-controls";
    const bankField = el("label", "Collection ", gridBar);
    const groupSelect = el("select", undefined, bankField); groupSelect.dataset.bankGroup = ""; groupSelect.dataset.focusKey = "bank-group"; groupSelect.setAttribute("aria-label", "Collection");
    const typeField = el("label", "Type ", gridBar);
    const typeSelect = el("select", undefined, typeField); typeSelect.dataset.scriptFilter = ""; typeSelect.dataset.focusKey = "script-filter"; typeSelect.setAttribute("aria-label", "Type");
    const content = el("div", undefined, chooser); content.className = "big5-character-content";
    const browse = el("div", undefined, content); browse.className = "big5-character-browse";
    const gridNode = el("div", undefined, browse); gridNode.className = "big5-character-grid"; gridNode.setAttribute("role", "grid");
    const hint = el("p", "Left-click: Set active row · Right-click: Add/remove favorite", browse); hint.className = "big5-character-hint"; hint.dataset.gridHint = "";
    const previewPane = el("aside", undefined, content); previewPane.className = "big5-character-preview";
    const entryPreview = el("div", undefined, previewPane); entryPreview.dataset.entryPreview = "";
    const detail = el("div", undefined, previewPane); detail.dataset.entryDetails = ""; detail.setAttribute("aria-live", "polite");
    const paging = el("div", undefined, browse); paging.className = "big5-character-paging";
    const gridPrevious = el("button", "‹", paging); gridPrevious.type = "button"; gridPrevious.dataset.gridPrevious = ""; gridPrevious.dataset.focusKey = "grid-previous"; gridPrevious.setAttribute("aria-label", "Previous grid page");
    const gridInput = el("input", undefined, paging); gridInput.type = "number"; gridInput.min = "1"; gridInput.step = "1"; gridInput.dataset.gridPageInput = ""; gridInput.dataset.focusKey = "grid-page"; gridInput.setAttribute("aria-label", "Grid page number");
    const gridLabel = el("span", undefined, paging); gridLabel.dataset.gridPageLabel = ""; gridLabel.setAttribute("aria-hidden", "true");
    gridLabel.className = "big5-character-page-total";
    gridLabel.setAttribute("aria-label", "Total chooser pages");
    const gridNext = el("button", "›", paging); gridNext.type = "button"; gridNext.dataset.gridNext = ""; gridNext.dataset.focusKey = "grid-next"; gridNext.setAttribute("aria-label", "Next grid page");
    const counts = el("span", undefined, paging); counts.dataset.gridCounts = "";
    const footer = el("div", undefined, chooser); footer.className = "big5-character-footer";
    const cancel = el("button", "Cancel", footer); cancel.type = "button"; cancel.dataset.chooserCancel = ""; cancel.dataset.focusKey = "chooser-cancel";
    const personalEntry = key => {
        if (key === null) return null;
        const item = resolvePersonalEntry(key, catalog);
        return item.entry || {key, bytes: item.bytes, width: item.bytes.length, unicode: `Bytes ${key.toUpperCase()}`, available: false, reason: item.reason};
    };
    function setCompact(value) {
        root.dataset.compact = String(!!value);
    }
    const entries = () => hiraganaActive && !personalSource ? catalog.scripts.hiragana : personalSource === "personal:favourites" ? personal.favourites.map(personalEntry) : personalSource ?
        (personal.banks.find(bank => `personal:bank:${bank.id}` === personalSource)?.slots || Array(12).fill(null)).map(personalEntry) :
        group === "all" ? catalog.all : group === "blocks" && catalog.blockBanks ? catalog.groups.blocks.filter(Boolean) : catalog.groups[group].filter(Boolean);
    const gridEntries = () => {
        const source = personalSource ? entries().filter(Boolean) : catalog.all;
        if (scriptFilter === "all") return personalSource || !catalog.privateSlots?.length ? source : source.filter(entry => !entry.privateSlot);
        if (scriptFilter === "uming-hk" || scriptFilter === "private-slots") {
            const entries = (scriptFilter === "uming-hk" ? catalog.umingHK : catalog.privateSlots) || [];
            if (!personalSource) return entries;
            const keys = new Set(entries.map(entry => entry.key));
            return source.filter(entry => keys.has(entry.key));
        }
        if (drawingIds.includes(scriptFilter)) {
            const keys = new Set(catalog.groups[scriptFilter].filter(Boolean).map(entry => entry.key));
            return personalSource ? source.filter(entry => keys.has(entry.key)) : catalog.groups[scriptFilter].filter(Boolean);
        }
        return source.filter(entry => !entry.privateSlot && scriptOf(entry) === scriptFilter);
    };
    const isBlocked = () => disposed || !!status.closed || !!status.blockedReasons?.length;
    const placementBlocked = () => isBlocked() || status.selectionMode === "rectangle" || status.selectionMode === "preview";
    const totalBanks = () => personalSource ? Math.ceil(entries().length / 12) : group === "blocks" && catalog.blockBanks ? catalog.blockBanks.length : Math.ceil(entries().length / 12);
    const activePage = () => hiraganaActive && !personalSource ? hiraganaPage : personalSource ? (personalSource === "personal:favourites" ? favouritePage : 0) : pages[group];
    function setActivePage(value) { if (hiraganaActive && !personalSource) hiraganaPage = value; else if (personalSource === "personal:favourites") favouritePage = value; else if (!personalSource) pages[group] = value; }
    const personalNavigation = () => ({kind: !personalSource ? "fixed" : personalSource === "personal:favourites" ? "favourites" : "custom",
        bankId: personalSource?.startsWith("personal:bank:") ? personalSource.slice(14) : null, page: personalSource === "personal:favourites" ? favouritePage : 0});
    function repairPersonalSource() {
        if (!personal) return;
        if (personalSource?.startsWith("personal:bank:") && !personal.banks.some(bank => personalSource === `personal:bank:${bank.id}`)) personalSource = "personal:favourites";
        favouritePage = Math.min(favouritePage, Math.max(0, Math.ceil(personal.favourites.length / 12) - 1));
    }
    const totalGrids = () => Math.ceil(entries().length / 96);
    const navigation = () => ({group, pages: {...pages}});
    function publishNavigation() { if (!personalSource) onNavigation?.(navigation()); if (personal) onPersonalNavigation?.(personalNavigation()); }
    function setGroup(value) {
        if (isBlocked() || !chooserOpen) return;
        if (value === "all") { group = "all"; personalSource = null; hiraganaActive = false; }
        else if (personal && (value === "personal:favourites" || personal.banks.some(bank => value === `personal:bank:${bank.id}`))) personalSource = value;
        else return;
        scriptFilter = "all";
        gridPages[group] = 0;
        render();
    }
    function open(key) {
        if (chooserOpen || disposed || isBlocked()) return;
        chooserOrigin = {navigation: navigation(), selectedKey, gridPages: {...gridPages}, personalSource, favouritePage, hiraganaActive, hiraganaPage}; scriptFilter = "all";
        if (!personalSource) scriptFilter = hiraganaActive ? "hiragana" : drawingIds.includes(group) ? group : "all";
        if (key) {
            selectedKey = key;
            if (catalog.privateSlots?.some(entry => entry.key === key)) scriptFilter = "private-slots";
            const location = locateEntry(gridEntries(), key);
            if (location) gridPages[group] = location.gridPage;
        }
        chooserOpen = true; document.addEventListener("focusin", onFocusIn, true); document.addEventListener("keydown", onKeyDown, true);
        chooser.hidden = false; onChooserState?.(true); render();
        const selected = gridNode.querySelector("[data-grid-entry].chosen:not([disabled])");
        (selected || gridNode.querySelector("[data-grid-entry]:not([disabled])") || chooser).focus();
    }
    function requestOpen(key) {
        const allowed = beforeOpen?.();
        if (allowed?.then) allowed.then(ok => { if (ok) open(key); });
        else if (allowed !== false) open(key);
    }
    function close(restore, chosen = false) {
        if (!chooserOpen) return;
        const ownedAssignment = assignment; assignment = null;
        previewGeneration++; pendingFavourites.clear();
        if (restore && chooserOrigin) { group = chooserOrigin.navigation.group; pages = {...chooserOrigin.navigation.pages}; selectedKey = chooserOrigin.selectedKey; gridPages = {...chooserOrigin.gridPages}; personalSource = chooserOrigin.personalSource; favouritePage = chooserOrigin.favouritePage; hiraganaActive = chooserOrigin.hiraganaActive; hiraganaPage = chooserOrigin.hiraganaPage; scriptFilter = "all"; }
        repairPersonalSource();
        chooserOpen = false; document.removeEventListener("focusin", onFocusIn, true); document.removeEventListener("keydown", onKeyDown, true); chooser.hidden = true; onChooserState?.(false); render();
        if (restore && !ownedAssignment) focusArtwork?.();
        chooserOrigin = null;
        if (ownedAssignment && !chosen) ownedAssignment.onCancel?.();
    }
    function choose(entry) {
        if (!chooserOpen || !entry || !entry.available || isBlocked() || renderFailures.has(entry.key)) return;
        if (assignment) { const callback = assignment.onChoose; close(true, true); callback?.(entry.key); return; }
        if (!personalSource && group === "all" && scriptFilter === "hiragana") {
            hiraganaActive = true;
            hiraganaPage = Math.floor(catalog.scripts.hiragana.findIndex(item => item.key === entry.key) / 12);
        } else if (hiraganaActive) hiraganaActive = false;
        const source = entries();
        let loc = locateEntry(source, entry.key);
        if (loc && !personalSource && group === "blocks" && catalog.blockBanks) {
            const current = catalog.blockBanks[pages.blocks];
            const page = current.some(item => item?.key === entry.key) ? pages.blocks : catalog.blockBanks.findIndex(items => items.some(item => item?.key === entry.key));
            if (page < 0) return;
            loc = {...loc, bankPage: page};
        }
        if (!loc) return;
        setActivePage(loc.bankPage); selectedKey = entry.key; if (group === "all") scriptFilter = "all";
        gridPages[group] = locateEntry(gridEntries(),entry.key)?.gridPage ?? 0;
        render();
        onSelect?.({bytes: [...entry.bytes], profileHash: catalog.profileHash});
        publishNavigation(); close(false); focusArtwork?.();
    }
    function paint(node, entry, token) {
        if (entry.privateSlot) {
            const bytes = entry.bytes.map(b=>b.toString(16).toUpperCase().padStart(2,"0")).join(" ");
            node.title = `Private-use slot · Big5 ${bytes}. Normally appears blank. A compatible font may display a glyph.`;
            node.setAttribute("aria-label",node.title);
            const icon = el("span",undefined,node);
            icon.className = "big5-private-slot-icon";
            icon.setAttribute("aria-hidden","true");
            el("span","?",icon);
            return;
        }
        if (!entry.available) { node.title = entry.reason === "UNMAPPED_CHARACTER" ? "Unavailable: character is unmapped in this profile" : "Unavailable: pinned font has no glyph"; node.setAttribute("aria-label", `${entry.unicode} ${node.title.toLowerCase()}`); return; }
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
        const page = !personalSource && group === "blocks" && catalog.blockBanks ? {entries: catalog.blockBanks[pages[group]]} : bankPage(entries(), activePage());
        for (let i = 0; i < 12; i++) {
            const entry = page.entries[i], item = el("div", undefined, slots); item.dataset.bankSlot = String(i); item.setAttribute("role", "listitem");
            if (!entry) {
                const label = el("button", `F${i + 1}:`, item); label.type = "button"; label.dataset.slotLabel = ""; label.dataset.focusKey = `slot-label-${i}`; label.setAttribute("aria-label", `Choose character — F${i + 1} empty`);
                label.onclick = () => { if (label.isConnected) requestOpen(); };
                const empty = el("button", "—", item); empty.disabled = true; empty.setAttribute("aria-label", `F${i + 1} empty`); empty.dataset.emptySlot = ""; continue;
            }
            const label = el("button", `F${i + 1}:`, item); label.type = "button"; label.dataset.slotLabel = ""; label.dataset.focusKey = `slot-label-${i}`; label.setAttribute("aria-label", `Choose character for F${i + 1}`); label.onclick = () => { if (label.isConnected) requestOpen(entry.key); };
            const glyph = el("button", undefined, item); glyph.type = "button"; glyph.dataset.glyph = ""; glyph.classList.add("big5-bank-glyph-surround"); glyph.dataset.key = entry.key; glyph.dataset.focusKey = `glyph-${entry.key}`;
            glyph.setAttribute("aria-label", `F${i + 1} ${entry.unicode === " " ? "Space" : entry.unicode}${entry.available ? "" : " unavailable"}`);
            glyph.title = `${entry.unicode === " " ? "Space" : entry.unicode} · ${entry.key.toUpperCase()}`;
            if (entry.key === selectedKey) glyph.classList.add("chosen");
            glyph.onclick = () => {
                if (!glyph.isConnected || !entry.available || placementBlocked() || chooserOpen || renderFailures.has(entry.key)) return;
                selectedKey = entry.key;
                slots.querySelectorAll("[data-glyph]").forEach(button => button.classList.toggle("chosen", button.dataset.key === selectedKey));
                const choice = {bytes: [...entry.bytes], profileHash: catalog.profileHash};
                onSelect?.(choice);
                onActivate?.(choice);
            };
            paint(glyph, entry, token);
        }
        bankInput.value = String(activePage() + 1); bankInput.max = String(Math.max(1, totalBanks())); updateBankInputWidth();
        bankLabel.textContent = `Bank ${activePage() + 1} / ${totalBanks()}`;
        bankPageTotal.textContent = `/${totalBanks()}`;
        bankInput.title = bankLabel.textContent;
        groupSelect.replaceChildren();
        for (const item of [{id: "all", label: "All characters"}, ...(personal ? [{id: "personal:favourites", label: "Favorites"}, ...personal.banks.map(bank => ({id: `personal:bank:${bank.id}`, label: bank.name}))] : [])]) {
            const option = el("option", item.label, groupSelect); option.value = item.id;
        }
        groupSelect.value = personalSource || "all";
        typeSelect.replaceChildren();
        for (const item of [{id: "all", label: "All types"}, ...CHARACTER_BANK_GROUPS.filter(item => item.id !== "all"), ...Object.entries(ALL_SCRIPT_FILTERS).filter(([id]) => id !== "all").map(([id, label]) => ({id, label})),
            ...(catalog.umingHK?.length ? [{id: "uming-hk", label: "UMing HK glyphs"}] : []),
            ...(catalog.privateSlots?.length ? [{id: "private-slots", label: "Private-use slots"}] : [])]) {
            const option = el("option", item.label, typeSelect); option.value = item.id;
        }
        typeSelect.value = scriptFilter;
        groupSelect.title = groupSelect.selectedOptions[0]?.textContent || "";
        if (!entries().length) feedback.textContent = personalSource ? "No favourites yet. Add characters in the chooser or manage personal banks." : group === "all" ? "No characters are available in this profile." : `No ${CHARACTER_BANK_GROUPS.find(item => item.id === group).label} characters are available. Browse All characters.`;
    }
    function renderGrid(token) {
        gridNode.replaceChildren();
        const source = gridEntries();
        gridPages[group] = Math.min(gridPages[group], Math.max(0, Math.ceil(source.length / 96) - 1));
        const page = gridPage(source, gridPages[group]);
        for (const entry of page.entries) {
            const button = el("button", undefined, gridNode); button.type = "button"; button.dataset.gridEntry = ""; button.dataset.key = entry.key; button.dataset.focusKey = `grid-entry-${entry.key}`; button.dataset.favourite = String(!!personal?.favourites.includes(entry.key));
            button.setAttribute("role", "gridcell"); button.disabled = !entry.available; button.dataset.glyphAvailable = String(entry.available); button.classList.toggle("chosen", entry.key === selectedKey);
            button.setAttribute("aria-label", `${entry.unicode === " " ? "Space" : entry.unicode} · ${entry.key.toUpperCase()}${entry.available ? "" : " · unavailable: pinned font has no glyph"}`);
            button.onfocus = button.onmouseenter = () => updateDetails(entry);
            button.onclick = () => { if (!button.isConnected || !chooserOpen || isBlocked()) return; selectedKey = entry.key; updateDetails(entry); if (entry.available && !renderFailures.has(entry.key)) choose(entry); };
            paint(button, entry, token);
            button.oncontextmenu = event => toggleFavourite(event, button, entry);
            button.onkeydown = event => { if (event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey)) toggleFavourite(event, button, entry); };
        }
        const grids = Math.ceil(source.length / 96);
        gridInput.value = String(gridPages[group] + 1); gridInput.max = String(Math.max(1, grids)); gridLabel.textContent = `/${grids}`;
        gridInput.setAttribute("aria-label", `Chooser page number, ${gridPages[group] + 1} of ${grids}`);
        counts.textContent = `${source.length} ${source.length === 1 ? "character" : "characters"}, ${grids} ${grids === 1 ? "page" : "pages"}`;
        const selected = source.find(entry => entry.key === previewKey) || source.find(entry => entry.key === selectedKey);
        updateDetails(selected);
    }
    function updateDetails(entry) {
        const token = ++previewGeneration, owner = chooserOrigin;
        previewKey = entry?.key || null;
        entryPreview.replaceChildren(); entryPreview.dataset.favourite = String(!!personal?.favourites.includes(entry?.key));
        detail.textContent = entry ? `Bytes ${entry.key.toUpperCase()}` : "";
        if (!entry?.available || renderFailures.has(entry.key)) return;
        const colors = getTypingColors?.() || {fg: 7, bg: 0};
        Promise.resolve().then(() => renderGlyph({bytes: entry.bytes, rendering, attrs: Array.from({length: entry.width}, () => ({fg: colors.fg, bg: colors.bg}))})).then(result => {
            if (disposed || !chooserOpen || owner !== chooserOrigin || token !== previewGeneration) return;
            const canvas = result.canvas || result; canvas.setAttribute("aria-hidden", "true"); entryPreview.replaceChildren(canvas);
        }).catch(error => {
            if (disposed || !chooserOpen || owner !== chooserOrigin || token !== previewGeneration) return;
            status = {...status, feedback: `Preview unavailable: ${error?.message || "render failed"}`}; refreshFeedback();
        });
    }
    async function toggleFavourite(event, button, entry) {
        event.preventDefault(); event.stopPropagation();
        if (!personal || !entry.available || !button.isConnected || !chooserOpen || isBlocked() || pendingFavourites.has(entry.key)) return;
        const removing = personal.favourites.includes(entry.key);
        if (!removing && renderFailures.has(entry.key)) return;
        const epoch = status.documentEpoch, owner = chooserOrigin, revision = personalRevision;
        pendingFavourites.add(entry.key);
        const current = () => !disposed && chooserOpen && owner === chooserOrigin && epoch === status.documentEpoch;
        try {
            const result = await onPersonalOperation?.({type: removing ? "favouriteRemove" : "favouriteAdd", key: entry.key});
            if (!current()) return;
            if (result?.ok && result.state && revision === personalRevision) { personal = capturePersonalProfile(result.state); personalRevision++; }
            else if (!result?.ok && !personalFeedbackHandled()) status = {...status, feedback: result?.error?.message || "Favourite change was not saved"};
            render();
        } catch (error) { if (current()) { status = {...status, feedback: error.message}; render(); } }
        finally { if (current()) pendingFavourites.delete(entry.key); }
    }
    function refreshFeedback() {
        const messages = [];
        if (status.feedback) messages.push(...(Array.isArray(status.feedback) ? status.feedback : [status.feedback]));
        for (const [key, message] of renderFailures) messages.push(`Preview unavailable for ${key.toUpperCase()}: ${message}`);
        feedback.textContent = messages.join(" · ");
    }
    function applyControlState() {
        const blocked = isBlocked();
        bankControls.querySelectorAll("button, input").forEach(control => { control.disabled = blocked || chooserOpen; });
        slots.querySelectorAll("[data-glyph]").forEach(control => {
            control.disabled = blocked || chooserOpen || status.selectionMode === "rectangle" || status.selectionMode === "preview" ||
                !entries().some(entry => entry?.key === control.dataset.key && entry.available) || renderFailures.has(control.dataset.key);
        });
        slots.querySelectorAll("[data-slot-label]").forEach(control => { control.disabled = blocked || chooserOpen; });
        chooser.querySelectorAll("button, input, select").forEach(control => { control.disabled = blocked || (control.dataset.gridEntry !== undefined && (control.dataset.glyphAvailable !== "true" || renderFailures.has(control.dataset.key))); });
        if (manageControl) manageControl.hidden = !!assignment;
    }
    function render() {
        repairPersonalSource();
        renderedColors = JSON.stringify(getTypingColors?.() || {fg: 7, bg: 0});
        const focusKey = chooserOpen && chooser.contains(document.activeElement) ? document.activeElement.dataset.focusKey : null;
        const token = ++generation; refreshFeedback();
        hint.textContent = assignment ? "Left-click: Assign to slot · Right-click: Add/remove favorite" : "Left-click: Set active row · Right-click: Add/remove favorite";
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
        if (!Number.isSafeInteger(number) || number < 1 || number > Math.max(1, count())) { input.value = String((input === bankInput ? activePage() : gridPages[group]) + 1); if (input === bankInput) updateBankInputWidth(); return; }
        assign(number - 1); render(); if (input === bankInput) publishNavigation();
    }
    groupSelect.onchange = () => setGroup(groupSelect.value);
    typeSelect.onchange = () => {
        if (isBlocked() || !chooserOpen || !(groupIds.includes(typeSelect.value) || Object.hasOwn(ALL_SCRIPT_FILTERS, typeSelect.value) ||
            (typeSelect.value === "uming-hk" && catalog.umingHK?.length) ||
            (typeSelect.value === "private-slots" && catalog.privateSlots?.length))) return;
        scriptFilter = typeSelect.value;
        if (!personalSource) group = drawingIds.includes(scriptFilter) ? scriptFilter : "all";
        gridPages[group] = 0; render();
    };
    previous.onclick = () => { if (isBlocked() || chooserOpen) return; setActivePage(stepPage(activePage(), -1, totalBanks())); render(); publishNavigation(); };
    next.onclick = () => { if (isBlocked() || chooserOpen) return; setActivePage(stepPage(activePage(), 1, totalBanks())); render(); publishNavigation(); };
    bankInput.onchange = () => changePage(bankInput, totalBanks, setActivePage);
    bankInput.oninput = updateBankInputWidth;
    cancel.onclick = () => close(true);
    const gridPageCount = () => Math.ceil(gridEntries().length / 96);
    gridPrevious.onclick = () => { if (isBlocked() || !chooserOpen) return; gridPages[group] = stepPage(gridPages[group], -1, gridPageCount()); render(); };
    gridNext.onclick = () => { if (isBlocked() || !chooserOpen) return; gridPages[group] = stepPage(gridPages[group], 1, gridPageCount()); render(); };
    gridInput.onchange = () => changePage(gridInput, gridPageCount, value => { gridPages[group] = value; });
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
    setCompact(compact);
    render();
    return {
        setCompact,
        requestChooser: requestOpen,
        setManageControl(control) {
            manageControl = control;
            gridBar.appendChild(control);
            applyControlState();
        },
        closeForManagement() {
            if (disposed || isBlocked() || !chooserOpen || assignment) return false;
            close(true);
            return true;
        },
        update(next = {}) {
            if (disposed) return;
            if (status.documentEpoch !== undefined && next.documentEpoch !== undefined && status.documentEpoch !== next.documentEpoch && chooserOpen) close(true);
            status = {...status, ...next};
            // Persistence feedback must not retire the glyph a user is clicking.
            if (Object.keys(next).length && Object.keys(next).every(key => key === "feedback") && renderedColors === JSON.stringify(getTypingColors?.() || {fg: 7, bg: 0})) refreshFeedback(); else render();
        },
        restoreNavigation(record) {
            if (disposed || !record || !groupIds.includes(record.group) || !record.pages ||
                Object.keys(record.pages).length !== groupIds.length || groupIds.some(key => !Object.hasOwn(record.pages, key) || !Number.isSafeInteger(record.pages[key]) || record.pages[key] < 0 || record.pages[key] >= Math.max(1, Math.ceil((key === "all" ? catalog.all : catalog.groups[key]).length / 12)))) return false;
            group = record.group; pages = Object.fromEntries(groupIds.map(key => [key, record.pages[key]])); render(); return true;
        },
        snapshot: () => ({...navigation(), chooserOpen}),
         getActiveSource: () => hiraganaActive && !personalSource ? "hiragana" : personalSource || group,
        updatePersonal(state) {
            if (disposed) return;
            personal = capturePersonalProfile(state);
            personalRevision++;
            repairPersonalSource();
            render();
        },
        restorePersonalNavigation(nav) {
            if (disposed || !personal || chooserOpen || !nav || !Number.isSafeInteger(nav.page) || nav.page < 0) return false;
            if (nav.kind === "fixed" && nav.bankId === null && nav.page === 0) personalSource = null;
            else if (nav.kind === "favourites" && nav.bankId === null && nav.page < Math.max(1, Math.ceil(personal.favourites.length / 12))) { personalSource = "personal:favourites"; favouritePage = nav.page; }
            else if (nav.kind === "custom" && nav.page === 0 && personal.banks.some(bank => bank.id === nav.bankId)) personalSource = `personal:bank:${nav.bankId}`;
            else return false;
            render(); return true;
        },
        openAssignmentChooser({initialKey, onChoose, onCancel}) {
            if (disposed || chooserOpen || isBlocked() || typeof onChoose !== "function") return false;
            open(initialKey);
            if (!chooserOpen) return false;
            assignment = {onChoose, onCancel};
            group = "all"; personalSource = null; hiraganaActive = false;
            scriptFilter = catalog.privateSlots?.some(entry => entry.key === initialKey) ? "private-slots" : "all";
            const location = initialKey && locateEntry(gridEntries(), initialKey);
            gridPages.all = location ? location.gridPage : 0;
            render();
            (gridNode.querySelector("[data-grid-entry].chosen:not([disabled])") || gridNode.querySelector("[data-grid-entry]:not([disabled])") || chooser).focus();
            return true;
        },
        getBankSlot(index) {
            if (!Number.isSafeInteger(index) || index < 0 || index >= 12 || disposed || isBlocked() || placementBlocked() || chooserOpen) return null;
            const entry = !personalSource && group === "blocks" && catalog.blockBanks ? catalog.blockBanks[pages[group]][index] : entries()[activePage() * 12 + index];
            if (!entry || !entry.available || renderFailures.has(entry.key)) return null;
            return {bytes: [...entry.bytes], profileHash: catalog.profileHash};
        },
        dispose() { if (disposed) return; const wasOpen = chooserOpen; disposed = true; chooserOpen = false; generation++; document.removeEventListener("focusin", onFocusIn, true); document.removeEventListener("keydown", onKeyDown, true); root.replaceChildren(); if (wasOpen) onChooserState?.(false); }
    };
}

module.exports = {createCharacterBankView};
