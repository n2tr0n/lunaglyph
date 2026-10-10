const test = require("node:test");
const assert = require("node:assert/strict");
const {createProfile} = require("../../app/big5/profile");
const {profile, profileData} = require("./helpers");
const banks = require("../../app/big5/character-banks");
function catalog(p = profile(), glyphStatus = () => ({available: true, reason: null})) {
    assert.equal(typeof banks.createCharacterCatalog, "function", "byte-first catalog must be implemented");
    return banks.createCharacterCatalog({profile: p, glyphStatus});
}

test("enumeration retains aliases, ASCII widths and frozen byte identities without changing fingerprints", () => {
    const data = profileData(), p = createProfile(data), fingerprint = p.fingerprint;
    assert.equal(typeof p.entries, "function", "profile must enumerate encoded identities");
    const entries = p.entries();
    assert.equal(entries.length, 108);
    assert.deepEqual(entries[0], {bytes: [32], unicode: " ", width: 1});
    assert.deepEqual(entries[94], {bytes: [126], unicode: "~", width: 1});
    assert.deepEqual(entries.filter(e => e.unicode === "十").map(e => e.bytes), [[162, 204], [164, 81]]);
    assert.ok(Object.isFrozen(entries) && entries.every(e => Object.isFrozen(e) && Object.isFrozen(e.bytes)));
    data.pairs.a440 = "二";
    assert.equal(p.lookup([164, 64]).unicode, "一");
    assert.equal(p.fingerprint, fingerprint);
    assert.deepEqual(p.picker().map(e => Buffer.from(e.bytes).toString("hex")), profileData().picker);
});

test("All stays complete while Drawing excludes missing glyphs and retains distinct aliases", () => {
    const c = catalog(profile(), bytes => ({available: bytes[0] !== 164, reason: bytes[0] === 164 ? "MISSING_GLYPH" : null}));
    assert.equal(c.all.length, 108);
    assert.equal(c.profileHash, profile().fingerprint);
    assert.deepEqual(c.all.slice(0, 2).map(e => e.key), ["20", "21"]);
    assert.deepEqual(c.all.filter(e => !e.available).map(e => e.key), ["a440", "a451"]);
    assert.ok(c.drawing.every(e => e.available));
    assert.equal(c.drawing.filter(e => e.key === "a440").length, 0);
    assert.equal(new Set(c.drawing.map(e => e.key)).size, c.drawing.length);
    assert.ok(Object.isFrozen(c) && Object.isFrozen(c.all) && Object.isFrozen(c.drawing));
});

test("Drawing category priority, edges and byte ordering are explicit and aliases are not deduplicated", () => {
    const data = profileData();
    Object.assign(data.pairs, {a140: "\u257f", a141: "\u2580", a142: "\u259f", a143: "\u25e2", a144: "\uffe3",
        a145: "\u2190", a146: "\u21ff", a147: "\u2200", a148: "\u23ff", a149: "\u25a0", a14a: "\u25ff",
        a14b: "\u2000", a14c: "\u206f", a14d: "\u3000", a14e: "\u303f", a14f: "\uff01", a150: "\uff65",
        a151: "\u218f", a152: "\u2400", a153: "\u3040", a154: "\uff66", a155: "\u2580"});
    const c = catalog(createProfile(data));
    assert.deepEqual(c.groups.blocks.slice(0, 4).map(e => e.key), ["a141", "a142", "a144", "a155"]);
    assert.ok(c.groups.triangles.some(e => e.key === "a143"));
    assert.ok(c.groups.lines.some(e => e.key === "a140"));
    for (const key of ["a145", "a146", "a147", "a148", "a149", "a14a", "a14b", "a14c", "a14d", "a14e", "a14f", "a150"]) assert.ok(c.drawing.some(e => e.key === key), key);
    for (const key of ["a151", "a152", "a153", "a154"]) assert.ok(!c.drawing.some(e => e.key === key), key);
    assert.deepEqual(c.drawing.slice(-95).map(e => e.key), Array.from({length: 95}, (_, i) => (32 + i).toString(16)));
});

