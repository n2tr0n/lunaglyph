const test = require("node:test");
const assert = require("node:assert/strict");
const {createProfile} = require("../../app/big5/profile");
const {profile, profileData, assertRetiredPrivateKeys} = require("./helpers");
const banks = require("../../app/big5/character-banks");
const {isRetiredPrivatePair} = require("../../app/big5/supplement-policy");
function catalog(p = profile(), glyphStatus = () => ({available: true, reason: null})) {
    assert.equal(typeof banks.createCharacterCatalog, "function", "byte-first catalog must be implemented");
    return banks.createCharacterCatalog({profile: p, glyphStatus});
}

test("picker types expose shared Han forms and previously hidden symbols", () => {
    const {chooserGroups} = catalog(createProfile(require("../../app/big5/data/ruby-uao-v1.json")));
    for (const [id, characters] of Object.entries({
        traditional: "學國山", simplified: "学国山", kanji: "峠働学山",
        cantonese: "嘅冇佢", hokkien: "袂毋佮", hakka: "佢係恁毋", "han-shapes": "口田井川",
        greek: "αΩ", cyrillic: "ЖЯ", "accented-latin": "éü", numbers: "①⑴㈠Ⅳ",
        radicals: "⺀⺗", bopomofo: "ㄅˊˇˋ˙"
    })) {
        const glyphs = new Set((chooserGroups[id] ?? []).map(entry => entry.unicode));
        for (const glyph of characters) assert.ok(glyphs.has(glyph), `${id} contains ${glyph}`);
    }
    assert.ok(!chooserGroups.other.some(entry => "αЖé①⺗".includes(entry.unicode)));
    assert.ok(!chooserGroups.han.some(entry => entry.unicode === "𠊎"));
    assert.ok(chooserGroups.han.some(entry => entry.unicode === "〇"));
    for (const type of ["simplified", "kanji"]) {
        const aliases = chooserGroups[type].filter(entry => entry.unicode === "学").map(entry => entry.key);
        assert.deepEqual(aliases, ["88d4", "9261"]);
    }
});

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

test("retired glyph bytes remain mapped but unavailable and are not offered in chooser categories", () => {
    const {createPttDigitProfile}=require("../../app/big5/profile-config");
    const profile=createPttDigitProfile(require("../../app/big5/data/ruby-uao-v1.json"));
    const retired = new Set(profile.entries().filter(isRetiredPrivatePair)
        .map(entry => Buffer.from(entry.bytes).toString("hex")));
    assertRetiredPrivateKeys([...retired]);
    const c = banks.createCharacterCatalog({profile, glyphStatus: bytes => {
        const key = Buffer.from(bytes).toString("hex"), available = !retired.has(key);
        return {available, reason: available ? null : "MISSING_GLYPH"};
    }});
    for (const key of retired) {
        assert.ok(c.all.some(entry => entry.key === key), `${key} remains byte-mapped`);
        assert.equal(c.all.find(entry => entry.key === key).available, false);
        assert.ok(!Object.values(c.chooserGroups).flat().some(entry => entry.key === key));
    }
    assert.ok(banks.builtInBank(c, "all").every(entry => !retired.has(entry.key)));
    assert.equal(Object.hasOwn(c, "umingHK"), false);
    const slots=banks.createCharacterCatalog({profile,glyphStatus:()=>({available:true,reason:null}),
        rendering:{supplement:{policyId:"observed-ptt-digits-defined-private-slots-v1"}}});
    assert.equal(slots.privateSlots.length,151);
    assert.ok(slots.privateSlots.every(e=>e.available&&e.privateSlot&&e.width===2));
});

