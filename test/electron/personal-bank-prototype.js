const {loadResourceBundle} = require("../../app/big5/resource-bundle");
const {createCharacterCatalog} = require("../../app/big5/character-banks");
const {createCharacterBankView} = require("../../app/big5/character-bank-view");
const {createPersonalBankManager} = require("../../app/big5/personal-bank-manager");
const {emptyPersonalProfile, reducePersonalBanks} = require("../../app/big5/personal-banks");
const crypto = require("node:crypto");
const {openChooser} = require("./chooser-controls");

// User-launched, throwaway interaction demonstrator. No preferences, artwork or files are written.
async function run({configPath}) {
    const {profile, renderer, rendering} = await loadResourceBundle(configPath);
    const catalog = createCharacterCatalog({profile, glyphStatus: renderer.glyphStatus});
    const root = document.createElement("main"); root.className = "big5-personal-prototype"; document.body.append(root);
    const el = (tag, text, parent = root) => { const node = document.createElement(tag); if (text) node.textContent = text; parent.append(node); return node; };
    el("h1", "P4e personal banks — interaction prototype");
    el("p", "NON-PERSISTENT: choices reset when this window closes. This is not the normal editor, and no artwork is edited. Try favourites and custom F-key slots before full integration.");
    let state = emptyPersonalProfile(), brush = catalog.groups.blocks.find(Boolean) || catalog.all.find(entry => entry.available), generation = 0, disposed = false;
    let view, manager;
    const brushRow = el("section"), preview = el("span", null, brushRow), brushLabel = el("span", null, brushRow);
    const favourite = el("button", "Add brush to favourites", brushRow); favourite.dataset.prototypeFavourite = "";
    const chooseBrush = el("button", "Choose brush…", brushRow);
    const manage = el("button", "Manage banks…", brushRow); manage.dataset.prototypeManage = "";
    const bankHost = el("section"), managerHost = el("section");
    const input = el("button", "F-key input area — click here, then press F1–F12 (preview only)");
    const outcome = el("p", "No character activated."); outcome.setAttribute("role", "status");
    const feedback = el("p"); feedback.setAttribute("role", "status");
    function paintBrush() {
        const token = ++generation;
        brushLabel.textContent = `Current brush: ${brush.unicode} · ${brush.key.toUpperCase()} · ${brush.width} cell${brush.width === 1 ? "" : "s"}`;
        favourite.textContent = state.favourites.includes(brush.key) ? "Remove brush from favourites" : "Add brush to favourites";
        preview.replaceChildren();
        renderer.renderGlyph({bytes: [...brush.bytes], rendering, attrs: Array.from({length: brush.width}, () => ({fg: 7, bg: 0}))}).then(result => {
            if (disposed || token !== generation) return;
            const canvas = result.canvas || result; canvas.className = "big5-bank-glyph-preview"; preview.append(canvas);
        }).catch(error => { if (!disposed && token === generation) feedback.textContent = error.message; });
    }
    async function mutate(operation) {
        try {
            state = reducePersonalBanks(state, operation, {createBankId: () => crypto.randomBytes(16).toString("hex"),
                lookupEntry: key => catalog.all.find(entry => entry.key === key && entry.available)}).state;
            view.updatePersonal(state); manager.update(); paintBrush(); feedback.textContent = "Prototype choices updated in memory only.";
            return {ok: true, state};
        } catch (error) { feedback.textContent = error.message; return {ok: false, error: {code: error.code, message: error.message}}; }
    }
    function activate(choice) {
        outcome.textContent = `Would type exact bytes ${Buffer.from(choice.bytes).toString("hex").toUpperCase()}. No artwork was changed.`;
        input.focus();
    }
    view = createCharacterBankView({root: bankHost, catalog, renderGlyph: renderer.renderGlyph, rendering, personalState: state,
        onPersonalOperation: mutate, onActivate: activate, onSelect: choice => {
            brush = catalog.all.find(entry => entry.key === Buffer.from(choice.bytes).toString("hex")); paintBrush();
        }, focusArtwork: () => { if (!manager.isOpen()) input.focus(); },
        onPersonalNavigation: navigation => { state = reducePersonalBanks(state, {type: "navigate", navigation}).state; }});
    manager = createPersonalBankManager({root: managerHost, catalog, renderGlyph: renderer.renderGlyph, rendering,
        getTypingColors: () => ({fg: 7, bg: 0}), getState: () => state, mutate,
        chooseCharacter: args => view.openAssignmentChooser({...args, onChoose: key => { args.onChoose(key); managerHost.focus(); },
            onCancel: () => { args.onCancel?.(); managerHost.focus(); }}), focusArtwork: () => input.focus()});
    favourite.onclick = () => mutate({type: state.favourites.includes(brush.key) ? "favouriteRemove" : "favouriteAdd", key: brush.key});
    manage.onclick = () => manager.open();
    chooseBrush.onclick = () => openChooser(bankHost);
    input.onkeydown = event => {
        if (manager.isOpen() || view.snapshot().chooserOpen || !/^F(?:[1-9]|1[0-2])$/.test(event.key)) return;
        event.preventDefault(); const choice = view.getBankSlot(Number(event.key.slice(1)) - 1); if (choice) activate(choice);
    };
    paintBrush();
    return {view, manager, getState: () => state, dispose() { disposed = true; generation++; manager.dispose(); view.dispose(); root.remove(); }};
}
module.exports = {run};
