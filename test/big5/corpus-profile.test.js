const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const {profileData} = require("./helpers");
const {prepareLocalProfile} = require("../../scripts/big5-local-profile");
const {loadLocalConfig} = require("../../app/big5/profile-config");

// Missing scope selection, permissive inventory validation, table-wide import,
// Unicode deduplication, or overwriting outputs must each break these tests.
async function fixture(t, {mutateFiles = () => {}, mutatePairs = () => {}, mutateProbe = () => {}, extraRows = ""} = {}) {
    const corpus = await fs.mkdtemp("/tmp/opencode/moeb5-corpus-profile-");
    t.after(() => fs.rm(corpus, {recursive: true, force: true}));
    const files = Array.from({length: 31}, (_, i) => ({sample_id: `B5-${String(i + 1).padStart(4, "0")}`, file_role: "raw", raw_inspection: {pair_counts: i === 0 ? {a451: 2, a2cc: 1} : {}}}));
    // A supplementary intake record must not expand the starter repertoire.
    files.push({sample_id: "B5-0032", raw_inspection: {pair_counts: {a452: 1}}});
    mutateFiles(files);
    const pairs = {...profileData().pairs, a452: "丈"};
    const probe = {pairs: Object.fromEntries(Object.entries(pairs).map(([key, unicode]) => [key, {unicode}]))};
    mutatePairs(pairs);
    mutateProbe(probe);
    await fs.mkdir(path.join(corpus, "aac-client-datafolder/Mapping"), {recursive: true});
    await fs.writeFile(path.join(corpus, "intake-manifest.json"), JSON.stringify({files}));
    await fs.writeFile(path.join(corpus, "uao-probe.json"), JSON.stringify(probe));
    await fs.writeFile(path.join(corpus, "aac-client-datafolder/Mapping/moz18-b2u.txt"), Object.entries(pairs).map(([key, unicode]) => `0x${key} 0x${unicode.codePointAt(0).toString(16)}`).join("\n") + extraRows);
    const font = path.join(corpus, "font.ttc");
    await fs.writeFile(font, "synthetic font identity");
    return {corpus, font, face: 0, out: path.join(corpus, "output"), scope: "corpus"};
}

test("corpus_requires_31_distinct_raw_ids", async t => {
    for (const [name, mutateFiles] of [
        ["missing", files => files.splice(0, 1)],
        ["duplicate", files => files.push(files[0])],
        ["wrong id", files => { files[0].sample_id = "B5-0099"; }],
        ["not raw", files => { files[0].file_role = "reference"; }],
        ["missing inventory", files => { delete files[0].raw_inspection; }]
    ]) await t.test(name, async t => {
        const options = await fixture(t, {mutateFiles});
        await assert.rejects(prepareLocalProfile(options), {code: "MISSING_FIXTURE"});
        await assert.rejects(fs.stat(options.out), {code: "ENOENT"});
    });
});

test("corpus_selects_observed_pairs_not_whole_table", async t => {
    const options = await fixture(t);
    assert.deepEqual(await prepareLocalProfile(options), {pairCount: 13, pickerCount: 10, configPath: path.join(options.out, "config.json")});
    const config = await loadLocalConfig(path.join(options.out, "config.json"));
    assert.equal(config.profile.id, "converter-corpus-v1");
    assert.equal(config.profile.lookup([0xa4, 0x52]), null);
    assert.equal(config.profile.lookup([0xa4, 0x40]).unicode, "一");
    assert.equal(config.profile.picker().length, 10);
    const provenance = JSON.parse(await fs.readFile(path.join(options.out, "provenance.json")));
    assert.equal(provenance.observedPairs, 2);
    assert.equal(provenance.addedPairs, 11);
    assert.equal(provenance.selectedPairs, 13);
    assert.equal(provenance.fixtures.length, 31);
    const second = {...options, out: path.join(options.corpus, "second")};
    await prepareLocalProfile(second);
    for (const name of ["profile.json", "config.json", "provenance.json"]) assert.deepEqual(await fs.readFile(path.join(options.out, name)), await fs.readFile(path.join(second.out, name)));
});

test("mapping_conflict_or_absence_fails", async t => {
    for (const [name, changes, code] of [
        ["AAC disagreement", {mutatePairs: pairs => { pairs.a2cc = "丈"; }}, "MAPPING_CONFLICT"],
        ["Ruby disagreement", {mutateProbe: probe => { probe.pairs.a2cc.unicode = "丈"; }}, "MAPPING_CONFLICT"],
        ["absent AAC", {mutatePairs: pairs => { delete pairs.a2cc; }}, "MISSING_MAPPING"],
        ["absent Ruby", {mutateProbe: probe => { delete probe.pairs.a2cc; }}, "MAPPING_CONFLICT"],
        ["absent Ruby for observed picker", {mutateFiles: files => { files[0].raw_inspection.pair_counts.a269 = 1; }, mutateProbe: probe => { delete probe.pairs.a269; }}, "MAPPING_CONFLICT"],
        ["duplicate AAC", {extraRows: "\n0xa2cc 0x5341"}, "MAPPING_CONFLICT"]
    ]) await t.test(name, async t => {
        const options = await fixture(t, changes);
        await assert.rejects(prepareLocalProfile(options), {code});
        await assert.rejects(fs.stat(options.out), {code: "ENOENT"});
    });
});

test("aliases_preserve_original_pairs", async t => {
    const options = await fixture(t);
    await prepareLocalProfile(options);
    const {profile} = await loadLocalConfig(path.join(options.out, "config.json"));
    assert.deepEqual(profile.lookup([0xa4, 0x51]), {bytes: [0xa4, 0x51], unicode: "十", width: 2});
    assert.deepEqual(profile.lookup([0xa2, 0xcc]), {bytes: [0xa2, 0xcc], unicode: "十", width: 2});
});

test("existing_out_directory_rejects", async t => {
    const options = await fixture(t);
    await fs.mkdir(options.out);
    await fs.writeFile(path.join(options.out, "provenance.json"), "preserve me");
    await assert.rejects(prepareLocalProfile(options), {code: "EEXIST"});
    assert.deepEqual(await fs.readdir(options.out), ["provenance.json"]);
    assert.equal(await fs.readFile(path.join(options.out, "provenance.json"), "utf8"), "preserve me");
});

test("invalid_scope_rejects", async t => {
    const options = await fixture(t);
    await assert.rejects(prepareLocalProfile({...options, scope: "all"}), {code: "INVALID_RESOURCE"});
});

test("CLI_scope_is_explicit_and_defaults_to_proof", async t => {
    const options = await fixture(t);
    for (const scope of ["proof", "corpus"]) {
        const out = path.join(options.corpus, `cli-${scope}`);
        const args = ["scripts/big5-local-profile.js", "--corpus", options.corpus, "--font", options.font, "--face", "0", "--out", out];
        if (scope === "corpus") args.push("--scope", scope);
        const result = JSON.parse(execFileSync(process.execPath, args, {encoding: "utf8"}));
        assert.equal(result.pairCount, scope === "corpus" ? 13 : 11);
        const {profile} = await loadLocalConfig(result.configPath);
        assert.equal(profile.id, scope === "corpus" ? "converter-corpus-v1" : "converter-subset-v1");
    }
});