test("named chooser categories cover both full profiles by exact key except blank slots and retired pairs", () => {
    const definition = require("../../app/big5/data/ruby-uao-v1.json");
    const {createPttDigitProfile} = require("../../app/big5/profile-config");
    for (const [profile, policy] of [[createProfile(definition), null], [createPttDigitProfile(definition), "observed-ptt-digits-defined-private-slots-v1"]]) {
        const c = banks.createCharacterCatalog({profile, rendering: {supplement: {policyId: policy}},
            glyphStatus: bytes => bytes[0] === 0xa4 ? {available: false, reason: "MISSING_GLYPH"} : {available: true, reason: null}});
        assert.ok(c.chooserGroups, "expected named chooser categories");
        const seen = new Set();
        for (const list of Object.values(c.chooserGroups)) {
            assert.equal(new Set(list.map(e => e.key)).size, list.length);
            for (const entry of list) { assert.equal(!!entry.privateSlot, false); seen.add(entry.key); }
        }
        const retired = new Set(profile.entries().filter(isRetiredPrivatePair)
            .map(entry => Buffer.from(entry.bytes).toString("hex")));
        assert.deepEqual(seen, new Set(c.all.filter(e => !e.privateSlot && !retired.has(e.key)).map(e => e.key)));
        assert.equal(c.chooserGroups.han.find(e => e.key === "a440").available, false);
        const drawing = c.chooserGroups.drawing.map(e => e.key);
        for (const id of ["blocks", "lines", "triangles"]) for (const entry of c.groups[id].filter(Boolean)) assert.ok(drawing.includes(entry.key), entry.key);
        for (const key of ["9d53", "a1b3"]) assert.ok(drawing.includes(key), key);
        const ordered = ["a262", "a277", "a2ac", "a1b3", "a140", "a150"].map(key => drawing.indexOf(key));
        assert.ok(ordered.every((index, i) => index >= 0 && (!i || index > ordered[i - 1])), `incorrect drawing order: ${ordered}`);
        const arrows = c.chooserGroups.arrows.map(e => e.key);
        assert.ok(arrows.includes("9d41") && arrows.includes("a1f7"));
        assert.ok(arrows.indexOf("a1f7") < arrows.indexOf("a1f9"));
        assert.ok(c.chooserGroups.fullwidth.some(e => e.unicode === "Ａ"));
        assert.ok(!c.chooserGroups.punctuation.some(e => e.unicode === "Ａ"));
    }
});

test("Drawing category priority, edges and byte ordering are explicit and aliases are not deduplicated", () => {
    const data = profileData();
    Object.assign(data.pairs, {a140: "\u257f", a141: "\u2580", a142: "\u259f", a143: "\u25e2", a144: "\uffe3",
        a145: "\u2190", a146: "\u21ff", a147: "\u2200", a148: "\u23ff", a149: "\u25a0", a14a: "\u25ff",
        a14b: "\u2000", a14c: "\u206f", a14d: "\u3000", a14e: "\u303f", a14f: "\uff01", a150: "\uff65",
        a151: "\u218f", a152: "\u2400", a153: "\u3040", a154: "\uff66", a155: "\u2580"});
    const c = catalog(createProfile(data));
    assert.deepEqual(c.groups.blocks.filter(Boolean).map(e => e.key).filter(key => key.startsWith("a14") || key === "a155"), ["a141", "a155", "a144"]);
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
        ["blocks", "Blocks"], ["lines", "Lines/frames"], ["triangles", "Triangles/diagonals"],
        ["symbols", "Shapes/symbols"], ["punctuation", "Punctuation/brackets"], ["ascii", "ASCII"], ["all", "All characters"]
    ]);
    assert.deepEqual(Object.keys(c.groups), ["blocks", "lines", "triangles", "symbols", "punctuation", "ascii"]);
    assert.deepEqual(c.groups.triangles.filter(e => ["a140", "a141"].includes(e.key)).map(e => e.key), ["a140", "a141"]);
    assert.ok(Object.isFrozen(c.groups) && Object.values(c.groups).every(Object.isFrozen));
    assert.deepEqual(c.drawing, [...new Map(Object.values(c.groups).flat().filter(Boolean).map(entry => [entry.key, entry])).values()]);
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
    assert.equal(second.groups.blocks.length, 24);
    assert.equal(second.groups.blocks.some(Boolean), false, "all-unavailable block padding is not a usable initial bank");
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

