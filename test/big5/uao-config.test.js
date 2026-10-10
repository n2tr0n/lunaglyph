const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const {createProfile} = require("../../app/big5/profile");
const {loadLocalConfig} = require("../../app/big5/profile-config");
const {hash} = require("../../app/big5/util");
const {profileData} = require("./helpers");

const repo = path.resolve(__dirname, "../..");
const script = path.join(repo, "scripts/create-big5-uao-config.js");
const generatedProfile = path.join(repo, "app/big5/data/ruby-uao-v1.json");
const tempRoot = path.join(os.tmpdir(), "opencode");

async function fixture(t) {
    await fs.mkdir(tempRoot, {recursive: true});
    const dir = await fs.mkdtemp(path.join(tempRoot, "moeb5-uao-config-"));
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const font = Buffer.from("synthetic config-test font; not a rasterization resource");
    const fontPath = path.join(dir, "font.bin");
    await fs.writeFile(fontPath, font);

    async function writeConfig(name, definition = profileData()) {
        const folder = path.join(dir, name);
        await fs.mkdir(folder);
        const profilePath = path.join(folder, "profile.json");
        await fs.writeFile(profilePath, JSON.stringify(definition));
        const profile = createProfile(definition);
        const config = {
            profilePath: "profile.json",
            profileHash: profile.fingerprint,
            fontPath,
            fontHash: hash(font),
            faceIndex: 0
        };
        const configPath = path.join(folder, "config.json");
        await fs.writeFile(configPath, JSON.stringify(config));
        return {configPath, profilePath, config, profile};
    }

    const source = await writeConfig("source");
    const additional = await writeConfig("additional", {...profileData(), id: "synthetic-additional-v1"});
    return {dir, font, fontPath, source, additional, writeConfig};
}

function run(args) {
    return spawnSync(process.execPath, [script, ...args], {cwd: repo, encoding: "utf8"});
}

test("creates a validated absolute-path full-profile config with explicit synthetic resources", async t => {
    const data = await fixture(t);
    const output = path.join(data.dir, "uao-config.json");
    const sourceBefore = await fs.readFile(data.source.configPath);
    const additionalBefore = await fs.readFile(data.additional.configPath);
    const fontBefore = await fs.readFile(data.fontPath);
    const result = run(["--source-config", data.source.configPath, "--output-config", output, "--resource-config", data.additional.configPath]);
    assert.equal(result.status, 0, result.stderr);
    const config = JSON.parse(await fs.readFile(output, "utf8"));
    const definition = JSON.parse(await fs.readFile(generatedProfile, "utf8"));
    assert.equal(config.profileHash, createProfile(definition).fingerprint);
    assert.equal(config.profilePath, path.resolve(generatedProfile));
    assert.equal(config.fontPath, path.resolve(data.fontPath));
    assert.equal(config.fontHash, hash(data.font));
    assert.equal(config.faceIndex, 0);
    assert.deepEqual(config.resourceConfigPaths, [path.resolve(data.source.configPath), path.resolve(data.additional.configPath)]);
    const loaded = await loadLocalConfig(output);
    assert.equal(loaded.profile.fingerprint, config.profileHash);
    assert.deepEqual(loaded.resourceConfigPaths, config.resourceConfigPaths);
    assert.deepEqual(await fs.readFile(data.source.configPath), sourceBefore);
    assert.deepEqual(await fs.readFile(data.additional.configPath), additionalBefore);
    assert.deepEqual(await fs.readFile(data.fontPath), fontBefore);
});

test("refuses to overwrite output or alter source, additional config, profiles, or font", async t => {
    const data = await fixture(t);
    const output = path.join(data.dir, "exists.json");
    const sentinel = Buffer.from("do not replace");
    await fs.writeFile(output, sentinel);
    const files = [data.source.configPath, data.source.profilePath, data.additional.configPath, data.additional.profilePath, data.fontPath];
    const before = await Promise.all(files.map(file => fs.readFile(file)));
    const result = run(["--source-config", data.source.configPath, "--output-config", output, "--resource-config", data.additional.configPath]);
    assert.notEqual(result.status, 0);
    assert.deepEqual(await fs.readFile(output), sentinel);
    for (let i = 0; i < files.length; i++) assert.deepEqual(await fs.readFile(files[i]), before[i]);
});

test("rejects invalid source before publishing output and bounds auxiliary configs", async t => {
    const data = await fixture(t);
    const invalidPath = path.join(data.dir, "invalid.json");
    await fs.writeFile(invalidPath, JSON.stringify({...data.source.config, profileHash: "0".repeat(64)}));
    const invalidOutput = path.join(data.dir, "invalid-output.json");
    const invalid = run(["--source-config", invalidPath, "--output-config", invalidOutput]);
    assert.notEqual(invalid.status, 0);
    await assert.rejects(fs.access(invalidOutput));

    const boundedOutput = path.join(data.dir, "bounded-output.json");
    const args = ["--source-config", data.source.configPath, "--output-config", boundedOutput];
    for (let i = 0; i < 31; i++) args.push("--resource-config", data.additional.configPath);
    const bounded = run(args);
    assert.notEqual(bounded.status, 0);
    await assert.rejects(fs.access(boundedOutput));
});
