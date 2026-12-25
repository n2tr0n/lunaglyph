const {fail, hash, freeze} = require("./util");

function validPair(bytes) {
    return bytes.length === 2 && bytes[0] >= 0x81 && bytes[0] <= 0xfe &&
        ((bytes[1] >= 0x40 && bytes[1] <= 0x7e) || (bytes[1] >= 0xa1 && bytes[1] <= 0xfe));
}

function createProfile(definition = {}) {
    if (!definition || typeof definition !== "object" || Array.isArray(definition)) fail("INVALID_PROFILE", "Invalid profile definition");
    const {id, pairs, picker} = definition;
    if (typeof id !== "string" || !/^[a-z0-9-]{1,80}$/.test(id) || !pairs || Array.isArray(pairs) || typeof pairs !== "object") fail("INVALID_PROFILE", "Invalid profile definition");
    const entries = new Map();
    const exact = new Map();
    for (const [key, unicode] of Object.entries(pairs)) {
        const bytes = /^[0-9a-f]{4}$/i.test(key) ? Array.from(Buffer.from(key, "hex")) : [];
        const points = typeof unicode === "string" ? Array.from(unicode) : [];
        const point = points.length === 1 ? points[0].codePointAt(0) : -1;
        if (!validPair(bytes) || point < 0 || (point >= 0xd800 && point <= 0xdfff) || entries.has(key.toLowerCase())) fail("INVALID_PROFILE", "Invalid or duplicate mapping definition");
        entries.set(key.toLowerCase(), freeze({bytes, unicode, width: 2}));
        const candidates = exact.get(unicode) || [];
        candidates.push(bytes);
        exact.set(unicode, candidates);
    }
    if (!Array.isArray(picker) || picker.length !== 10 || new Set(picker).size !== 10 || picker.some(key => !entries.has(key))) fail("INVALID_PROFILE", "Picker must identify ten distinct mapped pairs");
    const choices = freeze(picker.map(key => entries.get(key)));
    const exactBytes = new Map();
    for (const [unicode, candidates] of exact) {
        candidates.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        exactBytes.set(unicode, freeze([...candidates[0]]));
    }
    const normalized = {id, pairs: Object.fromEntries(Array.from(entries).sort(([a], [b]) => a.localeCompare(b)).map(([key, entry]) => [key, entry.unicode])), picker: [...picker]};
    const inventory = freeze([
        ...Array.from({length: 95}, (_, i) => ({bytes: [i + 0x20], unicode: String.fromCharCode(i + 0x20), width: 1})),
        ...Array.from(entries).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([, entry]) => entry)
    ]);
    return Object.freeze({
        id,
        fingerprint: hash(JSON.stringify(normalized)),
        picker: () => choices,
        entries: () => inventory,
        encodeExact(text) {
            if (typeof text !== "string" || Array.from(text).length !== 1) return null;
            const point = text.codePointAt(0);
            if (point >= 0xd800 && point <= 0xdfff) return null;
            if (point >= 0x20 && point <= 0x7e) return freeze([point]);
            const bytes = exactBytes.get(text);
            return bytes ? freeze([...bytes]) : null;
        },
        lookup(bytes) {
            if (!Array.isArray(bytes) || bytes.some(b => !Number.isInteger(b) || b < 0 || b > 255)) return null;
            if (bytes.length === 1 && bytes[0] >= 0x20 && bytes[0] <= 0x7e) return freeze({bytes: [...bytes], unicode: String.fromCharCode(bytes[0]), width: 1});
            if (!validPair(bytes)) return null;
            return entries.get(Buffer.from(bytes).toString("hex")) || null;
        }
    });
}
module.exports = {createProfile};
