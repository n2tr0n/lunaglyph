const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const {profile, rendering, profileData} = require("./helpers");
const {createProfile} = require("../../app/big5/profile");
const {createBlank} = require("../../app/big5/model");
const {createRenderer} = require("../../app/big5/renderer");
const {hash} = require("../../app/big5/util");
const {runtimeFingerprint} = require("../../app/big5/runtime");

function bundle(configPath, resourceConfigPaths = [], p = profile()) {
    const font = {fontHash: "0".repeat(64), faceIndex: 0, hasGlyph: () => true, family: "synthetic"};
    return {configPath, resourceConfigPaths, profile: p, font, rendering: rendering(), renderer: createRenderer({profile: p, font})};
}
const state = b => createBlank({columns: 2, rows: 1, profile: b.profile, rendering: b.rendering});
const registry = options => require("../../app/big5/resources").createResourceRegistry({defaultConfigPath: "/root.json", canonicalize: async p => path.resolve(p), ...options});
function deferred() {
    let resolve;
    const promise = new Promise(r => { resolve = r; });
    return {promise, resolve};
}

test("bounded_nonrecursive_auxiliaries", async () => {
    const loaded = [];
    const root = bundle("/root.json", Array.from({length: 31}, (_, i) => `/aux-${i}.json`));
    const r = registry({loadBundle: async p => {
        loaded.push(p);
        return p === "/root.json" ? root : bundle(p, ["/nested-never.json"]);
    }});
    assert.equal((await r.defaultBundle()).profile, root.profile);
    assert.equal(loaded.length, 32);
    assert.ok(!loaded.includes("/nested-never.json"));
    await assert.rejects(r.register("/33rd.json"), {code: "RESOURCE_LIMIT"});
    assert.equal(loaded.length, 32);
    assert.equal((await r.register("/aux-0.json")).configPath, "/aux-0.json");
});

test("same_id_different_hash_blocks", async () => {
    const root = bundle("/root.json");
    const other = createProfile({...profileData(), pairs: {...profileData().pairs, a441: "乙"}});
    assert.equal(other.id, root.profile.id);
    assert.notEqual(other.fingerprint, root.profile.fingerprint);
    const r = registry({loadBundle: async p => p === "/root.json" ? root : bundle(p, [], other)});
    assert.equal(await r.resolve(state(bundle("/other.json", [], other))), null);
    const registered = await r.register("/other.json");
    assert.equal(await r.resolve(state(registered)), registered);
    assert.equal(await r.resolve(state(root)), await r.defaultBundle());
});

test("full_rendering_identity_required", async () => {
    const root = bundle("/root.json"), r = registry({loadBundle: async () => root});
    const exact = await r.defaultBundle();
    assert.equal(await r.resolve(state(root)), exact);
    const upper = structuredClone(state(root));
    upper.rendering.palette = upper.rendering.palette.map(c => c.toUpperCase());
    assert.equal(await r.resolve(upper), exact);
    for (const [key, value] of Object.entries({id: "other", fontHash: "1".repeat(64), faceIndex: 1,
        cellWidth: 11, cellHeight: 21, fontSize: 19, baselinePx: 16, geometryVersion: "other", runtimeFingerprint: "other"})) {
        const altered = structuredClone(state(root)); altered.rendering[key] = value;
        assert.equal(await r.resolve(altered), null, key);
    }
    const changedPalette = structuredClone(state(root)); changedPalette.rendering.palette[0] = "010101";
    assert.equal(await r.resolve(changedPalette), null);
});

test("canonical_duplicate_loads_once", async t => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "moeb5-registry-"));
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const root = path.join(dir, "root.json"), aux = path.join(dir, "aux.json"), link = path.join(dir, "link.json");
    await fs.writeFile(root, ""); await fs.writeFile(aux, ""); await fs.symlink(aux, link);
    const loads = [], gate = deferred(), started = deferred();
    const r = require("../../app/big5/resources").createResourceRegistry({defaultConfigPath: root, loadBundle: async p => {
        loads.push(p);
        if (p === aux) { started.resolve(); await gate.promise; }
        return bundle(p);
    }});
    await r.defaultBundle();
    const first = r.register(aux), second = r.register(link);
    await started.promise; gate.resolve();
    const results = await Promise.all([first, second]);
    assert.equal(results[0], results[1]);
    assert.deepEqual(loads, [root, aux]);
    assert.equal(await r.register(link), results[0]);
});

test("concurrent_registration_reserves_capacity", async () => {
    const gate = deferred(), allStarted = deferred(); let pending = 0;
    const r = registry({loadBundle: async p => {
        if (p !== "/root.json") { if (++pending === 31) allStarted.resolve(); await gate.promise; }
        return bundle(p);
    }});
    await r.defaultBundle();
    const registrations = Array.from({length: 31}, (_, i) => r.register(`/pending-${i}.json`));
    await allStarted.promise;
    const duplicate = r.register("/pending-0.json");
    const duplicateResult = Promise.all([duplicate]);
    await assert.rejects(r.register("/overflow.json"), {code: "RESOURCE_LIMIT"});
    gate.resolve();
    const results = await Promise.all(registrations);
    assert.equal(results.length, 31);
    assert.equal(results[0], (await duplicateResult)[0]);
    assert.equal(pending, 31);
    await assert.rejects(r.register("/overflow.json"), {code: "RESOURCE_LIMIT"});
});

