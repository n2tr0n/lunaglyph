const {types: {isProxy}, isDeepStrictEqual} = require("node:util");
const {fail, freeze} = require("./util");

const INVALID = "PERSONAL_BANK_INVALID", LIMIT = "PERSONAL_BANK_LIMIT";
const bad = message => fail(INVALID, message);
function record(value, keys) {
    if (!value || typeof value !== "object" || isProxy(value) || Array.isArray(value) ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(value))) bad("Expected a plain personal-bank data record");
    const fields = Object.getOwnPropertyDescriptors(value), names = Reflect.ownKeys(fields);
    if (names.some(key => typeof key !== "string") || (keys && (names.length !== keys.length || keys.some(key => !Object.hasOwn(fields, key))))) bad("Unexpected personal-bank fields");
    const result = Object.create(null);
    for (const key of names) {
        const field = fields[key];
        if (!field.enumerable || !Object.hasOwn(field, "value")) bad("Personal-bank fields must be enumerable data");
        result[key] = field.value;
    }
    return result;
}
function dense(value, maximum) {
    if (!value || typeof value !== "object" || isProxy(value) || !Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) bad("Expected a dense personal-bank array");
    const fields = Object.getOwnPropertyDescriptors(value), length = fields.length?.value;
    if (!Number.isSafeInteger(length) || length < 0) bad("Invalid personal-bank array");
    if (length > maximum) fail(LIMIT, "Personal-bank collection limit exceeded");
    if (Reflect.ownKeys(fields).length !== length + 1) bad("Sparse or named personal-bank array");
    const result = [];
    for (let i = 0; i < length; i++) {
        if (!fields[i]?.enumerable || !Object.hasOwn(fields[i], "value")) bad("Personal-bank array must contain only data");
        result.push(fields[i].value);
    }
    return result;
}
function key(value) {
    if (typeof value !== "string" || !/^(?:[0-9a-f]{2}|[0-9a-f]{4})$/.test(value)) bad("Invalid encoded character identity");
    const bytes = [...Buffer.from(value, "hex")];
    if (bytes.length === 1 ? bytes[0] < 0x20 || bytes[0] > 0x7e :
        bytes[0] < 0x81 || bytes[0] > 0xfe || !((bytes[1] >= 0x40 && bytes[1] <= 0x7e) || (bytes[1] >= 0xa1 && bytes[1] <= 0xfe))) bad("Invalid encoded character bytes");
    return value;
}
function bankId(value) { if (typeof value !== "string" || !/^[0-9a-f]{32}$/.test(value)) bad("Invalid personal-bank ID"); return value; }
function profileHash(value) { if (typeof value !== "string" || !/^[0-9a-f]{64}$/.test(value)) bad("Invalid profile fingerprint"); return value; }
function name(value) {
    if (typeof value !== "string" || /[\u0000-\u001f\u007f-\u009f]/.test(value)) bad("Bank names cannot contain control characters");
    for (const point of value) if (point.codePointAt(0) >= 0xd800 && point.codePointAt(0) <= 0xdfff) bad("Bank name contains malformed Unicode");
    const trimmed = value.trim();
    if (!trimmed || Array.from(trimmed).length > 64 || Buffer.byteLength(trimmed, "utf8") > 256) bad("Bank names must contain 1–64 characters (at most 256 UTF-8 bytes)");
    return trimmed;
}
function navigation(value) {
    const data = record(value, ["kind", "bankId", "page"]);
    if (!["fixed", "favourites", "custom"].includes(data.kind) || !Number.isSafeInteger(data.page) || data.page < 0) bad("Invalid personal-bank navigation");
    if (data.kind === "custom") bankId(data.bankId); else if (data.bankId !== null) bad("Unexpected navigation bank ID");
    if (data.kind !== "favourites" && data.page !== 0) bad("Only favourites have multiple personal pages");
    return {kind: data.kind, bankId: data.bankId, page: data.page};
}
function validateNavigation(nav, state) {
    if (nav.kind === "custom" && !state.banks.some(bank => bank.id === nav.bankId)) fail("PERSONAL_BANK_TARGET_MISSING", "Personal bank no longer exists");
    if (nav.kind === "favourites" && nav.page >= Math.max(1, Math.ceil(state.favourites.length / 12))) bad("Favourite page is out of range");
}
function emptyPersonalProfile() { return freeze({revision: 0, favourites: [], banks: [], navigation: {kind: "fixed", bankId: null, page: 0}}); }
function captureProfile(value) {
    const data = record(value, ["revision", "favourites", "banks", "navigation"]);
    if (!Number.isSafeInteger(data.revision) || data.revision < 0) bad("Invalid personal-bank revision");
    const favourites = captureFavouriteKeys(data.favourites);
    const banks = dense(data.banks, 64).map(value => {
        const bank = record(value, ["id", "name", "slots"]), slots = dense(bank.slots, 13);
        if (slots.length !== 12 || name(bank.name) !== bank.name) bad("Bank needs a canonical name and twelve slots");
        return {id: bankId(bank.id), name: bank.name, slots: slots.map(value => value === null ? null : key(value))};
    });
    if (new Set(banks.map(bank => bank.id)).size !== banks.length || new Set(banks.map(bank => bank.name)).size !== banks.length) bad("Duplicate bank ID or name");
    const result = {revision: data.revision, favourites, banks, navigation: navigation(data.navigation)};
    validateNavigation(result.navigation, result);
    return freeze(result);
}
function validatePersonalPreferences(value) {
    if (value === undefined) return freeze({version: 1, profiles: {}});
    const root = record(value, ["version", "profiles"]);
    if (root.version !== 1) bad("Unsupported personal-bank preference version");
    const profiles = record(root.profiles), entries = Object.entries(profiles);
    if (entries.length > 32) fail(LIMIT, "At most 32 personal-bank profiles can be remembered");
    const result = {version: 1, profiles: Object.fromEntries(entries.map(([hash, value]) => [profileHash(hash), captureProfile(value)]))};
    if (Buffer.byteLength(JSON.stringify(result), "utf8") > 4 * 1024 * 1024) fail(LIMIT, "Personal-bank preferences exceed 4 MiB");
    return freeze(result);
}
const schemas = {
    favouriteAdd: ["type", "key"], favouriteRemove: ["type", "key"], createBank: ["type", "name"],
    clearFavourites: ["type", "sourceFavourites"],
    transferFavourites: ["type", "mode", "name", "sourceSlots"],
    renameBank: ["type", "bankId", "name"], deleteBank: ["type", "bankId"], moveBank: ["type", "bankId", "delta"],
    reorderBank: ["type", "bankId", "targetBankId", "position"],
    reorderFavourite: ["type", "key", "targetKey", "position"],
    reorderSlots: ["type", "bankId", "fromSlot", "toSlot", "sourceSlots"],
    assignSlot: ["type", "bankId", "slot", "key"], navigate: ["type", "navigation"]
};
function captureFavouriteKeys(value) {
    const favourites = dense(value, 1024).map(key);
    if (new Set(favourites).size !== favourites.length) bad("Duplicate favourite identity");
    return favourites;
}
function captureFavouriteSlots(favourites) {
    return freeze(Array.from({length: 12}, (_, index) => favourites[index] ?? null));
}
function captureSlotRow(value) {
    const slots = dense(value, 12);
    if (slots.length !== 12) bad("Expected exactly F1–F12");
    return slots.map(value => value === null ? null : key(value));
}
function slotIndex(value) {
    if (!Number.isInteger(value) || value < 0 || value > 11) bad("Slot must be F1–F12");
    return value;
}
function capturePersonalOperation(value) {
    const fields = record(value);
    if (typeof fields.type !== "string" || !Object.hasOwn(schemas, fields.type)) bad("Unknown personal-bank operation");
    const data = record(value, schemas[fields.type]), op = {type: data.type};
    if (Object.hasOwn(data, "bankId")) op.bankId = bankId(data.bankId);
    if (Object.hasOwn(data, "name")) op.name = name(data.name);
    if (Object.hasOwn(data, "key")) op.key = data.type === "assignSlot" && data.key === null ? null : key(data.key);
    if (data.type === "assignSlot") op.slot = slotIndex(data.slot);
    if (data.type === "clearFavourites") op.sourceFavourites = captureFavouriteKeys(data.sourceFavourites);
    if (data.type === "reorderSlots") {
        op.fromSlot = slotIndex(data.fromSlot);
        op.toSlot = slotIndex(data.toSlot);
        op.sourceSlots = captureSlotRow(data.sourceSlots);
        if (op.sourceSlots[op.fromSlot] === null) bad("Choose a slot with a glyph to move");
    }
    if (data.type === "moveBank") { if (data.delta !== -1 && data.delta !== 1) bad("Move a bank up or down one position"); op.delta = data.delta; }
    if (Object.hasOwn(data, "position")) {
        if (data.position !== "before" && data.position !== "after") bad("Invalid reorder position");
        op.position = data.position;
    }
    if (data.type === "reorderBank") op.targetBankId = bankId(data.targetBankId);
    if (data.type === "reorderFavourite") op.targetKey = key(data.targetKey);
    if (data.type === "navigate") op.navigation = navigation(data.navigation);
    if (data.type === "transferFavourites") {
        if (data.mode !== "copy" && data.mode !== "cut") bad("Invalid Favorites transfer mode");
        op.mode = data.mode;
        op.sourceSlots = captureSlotRow(data.sourceSlots);
    }
    return freeze(op);
}
const MAX_NAMED_BANKS = 12;

