const {resolvePersonalEntry, captureFavouriteSlots, capturePersonalOperation} = require("./personal-banks");

function createPersonalBankManager({root, catalog, renderGlyph, rendering, getTypingColors, getState, mutate, chooseCharacter, onModalState, focusArtwork, getLastBankSlot = () => null, pushFavourites, getTransferStatus = () => ({phase: "ready", pendingOperation: null, uncertainTransfer: false})}) {
    if (!root || !Array.isArray(catalog?.all) || typeof getState !== "function" || typeof mutate !== "function") throw new TypeError("Invalid personal bank manager inputs");
    const document = root.ownerDocument, view = document.defaultView;
    let open = false, disposed = false, generation = 0, sessionGeneration = 0, choiceGeneration = 0, bankId = null, slot = 0, confirmId = null, feedbackText = "", transferIntent = null, transferOwner = null, transferError = "";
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
    const transferActions = node("div", undefined, favouriteList); transferActions.dataset.personalTransferActions = "";
    const transferCopy = node("button", "Copy to new favorite", transferActions); transferCopy.type = "button"; transferCopy.dataset.personalTransferCopy = "";
    const transferCut = node("button", "Cut to new favorite", transferActions); transferCut.type = "button"; transferCut.dataset.personalTransferCut = "";
    const pushActions = node("div", undefined, favouriteList); pushActions.dataset.personalPushActions = "";
    const pushWhole = node("button", "Push whole bank", pushActions); pushWhole.type = "button"; pushWhole.dataset.personalPushWhole = "";
    const pushSelected = node("button", "Push selected character", pushActions); pushSelected.type = "button"; pushSelected.dataset.personalPushSelected = "";
    const pushHint = node("small", undefined, pushActions); pushHint.dataset.personalPushHint = "";
    const transferForm = node("form", undefined, favouriteList); transferForm.dataset.personalTransferForm = ""; transferForm.hidden = true;
    const transferLabel = node("label", "Favorite name", transferForm);
    const transferName = node("input", undefined, transferLabel); transferName.dataset.personalTransferName = ""; transferName.setAttribute("aria-label", "Favorite name");
    const transferSubmit = node("button", "", transferForm); transferSubmit.type = "submit"; transferSubmit.dataset.personalTransferSubmit = "";
    const transferCancel = node("button", "Cancel", transferForm); transferCancel.type = "button"; transferCancel.dataset.personalTransferCancel = "";
    const transferLocalError = node("small", undefined, transferForm); transferLocalError.setAttribute("role", "alert");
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
    const moveActions = node("div", undefined, editorHeader); moveActions.dataset.personalMoveActions = "";
    const upButton = node("button", "Up"); upButton.type = "button"; upButton.dataset.personalUp = "";
    const downButton = node("button", "Down"); downButton.type = "button"; downButton.dataset.personalDown = "";
    const deleteButton = node("button", "Delete"); deleteButton.type = "button"; deleteButton.dataset.personalDelete = "";
    moveActions.append(upButton, downButton);
    const deletion = node("div", undefined, bankEditor); deletion.dataset.personalDeleteConfirmation = ""; deletion.hidden = true;
    const deletionLabel = node("span", undefined, deletion);
    const cancelButton = node("button", "Cancel", deletion); cancelButton.type = "button"; cancelButton.dataset.personalCancelDelete = "";
    const confirmButton = node("button", "Delete", deletion); confirmButton.type = "button"; confirmButton.dataset.personalConfirmDelete = ""; confirmButton.dataset.destructive = "";
    const slotList = node("div", undefined, bankEditor); slotList.dataset.personalSlots = "";
    const chooseButton = node("button", "Choose character…"); chooseButton.type = "button"; chooseButton.dataset.personalChoose = "";
    const clearButton = node("button", "Clear slot"); clearButton.type = "button"; clearButton.dataset.personalClear = "";
    const actions = node("div", undefined, bankEditor); actions.dataset.personalActions = "";
    const collectionActions = node("div", undefined, editorHeader); collectionActions.dataset.personalCollectionActions = "";
    collectionActions.append(renameButton, moveActions, deleteButton);
    const slotActions = node("div", undefined, actions); slotActions.dataset.personalSlotActions = "";
    slotActions.append(chooseButton, clearButton);
    const footer = node("footer", undefined, root);
    const saveNote = node("small", "Changes save immediately.", footer);
    const transferDirections = node("small", "Close Favorites manager to reach the transfer recovery controls.", footer);
    transferDirections.dataset.personalTransferDirections = ""; transferDirections.hidden = true;
    transferDirections.setAttribute("role", "status");
    const feedback = node("div", undefined, footer); feedback.dataset.personalFeedback = ""; feedback.setAttribute("role", "status"); feedback.setAttribute("aria-live", "polite");
    footer.appendChild(closeButton);
    let showFavourites = false, nameBankId = null, nameBaseline = "", renameIntent = null, selectedFavourite = null;
    let nameEditGeneration = 0, cleanNameEditGeneration = 0;
    nameInput.oninput = () => { nameEditGeneration++; };

    const selectedBank = state => state.banks.find(item => item.id === bankId) || null;
    const selectedPushKey = bank => showFavourites ? selectedFavourite : bank?.slots[slot] ?? null;
    function showError(error) { feedbackText = error?.message || String(error || "Unable to save personal bank change"); render(); }
    function updatePushControls(state = getState()) {
        const bank = selectedBank(state);
        const target = getLastBankSlot();
        pushActions.hidden = !pushFavourites || !!transferIntent || (!showFavourites && !bank);
        const ready = !pushActions.hidden && getTransferStatus().phase === "ready";
        pushWhole.disabled = !ready;
        pushSelected.disabled = !ready || target === null || selectedPushKey(bank) === null;
        pushHint.hidden = showFavourites && !state.favourites.length;
        pushHint.textContent = target === null ? "Use an F-key slot in the active bank before pushing one character." : `Selected character target: F${target + 1}`;
    }
    function push(whole) {
        const button = whole ? pushWhole : pushSelected;
        if (!open || button.disabled) return;
        const state = getState(), bank = selectedBank(state);
        const target = whole ? null : getLastBankSlot();
        const keys = whole ? (showFavourites ? captureFavouriteSlots(state.favourites) : bank.slots) : [selectedPushKey(bank)];
        if (pushFavourites(keys, target)) {
            feedback.textContent = feedbackText = whole ? "Pushed whole bank to the active bank." : `Pushed selected character to F${target + 1}.`;
        }
    }
    function dismissTransfer(restoreFocus = false) {
        const intent = transferIntent;
        transferIntent = null; if (transferOwner === intent) transferOwner = null; transferError = "";
        transferForm.hidden = true; transferActions.hidden = !showFavourites;
        render();
        if (restoreFocus && open && intent?.button?.isConnected) intent.button.focus();
    }
    function beginTransfer(mode, button) {
        if (!open || disposed || !showFavourites || transferIntent || getTransferStatus().phase !== "ready") return;
        const intent = {mode, sourceSlots: captureFavouriteSlots(getState().favourites), button, session: sessionGeneration, submitted: false};
        transferIntent = intent; transferOwner = intent; transferError = ""; transferName.value = ""; transferForm.hidden = false; transferActions.hidden = true;
        transferSubmit.textContent = mode === "copy" ? "Copy to new favorite" : "Cut to new favorite";
        render();
        transferName.focus();
    }
    async function submitTransfer(event) {
        event.preventDefault();
        const intent = transferIntent;
        if (!intent || intent.submitted || intent.session !== sessionGeneration) return;
        let operation;
        try {
            operation = capturePersonalOperation({type: "transferFavourites", mode: intent.mode, name: transferName.value, sourceSlots: intent.sourceSlots});
        } catch (error) {
            transferError = error?.message || "Enter a valid favorite name.";
            render(); transferName.focus(); return;
        }
        if (getState().banks.some(bank => bank.name === operation.name)) {
            transferError = "A favorite with that name already exists."; render(); transferName.focus(); return;
        }
        if (JSON.stringify(captureFavouriteSlots(getState().favourites)) !== JSON.stringify(intent.sourceSlots)) {
            transferError = "Favorites changed. Cancel and start again."; render(); transferName.focus(); return;
        }
        const status = getTransferStatus();
        if (status.phase !== "ready") { transferError = "Wait until saved changes finish before transferring Favorites."; render(); transferName.focus(); return; }
        intent.submitted = true;
        transferIntent = null; transferForm.hidden = true; transferActions.hidden = false; feedbackText = "";
        render(); closeButton.focus();
        try {
            const result = await mutate(operation);
            if (disposed || !open || sessionGeneration !== intent.session || transferOwner !== intent) return;
            transferOwner = null;
            if (!result?.ok) {
                const latestStatus = getTransferStatus?.() || {};
                if (latestStatus.pendingOperation?.type === "transferFavourites" || latestStatus.phase === "unsaved") {
                    feedbackText = "";
                } else showError(result?.error || "Unable to save Favorites transfer");
                render();
                return;
            }
            feedbackText = ""; render();
        } catch (error) {
            if (!disposed && open && sessionGeneration === intent.session && transferOwner === intent) {
                transferOwner = null;
                const latestStatus = getTransferStatus?.() || {};
                if (latestStatus.pendingOperation?.type !== "transferFavourites") showError(error);
            }
        }
    }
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
        if (!state.favourites.includes(selectedFavourite)) selectedFavourite = null;
        const active = document.activeElement;
        const restoreTransferFocus = !!transferIntent && transferForm.contains(active);
        const restorePushFocus = active === pushWhole || active === pushSelected;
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
            identity.setAttribute("role", pushFavourites ? "button" : "group");
            if (pushFavourites) identity.setAttribute("aria-pressed", String(key === selectedFavourite));
            const value = node("span", undefined, identity);
            preview(value, key, token, reason => {
                identity.dataset.unavailable = "true";
                identity.setAttribute("role", "group");
                identity.removeAttribute("aria-pressed");
                if (selectedFavourite === key) { selectedFavourite = null; updatePushControls(); }
                identity.setAttribute("aria-label", `Favourite bytes ${key.toUpperCase()} · ${reason}`);
                const remove = node("button", "Remove", identity); remove.type = "button"; remove.dataset.personalFavouriteRemove = key;
                remove.setAttribute("aria-label", `Remove favourite bytes ${key.toUpperCase()} · ${reason}`);
                remove.onclick = () => apply({type: "favouriteRemove", key}, token);
            });
            identity.onclick = () => {
                if (!pushFavourites || transferIntent || identity.dataset.unavailable || !identity.isConnected) return;
                selectedFavourite = key;
                favouriteList.querySelectorAll("[data-personal-favourite][aria-pressed]").forEach(tile => {
                    tile.setAttribute("aria-pressed", String(tile === identity));
                });
                updatePushControls();
            };
            identity.oncontextmenu = event => { event.preventDefault(); if (!transferIntent) apply({type: "favouriteRemove", key}, token); };
        }
        favouriteList.append(transferActions, transferForm);
        const pushParent = showFavourites ? favouriteList : bankEditor;
        if (pushActions.parentNode !== pushParent) pushParent.append(pushActions);
        transferActions.hidden = !showFavourites || !!transferIntent;
        transferForm.hidden = !showFavourites || !transferIntent;
        transferLocalError.textContent = transferError;
        const transferStatus = getTransferStatus();
        transferDirections.hidden = !(transferStatus.phase === "unsaved" && transferStatus.pendingOperation?.type === "transferFavourites");
        saveNote.hidden = !transferDirections.hidden;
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
        if (!bank) node("p", "Create a favorite to get started.", slotList);
        else for (let index = 0; index < 12; index++) {
            const row = node("div", undefined, slotList); row.dataset.personalSlot = String(index);
            const select = node("button", undefined, row); select.type = "button"; select.dataset.personalSlotSelect = String(index);
            const label = node("small", `F${index + 1}`, select);
            select.setAttribute("aria-pressed", String(index === slot));
            select.onclick = () => { slot = index; choiceGeneration++; render(); };
            const key = bank.slots[index];
            const value = node("span", key ? "" : "Empty", select); value.dataset.personalSlotValue = String(index);
            if (!key) value.dataset.empty = "";
            select.setAttribute("aria-label", `F${index + 1} ${key ? key.toUpperCase() : "Empty"}`);
            if (key) preview(value, key, token, reason => select.setAttribute("aria-label", `F${index + 1} ${key.toUpperCase()} · ${reason}`));
        }
        const index = state.banks.findIndex(item => item.id === bankId);
        [renameButton, upButton, downButton, deleteButton, chooseButton, clearButton].forEach(control => { control.disabled = !bank; });
        if (transferIntent) {
            root.querySelectorAll("button, input").forEach(control => {
                if (control !== closeButton && !control.matches("[data-personal-transfer-name], [data-personal-transfer-submit], [data-personal-transfer-cancel]")) control.disabled = true;
            });
        } else {
            nameInput.disabled = createButton.disabled = false;
            favouritesButton.disabled = false;
            transferCopy.disabled = transferCut.disabled = transferStatus.phase !== "ready";
            cancelButton.disabled = confirmButton.disabled = false;
        }
        transferSubmit.disabled = !transferIntent || transferStatus.phase !== "ready";
        transferCancel.disabled = !transferIntent;
        updatePushControls(state);
        upButton.disabled = !bank || index <= 0;
        downButton.disabled = !bank || index >= state.banks.length - 1;
        clearButton.disabled = !bank || bank.slots[slot] === null;
        chooseButton.textContent = bank?.slots[slot] ? "Replace" : "Choose";
        chooseButton.setAttribute("aria-label", `${bank?.slots[slot] ? "Replace character in" : "Choose character for"} slot F${slot + 1}`);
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
        if (restoreTransferFocus && !transferForm.hidden) (active.disabled ? transferName : active).focus();
        if (restorePushFocus) (active.disabled ? closeButton : active).focus();
    }
    function close() {
        if (!open || disposed) return;
        open = false; sessionGeneration++; generation++; choiceGeneration++; renameIntent = null; transferIntent = null; transferOwner = null; transferError = ""; confirmId = null; deletion.hidden = true; root.hidden = true;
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
        if (!transferIntent && ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu")) {
            const tile = event.target.closest?.("[data-personal-favourite]");
            if (tile) {
                event.preventDefault();
                apply({type: "favouriteRemove", key: tile.dataset.personalFavourite}, generation);
                return;
            }
        }
        if ((event.key === "Enter" || event.key === " ") && event.target.matches?.("[data-personal-favourite][aria-pressed]")) {
            event.preventDefault();
            event.target.click();
            return;
        }
        if (event.key === "Escape") {
            event.preventDefault();
            if (transferIntent) dismissTransfer(true);
            else close();
            return;
        }
        if (event.key !== "Tab") return;
        const controls = [...root.querySelectorAll(transferIntent
            ? "[data-personal-transfer-name], [data-personal-transfer-submit]:not([disabled]), [data-personal-transfer-cancel]:not([disabled]), [data-personal-close]"
            : "button:not([disabled]), input:not([disabled]), [tabindex='0']")].filter(item => !item.closest("[hidden]"));
        event.preventDefault();
        if (!controls.length) root.focus();
        else {
            const index = controls.indexOf(document.activeElement);
            controls[index < 0 ? (event.shiftKey ? controls.length - 1 : 0) : (index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
        }
    }

    closeButton.onclick = close;
    transferCopy.onclick = () => beginTransfer("copy", transferCopy);
    transferCut.onclick = () => beginTransfer("cut", transferCut);
    pushWhole.onclick = () => push(true);
    pushSelected.onclick = () => push(false);
    transferForm.onsubmit = submitTransfer;
    transferName.onkeydown = event => {
        if (event.key === "Enter") {
            event.preventDefault();
            submitTransfer(event);
        }
    };
    transferCancel.onclick = () => dismissTransfer(true);
    createButton.onclick = async () => {
        const firstBank = !getState().banks.length, session = sessionGeneration;
        await apply({type: "createBank", name: nameInput.value});
        // Keep the existing first-bank workflow: creation takes you to its slots.
        if (firstBank && open && !disposed && session === sessionGeneration && showFavourites && getState().banks.length) {
            showFavourites = false; render();
        }
    };
    renameButton.onclick = () => { if (bankId) apply({type: "renameBank", bankId, name: nameInput.value}); };
    upButton.onclick = () => { if (bankId) apply({type: "moveBank", bankId, delta: -1}); };
    downButton.onclick = () => { if (bankId) apply({type: "moveBank", bankId, delta: 1}); };
    deleteButton.onclick = () => {
        const bank = selectedBank(getState());
        if (!bank) return;
        confirmId = bank.id; deletionLabel.textContent = `Delete “${bank.name}”?`; deletion.hidden = false;
        cancelButton.focus();
    };
    cancelButton.onclick = () => { confirmId = null; deletion.hidden = true; if (deleteButton.isConnected && !deleteButton.disabled) deleteButton.focus(); };
    confirmButton.onclick = () => {
        const capturedId = confirmId, token = generation;
        if (!capturedId || !getState().banks.some(item => item.id === capturedId)) return;
        confirmId = null; deletion.hidden = true;
        favouritesButton.focus();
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
        showFavourites = true;
        selectedFavourite = null;
        open = true; sessionGeneration++; generation++; choiceGeneration++; confirmId = null; root.hidden = false;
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
            disposed = true; open = false; sessionGeneration++; generation++; choiceGeneration++; renameIntent = null; transferIntent = null; transferOwner = null; confirmId = null;
            document.removeEventListener("keydown", keydown); view.removeEventListener("blur", blur);
            root.replaceChildren();
            if (wasOpen) onModalState?.(false);
        }
    };
}

module.exports = {createPersonalBankManager};