test("failed_registration_not_published_retry_allowed", async () => {
    let attempts = 0;
    const candidate = bundle("/retry.json", [], createProfile({...profileData(), id: "other-v1"}));
    const r = registry({loadBundle: async p => {
        if (p === "/retry.json" && ++attempts === 1) return {...candidate, rendering: {...candidate.rendering, baselinePx: 16}};
        return p === "/retry.json" ? candidate : bundle(p);
    }});
    await assert.rejects(r.register("/retry.json"));
    assert.equal(await r.resolve(state(candidate)), null);
    const success = await r.register("/retry.json");
    assert.equal(attempts, 2);
    assert.equal(await r.resolve(state(candidate)), success);
    for (let i = 0; i < 30; i++) await r.register(`/extra-${i}.json`);
    await assert.rejects(r.register("/overflow.json"), {code: "RESOURCE_LIMIT"});
});

test("failed_auxiliary_does_not_break_default", async () => {
    const root = bundle("/root.json", ["/missing.json"]);
    let available = false;
    const r = registry({loadBundle: async p => {
        if (p === "/missing.json" && !available) throw Object.assign(Error("not available"), {code: "ENOENT"});
        return p === "/root.json" ? root : bundle(p);
    }});
    const usable = await r.defaultBundle();
    assert.equal(await r.resolve(state(root)), usable);
    assert.deepEqual(r.diagnostics(), [{path: "/missing.json", code: "ENOENT", message: "not available"}]);
    assert.throws(() => r.diagnostics().push({}));
    available = true; await r.register("/missing.json");
    assert.deepEqual(r.diagnostics(), []);
    assert.equal(await r.defaultBundle(), usable);
});

test("published resource identities and methods are immutable through candidate and bundle references", async () => {
    const root = bundle("/root.json"), originalState = state(root);
    const r = registry({loadBundle: async () => root});
    const published = await r.defaultBundle();
    const changedHash = "1".repeat(64);
    for (const resource of [root.profile, root.font, root.renderer, published.profile, published.font, published.renderer]) {
        assert.equal(Object.isFrozen(resource), true);
    }
    assert.equal(Reflect.set(root.profile, "fingerprint", changedHash), false);
    assert.equal(Reflect.set(published.profile, "fingerprint", changedHash), false);
    assert.equal(Reflect.set(root.font, "fontHash", changedHash), false);
    assert.equal(Reflect.set(published.font, "fontHash", changedHash), false);
    assert.equal(Reflect.set(root.renderer, "render", () => null), false);
    assert.equal(Reflect.set(published.renderer, "exportPng", () => null), false);
    assert.equal(typeof published.profile.lookup, "function");
    assert.equal(typeof published.font.hasGlyph, "function");
    assert.equal(typeof published.renderer.render, "function");
    assert.equal(typeof published.renderer.exportPng, "function");
    assert.equal(await r.resolve(originalState), published);
    const altered = structuredClone(originalState);
    altered.rendering.fontHash = changedHash;
    assert.equal(await r.resolve(altered), null);
});

test("arbitrary auxiliary rejections are diagnosed without breaking default and recover on registration", async () => {
    for (const reason of [null, undefined, "missing from loader"]) {
        const root = bundle("/root.json", ["/missing.json"]);
        let available = false;
        const r = registry({loadBundle: async p => {
            if (p === "/missing.json" && !available) throw reason;
            return p === "/root.json" ? root : bundle(p);
        }});
        const usable = await r.defaultBundle();
        assert.equal(await r.resolve(state(root)), usable);
        const [diagnostic] = r.diagnostics();
        assert.equal(diagnostic.path, "/missing.json");
        assert.equal(typeof diagnostic.code, "string");
        assert.ok(diagnostic.code.length > 0);
        assert.equal(typeof diagnostic.message, "string");
        assert.ok(diagnostic.message.length > 0);
        assert.ok(Object.isFrozen(r.diagnostics()));
        assert.ok(Object.isFrozen(diagnostic));
        available = true;
        await r.register("/missing.json");
        assert.deepEqual(r.diagnostics(), []);
        assert.equal(await r.defaultBundle(), usable);
    }
});

test("canonicalizer rejection is normalized and explicit registration clears its diagnostic", async () => {
    const root = bundle("/root.json", ["/missing.json"]);
    let available = false;
    const r = registry({loadBundle: async p => p === "/root.json" ? root : bundle(p), canonicalize: async p => {
        if (p === "/missing.json" && !available) throw undefined;
        return path.resolve(p);
    }});
    const usable = await r.defaultBundle();
    assert.equal(await r.resolve(state(root)), usable);
    const [diagnostic] = r.diagnostics();
    assert.equal(diagnostic.path, "/missing.json");
    assert.equal(diagnostic.code, "RESOURCE_UNAVAILABLE");
    assert.match(diagnostic.message, /undefined/i);
    available = true;
    await r.register("/missing.json");
    assert.deepEqual(r.diagnostics(), []);
    assert.equal(await r.defaultBundle(), usable);
});

