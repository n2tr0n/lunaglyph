const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs/promises"), path = require("node:path"), JSON5 = require("json5");
const {createBig5PreferenceStore} = require("../../app/big5/preference-store");
const defaults = {version: 1, visible: false, color: "#b0e8ff"};
const settings = {version: 1, visible: false, color: "#123456"};
const request = () => ({expectedRevision: 0, settings: {...settings}});
function ready(store) { assert.equal(typeof store.readGlyphBorderSettings, "function", "glyph settings snapshot contract missing"); assert.equal(typeof store.rememberGlyphBorderSettings, "function"); }

test("theme overrides persist without changing existing display or tool preferences", async () => {
    const saved = fixture(), {store} = saved;
    const original = {version: 1, visible: true, color: "#123456", revealSampledGlyph: false};
    await store.rememberGlyphBorderSettings({expectedRevision: 0, settings: original});
    assert.deepEqual(await store.rememberGlyphBorderSettings({expectedRevision: 1, settings: {...original, theme: "dark"}}),
        {revision: 2, settings: {...original, theme: "dark"}});
    const reopened = createBig5PreferenceStore({file: "unused", preferences: JSON5.parse(saved.disk)});
    assert.deepEqual(reopened.readGlyphBorderSettings().settings, {...original, theme: "dark"});
    await assert.rejects(store.rememberGlyphBorderSettings({expectedRevision: 2, settings: {...original, theme: "auto"}}),
        {code: "GLYPH_BORDER_INVALID"});
    assert.deepEqual(await store.rememberGlyphBorderSettings({expectedRevision: 2, settings: {...original, theme: "system"}}),
        {revision: 3, settings: original});
});
test("glyph writes merge queued bank/config/personal and synchronous legacy writes, reconstruct without persisted revision", async t => {
    const dir = await fs.mkdtemp("/tmp/opencode/glyph-prefs-"); t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const file = path.join(dir, "prefs.json"), preferences = {sentinel: true};
    const store = createBig5PreferenceStore({file, preferences}); ready(store);
    const hash = "a".repeat(64), navigation = {group: "ascii", pages: require("./bank-page-fixture")({ascii:2})};
    const writes = [store.rememberGlyphBorderSettings(request()), store.rememberBankNavigation(hash, navigation), store.mutatePersonalBanks(hash, {expectedRevision: 0, operation: {type: "favouriteAdd", key: "41"}}), store.rememberBig5Config("/config.json")];
    preferences.legacy = 42; await fs.writeFile(file, JSON5.stringify(preferences)); await Promise.all(writes);
    const disk = JSON5.parse(await fs.readFile(file, "utf8"));
    assert.equal(disk.legacy, 42); assert.equal(disk.sentinel, true); assert.equal(disk.big5_default_config_path, "/config.json");
    assert.deepEqual(disk.big5_character_banks.profiles[hash], navigation); assert.deepEqual(disk.big5_personal_character_banks.profiles[hash].favourites, ["41"]);
    assert.deepEqual(disk.big5_glyph_borders, settings);
    assert.deepEqual(createBig5PreferenceStore({file, preferences: disk}).readGlyphBorderSettings(), {revision: 0, settings});
});
function fixture({fault, boundary, revoke = false} = {}) {
    let disk = "original", cleanup = 0, authorized = true, release, enter;
    const gate = new Promise(r => { release = r; }), reached = new Promise(r => { enter = r; });
    const preferences = {sentinel: 1};
    const pause = async name => { if (boundary === name) { enter(); await gate; if (revoke) authorized = false; } if (fault === name) throw Error("injected disk failure"); };
    const io = {random: () => "owned", createExclusive: async () => { await pause("create"); return {close: () => pause("close")}; }, write: () => pause("write"), commitSync: (from, to, contents) => { if (fault === "rename") throw Error("rename failure"); disk = contents; }, unlink: async () => { cleanup++; }};
    const store = createBig5PreferenceStore({file: "prefs", preferences, io}); ready(store);
    return {store, preferences, reached, release, authorize: () => authorized, get disk() { return disk; }, get cleanup() { return cleanup; }};
}
test("malformed saved settings default defensively without writing", () => {
    const s = fixture(); s.preferences.big5_glyph_borders = {version: 8};
    const value = s.store.readGlyphBorderSettings(); value.settings.color = "#000000";
    assert.deepEqual(s.store.readGlyphBorderSettings(), {revision: 0, settings: defaults}); assert.equal(s.disk, "original");
});
test("missing saved settings default off without creating a preference file", async t => {
    const dir = await fs.mkdtemp("/tmp/opencode/glyph-prefs-missing-"); t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const file = path.join(dir, "prefs.json"), store = createBig5PreferenceStore({file, preferences: {}}); ready(store);
    assert.deepEqual(store.readGlyphBorderSettings(), {revision: 0, settings: defaults});
    await assert.rejects(fs.access(file), {code: "ENOENT"});
});
test("valid persisted visibility true and false are both reconstructed unchanged", () => {
    for (const visible of [true, false]) {
        const saved = {version: 1, visible, color: "#123456"};
        const store = createBig5PreferenceStore({file: "unused", preferences: {big5_glyph_borders: saved}}); ready(store);
        assert.deepEqual(store.readGlyphBorderSettings(), {revision: 0, settings: saved});
    }
});
test("eyedropper reveal can be disabled durably without changing existing border settings", async t => {
    const dir = await fs.mkdtemp("/tmp/opencode/eyedropper-prefs-");
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const file = path.join(dir, "prefs.json");
    const saved = {version: 1, visible: true, color: "#123456"};
    const store = createBig5PreferenceStore({file, preferences: {big5_glyph_borders: saved}});
    assert.notEqual(store.readGlyphBorderSettings().settings.revealSampledGlyph, false);
    const disabled = {...saved, revealSampledGlyph: false};
    assert.deepEqual(await store.rememberGlyphBorderSettings({expectedRevision: 0, settings: disabled}), {revision: 1, settings: disabled});
    const preferences = JSON5.parse(await fs.readFile(file, "utf8"));
    const reopened = createBig5PreferenceStore({file, preferences});
    assert.deepEqual(reopened.readGlyphBorderSettings().settings, disabled);
    assert.deepEqual(await reopened.rememberGlyphBorderSettings({expectedRevision: 0, settings: saved}), {revision: 1, settings: saved});
});
test("keeping Favorites Manager open persists alongside the eyedropper preference", async t => {
    const dir = await fs.mkdtemp("/tmp/opencode/favorites-prefs-");
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const file = path.join(dir, "prefs.json");
    const saved = {...settings, revealSampledGlyph: false};
    const store = createBig5PreferenceStore({file, preferences: {big5_glyph_borders: saved}});
    assert.deepEqual(store.readGlyphBorderSettings().settings, saved);
    const disabled = {...saved, closeFavoritesOnBankSelect: false};
    assert.deepEqual(await store.rememberGlyphBorderSettings({expectedRevision: 0, settings: disabled}), {revision: 1, settings: disabled});
    const reopened = createBig5PreferenceStore({file, preferences: JSON5.parse(await fs.readFile(file, "utf8"))});
    assert.deepEqual(reopened.readGlyphBorderSettings().settings, disabled);
    await assert.rejects(reopened.rememberGlyphBorderSettings({expectedRevision: 0, settings: {...disabled, closeFavoritesOnBankSelect: "false"}}),
        {code: "GLYPH_BORDER_INVALID"});
    assert.deepEqual(await reopened.rememberGlyphBorderSettings({expectedRevision: 0, settings: {...disabled, closeFavoritesOnBankSelect: true}}),
        {revision: 1, settings: saved});
});
test("same revision competitors conflict, including stale no-op; input and error snapshots are defensive", async () => {
    const s = fixture({boundary: "write"}), value = request();
    const first = s.store.rememberGlyphBorderSettings(value); value.settings.color = "#ffffff";
    await s.reached;
    const second = s.store.rememberGlyphBorderSettings(request()); s.preferences.legacy = 2; s.release();
    assert.deepEqual(await first, {revision: 1, settings});
    await assert.rejects(second, error => { assert.equal(error.code, "GLYPH_BORDER_CONFLICT"); error.snapshot.settings.color = "#000000"; return true; });
    assert.deepEqual(s.store.readGlyphBorderSettings(), {revision: 1, settings});
    assert.equal(JSON5.parse(s.disk).legacy, 2);
    const before = s.disk; assert.equal((await s.store.rememberGlyphBorderSettings({expectedRevision: 1, settings})).revision, 1); assert.equal(s.disk, before);
    await assert.rejects(s.store.rememberGlyphBorderSettings(request()), {code: "GLYPH_BORDER_CONFLICT"});
});
for (const fault of ["create", "close", "write", "rename"]) test(`${fault} failure leaves disk/memory/revision intact and cleans owned temp`, async () => {
    const s = fixture({fault}); await assert.rejects(s.store.rememberGlyphBorderSettings(request()), {code: "GLYPH_BORDER_SAVE_FAILED"});
    assert.equal(s.disk, "original"); assert.equal(s.preferences.big5_glyph_borders, undefined); assert.equal(s.store.readGlyphBorderSettings().revision, 0); assert.equal(s.cleanup, fault === "create" ? 0 : 1);
});
for (const boundary of ["create", "close", "write"]) test(`authorization revoked at ${boundary} prevents commit`, async () => {
    const s = fixture({boundary, revoke: true}), pending = s.store.rememberGlyphBorderSettings(request(), s.authorize);
    await s.reached; s.release(); await assert.rejects(pending, {code: "UNAUTHORIZED"});
    assert.equal(s.disk, "original"); assert.equal(s.preferences.big5_glyph_borders, undefined); assert.equal(s.store.readGlyphBorderSettings().revision, 0); assert.equal(s.cleanup, 1);
});
test("invalid request records and revisions reject before persistence", async () => {
    const s = fixture();
    for (const value of [null, {...request(), extra: 1}, {...request(), expectedRevision: -1}, {...request(), settings: {...settings, color: "#ABCDEF"}}, Object.create(request()), Object.defineProperty({}, "settings", {get() { throw Error("must not read"); }})]) await assert.rejects(s.store.rememberGlyphBorderSettings(value), {code: "GLYPH_BORDER_INVALID"});
    assert.equal(s.disk, "original");
});
test("authorization also guards no-op writes and null-prototype settings are supported", async () => {
    const s = fixture();
    await assert.rejects(s.store.rememberGlyphBorderSettings({expectedRevision: 0, settings: defaults}, () => false), {code: "UNAUTHORIZED"});
    assert.equal(s.disk, "original");
    const result = await s.store.rememberGlyphBorderSettings(Object.assign(Object.create(null), {expectedRevision: 0, settings: Object.assign(Object.create(null), settings)}));
    assert.deepEqual(result, {revision: 1, settings}); result.settings.color = "#ffffff";
    assert.equal(s.store.readGlyphBorderSettings().settings.color, "#123456");
});