test("blocks expose two fixed orientation banks and script inventories preserve aliases", () => {
    const data = profileData();
    let replacement = 0xe000;
    for (const [key, value] of Object.entries(data.pairs)) if (/[\u2580-\u259f\uffe3]/u.test(value)) data.pairs[key] = String.fromCodePoint(replacement++);
    Object.assign(data.pairs, {a140:"\u2581", a141:"\u2582", a142:"\u2583", a143:"\u2584", a144:"\u2585", a145:"\u2586", a146:"\u2587", a147:"\u2588", a148:"\u2580", a149:"\u2594", a14a:"\uffe3", a14b:"\u258f", a14c:"\u258e", a14d:"\u258d", a14e:"\u258c", a14f:"\u258b", a150:"\u258a", a151:"\u2589", a152:"\u2595", a153:"\u2593", a154:"\u2593", a155:"\u2591", a156:"\u2592", a157:"\u2596", a158:"\u259f", a159:"\u2588", a15a:"\u2595"});
    const c = catalog(createProfile(data));
    assert.equal(banks.CHARACTER_BANK_GROUPS[0].label, "Blocks");
    assert.equal(c.groups.blocks.length, 24);
    assert.deepEqual(c.blockBanks.map(page => page.filter(Boolean).map(e => e && e.unicode)), [
        ["▁","▂","▃","▄","▅","▆","▇","█","█","▀","▔","￣"],
        ["▏","▎","▍","▌","▋","▊","▉","█","█","▕","▕"]
    ]);
    assert.ok(c.blockBanks.every(page => page.length === 12));
    assert.ok(!c.groups.blocks.some(e => e && [0x2591,0x2592,0x2593,0x2596,0x2597,0x2598,0x2599,0x259a,0x259b,0x259c,0x259d,0x259e,0x259f].includes(e.unicode.codePointAt(0))));
    assert.deepEqual(c.scripts.han.filter(e => e.unicode === "十").map(e => e.key), ["a2cc","a451"]);
    assert.ok(Object.isFrozen(banks.ALL_SCRIPT_FILTERS));
    assert.deepEqual(Object.keys(banks.ALL_SCRIPT_FILTERS), ["all","han","hiragana","katakana","bopomofo","other"]);
    const filtered = c.scripts.han.concat(c.scripts.hiragana,c.scripts.katakana,c.scripts.bopomofo,c.scripts.other);
    assert.equal(new Set(filtered.map(e => e.key)).size, c.all.length);
});

test("pinned block banks sort by increasing fill size rather than encoded-byte order", () => {
    const c = catalog(createProfile(require("../../app/big5/data/ruby-uao-v1.json")));
    assert.deepEqual(c.blockBanks.map(page => page.map(entry => entry?.unicode || null)), [
        ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█", "▔", "￣", null, null],
        ["▏", "▎", "▍", "▌", "▋", "▊", "▉", "█", "▕", null, null, null]
    ]);
});

test("script scalar ranges are partitioned explicitly and oversized block aliases fail without loss", () => {
    for (const [point, script] of [[0x3400,"han"],[0x4dbf,"han"],[0x4e00,"han"],[0x9fff,"han"],[0xf900,"han"],[0xfaff,"han"],[0x20000,"han"],[0x2ffff,"han"],[0x30000,"han"],[0x323af,"han"],
        [0x3040,"hiragana"],[0x309f,"hiragana"],[0x30a0,"katakana"],[0x30ff,"katakana"],[0x31f0,"katakana"],[0x31ff,"katakana"],[0xff66,"katakana"],[0xff9f,"katakana"],
        [0x3100,"bopomofo"],[0x312f,"bopomofo"],[0x31a0,"bopomofo"],[0x31bf,"bopomofo"],[0x303f,"other"],[0x3130,"other"]]) {
        assert.equal(banks.scriptOf({unicode: String.fromCodePoint(point)}), script, `U+${point.toString(16)}`);
    }
    const data = profileData();
    for (let i = 0; i < 13; i++) data.pairs[(0xa640 + i).toString(16)] = "\u2581";
    assert.throws(() => catalog(createProfile(data)), {code: "INVALID_BANK_LAYOUT"});
});
