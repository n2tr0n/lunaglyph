const fs = require("node:fs/promises");
const path = require("node:path");
const {createProfile} = require("../app/big5/profile");
const {fail, hash, parseJson, readBounded} = require("../app/big5/util");

// Ten individually checked drawing identities, not an imported third-party table.
const pickerIdentities = {a262: "▁", a265: "▄", a268: "▇", a269: "█", a2a8: "◢", a2a9: "◣", a2ab: "◤", a2aa: "◥", a277: "─", a278: "│"};

async function prepareLocalProfile({corpus, font, face, out, scope = "proof"}) {
    if (scope !== "proof" && scope !== "corpus") fail("INVALID_RESOURCE", "Invalid profile scope");
    if (!Number.isInteger(face) || face < 0) fail("INVALID_RESOURCE", "Invalid font face");
    const manifestPath = path.join(corpus, "intake-manifest.json");
    const probePath = path.join(corpus, "uao-probe.json");
    const mappingPath = path.join(corpus, "aac-client-datafolder/Mapping/moz18-b2u.txt");
    const manifestBytes = await readBounded(manifestPath, 16 * 1024 * 1024);
    const probeBytes = await readBounded(probePath, 1024 * 1024);
    const mappingBytes = await readBounded(mappingPath, 4 * 1024 * 1024);
    const manifest = parseJson(manifestBytes, 16 * 1024 * 1024);
    const probe = parseJson(probeBytes, 1024 * 1024);
    const wanted = new Set([...Object.keys(pickerIdentities), "a440"]);
    const fixtures = scope === "proof" ? ["B5-0021", "B5-0012"] :
        Array.from({length: 31}, (_, i) => `B5-${String(i + 1).padStart(4, "0")}`);
    const observed = new Set();
    for (const id of fixtures) {
        const records = Array.isArray(manifest.files) ? manifest.files.filter(f => f?.sample_id === id) : [];
        const record = records[0];
        const counts = record?.raw_inspection?.pair_counts;
        if (!counts || typeof counts !== "object" || Array.isArray(counts) || (scope === "corpus" && (records.length !== 1 || record.file_role !== "raw"))) fail("MISSING_FIXTURE", `Required raw fixture inventory is unavailable or duplicated: ${id}`);
        for (const key of Object.keys(counts)) {
            observed.add(key);
            wanted.add(key);
        }
    }
    const pairs = {};
    for (const line of mappingBytes.toString("utf8").split(/\r?\n/)) {
        const row = /^\s*0x([0-9a-f]{4})\s+0x([0-9a-f]{1,6})(?:\s|$)/i.exec(line);
        if (!row || !wanted.has(row[1].toLowerCase())) continue;
        const key = row[1].toLowerCase();
        if (Object.hasOwn(pairs, key)) fail("MAPPING_CONFLICT", "Duplicate selected mapping");
        const point = parseInt(row[2], 16);
        if (point > 0x10ffff) fail("MAPPING_CONFLICT", "Invalid selected Unicode identity");
        const unicode = String.fromCodePoint(point);
        if (scope === "corpus" && observed.has(key) && !probe.pairs[key]?.unicode) fail("MAPPING_CONFLICT", `Observed Ruby identity is absent at ${key}`);
        const expected = pickerIdentities[key] || (key === "a440" ? "一" : probe.pairs[key]?.unicode);
        if (!expected || unicode !== expected || (probe.pairs[key] && unicode !== probe.pairs[key].unicode)) fail("MAPPING_CONFLICT", `Selected mapping disagreement at ${key}`);
        pairs[key] = unicode;
    }
    if (Object.keys(pairs).length !== wanted.size) fail("MISSING_MAPPING", "Some selected mappings are absent");
    const selectedPairs = scope === "proof" ? pairs : Object.fromEntries(Object.entries(pairs).sort(([a], [b]) => a.localeCompare(b)));
    const definition = {id: scope === "proof" ? "converter-subset-v1" : "converter-corpus-v1", pairs: selectedPairs, picker: Object.keys(pickerIdentities)};
    const profile = createProfile(definition);
    const fontPath = path.resolve(font);
    const fontBytes = await readBounded(fontPath, 64 * 1024 * 1024);
    // Never overwrite prior generated resources: a new directory is an explicit run.
    await fs.mkdir(path.dirname(path.resolve(out)), {recursive: true});
    await fs.mkdir(out);
    const write = (name, value) => fs.writeFile(path.join(out, name), JSON.stringify(value, null, 2) + "\n", {flag: "wx"});
    await write("profile.json", definition);
    await write("config.json", {profilePath: "profile.json", profileHash: profile.fingerprint, fontPath, fontHash: hash(fontBytes), faceIndex: face});
    await write("provenance.json", {fixtures, ...(scope === "corpus" ? {scope, observedPairs: observed.size, addedPairs: wanted.size - observed.size} : {}), selectedPairs: wanted.size, pickerCount: 10, sources: {
        manifest: hash(manifestBytes), probe: hash(probeBytes), aacDecode: hash(mappingBytes), font: hash(fontBytes)
    }, note: scope === "proof" ? "Local experiment subset; not a redistribution or universal mapping profile." : "Local starter-corpus profile; not a redistribution or universal mapping profile."});
    return {pairCount: wanted.size, pickerCount: 10, configPath: path.resolve(out, "config.json")};
}

if (require.main === module) {
    const args = require("minimist")(process.argv.slice(2));
    if (!args.corpus || !args.font || !args.out || args.face === undefined) {
        console.error("Usage: node scripts/big5-local-profile.js --corpus DIR --font FILE --face INDEX --out NEW_DIR [--scope proof|corpus]");
        process.exitCode = 1;
    } else {
        prepareLocalProfile({corpus: args.corpus, font: args.font, face: Number(args.face), out: args.out, scope: args.scope})
            .then(result => console.log(JSON.stringify(result)))
            .catch(error => { console.error(`${error.code || "ERROR"}: ${error.message}`); process.exitCode = 1; });
    }
}
module.exports = {prepareLocalProfile};
