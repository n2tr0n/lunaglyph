function openChooser(root = document) {
    const chooser = root.querySelector("[data-chooser]");
    if (!chooser) throw new Error("Missing character chooser");
    if (!chooser.hidden) return chooser;
    const drawGlyph = [...root.querySelectorAll('#big5-draw-glyph, #big5-line-glyph, #big5-rectangle-glyph, #big5-ellipse-glyph')].find(node => !node.disabled && !node.closest('[hidden]'));
    if (drawGlyph) { drawGlyph.click(); return chooser; }
    const labels = [...root.querySelectorAll("[data-slot-label]")];
    if (!labels.length) throw new Error("Missing character slot label");
    const label = labels.find(candidate => !candidate.disabled && !candidate.closest("[hidden]"));
    if (!label) throw new Error("Character slot labels are disabled or hidden");
    label.click();
    // beforeOpen may legitimately wait for a stroke; callers retain their real
    // delayed-opening and stale-document assertions after releasing that gate.
    return chooser;
}

function openManager(root = document) {
    openChooser(root);
    const manager = root.querySelector("#big5-personal-manage");
    if (!manager) throw new Error("Missing personal-bank manager entry");
    if (manager.disabled || manager.closest("[hidden]")) throw new Error("Personal-bank manager entry is disabled or hidden");
    manager.click();
}

// Browsing never commits navigation. Use chooseCollection when the test needs
// a persisted toolbar source, or selectCollection before an exact glyph choice.
function selectCollection(value, root = document) {
    const chooser = openChooser(root);
    if (chooser.hidden) throw new Error("Wait for stroke admission before browsing collections");
    const select = chooser.querySelector("[data-bank-group]");
    const personal = value.startsWith("personal:");
    const bank = personal ? "personal:favourites" : "all";
    if (!select || select.disabled || ![...select.options].some(option => option.value === bank)) throw new Error(`Unavailable collection ${value}`);
    select.value = bank; select.dispatchEvent(new Event("change", {bubbles: true}));
    if (personal || bank !== value) {
        const type = chooser.querySelector("[data-script-filter]");
        if (!type || ![...type.options].some(option => option.value === value)) throw new Error(`Unavailable type ${value}`);
        type.value = value; type.dispatchEvent(new Event("change", {bubbles: true}));
    }
    return chooser;
}

async function openChooserReady(root = document) {
    const chooser = openChooser(root);
    const deadline = Date.now() + 2000;
    while (chooser.hidden && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 5));
    if (chooser.hidden) throw new Error("Character chooser did not open after stroke admission");
    return chooser;
}

function commitCollection(value, root = document, key) {
    const chooser = selectCollection(value, root);
    const toolbarKeys = [...root.querySelectorAll("[data-glyph]")].map(node => node.dataset.key);
    const input = chooser.querySelector("[data-grid-page-input]");
    const personal = value.startsWith("personal:");
    const page = personal ? Number(input.value) : Math.floor((Number(root.querySelector("[data-bank-page-input]").value) - 1) / 8) + 1;
    const count = value.startsWith("personal:bank:") ? 0 : Number(input.max);
    const pages = [...new Set([page, ...Array.from({length: count}, (_, i) => i + 1)])].filter(candidate => candidate <= Number(input.max));
    let first;
    for (const page of pages) {
        input.value = String(page); input.dispatchEvent(new Event("change", {bubbles: true}));
        const available = [...chooser.querySelectorAll("[data-grid-entry]:not([disabled])")];
        if (available.length && (!first || page < first.page)) first = {page, key: available[0].dataset.key};
        const entry = key ? available.find(node => node.dataset.key === key) : available.find(node => toolbarKeys.includes(node.dataset.key));
        if (entry) { entry.click(); return entry.dataset.key; }
    }
    if (!key && first) {
        input.value = String(first.page); input.dispatchEvent(new Event("change", {bubbles:true}));
        const entry = chooser.querySelector(`[data-grid-entry][data-key="${first.key}"]`);
        entry.click(); return first.key;
    }
    throw new Error(`No choosable ${key || "toolbar entry"} in ${value}; empty collections cannot commit navigation`);
}

async function chooseCollection(value, root = document, key) {
    await openChooserReady(root);
    return commitCollection(value, root, key);
}

function toggleFavourite(key, root = document) {
    const tile = root.querySelector(`[data-grid-entry][data-key="${key}"]`);
    if (!tile) throw new Error(`Missing favourite glyph ${key}`);
    tile.dispatchEvent(new MouseEvent("contextmenu", {button: 2, bubbles: true, cancelable: true}));
}

module.exports = {openChooser, openChooserReady, openManager, selectCollection, commitCollection, chooseCollection, toggleFavourite};