function reorder(items, from, target, position) {
    if (from < 0 || target < 0) fail("PERSONAL_BANK_TARGET_MISSING", "A favorite being reordered no longer exists");
    if (from === target) return;
    const insertion = target + Number(position === "after") - Number(from < target);
    const [item] = items.splice(from, 1);
    items.splice(insertion, 0, item);
}

function reducePersonalBanks(value, input, {createBankId, lookupEntry} = {}) {
    const before = captureProfile(value), op = capturePersonalOperation(input);
    const state = {revision: before.revision, favourites: [...before.favourites], banks: before.banks.map(bank => ({...bank, slots: [...bank.slots]})), navigation: {...before.navigation}};
    if ((op.type === "favouriteAdd" || op.type === "assignSlot") && op.key !== null && lookupEntry && !lookupEntry(op.key)) bad("Character is not declared by this profile");
    let index = -1;
    if (Object.hasOwn(op, "bankId")) {
        index = state.banks.findIndex(bank => bank.id === op.bankId);
        if (index < 0) fail("PERSONAL_BANK_TARGET_MISSING", "Personal bank no longer exists");
    }
    const transferSlots = op.type === "transferFavourites" ? captureFavouriteSlots(before.favourites) : null;
    if (transferSlots && !isDeepStrictEqual(transferSlots, op.sourceSlots))
        fail("PERSONAL_BANK_CONFLICT", "Favorites F1–F12 changed. Start the transfer again to use the current row.");
    if (Object.hasOwn(op, "name") && state.banks.some((bank, i) => i !== index && bank.name === op.name)) bad("A bank with this name already exists");
    switch (op.type) {
        case "favouriteAdd": if (!state.favourites.includes(op.key)) { if (state.favourites.length === 1024) fail(LIMIT, "At most 1,024 favourites per profile"); state.favourites.push(op.key); } break;
        case "favouriteRemove": state.favourites = state.favourites.filter(key => key !== op.key); break;
        case "clearFavourites":
            if (!state.favourites.length) break;
            if (!isDeepStrictEqual(state.favourites, op.sourceFavourites))
                fail("PERSONAL_BANK_CONFLICT", "Favorites changed. Confirm again to clear the current bank.");
            state.favourites = [];
            break;
        case "reorderFavourite": reorder(state.favourites, state.favourites.indexOf(op.key), state.favourites.indexOf(op.targetKey), op.position); break;
        case "createBank":
        case "transferFavourites": {
            if (state.banks.length >= MAX_NAMED_BANKS) fail(LIMIT, `At most ${MAX_NAMED_BANKS} named favorites per profile`);
            let id;
            for (let attempt = 0; attempt < 3; attempt++) { id = bankId(createBankId()); if (!state.banks.some(bank => bank.id === id)) break; id = null; }
            if (!id) fail(LIMIT, "Unable to allocate a unique bank ID");
            state.banks.push({id, name: op.name, slots: transferSlots || Array(12).fill(null)});
            if (op.mode === "cut") state.favourites = state.favourites.slice(12);
            break;
        }
        case "renameBank": state.banks[index].name = op.name; break;
        case "deleteBank": state.banks.splice(index, 1); if (state.navigation.kind === "custom" && state.navigation.bankId === op.bankId) state.navigation = {kind: "favourites", bankId: null, page: 0}; break;
        case "moveBank": { const target = index + op.delta; if (target >= 0 && target < state.banks.length) [state.banks[index], state.banks[target]] = [state.banks[target], state.banks[index]]; break; }
        case "reorderBank": reorder(state.banks, index, state.banks.findIndex(bank => bank.id === op.targetBankId), op.position); break;
        case "reorderSlots": {
            const slots = [...op.sourceSlots];
            const [glyph] = slots.splice(op.fromSlot, 1);
            slots.splice(op.toSlot, 0, glyph);
            if (isDeepStrictEqual(state.banks[index].slots, slots)) break;
            if (!isDeepStrictEqual(state.banks[index].slots, op.sourceSlots))
                fail("PERSONAL_BANK_CONFLICT", "Bank slots changed. Start the move again.");
            state.banks[index].slots = slots;
            break;
        }
        case "assignSlot": state.banks[index].slots[op.slot] = op.key; break;
        case "navigate": validateNavigation(op.navigation, state); state.navigation = {...op.navigation}; break;
    }
    if (state.navigation.kind === "favourites") state.navigation.page = Math.min(state.navigation.page, Math.max(0, Math.ceil(state.favourites.length / 12) - 1));
    if (isDeepStrictEqual(state, before)) return {changed: false, state: before};
    if (state.revision === Number.MAX_SAFE_INTEGER) fail(LIMIT, "Personal-bank revision exhausted");
    state.revision++;
    return {changed: true, state: freeze(state)};
}
function resolvePersonalEntry(value, catalog) {
    const encoded = key(value), bytes = [...Buffer.from(encoded, "hex")], entry = catalog.all.find(entry => entry.key === encoded) || null;
    return freeze({key: encoded, bytes, entry, available: !!entry?.available, reason: entry ? entry.reason : "UNMAPPED_CHARACTER"});
}
module.exports = {emptyPersonalProfile, capturePersonalOperation, validatePersonalPreferences, reducePersonalBanks, resolvePersonalEntry,
    capturePersonalProfile: captureProfile, capturePersonalRecord: record, validatePersonalProfileHash: profileHash,
    captureFavouriteKeys, captureFavouriteSlots, captureSlotRow, MAX_NAMED_BANKS};
