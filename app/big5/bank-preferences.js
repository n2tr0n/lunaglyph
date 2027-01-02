const {fail, freeze} = require("./util");
const {CHOOSER_GROUPS} = require("./chooser-categories");
const LEGACY_STRUCTURAL_IDS = Object.freeze(["blocks", "lines", "triangles"]);
const SHARED_GROUP_IDS = Object.freeze(["symbols", "punctuation", "ascii", "all"]);
const V2_GROUP_IDS = Object.freeze(["drawing", ...SHARED_GROUP_IDS]);
const SPECIAL_BANK_IDS = Object.freeze(["private-slots"]);
const V4_GROUP_IDS = Object.freeze(["drawing", "arrows", "punctuation", "ascii", "fullwidth", "math", "decorative",
    "han", "hiragana", "katakana", "bopomofo", "other", "all", "private-slots"]);
const V3_GROUP_IDS = Object.freeze([...V4_GROUP_IDS, "uming-hk"]);
const BANK_GROUP_IDS = Object.freeze([...CHOOSER_GROUPS.map(({id}) => id), "all", "private-slots"]);
const LEGACY_GROUP_IDS = Object.freeze([...LEGACY_STRUCTURAL_IDS, ...SHARED_GROUP_IDS]);

function dataRecord(value, keys) {
    if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_BANK_NAVIGATION", "Navigation requires a plain data record");
    const fields = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_BANK_NAVIGATION", "Unexpected or accessor navigation fields");
    return Object.fromEntries(keys.map(key => [key, fields[key].value]));
}
function validateProfileHash(value) {
    if (typeof value !== "string" || !/^[0-9a-f]{64}$/.test(value)) fail("INVALID_BANK_NAVIGATION", "Invalid profile fingerprint");
    return value;
}
function captureNavigation(value, ids, pageCounts) {
    const record = dataRecord(value, ["group", "pages"]);
    if (!ids.includes(record.group)) fail("INVALID_BANK_NAVIGATION", "Unknown character category");
    record.pages = dataRecord(record.pages, ids);
    for (const key of ids) {
        const page = record.pages[key], maximum = pageCounts ? Math.max(1, pageCounts[key]) : 1657;
        if (!Number.isSafeInteger(maximum) || maximum < 1 || maximum > 1657 || !Number.isSafeInteger(page) || page < 0 || page >= maximum) fail("INVALID_BANK_NAVIGATION", "Character bank page is out of range");
    }
    return freeze(record);
}
function validateBankNavigation(value, {pageCounts} = {}) {
    return captureNavigation(value, BANK_GROUP_IDS, pageCounts);
}
function migrateCategorizedNavigation(value, version) {
    const {group, pages} = captureNavigation(value, version === 3 ? V3_GROUP_IDS : V4_GROUP_IDS);
    const retained = Object.fromEntries(BANK_GROUP_IDS.map(id => [id, id === "other" ? 0 : (pages[id] ?? 0)]));
    return freeze({group: group === "uming-hk" ? "all" : group, pages: retained});
}
function migrateBankNavigation(value, version) {
    const {group, pages} = captureNavigation(value, version === 1 ? LEGACY_GROUP_IDS : V2_GROUP_IDS);
    if (version === 1 && pages.blocks >= 2) fail("INVALID_BANK_NAVIGATION", "Legacy Blocks page is out of range");
    return freeze({group: LEGACY_STRUCTURAL_IDS.includes(group) ? "drawing" : group === "symbols" ? "decorative" : group,
        pages: Object.fromEntries(BANK_GROUP_IDS.map(id => [id, id === "ascii" || id === "drawing" ? pages[id] ?? 0 : 0]))});
}
function validateBankPreferences(value) {
    if (value === undefined) return freeze({version: 5, profiles: {}});
    const record = dataRecord(value, ["version", "profiles"]);
    if (![1, 2, 3, 4, 5].includes(record.version) || !record.profiles || typeof record.profiles !== "object" || Array.isArray(record.profiles) || ![Object.prototype, null].includes(Object.getPrototypeOf(record.profiles))) fail("INVALID_BANK_NAVIGATION", "Malformed saved character-bank preferences");
    const keys = Reflect.ownKeys(record.profiles);
    if (keys.length > 32) fail("INVALID_BANK_NAVIGATION", "Too many saved character-bank profiles");
    const profiles = dataRecord(record.profiles, keys);
    for (const key of keys) {
        validateProfileHash(key);
        profiles[key] = record.version === 5 ? validateBankNavigation(profiles[key]) :
            record.version >= 3 ? migrateCategorizedNavigation(profiles[key], record.version) : migrateBankNavigation(profiles[key], record.version);
    }
    return freeze({version: 5, profiles});
}
module.exports = {BANK_GROUP_IDS, SPECIAL_BANK_IDS, dataRecord, validateProfileHash, validateBankNavigation, validateBankPreferences};
