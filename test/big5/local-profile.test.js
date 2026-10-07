const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const {profileData} = require("./helpers");
const {prepareLocalProfile} = require("../../scripts/big5-local-profile");
const {loadLocalConfig} = require("../../app/big5/profile-config");

test("proof_fingerprint_unchanged", async t => {
    const dir = await fs.mkdtemp("/tmp/opencode/moeb5-preparation-");
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const mappingDir = path.join(dir, "aac-client-datafolder/Mapping");
    await fs.mkdir(mappingDir, {recursive: true});
    const pairs = profileData().pairs;
    const probe = {pairs: Object.fromEntries(Object.entries(pairs).map(([key, unicode]) => [key, {unicode}]))};
    await fs.writeFile(path.join(dir, "uao-probe.json"), JSON.stringify(probe));
    await fs.writeFile(path.join(dir, "intake-manifest.json"), JSON.stringify({files: [
        {sample_id: "B5-0021", raw_inspection: {pair_counts: {a451: 1}}},
        {sample_id: "B5-0012", raw_inspection: {pair_counts: {a269: 1}}}
    ]}));
    const mapFile = path.join(mappingDir, "moz18-b2u.txt");
    await fs.writeFile(mapFile, Object.entries(pairs).map(([key, unicode]) => `0x${key} 0x${unicode.codePointAt(0).toString(16)}`).join("\n"));
    const font = path.join(dir, "font.ttc");
    await fs.writeFile(font, "local font candidate");
    const before = crypto.createHash("sha256").update(await fs.readFile(mapFile)).digest("hex");
    const out = path.join(dir, "new-profile");
    await prepareLocalProfile({corpus: dir, font, face: 0, out});
    const config = await loadLocalConfig(path.join(out, "config.json"));
    assert.equal(config.profile.id, "converter-subset-v1");
    assert.equal(config.profile.fingerprint, "28aecab11e9c0f80c1fa3b0e1c3d002dffa4a6ebd4ec4337e02fed8a42db7d6b");
    const explicit = path.join(dir, "explicit-proof");
    await prepareLocalProfile({corpus: dir, font, face: 0, out: explicit, scope: "proof"});
    for (const name of ["profile.json", "config.json", "provenance.json"]) {
        assert.deepEqual(await fs.readFile(path.join(explicit, name)), await fs.readFile(path.join(out, name)));
    }
    assert.equal(config.profile.picker().length, 10);
    assert.equal(config.profile.lookup([0xa4, 0x51]).unicode, "十");
    assert.equal(config.profile.lookup([0xa2, 0xcc]), null);
    assert.equal(config.fontPath, font);
    await assert.rejects(prepareLocalProfile({corpus: dir, font, face: 0, out}), {code: "EEXIST"});
    assert.equal(crypto.createHash("sha256").update(await fs.readFile(mapFile)).digest("hex"), before);
    await fs.writeFile(mapFile, (await fs.readFile(mapFile, "utf8")).replace("0xa269 0x2588", "0xa269 0x2581"));
    await assert.rejects(prepareLocalProfile({corpus: dir, font, face: 0, out: path.join(dir, "conflict")}), {code: "MAPPING_CONFLICT"});
});
