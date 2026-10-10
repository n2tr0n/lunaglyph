const {fail, freeze} = require("./util");

const CHARACTER_BANK_GROUPS = freeze([
    {id: "blocks", label: "Blocks/shading"}, {id: "lines", label: "Lines/frames"},
    {id: "triangles", label: "Triangles/diagonals"}, {id: "symbols", label: "Shapes/symbols"},
    {id: "punctuation", label: "Punctuation/brackets"}, {id: "ascii", label: "ASCII"},
    {id: "all", label: "All characters"}
].map(group => freeze(group)));
const DRAWING_GROUP_IDS = CHARACTER_BANK_GROUPS.slice(0, 6).map(group => group.id);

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

function createCharacterCatalog({profile, glyphStatus}) {
    const all = profile.entries().map(entry => {
        const status = glyphStatus([...entry.bytes]);
        if (!status || typeof status.available !== "boolean" || status.reason !== (status.available ? null : "MISSING_GLYPH")) fail("INVALID_GLYPH_STATUS", "Invalid glyph availability");
        return {...entry, bytes: [...entry.bytes], key: Buffer.from(entry.bytes).toString("hex"), ...status};
    });
    const groups = {};
    for (let category = 0; category < DRAWING_GROUP_IDS.length; category++) {
        groups[DRAWING_GROUP_IDS[category]] = all.filter(entry => entry.available && drawingCategory(entry) === category)
            .sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
    }
    const drawing = DRAWING_GROUP_IDS.flatMap(id => groups[id]);
    return freeze({profileHash: profile.fingerprint, all, drawing, groups});
}

function pageOf(entries, page, size) {
    const totalPages = Math.ceil(entries.length / size);
    if (!Number.isSafeInteger(page) || page < 0 || page >= Math.max(1, totalPages)) fail("INVALID_BANK_PAGE", "Page is outside this character group");
    return freeze({page, totalPages, entries: entries.slice(page * size, (page + 1) * size)});
}
const bankPage = (entries, page) => pageOf(entries, page, 12);
const gridPage = (entries, page) => pageOf(entries, page, 96);

function locateEntry(entries, key) {
    const index = entries.findIndex(entry => entry.key === key);
    return index < 0 ? null : freeze({bankPage: Math.floor(index / 12), slot: index % 12, gridPage: Math.floor(index / 96)});
}
function stepPage(page, delta, totalPages) {
    if (!Number.isSafeInteger(totalPages) || totalPages < 0 || !Number.isSafeInteger(page) || page < 0 || page >= Math.max(1, totalPages) || !Number.isSafeInteger(delta)) fail("INVALID_BANK_PAGE", "Invalid page navigation");
    if (!totalPages) return 0;
    return ((page + delta % totalPages) % totalPages + totalPages) % totalPages;
}
module.exports = {CHARACTER_BANK_GROUPS, createCharacterCatalog, bankPage, gridPage, locateEntry, stepPage};
