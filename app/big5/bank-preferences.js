const {fail, freeze} = require("./util");
const BANK_GROUP_IDS = Object.freeze(["blocks", "lines", "triangles", "symbols", "punctuation", "ascii", "all"]);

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
function validateBankNavigation(value, {pageCounts} = {}) {
    const record = dataRecord(value, ["group", "pages"]);
    if (!BANK_GROUP_IDS.includes(record.group)) fail("INVALID_BANK_NAVIGATION", "Unknown character category");
    record.pages = dataRecord(record.pages, BANK_GROUP_IDS);
    for (const key of BANK_GROUP_IDS) {
        const page = record.pages[key], maximum = pageCounts ? Math.max(1, pageCounts[key]) : 1657;
        if (!Number.isSafeInteger(maximum) || maximum < 1 || maximum > 1657 || !Number.isSafeInteger(page) || page < 0 || page >= maximum) fail("INVALID_BANK_NAVIGATION", "Character bank page is out of range");
    }
    return freeze(record);
}
function validateBankPreferences(value) {
    if (value === undefined) return freeze({version: 1, profiles: {}});
    const record = dataRecord(value, ["version", "profiles"]);
    if (record.version !== 1 || !record.profiles || typeof record.profiles !== "object" || Array.isArray(record.profiles) || ![Object.prototype, null].includes(Object.getPrototypeOf(record.profiles))) fail("INVALID_BANK_NAVIGATION", "Malformed saved character-bank preferences");
    const keys = Reflect.ownKeys(record.profiles);
    if (keys.length > 32) fail("INVALID_BANK_NAVIGATION", "Too many saved character-bank profiles");
    const profiles = dataRecord(record.profiles, keys);
    for (const key of keys) { validateProfileHash(key); profiles[key] = validateBankNavigation(profiles[key]); }
    return freeze({version: 1, profiles});
}
module.exports = {BANK_GROUP_IDS, dataRecord, validateProfileHash, validateBankNavigation, validateBankPreferences};
