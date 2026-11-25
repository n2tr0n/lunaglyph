const {fail, freeze} = require("./util");
const {hasUmingHK, isPrivateSlot, observedPolicy, compatibleMapping} = require("./supplement-policy");
const {createChooserGroups} = require("./chooser-categories");

const CHARACTER_BANK_GROUPS = freeze([
    {id: "blocks", label: "Blocks"}, {id: "lines", label: "Lines/frames"},
    {id: "triangles", label: "Triangles/diagonals"}, {id: "symbols", label: "Shapes/symbols"},
    {id: "punctuation", label: "Punctuation/brackets"}, {id: "ascii", label: "ASCII"},
    {id: "all", label: "All characters"}
].map(group => freeze(group)));
const DRAWING_GROUP_IDS = CHARACTER_BANK_GROUPS.slice(0, 6).map(group => group.id);
const ALL_SCRIPT_FILTERS = freeze({all: "All characters", han: "Han characters", hiragana: "Hiragana", katakana: "Katakana", bopomofo: "Bopomofo", other: "Other characters"});
const BLOCK_HORIZONTAL = [0x2581,0x2582,0x2583,0x2584,0x2585,0x2586,0x2587,0x2588,0x2580,0x2594,0xffe3];
const BLOCK_VERTICAL = [0x258f,0x258e,0x258d,0x258c,0x258b,0x258a,0x2589,0x2588,0x2595];
function scriptOf(entry) {
    const p = entry.unicode.codePointAt(0);
    if ((p >= 0x3400 && p <= 0x4dbf) || (p >= 0x4e00 && p <= 0x9fff) || (p >= 0xf900 && p <= 0xfaff) || (p >= 0x20000 && p <= 0x2ffff) || (p >= 0x30000 && p <= 0x323af)) return "han";
    if (p >= 0x3040 && p <= 0x309f) return "hiragana";
    if ((p >= 0x30a0 && p <= 0x30ff) || (p >= 0x31f0 && p <= 0x31ff) || (p >= 0xff66 && p <= 0xff9f)) return "katakana";
    if ((p >= 0x3100 && p <= 0x312f) || (p >= 0x31a0 && p <= 0x31bf)) return "bopomofo";
    return "other";
}

function drawingCategory(entry) {
    const point = entry.unicode.codePointAt(0);
    if ((point >= 0x2580 && point <= 0x259f) || point === 0xffe3) return 0;
    if ((point >= 0x25e2 && point <= 0x25e5) || (point >= 0x2571 && point <= 0x2573)) return 2;
    if (point >= 0x2500 && point <= 0x257f) return 1;
    if ((point >= 0x2190 && point <= 0x21ff) || (point >= 0x2200 && point <= 0x23ff) || (point >= 0x25a0 && point <= 0x25ff)) return 3;
    if ((point >= 0x2000 && point <= 0x206f) || (point >= 0x3000 && point <= 0x303f) || (point >= 0xff01 && point <= 0xff65)) return 4;
    if (entry.width === 1 && point >= 0x20 && point <= 0x7e) return 5;
    return -1;
}

function createCharacterCatalog({profile, glyphStatus, rendering}) {
    const policyId = rendering?.supplement?.policyId;
    const boundPolicy = compatibleMapping(policyId, profile.id, profile.fingerprint) ? policyId : null;
    const all = profile.entries().map(entry => {
        const status = glyphStatus([...entry.bytes]);
        if (!status || typeof status.available !== "boolean" || status.reason !== (status.available ? null : "MISSING_GLYPH")) fail("INVALID_GLYPH_STATUS", "Invalid glyph availability");
        return {...entry, bytes: [...entry.bytes], key: Buffer.from(entry.bytes).toString("hex"), ...status,
            ...(status.available && isPrivateSlot(boundPolicy,entry) ? {privateSlot:true} : {})};
    });
    const groups = {};
    for (let category = 0; category < DRAWING_GROUP_IDS.length; category++) {
        groups[DRAWING_GROUP_IDS[category]] = all.filter(entry => entry.available && drawingCategory(entry) === category)
            .sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
    }
    const identity = points => points.flatMap(point => all.filter(entry => entry.available && entry.unicode.codePointAt(0) === point));
    const blockEntries = [identity(BLOCK_HORIZONTAL), identity(BLOCK_VERTICAL)];
    if (blockEntries.some(entries => entries.length > 12)) fail("INVALID_BANK_LAYOUT", "Block orientation has more encoded identities than its twelve bank slots");
    const blockBanks = blockEntries.map(entries => freeze([...entries, ...Array(12 - entries.length).fill(null)]));
    groups.blocks = freeze(blockBanks.flat());
    const scripts = Object.fromEntries(Object.keys(ALL_SCRIPT_FILTERS).slice(1).map(script => [script, freeze(all.filter(entry => scriptOf(entry) === script))]));
    scripts.all = freeze(all.slice());
    const hkKeys = hasUmingHK(boundPolicy)
        ? new Set(observedPolicy(policyId).pairs.filter(row => row[3] === "umingHK").map(([a,b]) => Buffer.of(a,b).toString("hex")))
        : new Set();
    const umingHK = freeze(all.filter(entry => entry.available && hkKeys.has(entry.key)));
    const drawing = DRAWING_GROUP_IDS.flatMap(id => groups[id]).filter(Boolean).filter((entry, index, allEntries) => allEntries.findIndex(other => other.key === entry.key) === index);
    const chooserGroups = createChooserGroups(all, scripts, drawingCategory, umingHK);
    return freeze({profileHash: profile.fingerprint, all, drawing, groups, blockBanks, scripts, umingHK, chooserGroups,
        privateSlots: all.filter(entry => entry.privateSlot)});
}

function pageOf(entries, page, size) {
    const totalPages = Math.ceil(entries.length / size);
    if (!Number.isSafeInteger(page) || page < 0 || page >= Math.max(1, totalPages)) fail("INVALID_BANK_PAGE", "Page is outside this character group");
    return freeze({page, totalPages, entries: entries.slice(page * size, (page + 1) * size)});
}
const bankPage = (entries, page) => pageOf(entries, page, 12);
const gridPage = (entries, page) => pageOf(entries, page, 96);

function locateEntry(entries, key) {
    const index = entries.findIndex(entry => entry?.key === key);
    return index < 0 ? null : freeze({bankPage: Math.floor(index / 12), slot: index % 12, gridPage: Math.floor(index / 96)});
}
function stepPage(page, delta, totalPages) {
    if (!Number.isSafeInteger(totalPages) || totalPages < 0 || !Number.isSafeInteger(page) || page < 0 || page >= Math.max(1, totalPages) || !Number.isSafeInteger(delta)) fail("INVALID_BANK_PAGE", "Invalid page navigation");
    if (!totalPages) return 0;
    return ((page + delta % totalPages) % totalPages + totalPages) % totalPages;
}
function builtInBank(catalog, id) {
    if (id === "all") return catalog.privateSlots?.length ? catalog.all.filter(entry => !entry.privateSlot) : catalog.all;
    if (id === "uming-hk") return catalog.umingHK || [];
    if (id === "private-slots") return catalog.privateSlots || [];
    return catalog.chooserGroups[id];
}
module.exports = {CHARACTER_BANK_GROUPS, ALL_SCRIPT_FILTERS, scriptOf, createCharacterCatalog, builtInBank, bankPage, gridPage, locateEntry, stepPage};