test("root failure rejects and can retry without publishing invalid resources", async () => {
    let valid = false;
    const r = registry({loadBundle: async p => valid ? bundle(p) : {...bundle(p), font: null}});
    await assert.rejects(r.defaultBundle());
    valid = true;
    assert.equal((await r.defaultBundle()).configPath, "/root.json");
});

test("pending bundle cannot be resolved before validated publication", async () => {
    const gate = deferred(), started = deferred();
    const candidate = bundle("/pending.json", [], createProfile({...profileData(), id: "other-v1"}));
    const r = registry({loadBundle: async p => {
        if (p === "/pending.json") { started.resolve(); await gate.promise; return candidate; }
        return bundle(p);
    }});
    await r.defaultBundle();
    const registration = r.register("/pending.json");
    await started.promise;
    assert.equal(await r.resolve(state(candidate)), null);
    gate.resolve();
    const published = await registration;
    assert.equal(await r.resolve(state(candidate)), published);
});

test("bundle builder pins source font, geometry, runtime and exact profile", async t => {
    // Original synthetic SFNT: one covered space glyph, no third-party assets.
    const fontBytes = Buffer.alloc(196);
    fontBytes.writeUInt32BE(0x00010000); fontBytes.writeUInt16BE(4, 4);
    for (const [i, [tag, start, length]] of [["head", 76, 54], ["name", 130, 20], ["maxp", 150, 6], ["cmap", 156, 40]].entries()) {
        const row = 12 + i * 16;
        fontBytes.write(tag, row); fontBytes.writeUInt32BE(start, row + 8); fontBytes.writeUInt32BE(length, row + 12);
    }
    fontBytes.writeUInt16BE(1, 132); fontBytes.writeUInt16BE(18, 134);
    fontBytes.writeUInt16BE(3, 136); fontBytes.writeUInt16BE(1, 138); fontBytes.writeUInt16BE(0x409, 140);
    fontBytes.writeUInt16BE(1, 142); fontBytes.writeUInt16BE(2, 144); fontBytes.writeUInt16BE(65, 148);
    fontBytes.writeUInt16BE(2, 154);
    fontBytes.writeUInt16BE(1, 158); fontBytes.writeUInt16BE(3, 160); fontBytes.writeUInt16BE(10, 162); fontBytes.writeUInt32BE(12, 164);
    fontBytes.writeUInt16BE(12, 168); fontBytes.writeUInt32BE(28, 172); fontBytes.writeUInt32BE(1, 180);
    fontBytes.writeUInt32BE(32, 184); fontBytes.writeUInt32BE(32, 188); fontBytes.writeUInt32BE(1, 192);
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "moeb5-bundle-"));
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    await fs.writeFile(path.join(dir, "profile.json"), JSON.stringify(profileData()));
    await fs.writeFile(path.join(dir, "font.ttf"), fontBytes);
    const configPath = path.join(dir, "config.json");
    await fs.writeFile(configPath, JSON.stringify({profilePath: "profile.json", profileHash: profile().fingerprint,
        fontPath: "font.ttf", fontHash: hash(fontBytes), faceIndex: 0, resourceConfigPaths: ["other.json"]}));
    const oldFontFace = globalThis.FontFace, oldDocument = globalThis.document;
    t.after(() => { globalThis.FontFace = oldFontFace; globalThis.document = oldDocument; });
    const faces = [];
    globalThis.FontFace = class { constructor(family, bytes) { this.family = family; this.bytes = bytes; } async load() { return this; } };
    globalThis.document = {fonts: {add: face => faces.push(face), ready: Promise.resolve()}};
    const {loadResourceBundle} = require("../../app/big5/resource-bundle");
    const b = await loadResourceBundle(configPath);
    assert.equal(b.configPath, configPath);
    assert.deepEqual(b.resourceConfigPaths, [path.join(dir, "other.json")]);
    assert.equal(b.profile.fingerprint, profile().fingerprint);
    assert.equal(b.font.fontHash, hash(fontBytes));
    assert.equal(b.font.faceIndex, 0);
    assert.equal(b.font.hasGlyph(" "), true);
    assert.deepEqual(b.rendering, {...rendering(), fontHash: hash(fontBytes), runtimeFingerprint: runtimeFingerprint(process.versions, process.platform)});
    assert.equal(faces.length, 1);
    assert.equal(faces[0].family, b.font.family);
    assert.equal(typeof b.renderer.render, "function");
    assert.equal(typeof b.renderer.exportPng, "function");
    await fs.writeFile(path.join(dir, "font.ttf"), "tampered");
    await assert.rejects(loadResourceBundle(configPath), {code: "RESOURCE_MISMATCH"});
    assert.equal(faces.length, 1);
});
