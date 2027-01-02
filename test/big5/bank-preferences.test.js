const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const JSON5 = require("json5");
const {createBig5PreferenceStore} = require("../../app/big5/preference-store");
const pages = require("./bank-page-fixture");
const nav = (group = "drawing", all = 0) => ({group, pages: pages({all})});
const hash = "a".repeat(64), other = "b".repeat(64);
const v4Ids = ["drawing", "arrows", "punctuation", "ascii", "fullwidth", "math", "decorative",
    "han", "hiragana", "katakana", "bopomofo", "other", "all", "private-slots"];
const v4Pages = overrides => ({...Object.fromEntries(v4Ids.map(id => [id, 0])), ...overrides});
async function setup(t, preferences = {}) {
    const dir = await fs.mkdtemp("/tmp/opencode/bank-prefs-"); t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const file = path.join(dir, "preferences.json"); await fs.writeFile(file, JSON5.stringify(preferences));
    return {file, preferences, store: createBig5PreferenceStore({file, preferences})};
}

test("legacy structural pages restore to Drawing glyphs page 1 without rewriting preferences", async t => {
    for (const group of ["blocks", "lines", "triangles"]) {
        const legacy = {group, pages: {blocks: 1, lines: 2, triangles: 3, symbols: 4, punctuation: 5, ascii: 6, all: 7}};
        const {file, store} = await setup(t, {sentinel: 3, big5_character_banks: {version: 1, profiles: {[hash]: legacy}}});
        const before = await fs.readFile(file, "utf8");
        const migrated = {group: "drawing", pages: pages({ascii: 6})};
        assert.deepEqual(store.readBankNavigation(hash), migrated);
        assert.equal(await fs.readFile(file, "utf8"), before);
        migrated.pages.drawing = 1;
        await store.rememberBankNavigation(hash, migrated);
        const disk = JSON5.parse(await fs.readFile(file, "utf8"));
        assert.equal(disk.sentinel, 3);
        assert.deepEqual(disk.big5_character_banks, {version: 5, profiles: {[hash]: migrated}});
        assert.deepEqual(createBig5PreferenceStore({file, preferences: disk}).readBankNavigation(hash), migrated);
    }
});

test("v2 Symbols resets to Decorative while unchanged Drawing and ASCII pages survive", async t => {
    const legacy = {group: "symbols", pages: {drawing: 3, symbols: 4, punctuation: 5, ascii: 6, all: 7}};
    const {file, store} = await setup(t, {big5_character_banks: {version: 2, profiles: {[hash]: legacy}}});
    const before = await fs.readFile(file, "utf8");
    assert.deepEqual(store.readBankNavigation(hash), {group: "decorative", pages: pages({drawing:3, ascii:6})});
    assert.equal(await fs.readFile(file,"utf8"), before);
});

test("v4 keeps the Han bank and initializes pages for new picker types", async t => {
    const legacy = {group: "han", pages: v4Pages({han: 30, other: 25})};
    const {file, store} = await setup(t, {big5_character_banks: {version: 4, profiles: {[hash]: legacy}}});
    const before = await fs.readFile(file, "utf8");
    const restored = store.readBankNavigation(hash);
    assert.equal(restored.group, "han");
    assert.equal(restored.pages.han, 30);
    assert.equal(restored.pages.other, 0, "the catch-all no longer contains the same rows");
    assert.equal(restored.pages.cantonese, 0);
    assert.equal(await fs.readFile(file, "utf8"), before);
});

test("v3 preserves non-HK choices and drops HK page state", async t => {
    const oldPages = {...v4Pages({drawing: 3, ascii: 6, all: 9}), "uming-hk": 5};
    const {file, store} = await setup(t, {big5_character_banks: {version: 3, profiles: {
        [hash]: {group: "ascii", pages: oldPages},
        [other]: {group: "uming-hk", pages: {...oldPages, ascii: 2}}
    }}});
    assert.deepEqual(store.readBankNavigation(hash), {group: "ascii", pages: pages({drawing: 3, ascii: 6, all: 9})});
    assert.deepEqual(store.readBankNavigation(other), {group: "all", pages: pages({drawing: 3, ascii: 2, all: 9})});
    const {validateBankPreferences, BANK_GROUP_IDS} = require("../../app/big5/bank-preferences");
    assert.deepEqual(validateBankPreferences(undefined), {version: 5, profiles: {}});
    assert.ok(!BANK_GROUP_IDS.includes("uming-hk"));
    const migrated = validateBankPreferences({version: 3, profiles: {[hash]: {group: "uming-hk", pages: oldPages}}});
    assert.deepEqual(Object.keys(migrated.profiles[hash].pages), BANK_GROUP_IDS);
    assert.throws(() => validateBankPreferences({version: 4, profiles: {[hash]: {group: "uming-hk", pages: oldPages}}}), {code: "INVALID_BANK_NAVIGATION"});
    assert.throws(() => validateBankPreferences({version: 3, profiles: {[hash]: {group: "ascii", pages: {...oldPages, surprise: 0}}}}), {code: "INVALID_BANK_NAVIGATION"});
});

test("impossible legacy Blocks pages are rejected before migration discards them", async t => {
    const legacy = {group: "all", pages: {blocks: 2, lines: 0, triangles: 0, symbols: 0, punctuation: 0, ascii: 0, all: 0}};
    const {file, store} = await setup(t, {big5_character_banks: {version: 1, profiles: {[hash]: legacy}}});
    const before = await fs.readFile(file, "utf8");
    assert.throws(() => store.readBankNavigation(hash), {code: "INVALID_BANK_NAVIGATION"});
    assert.equal(await fs.readFile(file, "utf8"), before);
});