test("catalog exposes frozen ordered drawing groups and keeps the aggregate as their concatenation", () => {
    const data = profileData();
    Object.assign(data.pairs, {a140: "\u2571", a141: "\u25e2", a142: "\u2580", a143: "\u2190", a144: "\u2000", a145: "A"});
    const c = catalog(createProfile(data));
    assert.deepEqual(banks.CHARACTER_BANK_GROUPS.map(group => [group.id, group.label]), [
        ["blocks", "Blocks/shading"], ["lines", "Lines/frames"], ["triangles", "Triangles/diagonals"],
        ["symbols", "Shapes/symbols"], ["punctuation", "Punctuation/brackets"], ["ascii", "ASCII"], ["all", "All characters"]
    ]);
    assert.deepEqual(Object.keys(c.groups), ["blocks", "lines", "triangles", "symbols", "punctuation", "ascii"]);
    assert.deepEqual(c.groups.triangles.filter(e => ["a140", "a141"].includes(e.key)).map(e => e.key), ["a140", "a141"]);
    assert.ok(Object.isFrozen(c.groups) && Object.values(c.groups).every(Object.isFrozen));
    assert.deepEqual(c.drawing, Object.values(c.groups).flat());
});

test("bank and grid paging, wrapping, invalid direct pages and every chooser location", () => {
    const c = catalog();
    assert.deepEqual(banks.bankPage(c.all, 0).entries.map(e => e.key), ["20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "2a", "2b"]);
    assert.equal(banks.bankPage(c.all, 8).entries.length, 12);
    assert.equal(banks.bankPage(c.all, 8).totalPages, 9);
    assert.equal(banks.gridPage(c.all, 1).entries.length, 12);
    assert.equal(banks.gridPage(c.all, 1).totalPages, 2);
    assert.deepEqual(banks.bankPage([], 0), {page: 0, totalPages: 0, entries: []});
    assert.equal(banks.stepPage(0, -1, 9), 8);
    assert.equal(banks.stepPage(8, 1, 9), 0);
    assert.equal(banks.stepPage(0, 1, 0), 0);
    for (const value of [-1, 9, 0.5, "1", NaN]) assert.throws(() => banks.bankPage(c.all, value), {code: "INVALID_BANK_PAGE"});
    for (const value of [-1, 2, 0.5, "1", NaN]) assert.throws(() => banks.gridPage(c.all, value), {code: "INVALID_BANK_PAGE"});
    for (let i = 0; i < c.all.length; i++) {
        const pos = banks.locateEntry(c.all, c.all[i].key);
        assert.deepEqual(pos, {bankPage: Math.floor(i / 12), slot: i % 12, gridPage: Math.floor(i / 96)});
        assert.equal(banks.bankPage(c.all, pos.bankPage).entries[pos.slot].key, c.all[i].key);
    }
    assert.equal(banks.locateEntry(c.all, "ffff"), null);
});

test("catalogs do not leak inventory or availability between profiles", () => {
    const a = profileData(), b = profileData(); b.id = "another-v1"; b.pairs.a440 = "二";
    const first = catalog(createProfile(a)), second = catalog(createProfile(b), () => ({available: false, reason: "MISSING_GLYPH"}));
    assert.notEqual(first.profileHash, second.profileHash);
    assert.equal(second.drawing.length, 0);
    assert.equal(first.all.find(e => e.key === "a440").unicode, "一");
    assert.equal(second.all.find(e => e.key === "a440").unicode, "二");
});

test("full pinned profile covers every byte identity through banks and chooser pages, including aliases and last bank", () => {
    const p = createProfile(require("../../app/big5/data/ruby-uao-v1.json"));
    const c = catalog(p);
    assert.equal(c.all.length, 19877);
    assert.equal(banks.bankPage(c.all, 1656).totalPages, 1657);
    assert.equal(banks.bankPage(c.all, 1656).entries.length, 5);
    assert.equal(banks.gridPage(c.all, 207).entries.length, 5);
    assert.equal(banks.gridPage(c.all, 207).totalPages, 208);
    const keys = new Set();
    for (let page = 0; page < 1657; page++) {
        for (const entry of banks.bankPage(c.all, page).entries) {
            keys.add(entry.key);
            const located = banks.locateEntry(c.all, entry.key);
            assert.equal(located.bankPage, page);
            assert.ok(banks.gridPage(c.all, located.gridPage).entries.some(e => e.key === entry.key));
        }
    }
    assert.equal(keys.size, 19877);
    assert.deepEqual(c.all.filter(e => e.key === "a2cc" || e.key === "a451").map(e => [e.key, e.unicode]), [["a2cc", "十"], ["a451", "十"]]);
});
