const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const {loadLocalConfig} = require("../../app/big5/profile-config");
const {profile, profileData} = require("./helpers");
const {hash} = require("../../app/big5/util");

async function fixture(t) {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "moeb5-config-"));
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const font = Buffer.from("synthetic config-only font bytes");
    await fs.writeFile(path.join(dir, "profile.json"), JSON.stringify(profileData()));
    await fs.writeFile(path.join(dir, "font.bin"), font);
    const config = {profilePath: "profile.json", fontPath: "font.bin", profileHash: profile().fingerprint, fontHash: hash(font), faceIndex: 0};
    const file = path.join(dir, "config.json");
    const write = async extra => { await fs.writeFile(file, JSON.stringify({...config, ...extra})); return loadLocalConfig(file); };
    return {dir, config, write};
}

test("old_config_compatible", async t => {
    const {dir, config, write} = await fixture(t);
    const loaded = await write({});
    assert.equal(loaded.profile.id, "synthetic-v1");
    assert.equal(loaded.profile.fingerprint, config.profileHash);
    assert.equal(loaded.profilePath, path.join(dir, "profile.json"));
    assert.equal(loaded.fontPath, path.join(dir, "font.bin"));
    assert.equal(loaded.fontHash, config.fontHash);
    assert.equal(loaded.faceIndex, 0);
    assert.deepEqual(loaded.resourceConfigPaths, []);
});

test("auxiliary paths are absolute and bounded at 31 without reading them", async t => {
    const {dir, write} = await fixture(t);
    const names = Array.from({length: 31}, (_, i) => `unavailable-${i}.json`);
    const loaded = await write({resourceConfigPaths: names});
    assert.deepEqual(loaded.resourceConfigPaths, names.map(name => path.join(dir, name)));
    for (const value of [null, "config.json", {}, [""], ["   "], [1], [...names, "32.json"]]) {
        await assert.rejects(write({resourceConfigPaths: value}), {code: "INVALID_RESOURCE"});
    }
});
