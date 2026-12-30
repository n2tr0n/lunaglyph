const {builtInBank, bankPage, gridPage, locateEntry, stepPage} = require("./character-banks");
const {BANK_GROUP_IDS: groupIds} = require("./bank-preferences");
const {CHOOSER_GROUPS} = require("./chooser-categories");
const {capturePersonalProfile, resolvePersonalEntry, MAX_NAMED_BANKS} = require("./personal-banks");

const FAVOURITES = "personal:favourites";
const namedSource = id => `personal:bank:${id}`;

function createCharacterBankView({root, catalog, renderGlyph, rendering, getTypingColors, onActivate, onSelect, onNavigation, onChooserState, focusArtwork,
    personalState, onPersonalOperation, onPersonalNavigation, personalFeedbackHandled = () => false, beforeOpen, compact = false}) {
    if (!root || !Array.isArray(catalog?.all) || !catalog.chooserGroups) throw new TypeError("Invalid character bank view inputs");
    const banks = Object.fromEntries(groupIds.map(id => [id, builtInBank(catalog, id) || []]));
    const fixedEntries = id => banks[id];
    let group = groupIds.find(id => fixedEntries(id).length) || "all";
    let pages = Object.fromEntries(groupIds.map(id => [id, 0])), gridPages = Object.fromEntries(groupIds.map(id => [id, 0]));
    let chooserOpen = false, chooserOrigin = null, selectedKey = null, scriptFilter = "all", disposed = false, generation = 0;
    let personal = personalState ? capturePersonalProfile(personalState) : null, personalSource = null, favouritePage = 0, assignment = null;
    let lastBankSlot = null;
    const renderFailures = new Map();
    const pendingFavourites = new Set();
    let previewGeneration = 0, previewKey = null, personalRevision = 0;
    let openRequest = 0;
    let status = {}, renderedColors;
    const el = (tag, text, parent) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; (parent || root).appendChild(node); return node; };
    root.replaceChildren(); root.classList.add("big5-bank-view");
    const bankControls = document.createElement("div"); bankControls.className = "big5-bank-controls";
    const pagerDigits = String(Math.ceil(catalog.all.length / 12)).length;
    bankControls.style.setProperty("--big5-bank-page-width", `${Math.max(3, pagerDigits)}ch`);
    const pager = el("div", undefined, bankControls); pager.className = "big5-bank-pager";
    const previous = el("button", "‹", pager); previous.type = "button"; previous.dataset.bankPrevious = ""; previous.dataset.focusKey = "bank-previous"; previous.setAttribute("aria-label", "Previous bank");
    const bankInput = el("input", undefined, pager); bankInput.type = "number"; bankInput.min = "1"; bankInput.step = "1"; bankInput.dataset.bankPageInput = ""; bankInput.dataset.focusKey = "bank-page"; bankInput.setAttribute("aria-label", "Bank number");
    const updateBankInputWidth = () => { bankInput.style.width = root.dataset.compact === "true" ? "" : `${Math.max(1, bankInput.value.length)}ch`; };
    const bankPageTotal = el("span", undefined, pager); bankPageTotal.dataset.bankPageTotal = ""; bankPageTotal.setAttribute("aria-hidden", "true");
    const next = el("button", "›", pager); next.type = "button"; next.dataset.bankNext = ""; next.dataset.focusKey = "bank-next"; next.setAttribute("aria-label", "Next bank");
    const bankLabel = el("span", undefined, pager); bankLabel.dataset.bankPageLabel = "";
    const favorites = el("button", undefined, bankControls); favorites.type = "button"; favorites.dataset.browseFavorites = "";
    favorites.setAttribute("aria-haspopup", "dialog");
    favorites.setAttribute("aria-keyshortcuts", "Control+F");
    favorites.title = "Browse Favorites (Ctrl+F)";
    const star = el("span", "☆", favorites); star.setAttribute("aria-hidden", "true");
    el("span", "Favorites", favorites);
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
    const cancel = el("button", "Close", footer); cancel.type = "button"; cancel.dataset.chooserCancel = ""; cancel.dataset.focusKey = "chooser-cancel";
    const personalEntry = key => {
        if (key === null) return null;
        const item = resolvePersonalEntry(key, catalog);
        return item.entry || {key, bytes: item.bytes, width: item.bytes.length, unicode: `Bytes ${key.toUpperCase()}`, available: false, reason: item.reason};
    };
    function setCompact(value) {
        root.dataset.compact = String(!!value);
        updateBankInputWidth();
    }
    const namedBankIndex = () => personal?.banks.findIndex(bank => namedSource(bank.id) === personalSource) ?? -1;
    const personalKeys = () => personalSource === FAVOURITES ? personal.favourites : personal.banks[namedBankIndex()]?.slots ?? [];
    const isBlocked = () => disposed || !!status.closed || !!status.blockedReasons?.length;
    const placementBlocked = () => isBlocked() || status.selectionMode === "rectangle" || status.selectionMode === "preview";
    const totalBanks = () => !personalSource ? Math.ceil(fixedEntries(group).length / 12) :
        personalSource === FAVOURITES ? Math.ceil(personal.favourites.length / 12) : personal.banks.length;
    const activePage = () => personalSource ? (personalSource === FAVOURITES ? favouritePage : 0) : pages[group];
    const bankPosition = () => personalSource && personalSource !== FAVOURITES ? namedBankIndex() : activePage();
    const activeSource = () => personalSource || group;
    const activeRowEntries = () => personalSource ? bankPage(personalKeys(), activePage()).entries.map(personalEntry) :
        bankPage(fixedEntries(group), activePage()).entries;
    function setActivePage(value) { if (personalSource === FAVOURITES) favouritePage = value; else if (!personalSource) pages[group] = value; }
    function setBankPosition(value) {
        if (personalSource && personalSource !== FAVOURITES) personalSource = namedSource(personal.banks[value].id);
        else setActivePage(value);
    }
    const personalNavigation = () => ({kind: !personalSource ? "fixed" : personalSource === FAVOURITES ? "favourites" : "custom",
        bankId: personal?.banks[namedBankIndex()]?.id ?? null, page: personalSource === FAVOURITES ? favouritePage : 0});
    function repairPersonalSource() {
        if (!personal) return;
        if (personalSource && personalSource !== FAVOURITES && namedBankIndex() < 0) {
            personalSource = FAVOURITES;
            favouritePage = 0;
        }
        favouritePage = Math.min(favouritePage, Math.max(0, Math.ceil(personal.favourites.length / 12) - 1));
    }
    const navigation = () => ({group, pages: {...pages}});
    function publishNavigation() { if (!personalSource) onNavigation?.(navigation()); if (personal) onPersonalNavigation?.(personalNavigation()); }
    function selectActiveBank(bankId) {
        if (!personal || isBlocked() || chooserOpen || (bankId !== null && !personal.banks.some(bank => bank.id === bankId))) return false;
        personalSource = bankId === null ? FAVOURITES : namedSource(bankId);
        if (bankId === null) favouritePage = 0;
        render();
        publishNavigation();
        return true;
    }
    function setGroup(value) {
        if (isBlocked() || !chooserOpen) return;
        if (value === "all") personalSource = null;
        else if (personal && value === FAVOURITES) {
            if (!personalSource) personalSource = FAVOURITES;
        }
        else return;
        scriptFilter = "all";
        gridPages[scriptFilter] = 0;
        render();
    }
    function focusChooser() {
        const selected = gridNode.querySelector("[data-grid-entry].chosen:not([disabled])");
        (selected || gridNode.querySelector("[data-grid-entry]:not([disabled])") || chooser).focus();
    }
    function open(key, source) {
        if (chooserOpen || disposed || isBlocked()) return;
        chooserOrigin = {navigation: navigation(), selectedKey, gridPages: {...gridPages}, personalSource, favouritePage};
        if (source === FAVOURITES && personal) personalSource = FAVOURITES;
        scriptFilter = personalSource ? "all" : group;
        if (key) {
            selectedKey = key;
            if (personalSource === FAVOURITES) {
                const index = personal.favourites.indexOf(key);
                if (index >= 0) favouritePage = Math.floor(index / 12);
            } else if (!personalSource) {
                if (catalog.privateSlots?.some(entry => entry.key === key)) scriptFilter = "private-slots";
                let location = locateEntry(fixedEntries(scriptFilter), key);
                if (!location && scriptFilter !== "all") {
                    // A direct chooser entry point can supply a glyph from another category.
                    scriptFilter = "all";
                    location = locateEntry(fixedEntries(scriptFilter), key);
                }
                if (location) gridPages[scriptFilter] = location.gridPage;
            }
        }
        chooserOpen = true; document.addEventListener("focusin", onFocusIn, true); document.addEventListener("keydown", onKeyDown, true);
        chooser.hidden = false; onChooserState?.(true); render();
        focusChooser();
    }
    function requestOpen(key, source) {
        const allowed = beforeOpen?.();
        if (allowed === false) return;
        const request = ++openRequest;
        if (allowed?.then) {
            allowed.then(ok => { if (ok && request === openRequest) open(key, source); });
        } else open(key, source);
    }
    function browseFavorites() {
        if (!personal || isBlocked() || assignment) return;
        if (!chooserOpen) return requestOpen(undefined, FAVOURITES);
        personalSource = FAVOURITES;
        render();
        focusChooser();
    }
    function close(restore, chosen = false) {
        if (!chooserOpen) return;
        const ownedAssignment = assignment; assignment = null;
        previewGeneration++; pendingFavourites.clear();
        if (restore && chooserOrigin) { group = chooserOrigin.navigation.group; pages = {...chooserOrigin.navigation.pages}; selectedKey = chooserOrigin.selectedKey; gridPages = {...chooserOrigin.gridPages}; personalSource = chooserOrigin.personalSource; favouritePage = chooserOrigin.favouritePage; scriptFilter = "all"; }
        repairPersonalSource();
        chooserOpen = false; document.removeEventListener("focusin", onFocusIn, true); document.removeEventListener("keydown", onKeyDown, true); chooser.hidden = true; onChooserState?.(false); render();
        if (restore && !ownedAssignment) focusArtwork?.();
        chooserOrigin = null;
        if (ownedAssignment && !chosen) ownedAssignment.onCancel?.();
    }
    function choose(entry) {
        if (!chooserOpen || !entry || !entry.available || isBlocked() || renderFailures.has(entry.key)) return;
        if (assignment) { const callback = assignment.onChoose; close(true, true); callback?.(entry.key); return; }
        if (personalSource) {
            const slot = bankPage(personalKeys(), activePage()).entries.indexOf(entry.key);
            if (slot < 0) return;
            lastBankSlot = slot;
        } else {
            const location = locateEntry(fixedEntries(scriptFilter), entry.key);
            if (!location) return;
            group = scriptFilter;
            lastBankSlot = location.slot;
            setActivePage(location.bankPage);
            gridPages[scriptFilter] = location.gridPage;
        }
        selectedKey = entry.key;
        render();
        onSelect?.({bytes: [...entry.bytes], profileHash: catalog.profileHash});
        publishNavigation(); close(false); focusArtwork?.();
    }
    function revealGlyph(key) {
        if (placementBlocked() || chooserOpen || renderFailures.has(key)) return false;
        const visibleSlot = activeRowEntries().findIndex(entry => entry?.key === key && entry.available);
        if (visibleSlot !== -1) {
            lastBankSlot = visibleSlot;
            selectedKey = key;
            render();
            publishNavigation();
            return true;
        }
        const categories = [...CHOOSER_GROUPS.map(({id}) => id), "private-slots", "all"];
        for (const id of categories) {
            const entries = fixedEntries(id);
            const location = locateEntry(entries, key);
            if (!location || !entries[location.bankPage * 12 + location.slot].available) continue;
            personalSource = null;
            group = id;
            setActivePage(location.bankPage);
            lastBankSlot = location.slot;
            selectedKey = key;
            render();
            publishNavigation();
            return true;
        }
        return false;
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
        const row = activeRowEntries();
        const selectedSlot = row[lastBankSlot]?.key === selectedKey ? lastBankSlot : row.findIndex(entry => entry?.key === selectedKey);
        for (let i = 0; i < 12; i++) {
            const entry = row[i], item = el("div", undefined, slots); item.dataset.bankSlot = String(i); item.setAttribute("role", "listitem");
            if (!entry) {
                const label = el("button", `F${i + 1}:`, item); label.type = "button"; label.dataset.slotLabel = ""; label.dataset.focusKey = `slot-label-${i}`; label.setAttribute("aria-label", `Choose character — F${i + 1} empty`);
                label.onclick = () => { if (label.isConnected) requestOpen(); };
                const empty = el("button", "—", item); empty.disabled = true; empty.setAttribute("aria-label", `F${i + 1} empty`); empty.dataset.emptySlot = ""; continue;
            }
            const label = el("button", `F${i + 1}:`, item); label.type = "button"; label.dataset.slotLabel = ""; label.dataset.focusKey = `slot-label-${i}`; label.setAttribute("aria-label", `Choose character for F${i + 1}`); label.onclick = () => { if (label.isConnected) requestOpen(entry.key); };
            const glyph = el("button", undefined, item); glyph.type = "button"; glyph.dataset.glyph = ""; glyph.classList.add("big5-bank-glyph-surround"); glyph.dataset.key = entry.key; glyph.dataset.focusKey = `glyph-${entry.key}`;
            glyph.setAttribute("aria-label", `F${i + 1} ${entry.unicode === " " ? "Space" : entry.unicode}${entry.available ? "" : " unavailable"}`);
            glyph.title = `${entry.unicode === " " ? "Space" : entry.unicode} · ${entry.key.toUpperCase()}`;
            if (i === selectedSlot) glyph.classList.add("chosen");
            glyph.onclick = () => {
                if (!glyph.isConnected || !entry.available || placementBlocked() || chooserOpen || renderFailures.has(entry.key)) return;
                lastBankSlot = i;
                selectedKey = entry.key;
                slots.querySelectorAll("[data-glyph]").forEach(button => button.classList.toggle("chosen", button === glyph));
                const choice = {bytes: [...entry.bytes], profileHash: catalog.profileHash};
                onSelect?.(choice);
                onActivate?.(choice);
            };
            paint(glyph, entry, token);
        }
        bankInput.value = String(bankPosition() + 1); bankInput.max = String(Math.max(1, totalBanks())); updateBankInputWidth();
        const bankName = personal?.banks[namedBankIndex()]?.name ?? (personalSource ? "Favorites" : "Bank");
        bankLabel.textContent = `${bankName} ${bankPosition() + 1} / ${totalBanks()}`;
        bankPageTotal.textContent = `/${totalBanks()}`;
        bankInput.title = bankLabel.textContent;
        groupSelect.replaceChildren();
        for (const item of [{id: "all", label: "All characters"}, ...(personal ? [{id: FAVOURITES, label: "Favorites"}] : [])]) {
            const option = el("option", item.label, groupSelect); option.value = item.id;
        }
        groupSelect.value = personalSource ? FAVOURITES : "all";
        typeSelect.replaceChildren();
        const types = personalSource ? [{id: FAVOURITES, label: "Favorites"}, ...personal.banks.map(bank => ({id: namedSource(bank.id), label: bank.name}))] :
            [{id: "all", label: "All types"}, ...CHOOSER_GROUPS, ...(catalog.privateSlots?.length ? [{id: "private-slots", label: "Private-use slots"}] : [])];
        for (const item of types) {
            const option = el("option", item.label, typeSelect); option.value = item.id;
        }
        typeSelect.value = personalSource || scriptFilter;
        groupSelect.title = groupSelect.selectedOptions[0]?.textContent || "";
        if (personalSource === FAVOURITES && !personal.favourites.length) feedback.textContent = "No favorites yet. Add characters in the chooser or manage personal banks.";
        else if (!personalSource && !fixedEntries(group).length) feedback.textContent = "No characters are available in this bank. Browse All characters.";
    }
    const gridPosition = () => personalSource ? bankPosition() : gridPages[scriptFilter];
    const gridPageCount = () => personalSource ? totalBanks() : Math.ceil(fixedEntries(scriptFilter).length / 96);
    function setGridPosition(value) {
        if (personalSource) setBankPosition(value);
        else gridPages[scriptFilter] = value;
    }
    function renderGrid(token) {
        gridNode.replaceChildren();
        const grids = gridPageCount();
        if (!personalSource) gridPages[scriptFilter] = Math.min(gridPosition(), Math.max(0, grids - 1));
        const position = gridPosition();
        const visibleEntries = personalSource ? activeRowEntries().filter(Boolean) : gridPage(fixedEntries(scriptFilter), position).entries;
        for (const entry of visibleEntries) {
            const button = el("button", undefined, gridNode); button.type = "button"; button.dataset.gridEntry = ""; button.dataset.key = entry.key; button.dataset.focusKey = `grid-entry-${entry.key}`; button.dataset.favourite = String(!!personal?.favourites.includes(entry.key));
            button.setAttribute("role", "gridcell"); button.disabled = !entry.available; button.dataset.glyphAvailable = String(entry.available); button.classList.toggle("chosen", entry.key === selectedKey);
            button.setAttribute("aria-label", `${entry.unicode === " " ? "Space" : entry.unicode} · ${entry.key.toUpperCase()}${entry.available ? "" : " · unavailable: pinned font has no glyph"}`);
            button.onfocus = button.onmouseenter = () => updateDetails(entry);
            button.onclick = () => { if (!button.isConnected || !chooserOpen || isBlocked()) return; selectedKey = entry.key; updateDetails(entry); if (entry.available && !renderFailures.has(entry.key)) choose(entry); };
            paint(button, entry, token);
            button.oncontextmenu = event => toggleFavourite(event, button, entry);
            button.onkeydown = event => { if (event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey)) toggleFavourite(event, button, entry); };
        }
        gridInput.value = String(position + 1); gridInput.max = String(Math.max(1, grids)); gridLabel.textContent = `/${grids}`;
        gridInput.setAttribute("aria-label", `${personalSource && personalSource !== FAVOURITES ? "Named bank" : "Chooser page"} number, ${position + 1} of ${grids}`);
        const count = personalSource === FAVOURITES ? personal.favourites.length : personalSource ? visibleEntries.length : fixedEntries(scriptFilter).length;
        counts.textContent = `${count} ${count === 1 ? "character" : "characters"}` +
            (personalSource && personalSource !== FAVOURITES ? ` · ${personal.banks[position].name}` : `, ${grids} ${grids === 1 ? "page" : "pages"}`);
        const selected = visibleEntries.find(entry => entry.key === previewKey) || visibleEntries.find(entry => entry.key === selectedKey);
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
        const row = activeRowEntries();
        bankControls.querySelectorAll("button, input").forEach(control => { control.disabled = blocked || chooserOpen; });
        favorites.hidden = !personal;
        slots.querySelectorAll("[data-glyph]").forEach(control => {
            control.disabled = blocked || chooserOpen || status.selectionMode === "rectangle" || status.selectionMode === "preview" ||
                !row.some(entry => entry?.key === control.dataset.key && entry.available) || renderFailures.has(control.dataset.key);
        });
        slots.querySelectorAll("[data-slot-label]").forEach(control => { control.disabled = blocked || chooserOpen; });
        chooser.querySelectorAll("button, input, select").forEach(control => { control.disabled = blocked ||
            (control.dataset.gridEntry !== undefined && (control.dataset.glyphAvailable !== "true" || renderFailures.has(control.dataset.key))); });
        if (manageControl) manageControl.hidden = !!assignment;
    }
    function render() {
        repairPersonalSource();
        renderedColors = JSON.stringify(getTypingColors?.() || {fg: 7, bg: 0});
        const focusKey = chooserOpen && chooser.contains(document.activeElement) ? document.activeElement.dataset.focusKey : null;
        const token = ++generation; refreshFeedback();
        hint.textContent = personalSource === FAVOURITES && !personal.favourites.length ?
            "No favorites yet. Choose All characters and right-click a glyph to add it." :
            assignment ? "Left-click: Assign to slot · Right-click: Add/remove favorite" : "Left-click: Set active row · Right-click: Add/remove favorite";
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
        if (!Number.isSafeInteger(number) || number < 1 || number > Math.max(1, count())) { input.value = String((input === bankInput ? bankPosition() : gridPosition()) + 1); if (input === bankInput) updateBankInputWidth(); return; }
        assign(number - 1); render(); if (input === bankInput) publishNavigation();
    }
    groupSelect.onchange = () => setGroup(groupSelect.value);
    typeSelect.onchange = () => {
        if (isBlocked() || !chooserOpen) return;
        const value = typeSelect.value;
        if (personalSource) {
            if (value !== FAVOURITES && !personal.banks.some(bank => namedSource(bank.id) === value)) return;
            personalSource = value;
        } else {
            if (!(value === "all" || Object.hasOwn(catalog.chooserGroups, value) || (value === "private-slots" && catalog.privateSlots?.length))) return;
            scriptFilter = value;
            gridPages[scriptFilter] = 0;
        }
        render();
    };
    function stepBank(delta) {
        if (isBlocked() || chooserOpen) return false;
        setBankPosition(stepPage(bankPosition(), delta, totalBanks())); render(); publishNavigation();
        return true;
    }
    function activateBankArrow(delta) {
        if (stepBank(delta)) focusArtwork?.();
    }
    previous.onclick = () => activateBankArrow(-1);
    next.onclick = () => activateBankArrow(1);
    favorites.onclick = browseFavorites;
    bankInput.onchange = () => changePage(bankInput, totalBanks, setBankPosition);
    bankInput.oninput = updateBankInputWidth;
    const isBankEnter = event => event.key === "Enter" && !event.defaultPrevented && !event.isComposing && event.keyCode !== 229;
    for (const control of [previous, bankInput, next, favorites]) {
        control.onkeydown = event => {
            if (isBankEnter(event)) event.preventDefault();
        };
        control.onkeyup = event => {
            if (!isBankEnter(event) || isBlocked() || chooserOpen) return;
            // Wait for release so a held Enter cannot insert newlines in the artwork.
            if (control === bankInput) focusArtwork?.(); // Blur commits the field through onchange.
            else control.click();
        };
    }
    cancel.onclick = () => close(true);
    function stepGrid(delta) {
        if (isBlocked() || !chooserOpen) return;
        setGridPosition(stepPage(gridPosition(), delta, gridPageCount()));
        render();
    }
    gridPrevious.onclick = () => stepGrid(-1);
    gridNext.onclick = () => stepGrid(1);
    gridInput.onchange = () => changePage(gridInput, gridPageCount, setGridPosition);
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
        revealGlyph,
        stepBank,
        requestChooser: requestOpen,
        browseFavorites,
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
                Object.keys(record.pages).length !== groupIds.length || groupIds.some(key => !Object.hasOwn(record.pages, key) || !Number.isSafeInteger(record.pages[key]) || record.pages[key] < 0 || record.pages[key] >= Math.max(1, Math.ceil(fixedEntries(key).length / 12)))) return false;
            group = record.group; pages = Object.fromEntries(groupIds.map(key => [key, record.pages[key]]));
            if (chooserOrigin) chooserOrigin.navigation = navigation();
            render(); return true;
        },
        snapshot: () => ({...navigation(), chooserOpen}),
        getActiveSource: activeSource,
        selectActiveBank,
        selectNamedBank(index) {
            if (!Number.isInteger(index) || index < 0 || index >= MAX_NAMED_BANKS) return false;
            const bank = personal?.banks[index];
            return !!bank && selectActiveBank(bank.id);
        },
        updatePersonal(state) {
            if (disposed) return;
            personal = capturePersonalProfile(state);
            personalRevision++;
            repairPersonalSource();
            render();
        },
        restorePersonalNavigation(nav) {
            if (disposed || !personal || !nav || !Number.isSafeInteger(nav.page) || nav.page < 0) return false;
            let source;
            if (nav.kind === "fixed" && nav.bankId === null && nav.page === 0) source = null;
            else if (nav.kind === "favourites" && nav.bankId === null && nav.page < Math.max(1, Math.ceil(personal.favourites.length / 12))) source = FAVOURITES;
            else if (nav.kind === "custom" && nav.page === 0 && personal.banks.some(bank => bank.id === nav.bankId)) source = namedSource(nav.bankId);
            else return false;
            if (chooserOpen && chooserOrigin) {
                chooserOrigin.personalSource = source;
                if (source === FAVOURITES) chooserOrigin.favouritePage = nav.page;
                return true;
            }
            personalSource = source;
            if (source === FAVOURITES) favouritePage = nav.page;
            render(); return true;
        },
        openAssignmentChooser({initialKey, onChoose, onCancel}) {
            if (disposed || chooserOpen || isBlocked() || typeof onChoose !== "function") return false;
            open(initialKey);
            if (!chooserOpen) return false;
            assignment = {onChoose, onCancel};
            personalSource = null;
            scriptFilter = catalog.privateSlots?.some(entry => entry.key === initialKey) ? "private-slots" : "all";
            const location = initialKey && locateEntry(fixedEntries(scriptFilter), initialKey);
            gridPages[scriptFilter] = location ? location.gridPage : 0;
            render();
            (gridNode.querySelector("[data-grid-entry].chosen:not([disabled])") || gridNode.querySelector("[data-grid-entry]:not([disabled])") || chooser).focus();
            return true;
        },
        getBankSlot(index) {
            if (!Number.isSafeInteger(index) || index < 0 || index >= 12 || disposed || isBlocked() || placementBlocked() || chooserOpen) return null;
            lastBankSlot = index;
            const entry = activeRowEntries()[index];
            if (!entry || !entry.available || renderFailures.has(entry.key)) return null;
            return {bytes: [...entry.bytes], profileHash: catalog.profileHash};
        },
        dispose() { if (disposed) return; const wasOpen = chooserOpen; disposed = true; chooserOpen = false; generation++; document.removeEventListener("focusin", onFocusIn, true); document.removeEventListener("keydown", onKeyDown, true); root.replaceChildren(); if (wasOpen) onChooserState?.(false); }
    };
}

module.exports = {createCharacterBankView};
