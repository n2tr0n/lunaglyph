const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const {createProfile} = require("../../app/big5/profile");
const {loadLocalConfig} = require("../../app/big5/profile-config");
const {profileData} = require("./helpers");

test("picker lookup retains ten exact two-cell identities and immutable bytes", () => {
    const data = profileData();
    const p = createProfile(data);
    assert.deepEqual(p.picker().map(e => [e.unicode, e.bytes, e.width]), [
        ["▁", [0xa2, 0x62], 2], ["▄", [0xa2, 0x65], 2], ["▇", [0xa2, 0x68], 2], ["█", [0xa2, 0x69], 2],
        ["◢", [0xa2, 0xa8], 2], ["◣", [0xa2, 0xa9], 2], ["◤", [0xa2, 0xab], 2], ["◥", [0xa2, 0xaa], 2],
        ["─", [0xa2, 0x77], 2], ["│", [0xa2, 0x78], 2]
    ]);
    data.pairs.a269 = "?";
    assert.equal(p.lookup([0xa2, 0x69]).unicode, "█");
    assert.equal(Object.isFrozen(p.picker()[0].bytes), true);
    assert.equal(Object.isFrozen(p.picker()), true);
});

test("ASCII, Han and aliases retain encoded width and original addresses", () => {
    const p = createProfile(profileData());
    assert.deepEqual(p.lookup([65]), {bytes: [65], unicode: "A", width: 1});
    assert.equal(p.lookup([0xa4, 0x40]).unicode, "一");
    assert.equal(p.lookup([0xa2, 0xcc]).unicode, "十");
    assert.deepEqual(p.lookup([0xa2, 0xcc]).bytes, [0xa2, 0xcc]);
    assert.deepEqual(p.lookup([0xa4, 0x51]).bytes, [0xa4, 0x51]);
    for (const bytes of [[0], [31], [127], [0x81, 0x40], [0xa2, 0x7f], [256], [-1], [65.5], [65, 66, 67]]) assert.equal(p.lookup(bytes), null);
});

test("profile fingerprints are order independent but include mapping and picker order", () => {
    const a = profileData();
    const b = profileData();
    b.pairs = Object.fromEntries(Object.entries(b.pairs).reverse());
    assert.equal(createProfile(a).fingerprint, createProfile(b).fingerprint);
    b.pairs.a440 = "二";
    assert.notEqual(createProfile(a).fingerprint, createProfile(b).fingerprint);
    assert.match(createProfile(a).fingerprint, /^[0-9a-f]{64}$/);
});

test("invalid definitions cannot silently change identity or occupancy", () => {
    assert.throws(() => createProfile(null), {code: "INVALID_PROFILE"});
    for (const [key, value] of [["8040", "一"], ["a27f", "一"], ["a440", "\ud800"], ["a440", "AB"], ["41", "A"]]) {
        assert.throws(() => createProfile({...profileData(), pairs: {[key]: value}}), {code: "INVALID_PROFILE"});
    }
    assert.throws(() => createProfile({...profileData(), picker: ["a269"]}), {code: "INVALID_PROFILE"});
    assert.throws(() => createProfile({...profileData(), pairs: {...profileData().pairs, A269: "?"}}), {code: "INVALID_PROFILE"});
});

test("local config verifies size, duplicates, mapping fingerprint and explicit font identity", async t => {
    const dir = await fs.mkdtemp("/tmp/opencode/moeb5-profile-");
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    await fs.writeFile(path.join(dir, "profile.json"), JSON.stringify(profileData()));
    await fs.writeFile(path.join(dir, "font.ttc"), "test font bytes");
    const fontHash = crypto.createHash("sha256").update("test font bytes").digest("hex");
    const config = {profilePath: "profile.json", profileHash: createProfile(profileData()).fingerprint, fontPath: "font.ttc", fontHash, faceIndex: 0};
    const file = path.join(dir, "config.json");
    await fs.writeFile(file, JSON.stringify(config));
    const loaded = await loadLocalConfig(file);
    assert.equal(loaded.fontPath, path.join(dir, "font.ttc"));
    assert.equal(loaded.profile.lookup([0xa2, 0x69]).unicode, "█");
    await fs.writeFile(file, JSON.stringify({...config, fontHash: "f".repeat(64)}));
    await assert.rejects(loadLocalConfig(file), {code: "RESOURCE_MISMATCH"});
    await fs.writeFile(file, '{"profilePath":"profile.json","profilePath":"other.json"}');
    await assert.rejects(loadLocalConfig(file), {code: "INVALID_JSON"});
    await fs.writeFile(file, " ".repeat(1024 * 1024 + 1));
    await assert.rejects(loadLocalConfig(file), {code: "RESOURCE_LIMIT"});
});
