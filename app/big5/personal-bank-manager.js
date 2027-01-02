const {resolvePersonalEntry, captureFavouriteSlots, capturePersonalOperation, MAX_NAMED_BANKS} = require("./personal-banks");
const {NOTIFICATION_DURATION_MS} = require("./notification-store");
const {bindFavoritesDrag} = require("./favorites-drag");

function createPersonalBankManager({root, catalog, renderGlyph, rendering, getTypingColors, getState, mutate, chooseCharacter, onModalState, focusArtwork, selectActiveBank, closeFavoritesOnBankSelect = () => true, getTransferStatus = () => ({phase: "ready", pendingOperation: null, uncertainTransfer: false})}) {
    if (!root || !Array.isArray(catalog?.all) || typeof getState !== "function" || typeof mutate !== "function") throw new TypeError("Invalid personal bank manager inputs");
    const document = root.ownerDocument, view = document.defaultView;
    let limitTimer;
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
    const favourites = node("section", undefined, workspace); favourites.dataset.personalFavourites = "";
    const transferActions = node("div", undefined, favourites); transferActions.dataset.personalTransferActions = "";
    const transferCopy = node("button", "Copy to new favorite", transferActions); transferCopy.type = "button"; transferCopy.dataset.personalTransferCopy = "";
    const transferCut = node("button", "Cut to new favorite", transferActions); transferCut.type = "button"; transferCut.dataset.personalTransferCut = "";
    const clearAll = node("button", "Clear all favorites…", transferActions); clearAll.type = "button"; clearAll.dataset.personalClearAll = "";
    const transferForm = node("form", undefined, favourites); transferForm.dataset.personalTransferForm = ""; transferForm.hidden = true;
    const transferLabel = node("label", "Favorite name", transferForm);
    const transferName = node("input", undefined, transferLabel); transferName.dataset.personalTransferName = ""; transferName.setAttribute("aria-label", "Favorite name");
    const transferSubmit = node("button", "", transferForm); transferSubmit.type = "submit"; transferSubmit.dataset.personalTransferSubmit = "";
    const transferCancel = node("button", "Cancel", transferForm); transferCancel.type = "button"; transferCancel.dataset.personalTransferCancel = "";
    const transferLocalError = node("small", undefined, transferForm); transferLocalError.setAttribute("role", "alert");
    const activeActions = node("div", undefined, transferActions); activeActions.dataset.personalActiveActions = "";
    const activateButton = node("button", "Select as Active Bank", activeActions); activateButton.type = "button"; activateButton.dataset.personalActivate = "";
    const clearDialog = node("section", undefined, favourites); clearDialog.dataset.personalConfirmation = ""; clearDialog.hidden = true;
    const clearPrompt = "Remove all glyphs from Favorites?";
    clearDialog.setAttribute("role", "alertdialog");
    clearDialog.setAttribute("aria-label", clearPrompt);
    clearDialog.setAttribute("aria-modal", "true");
    node("span", clearPrompt, clearDialog);
    const clearCancel = node("button", "Cancel", clearDialog); clearCancel.type = "button"; clearCancel.dataset.personalCancelClear = "";
    const clearConfirm = node("button", "Clear all", clearDialog); clearConfirm.type = "button"; clearConfirm.dataset.personalConfirmClear = ""; clearConfirm.dataset.destructive = "";
    const favouriteList = node("div", undefined, favourites); favouriteList.dataset.personalFavouriteList = "";
    const banksHeading = node("h3", "Named favorites", navigation); banksHeading.dataset.personalBanksHeading = "";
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
    const deletion = node("div", undefined, bankEditor); deletion.dataset.personalConfirmation = ""; deletion.dataset.personalDeleteConfirmation = ""; deletion.hidden = true;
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
    const messages = node("div", undefined, footer); messages.dataset.personalMessages = "";
    const feedback = node("div", undefined, messages); feedback.dataset.personalFeedback = ""; feedback.setAttribute("role", "status"); feedback.setAttribute("aria-live", "polite");
    const limitNote = node("div", `Limit: ${MAX_NAMED_BANKS} named favorites. Delete a named favorite to make room.`, messages);
    limitNote.dataset.personalLimit = ""; limitNote.hidden = true; limitNote.setAttribute("role", "status");
    footer.appendChild(closeButton);
    let clearIntent = null;
    let showFavourites = false, nameBankId = null, nameBaseline = "", renameIntent = null;
    let nameEditGeneration = 0, cleanNameEditGeneration = 0;
    nameInput.oninput = () => { nameEditGeneration++; };

    const canReorder = () => open && !disposed && !transferIntent && !clearIntent && getTransferStatus().phase === "ready";
    const reorder = bindFavoritesDrag(root, [
        {list: bankList, selector: "li[data-personal-bank]", grid: false},
        {list: favouriteList, selector: "[data-personal-favourite]", grid: true},
        {list: slotList, selector: "[data-personal-slot]", grid: true, slots: true, scroller: bankEditor,
            canLift: item => item.hasAttribute("data-occupied-slot") && !confirmId,
            onLayout: () => [...slotList.querySelectorAll("small")].forEach((label, index) => { label.textContent = `F${index + 1}`; })}
    ], canReorder, ({item, target, position, grid, slots, destinationIndex}) => {
        if (slots) {
            const bank = selectedBank(getState());
            if (!bank) return;
            const fromSlot = Number(item.dataset.personalSlot);
            slot = destinationIndex;
            choiceGeneration++;
            slotList.children[slot].firstElementChild.focus({preventScroll: true});
            apply({type: "reorderSlots", bankId: bank.id, fromSlot, toSlot: slot, sourceSlots: bank.slots});
            return slotList.children[slot];
        }
        (grid ? item : item.firstElementChild).focus({preventScroll: true});
        apply(grid
            ? {type: "reorderFavourite", key: item.dataset.personalFavourite, targetKey: target.dataset.personalFavourite, position}
            : {type: "reorderBank", bankId: item.dataset.personalBank, targetBankId: target.dataset.personalBank, position});
        const destination = (grid ? favouriteList : bankList).children[destinationIndex];
        const identity = grid ? "personalFavourite" : "personalBank";
        if (destination?.dataset[identity] === item.dataset[identity]) return destination;
    });

    const selectedBank = state => state.banks.find(item => item.id === bankId) || null;
    function clearLimitWarning() {
        if (limitTimer !== undefined) view.clearTimeout(limitTimer);
        limitTimer = undefined;
        limitNote.hidden = true;
    }
    function blockBankCreation() {
        if (getState().banks.length < MAX_NAMED_BANKS) return false;
        clearLimitWarning();
        limitNote.hidden = false;
        limitTimer = view.setTimeout(clearLimitWarning, NOTIFICATION_DURATION_MS);
        return true;
    }
    function showError(error) { feedbackText = error?.message || String(error || "Unable to save personal bank change"); render(); }
    function setClearConfirmation(source) {
        clearIntent = source;
        clearDialog.hidden = !source;
        for (const controlGroup of [header, navigation, transferActions, favouriteList, footer]) controlGroup.inert = !!source;
        if (source) clearCancel.focus();
    }
    function cancelClearConfirmation() {
        setClearConfirmation(null);
        (clearAll.disabled ? favouritesButton : clearAll).focus();
    }
    function dismissTransfer(restoreFocus = false) {
        const intent = transferIntent;
        transferIntent = null; if (transferOwner === intent) transferOwner = null; transferError = "";
        transferForm.hidden = true; transferActions.hidden = !showFavourites;
        render();
        if (restoreFocus && open) {
            const button = intent?.button;
            (button?.isConnected && !button.disabled ? button : closeButton).focus();
        }
    }
    function beginTransfer(mode, button) {
        if (!open || disposed || !showFavourites || transferIntent || clearIntent || getTransferStatus().phase !== "ready" || blockBankCreation()) return;
        const intent = {mode, sourceSlots: captureFavouriteSlots(getState().favourites), button, session: sessionGeneration, submitted: false};
        transferIntent = intent; transferOwner = intent; transferError = ""; transferName.value = ""; transferForm.hidden = false; transferActions.hidden = true;
        transferSubmit.textContent = mode === "copy" ? "Copy to new favorite" : "Cut to new favorite";
        render();
        transferName.focus();
    }
    async function submitTransfer(event) {
        event.preventDefault();
        const intent = transferIntent;
        if (!intent || intent.submitted || intent.session !== sessionGeneration || blockBankCreation()) return;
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
    function preview(target, key, token, unavailable, recovered) {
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
            if (target.dataset.renderError) {
                target.textContent = "";
                delete target.dataset.renderError;
                recovered?.();
            }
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
        reorder.cancel();
        const state = getState();
        const active = document.activeElement;
        const restoreTransferFocus = !!transferIntent && transferForm.contains(active);
        const restoreActiveFocus = active === activateButton;
        const focusField = ["personalFavouriteRemove", "personalFavourite", "personalSlotSelect", "personalSelectBank"].find(field => active?.dataset?.[field] !== undefined);
        const focusKey = focusField && active.dataset[focusField];
        const favouriteIndex = [...favouriteList.children].findIndex(item => item === active || item.contains(active));
        const bankScroll = bankList.scrollTop, favouriteScroll = favouriteList.scrollTop;
        const failedPreviews = new Map(
            [...favouriteList.querySelectorAll("[data-unavailable]")].map(tile => [tile.dataset.personalFavourite, tile.dataset.unavailable])
        );
        if (!state.banks.some(item => item.id === bankId)) { bankId = state.banks[0]?.id || null; choiceGeneration++; renameIntent = null; }
        const token = ++generation;
        favouriteList.replaceChildren();
        if (!state.favourites.length) node("p", "No favourites yet.", favouriteList);
        for (const key of state.favourites) {
            const identity = node("div", undefined, favouriteList); identity.dataset.personalFavourite = key;
            const label = `Favourite bytes ${key.toUpperCase()}`;
            const defaultLabel = `${label}. Alt+Up or Alt+Down to move. Right-click or press Shift+F10 to remove.`;
            identity.setAttribute("aria-label", defaultLabel);
            identity.tabIndex = 0;
            identity.setAttribute("role", "group");
            identity.setAttribute("aria-keyshortcuts", "Alt+ArrowUp Alt+ArrowDown");
            const value = node("span", undefined, identity);
            let remove;
            const showUnavailable = reason => {
                identity.dataset.unavailable = reason;
                identity.setAttribute("aria-label", `${label} · ${reason}`);
                if (!remove) {
                    remove = node("button", "Remove", identity); remove.type = "button"; remove.dataset.personalFavouriteRemove = key;
                    remove.disabled = !!transferIntent;
                    remove.onclick = () => apply({type: "favouriteRemove", key}, token);
                }
                remove.setAttribute("aria-label", `Remove favourite bytes ${key.toUpperCase()} · ${reason}`);
            };
            // Keep failed rows at their full size while retrying previews.
            if (failedPreviews.has(key)) {
                const reason = failedPreviews.get(key);
                value.textContent = `${key.toUpperCase()} · ${reason}`;
                value.dataset.renderError = "true";
                showUnavailable(reason);
            }
            preview(value, key, token, showUnavailable, () => {
                delete identity.dataset.unavailable;
                identity.setAttribute("aria-label", defaultLabel);
                if (document.activeElement === remove) identity.focus();
                remove?.remove();
            });
            identity.oncontextmenu = event => { event.preventDefault(); if (!transferIntent) apply({type: "favouriteRemove", key}, token); };
        }
        const activeParent = showFavourites ? transferActions : bankEditor;
        if (activeActions.parentElement !== activeParent) activeParent.append(activeActions);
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
        favourites.hidden = !showFavourites;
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
            if (key) row.dataset.occupiedSlot = "";
            const value = node("span", key ? "" : "Empty", select); value.dataset.personalSlotValue = String(index);
            if (!key) value.dataset.empty = "";
            select.setAttribute("aria-label", `F${index + 1} ${key ? key.toUpperCase() : "Empty"}`);
            if (key) preview(value, key, token, reason => select.setAttribute("aria-label", `F${index + 1} ${key.toUpperCase()} · ${reason}`));
        }
        const index = state.banks.findIndex(item => item.id === bankId);
        if (state.banks.length < MAX_NAMED_BANKS) clearLimitWarning();
        [renameButton, upButton, downButton, deleteButton, chooseButton, clearButton].forEach(control => { control.disabled = !bank; });
        if (transferIntent) {
            root.querySelectorAll("button, input").forEach(control => {
                if (control !== closeButton && !control.matches("[data-personal-transfer-name], [data-personal-transfer-submit], [data-personal-transfer-cancel]")) control.disabled = true;
            });
        } else {
            nameInput.disabled = false;
            createButton.disabled = false;
            favouritesButton.disabled = false;
            transferCopy.disabled = transferCut.disabled = transferStatus.phase !== "ready";
            cancelButton.disabled = confirmButton.disabled = false;
        }
        transferSubmit.disabled = !transferIntent || transferStatus.phase !== "ready";
        transferCancel.disabled = !transferIntent;
        clearAll.disabled = !!transferIntent || !state.favourites.length || transferStatus.phase !== "ready";
        clearConfirm.disabled = clearAll.disabled;
        if (clearIntent && clearConfirm.disabled && active === clearConfirm) clearCancel.focus();
        activeActions.hidden = !selectActiveBank || !!transferIntent || (!showFavourites && !bank);
        activateButton.disabled = activeActions.hidden || transferStatus.phase !== "ready";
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
        bankList.scrollTop = bankScroll;
        favouriteList.scrollTop = favouriteScroll;
        if (focusField && !active.isConnected) {
            const replacement = [...root.querySelectorAll("[data-personal-favourite], [data-personal-favourite-remove], [data-personal-slot-select], [data-personal-select-bank]")]
                .find(item => item.dataset[focusField] === focusKey && !item.closest("[hidden]"));
            const nextFavourite = favouriteList.children[Math.min(favouriteIndex, favouriteList.children.length - 1)];
            (replacement || (showFavourites && nextFavourite?.hasAttribute("data-personal-favourite") ? nextFavourite : favouritesButton)).focus();
        }
        if (restoreTransferFocus && !transferForm.hidden) (active.disabled ? transferName : active).focus();
        if (restoreActiveFocus) (active.disabled ? closeButton : active).focus();
    }
    function close() {
        if (!open || disposed) return;
        reorder.cancel();
        clearLimitWarning();
        setClearConfirmation(null);
        open = false; sessionGeneration++; generation++; choiceGeneration++; renameIntent = null; transferIntent = null; transferOwner = null; transferError = ""; confirmId = null; deletion.hidden = true; root.hidden = true;
        document.removeEventListener("keydown", keydown);
        view.removeEventListener("blur", blur);
        onModalState?.(false);
        if (!disposed) focusArtwork?.();
    }
    function blur() {
        reorder.cancel();
        if (!open || !confirmId) return;
        confirmId = null; deletion.hidden = true;
    }
    function keydown(event) {
        if (!open || event.defaultPrevented || !root.contains(event.target)) return;
        if (clearIntent) {
            if (event.key === "Escape") {
                event.preventDefault();
                cancelClearConfirmation();
            } else if (event.key === "Tab") {
                event.preventDefault();
                (document.activeElement === clearCancel && !clearConfirm.disabled ? clearConfirm : clearCancel).focus();
            }
            return;
        }
        if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
            (event.key === "ArrowUp" || event.key === "ArrowDown") &&
            event.target.matches("[data-personal-favourite]") && canReorder()) {
            event.preventDefault();
            const backwards = event.key === "ArrowUp";
            const target = backwards ? event.target.previousElementSibling : event.target.nextElementSibling;
            if (target) apply({type: "reorderFavourite", key: event.target.dataset.personalFavourite,
                targetKey: target.dataset.personalFavourite, position: backwards ? "before" : "after"});
            return;
        }
        if (!transferIntent && ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu")) {
            const tile = event.target.closest?.("[data-personal-favourite]");
            if (tile) {
                event.preventDefault();
                apply({type: "favouriteRemove", key: tile.dataset.personalFavourite}, generation);
                return;
            }
        }
        if (event.key === "Escape") {
            event.preventDefault();
            if (reorder.cancel()) return;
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
    clearAll.onclick = () => {
        if (!showFavourites || clearAll.disabled || !canReorder()) return;
        reorder.cancel();
        setClearConfirmation([...getState().favourites]);
    };
    clearCancel.onclick = cancelClearConfirmation;
    clearConfirm.onclick = () => {
        if (!clearIntent || clearConfirm.disabled) return;
        const sourceFavourites = clearIntent;
        setClearConfirmation(null);
        favouritesButton.focus();
        apply({type: "clearFavourites", sourceFavourites});
    };
    activateButton.onclick = () => {
        if (!open || activateButton.disabled) return;
        const bank = selectedBank(getState());
        if (selectActiveBank(showFavourites ? null : bank.id)) {
            if (closeFavoritesOnBankSelect()) { close(); return; }
            feedback.textContent = feedbackText = `Active bank: ${showFavourites ? "Favorites" : bank.name}.`;
        }
    };
    transferForm.onsubmit = submitTransfer;
    transferName.onkeydown = event => {
        if (event.key === "Enter") {
            event.preventDefault();
            submitTransfer(event);
        }
    };
    transferCancel.onclick = () => dismissTransfer(true);
    createButton.onclick = async () => {
        if (!open || disposed || createButton.disabled || blockBankCreation()) return;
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
        feedbackText = "";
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
            reorder.dispose();
            clearLimitWarning();
            const wasOpen = open;
            disposed = true; open = false; sessionGeneration++; generation++; choiceGeneration++; renameIntent = null; transferIntent = null; transferOwner = null; confirmId = null;
            document.removeEventListener("keydown", keydown); view.removeEventListener("blur", blur);
            root.replaceChildren();
            if (wasOpen) onModalState?.(false);
        }
    };
}

module.exports = {createPersonalBankManager};