test("navigation validation rejects untrusted shapes and uses active group bounds", () => {
    const {validateBankNavigation} = require("../../app/big5/bank-preferences");
    const good = nav("all", 1656), counts = pages({punctuation:1, ascii:8, all:1657});
    const result = validateBankNavigation(good, {pageCounts: counts});
    good.pages.all = 0; assert.equal(result.pages.all, 1656); assert.ok(Object.isFrozen(result.pages));
    const hidden = nav(); Object.defineProperty(hidden, "extra", {value: 1});
    const getter = nav(); Object.defineProperty(getter.pages, "all", {get() { throw Error("must not read getter"); }, enumerable: true});
    for (const value of [hidden, getter, {...nav(), group: "blocks"}, {...nav(), extra: true}, {...nav(), pages: {...nav().pages, ascii: 8}},
        nav("all", 1657), nav("all", -1), nav("all", 0.5), Object.create(nav())]) {
        assert.throws(() => validateBankNavigation(value, {pageCounts: counts}), error => error.code === "INVALID_BANK_NAVIGATION");
    }
});

test("navigation survives reconstruction with per-profile pages and unrelated settings", async t => {
    const {file, store, preferences} = await setup(t, {sentinel: {keep: true}});
    assert.equal(typeof store.readBankNavigation, "function", "Store must expose bounded navigation read");
    assert.equal(store.readBankNavigation(hash), null);
    await Promise.all([store.rememberBankNavigation(hash, nav("all", 1600)), store.rememberBig5Config("/exact/config.json"), store.rememberBankNavigation(other, nav("ascii"))]);
    const disk = JSON5.parse(await fs.readFile(file, "utf8"));
    assert.deepEqual(disk, preferences); assert.deepEqual(disk.sentinel, {keep: true});
    const restored = createBig5PreferenceStore({file, preferences: disk});
    assert.deepEqual(restored.readBankNavigation(hash), nav("all", 1600));
    assert.deepEqual(restored.readBankNavigation(other), nav("ascii"));
    await Promise.all([restored.rememberBankNavigation(hash, nav("all", 1)), restored.rememberBankNavigation(hash, nav("all", 2))]);
    assert.equal(restored.readBankNavigation(hash).pages.all, 2);
});

test("malformed persisted state and overflow are visible errors without preference loss or eviction", async t => {
    const profiles = Object.fromEntries(Array.from({length: 32}, (_, i) => [i.toString(16).padStart(64, "0"), nav()]));
    const {file, store, preferences} = await setup(t, {sentinel: 17, big5_character_banks: {version: 5, profiles}});
    assert.equal(typeof store.rememberBankNavigation, "function");
    const before = await fs.readFile(file, "utf8");
    await assert.rejects(store.rememberBankNavigation(hash, nav()), {code: "BANK_PROFILE_LIMIT"});
    assert.equal(await fs.readFile(file, "utf8"), before); assert.equal(Object.keys(preferences.big5_character_banks.profiles).length, 32);
    preferences.big5_character_banks.version = 1;
    assert.throws(() => store.readBankNavigation(hash), {code: "INVALID_BANK_NAVIGATION"});
    await assert.rejects(store.rememberBankNavigation(hash, nav()), {code: "INVALID_BANK_NAVIGATION"});
    assert.equal(preferences.sentinel, 17); assert.equal(await fs.readFile(file, "utf8"), before);
});

test("captured navigation merges interleaved legacy settings and authorization is checked before durable commit", async () => {
    const preferences = {sentinel: 1}, files = new Map([["prefs", "old"]]);
    let release, entered, authorized = true;
    const gate = new Promise(resolve => { release = resolve; }), reached = new Promise(resolve => { entered = resolve; });
    const io = {random: () => "unique", createExclusive: async () => {}, write: async () => { entered(); await gate; },
        commitSync: (from, to, contents) => files.set(to, contents), unlink: async () => {}};
    const store = createBig5PreferenceStore({file: "prefs", preferences, io});
    assert.equal(typeof store.rememberBankNavigation, "function");
    const value = nav("all", 5), pending = store.rememberBankNavigation(hash, value, () => authorized);
    value.pages.all = 9; await reached;
    preferences.sentinel = 2; preferences.legacy = true; authorized = false; release();
    await assert.rejects(pending, {code: "UNAUTHORIZED"});
    assert.equal(files.get("prefs"), "old"); assert.equal(preferences.big5_character_banks, undefined);
    authorized = true; await store.rememberBankNavigation(hash, nav("all", 5));
    assert.equal(JSON5.parse(files.get("prefs")).sentinel, 2); assert.equal(store.readBankNavigation(hash).pages.all, 5);
});

for (const failure of ["createExclusive", "write", "commitSync"]) test(`navigation ${failure} failure retains last durable state`, async () => {
    const preferences = {sentinel: true}, files = new Map([["prefs", "old"]]);
    const io = {random: () => "unique", createExclusive: async () => {}, write: async () => {},
        commitSync: (from, to, contents) => files.set(to, contents), unlink: async () => {}};
    io[failure] = () => { throw Error("injected disk failure"); };
    const store = createBig5PreferenceStore({file: "prefs", preferences, io});
    assert.equal(typeof store.rememberBankNavigation, "function");
    await assert.rejects(store.rememberBankNavigation(hash, nav()), /injected disk failure/);
    assert.deepEqual(preferences, {sentinel: true}); assert.equal(files.get("prefs"), "old");
});
