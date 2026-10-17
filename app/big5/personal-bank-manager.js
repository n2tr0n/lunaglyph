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
    root.setAttribute("aria-label", "Manage personal character banks");
    const heading = node("h2", "Manage personal character banks");
    const closeButton = node("button", "Close"); closeButton.type = "button"; closeButton.dataset.personalClose = "";
    node("h3", "Favourites");
    const favouriteList = node("ul"); favouriteList.dataset.personalFavourites = "";
    const bankList = node("ul"); bankList.dataset.personalBanks = "";
    const nameInput = node("input"); nameInput.dataset.personalName = ""; nameInput.setAttribute("aria-label", "Bank name");
    const createButton = node("button", "Create bank"); createButton.type = "button"; createButton.dataset.personalCreate = "";
    const renameButton = node("button", "Rename bank"); renameButton.type = "button"; renameButton.dataset.personalRename = "";
    const upButton = node("button", "Up"); upButton.type = "button"; upButton.dataset.personalUp = "";
    const downButton = node("button", "Down"); downButton.type = "button"; downButton.dataset.personalDown = "";
    const deleteButton = node("button", "Delete bank"); deleteButton.type = "button"; deleteButton.dataset.personalDelete = "";
    const deletion = node("div"); deletion.dataset.personalDeleteConfirmation = ""; deletion.hidden = true;
    const deletionLabel = node("span", undefined, deletion);
    const confirmButton = node("button", "Delete", deletion); confirmButton.type = "button"; confirmButton.dataset.personalConfirmDelete = "";
    const cancelButton = node("button", "Cancel", deletion); cancelButton.type = "button"; cancelButton.dataset.personalCancelDelete = "";
    const slotList = node("div"); slotList.dataset.personalSlots = "";
    const chooseButton = node("button", "Choose character…"); chooseButton.type = "button"; chooseButton.dataset.personalChoose = "";
    const clearButton = node("button", "Clear slot"); clearButton.type = "button"; clearButton.dataset.personalClear = "";
    const feedback = node("div"); feedback.dataset.personalFeedback = ""; feedback.setAttribute("role", "status"); feedback.setAttribute("aria-live", "polite");

    const selectedBank = state => state.banks.find(item => item.id === bankId) || null;
    function showError(error) { feedbackText = error?.message || String(error || "Unable to save personal bank change"); render(); }
    async function apply(operation, token = generation) {
        if (disposed || !open || token !== generation) return;
        try {
            const result = await mutate(operation);
            if (disposed || !open || token !== generation) return;
            if (!result?.ok) { showError(result?.error || "Unable to save personal bank change"); return; }
            feedbackText = "";
            render();
        } catch (error) {
            if (!disposed && open && token === generation) showError(error);
        }
    }
    function preview(button, key, token) {
        const item = resolvePersonalEntry(key, catalog);
        const label = `Bytes ${key.toUpperCase()} · ${item.reason || "available"}`;
        button.textContent = label;
        button.title = label;
        button.setAttribute("aria-label", label);
        if (!item.available) { button.disabled = true; return; }
        const colors = getTypingColors?.() || {fg: 7, bg: 0};
        const attrs = Array.from({length: item.entry.width}, () => ({fg: colors.fg, bg: colors.bg}));
        Promise.resolve().then(() => renderGlyph({bytes: item.bytes, rendering, attrs})).then(result => {
            if (disposed || !open || token !== generation || !button.isConnected) return;
            const canvas = result?.canvas || result;
            if (!canvas?.classList) throw Error("Renderer returned no glyph canvas");
            canvas.classList.add("big5-bank-glyph-preview");
            canvas.setAttribute("aria-hidden", "true");
            button.prepend(canvas);
        }).catch(error => {
            if (disposed || !open || token !== generation || !button.isConnected) return;
            button.disabled = true;
            button.dataset.renderError = "true";
            button.textContent = `${label} · preview failed`;
            feedbackText = `Preview unavailable for ${key.toUpperCase()}: ${error?.message || "render failed"}`;
            feedback.textContent = feedbackText;
        });
    }
    function render() {
        if (disposed) return;
        const state = getState();
        if (!state.banks.some(item => item.id === bankId)) { bankId = state.banks[0]?.id || null; choiceGeneration++; }
        const token = ++generation;
        favouriteList.replaceChildren();
        if (!state.favourites.length) node("li", "No favourites yet.", favouriteList);
        for (const key of state.favourites) {
            const row = node("li", undefined, favouriteList);
            const identity = node("span", key.toUpperCase(), row); identity.dataset.personalFavourite = key;
            const resolved = resolvePersonalEntry(key, catalog);
            if (!resolved.available) identity.textContent += ` · unavailable (${resolved.reason})`;
            const remove = node("button", "Remove", row); remove.type = "button"; remove.dataset.personalFavouriteRemove = key;
            remove.onclick = () => apply({type: "favouriteRemove", key}, token);
        }
        bankList.replaceChildren();
        if (!state.banks.length) node("li", "No personal banks yet.", bankList);
        for (const item of state.banks) {
            const row = node("li", undefined, bankList); row.dataset.personalBank = item.id;
            const select = node("button", item.name, row); select.type = "button"; select.dataset.personalSelectBank = item.id; select.dataset.personalBank = item.id;
            select.setAttribute("aria-pressed", String(item.id === bankId));
            select.onclick = () => { bankId = item.id; choiceGeneration++; confirmId = null; deletion.hidden = true; feedbackText = ""; render(); };
        }
        const bank = selectedBank(state);
        slotList.replaceChildren();
        if (!bank) node("p", "Select or create a bank to manage its slots.", slotList);
        else for (let index = 0; index < 12; index++) {
            const row = node("div", undefined, slotList); row.dataset.personalSlot = String(index);
            const select = node("button", `F${index + 1}`, row); select.type = "button"; select.dataset.personalSlotSelect = String(index);
            select.setAttribute("aria-pressed", String(index === slot));
            select.onclick = () => { slot = index; choiceGeneration++; render(); };
            const key = bank.slots[index];
            const value = node("span", key ? "" : "Empty", row); value.dataset.personalSlotValue = String(index);
            if (key) preview(value, key, token);
        }
        const index = state.banks.findIndex(item => item.id === bankId);
        [renameButton, upButton, downButton, deleteButton, chooseButton, clearButton].forEach(control => { control.disabled = !bank; });
        upButton.disabled = !bank || index <= 0;
        downButton.disabled = !bank || index >= state.banks.length - 1;
        clearButton.disabled = !bank || bank.slots[slot] === null;
        chooseButton.textContent = bank?.slots[slot] ? `Replace F${slot + 1} character…` : `Choose character for F${slot + 1}…`;
        deletion.hidden = !confirmId;
        feedback.textContent = feedbackText;
        heading.textContent = bank ? `Manage personal character banks · ${bank.name}` : "Manage personal character banks";
    }
    function close() {
        if (!open || disposed) return;
        open = false; generation++; choiceGeneration++; confirmId = null; deletion.hidden = true; root.hidden = true;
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
        if (event.key === "Escape") { event.preventDefault(); close(); return; }
        if (event.key !== "Tab") return;
        const controls = [...root.querySelectorAll("button:not([disabled]), input:not([disabled])")].filter(item => !item.closest("[hidden]"));
        if (!controls.length) { event.preventDefault(); root.focus(); }
        else if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0].focus(); }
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
            disposed = true; open = false; generation++; choiceGeneration++; confirmId = null;
            document.removeEventListener("keydown", keydown); view.removeEventListener("blur", blur);
            root.replaceChildren();
            if (wasOpen) onModalState?.(false);
        }
    };
}

module.exports = {createPersonalBankManager};
