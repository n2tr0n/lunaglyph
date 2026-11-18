const {resolvePersonalEntry} = require("./personal-banks");

function createPersonalBankManager({root, catalog, renderGlyph, rendering, getTypingColors, getState, mutate, chooseCharacter, onModalState, focusArtwork}) {
    if (!root || !Array.isArray(catalog?.all) || typeof getState !== "function" || typeof mutate !== "function") throw new TypeError("Invalid personal bank manager inputs");
    const document = root.ownerDocument, view = document.defaultView;
    let open = false, disposed = false, generation = 0, choiceGeneration = 0, bankId = null, slot = 0, confirmId = null, feedbackText = "";
    const node = (tag, text, parent = root) => {
        const element = document.createElement(tag);
        if (text !== undefined) element.textContent = text;
        parent.appendChild(element);
        return element;
    };

    root.replaceChildren();
    root.hidden = true;
    root.tabIndex = -1;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.dataset.personalManager = "";
    root.setAttribute("aria-label", "Favorites manager");
    const heading = node("h2", "Favorites manager");
    const closeButton = node("button", "Close"); closeButton.type = "button"; closeButton.dataset.personalClose = "";
    const header = node("header"); header.dataset.personalHeader = "";
    header.append(heading);
    const workspace = node("div"); workspace.dataset.personalWorkspace = "";
    const navigation = node("nav", undefined, workspace); navigation.dataset.personalNavigation = "";
    const favouritesButton = node("button", "Favorites", navigation); favouritesButton.type = "button"; favouritesButton.dataset.personalShowFavourites = "";
    const favouriteList = node("div", undefined, workspace); favouriteList.dataset.personalFavourites = "";
    const bankList = node("ul", undefined, navigation); bankList.dataset.personalBanks = "";
    const nameField = node("label", "Favorite name", navigation); nameField.dataset.personalNameField = "";
    const nameInput = node("input", undefined, nameField); nameInput.dataset.personalName = ""; nameInput.setAttribute("aria-label", "Favorite name");
    nameInput.placeholder = "Favorite name";
    const createButton = node("button", "+ New favorite"); createButton.type = "button"; createButton.dataset.personalCreate = "";
    navigation.appendChild(createButton);
    const bankEditor = node("section", undefined, workspace); bankEditor.dataset.personalEditor = "";
    const editorHeader = node("header", undefined, bankEditor); editorHeader.dataset.personalEditorHeader = "";
    const editorHeading = node("h3", "", editorHeader);
    const renameButton = node("button", "Rename"); renameButton.type = "button"; renameButton.dataset.personalRename = "";
    const upButton = node("button", "Up"); upButton.type = "button"; upButton.dataset.personalUp = "";
    const downButton = node("button", "Down"); downButton.type = "button"; downButton.dataset.personalDown = "";
    const deleteButton = node("button", "Delete"); deleteButton.type = "button"; deleteButton.dataset.personalDelete = "";
    const deletion = node("div"); deletion.dataset.personalDeleteConfirmation = ""; deletion.hidden = true;
    const deletionLabel = node("span", undefined, deletion);
    const confirmButton = node("button", "Delete", deletion); confirmButton.type = "button"; confirmButton.dataset.personalConfirmDelete = "";
    const cancelButton = node("button", "Cancel", deletion); cancelButton.type = "button"; cancelButton.dataset.personalCancelDelete = "";
    const slotList = node("div", undefined, bankEditor); slotList.dataset.personalSlots = "";
    const chooseButton = node("button", "Choose character…"); chooseButton.type = "button"; chooseButton.dataset.personalChoose = "";
    const clearButton = node("button", "Clear slot"); clearButton.type = "button"; clearButton.dataset.personalClear = "";
    const actions = node("div", undefined, bankEditor); actions.dataset.personalActions = "";
    const collectionActions = node("div", undefined, editorHeader); collectionActions.dataset.personalCollectionActions = "";
    collectionActions.append(renameButton, upButton, downButton, deleteButton, deletion);
    const slotActions = node("div", undefined, actions); slotActions.dataset.personalSlotActions = "";
    slotActions.append(chooseButton, clearButton);
    const footer = node("footer", undefined, root);
    const saveNote = node("small", "Changes save immediately.", footer);
    const feedback = node("div", undefined, footer); feedback.dataset.personalFeedback = ""; feedback.setAttribute("role", "status"); feedback.setAttribute("aria-live", "polite");
    footer.appendChild(closeButton);
    let showFavourites = false, nameBankId = null, nameBaseline = "", renameIntent = null;
    let nameEditGeneration = 0, cleanNameEditGeneration = 0;
    nameInput.oninput = () => { nameEditGeneration++; };

    const selectedBank = state => state.banks.find(item => item.id === bankId) || null;
    function showError(error) { feedbackText = error?.message || String(error || "Unable to save personal bank change"); render(); }
    async function apply(operation, token = generation) {
        if (disposed || !open || token !== generation) return;
        const rename = operation.type === "renameBank" ? {bankId: operation.bankId, name: operation.name, editGeneration: nameEditGeneration} : null;
        if (rename) renameIntent = rename;
        try {
            const result = await mutate(operation);
            if (disposed || !open) return;
            // Submit publishes optimistic/saved state before resolving. Those renders
            // retire preview tokens, not this session's still-owned rename intent.
            if (rename && renameIntent === rename) {
                renameIntent = null;
                if (result?.ok && bankId === rename.bankId && nameBankId === rename.bankId) {
                    if (nameInput.value === rename.name && nameEditGeneration === rename.editGeneration) {
                        nameBaseline = nameInput.value;
                        cleanNameEditGeneration = nameEditGeneration;
                    }
                    feedbackText = "";
                    render();
                    return;
                }
            }
            if (token !== generation) return;
            if (!result?.ok) { showError(result?.error || "Unable to save personal bank change"); return; }
            feedbackText = "";
            render();
        } catch (error) {
            if (rename && renameIntent === rename) renameIntent = null;
            if (!disposed && open && token === generation) showError(error);
        }
    }
    function preview(target, key, token, unavailable) {
        const item = resolvePersonalEntry(key, catalog);
        const failed = reason => {
            target.textContent = `${key.toUpperCase()} · ${reason}`;
            target.dataset.renderError = "true";
            unavailable?.(reason);
        };
        if (!item.available) { failed(`unavailable (${item.reason || "unavailable"})`); return; }
        const colors = getTypingColors?.() || {fg: 7, bg: 0};
        const attrs = Array.from({length: item.entry.width}, () => ({fg: colors.fg, bg: colors.bg}));
        Promise.resolve().then(() => renderGlyph({bytes: item.bytes, rendering, attrs})).then(result => {
            if (disposed || !open || token !== generation || !target.isConnected) return;
            const canvas = result?.canvas || result;
            if (!canvas?.classList) throw Error("Renderer returned no glyph canvas");
            canvas.classList.add("big5-bank-glyph-preview");
            canvas.setAttribute("aria-hidden", "true");
            target.append(canvas);
        }).catch(error => {
            if (disposed || !open || token !== generation || !target.isConnected) return;
            const reason = `preview failed (${error?.message || "render failed"})`;
            failed(reason);
            feedbackText = `Preview unavailable for ${key.toUpperCase()}: ${reason}`;
            feedback.textContent = feedbackText;
        });
    }
    function render() {
        if (disposed) return;
        const state = getState();
        const active = document.activeElement;
        const focusField = ["personalFavouriteRemove", "personalFavourite", "personalSlotSelect", "personalSelectBank"].find(field => active?.dataset?.[field] !== undefined);
        const focusKey = focusField && active.dataset[focusField];
        const favouriteIndex = [...favouriteList.children].findIndex(item => item === active || item.contains(active));
        if (!state.banks.some(item => item.id === bankId)) { bankId = state.banks[0]?.id || null; choiceGeneration++; renameIntent = null; }
        const token = ++generation;
        favouriteList.replaceChildren();
        if (!state.favourites.length) node("p", "No favourites yet.", favouriteList);
        for (const key of state.favourites) {
            const identity = node("div", undefined, favouriteList); identity.dataset.personalFavourite = key;
            identity.setAttribute("aria-label", `Favourite bytes ${key.toUpperCase()}. Right-click or press Shift+F10 to remove.`);
            identity.tabIndex = 0;
            identity.setAttribute("role", "group");
            const value = node("span", undefined, identity);
            preview(value, key, token, reason => {
                identity.dataset.unavailable = "true";
                identity.setAttribute("aria-label", `Favourite bytes ${key.toUpperCase()} · ${reason}`);
                const remove = node("button", "Remove", identity); remove.type = "button"; remove.dataset.personalFavouriteRemove = key;
                remove.setAttribute("aria-label", `Remove favourite bytes ${key.toUpperCase()} · ${reason}`);
                remove.onclick = () => apply({type: "favouriteRemove", key}, token);
            });
            identity.oncontextmenu = event => { event.preventDefault(); apply({type: "favouriteRemove", key}, token); };
        }
        bankList.replaceChildren();
        if (!state.banks.length) node("li", "No personal banks yet.", bankList);
        for (const item of state.banks) {
            const row = node("li", undefined, bankList); row.dataset.personalBank = item.id;
            const select = node("button", item.name, row); select.type = "button"; select.dataset.personalSelectBank = item.id; select.dataset.personalBank = item.id;
            select.setAttribute("aria-pressed", String(!showFavourites && item.id === bankId));
            select.onclick = () => { bankId = item.id; showFavourites = false; choiceGeneration++; renameIntent = null; confirmId = null; deletion.hidden = true; feedbackText = ""; render(); };
        }
        favouritesButton.setAttribute("aria-pressed", String(showFavourites));
        favouritesButton.onclick = () => {
            showFavourites = true; choiceGeneration++; renameIntent = null; confirmId = null; deletion.hidden = true; render();
        };
        favouriteList.hidden = !showFavourites;
        bankEditor.hidden = showFavourites;
        const bank = selectedBank(state);
        slotList.replaceChildren();
        if (!bank) node("p", "Select or create a bank to manage its slots.", slotList);
        else for (let index = 0; index < 12; index++) {
            const row = node("div", undefined, slotList); row.dataset.personalSlot = String(index);
            const select = node("button", undefined, row); select.type = "button"; select.dataset.personalSlotSelect = String(index);
            const label = node("small", `F${index + 1}`, select);
            select.setAttribute("aria-pressed", String(index === slot));
            select.onclick = () => { slot = index; choiceGeneration++; render(); };
            const key = bank.slots[index];
            const value = node("span", key ? "" : "Empty", select); value.dataset.personalSlotValue = String(index);
            select.setAttribute("aria-label", `F${index + 1} ${key ? key.toUpperCase() : "Empty"}`);
            if (key) preview(value, key, token, reason => select.setAttribute("aria-label", `F${index + 1} ${key.toUpperCase()} · ${reason}`));
        }
        const index = state.banks.findIndex(item => item.id === bankId);
        [renameButton, upButton, downButton, deleteButton, chooseButton, clearButton].forEach(control => { control.disabled = !bank; });
        upButton.disabled = !bank || index <= 0;
        downButton.disabled = !bank || index >= state.banks.length - 1;
        clearButton.disabled = !bank || bank.slots[slot] === null;
        chooseButton.textContent = bank?.slots[slot] ? `Replace F${slot + 1}` : `Choose F${slot + 1}`;
        deletion.hidden = !confirmId;
        feedback.textContent = feedbackText;
        editorHeading.textContent = bank ? bank.name : "Favorites";
        if (nameBankId !== bankId || (nameInput.value === nameBaseline && nameEditGeneration === cleanNameEditGeneration)) {
            nameInput.value = bank?.name || ""; nameBankId = bankId; nameBaseline = nameInput.value;
            cleanNameEditGeneration = nameEditGeneration;
        }
        if (focusField && !active.isConnected) {
            const replacement = [...root.querySelectorAll("[data-personal-favourite], [data-personal-favourite-remove], [data-personal-slot-select], [data-personal-select-bank]")]
                .find(item => item.dataset[focusField] === focusKey && !item.closest("[hidden]"));
            const nextFavourite = favouriteList.children[Math.min(favouriteIndex, favouriteList.children.length - 1)];
            (replacement || (showFavourites && nextFavourite?.hasAttribute("data-personal-favourite") ? nextFavourite : favouritesButton)).focus();
        }
    }
    function close() {
        if (!open || disposed) return;
        open = false; generation++; choiceGeneration++; renameIntent = null; confirmId = null; deletion.hidden = true; root.hidden = true;
        document.removeEventListener("keydown", keydown);
        view.removeEventListener("blur", blur);
        onModalState?.(false);
        if (!disposed) focusArtwork?.();
    }
    function blur() {
        if (!open || !confirmId) return;
        confirmId = null; deletion.hidden = true;
    }
    function keydown(event) {
        if (!open || event.defaultPrevented || !root.contains(event.target)) return;
        if ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu") {
            const tile = event.target.closest?.("[data-personal-favourite]");
            if (tile) {
                event.preventDefault();
                apply({type: "favouriteRemove", key: tile.dataset.personalFavourite}, generation);
                return;
            }
        }
        if (event.key === "Escape") { event.preventDefault(); close(); return; }
        if (event.key !== "Tab") return;
        const controls = [...root.querySelectorAll("button:not([disabled]), input:not([disabled]), [tabindex='0']")].filter(item => !item.closest("[hidden]"));
        event.preventDefault();
        if (!controls.length) root.focus();
        else {
            const index = controls.indexOf(document.activeElement);
            controls[index < 0 ? (event.shiftKey ? controls.length - 1 : 0) : (index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
        }
    }

    closeButton.onclick = close;
    createButton.onclick = () => apply({type: "createBank", name: nameInput.value});
    renameButton.onclick = () => { if (bankId) apply({type: "renameBank", bankId, name: nameInput.value}); };
    upButton.onclick = () => { if (bankId) apply({type: "moveBank", bankId, delta: -1}); };
    downButton.onclick = () => { if (bankId) apply({type: "moveBank", bankId, delta: 1}); };
    deleteButton.onclick = () => {
        const bank = selectedBank(getState());
        if (!bank) return;
        confirmId = bank.id; deletionLabel.textContent = `Delete “${bank.name}”?`; deletion.hidden = false;
        cancelButton.focus();
    };
    cancelButton.onclick = () => { confirmId = null; deletion.hidden = true; };
    confirmButton.onclick = () => {
        const capturedId = confirmId, token = generation;
        if (!capturedId || !getState().banks.some(item => item.id === capturedId)) return;
        confirmId = null; deletion.hidden = true;
        apply({type: "deleteBank", bankId: capturedId}, token);
    };
    clearButton.onclick = () => { if (bankId) apply({type: "assignSlot", bankId, slot, key: null}); };
    chooseButton.onclick = () => {
        const bank = selectedBank(getState());
        if (!bank || disposed || !open) return;
        const targetBank = bank.id, targetSlot = slot, token = ++choiceGeneration;
        const initialKey = bank.slots[targetSlot];
        chooseCharacter?.({initialKey, onChoose(key) {
            if (disposed || !open || token !== choiceGeneration || bankId !== targetBank || slot !== targetSlot || !getState().banks.some(bank => bank.id === targetBank)) return;
            const entry = catalog.all.find(item => item.key === key && item.available);
            if (!entry) { showError(`Character ${String(key).toUpperCase()} is unavailable and cannot be assigned`); return; }
            choiceGeneration++;
            apply({type: "assignSlot", bankId: targetBank, slot: targetSlot, key});
        }, onCancel() { if (token === choiceGeneration) choiceGeneration++; }});
    };
    function openManager() {
        if (disposed || open) return;
        open = true; generation++; choiceGeneration++; confirmId = null; root.hidden = false;
        document.addEventListener("keydown", keydown);
        view.addEventListener("blur", blur);
        onModalState?.(true); render(); root.focus();
    }

    return {
        open: openManager,
        close,
        update() { if (open && !disposed) render(); },
        isOpen: () => open,
        dispose() {
            if (disposed) return;
            const wasOpen = open;
            disposed = true; open = false; generation++; choiceGeneration++; renameIntent = null; confirmId = null;
            document.removeEventListener("keydown", keydown); view.removeEventListener("blur", blur);
            root.replaceChildren();
            if (wasOpen) onModalState?.(false);
        }
    };
}

module.exports = {createPersonalBankManager};
