const fs = require("node:fs/promises");
const path = require("node:path");
const {isDeepStrictEqual} = require("node:util");
const UPNG = require("upng-js");
const {fail, hash, parseJson, readBounded} = require("../app/big5/util");
const {importAnsi} = require("../app/big5/import");
const {geometricMask, sharpDrawingMask, SHARP_DRAWING_GEOMETRY, PTT_DRAWING_GEOMETRY} = require("../app/big5/geometry");
const {comparePixels, verifySnapshot} = require("./big5-compare");

const defaultManifest = path.resolve(".local-corpus/intake-manifest.json");
const defaultRoot = path.resolve(".local-corpus/intake");
const ids = Array.from({length: 31}, (_, i) => `B5-${String(i + 1).padStart(4, "0")}`);
const unsupported = new Set(["ROW_OVERFLOW", "ROW_LIMIT", "UNSUPPORTED_CONTROL", "UNSUPPORTED_SGR", "INCOMPLETE_ESCAPE", "INCOMPLETE_PAIR", "MALFORMED_PAIR", "UNMAPPED_PAIR", "MISSING_GLYPH"]);
function decode(bytes) {
    if (bytes.length < 24) fail("INVALID_REFERENCE", "Truncated PNG header");
    const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
    // Bound allocation, not agreement with the grid: wider references are diagnostics.
    if (!width || !height || width > 6000 || height > 6000 || width * height > 800 * 6000) fail("INVALID_REFERENCE", "Reference exceeds bounded artwork dimensions");
    try {
        const png = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
        if (!png.width || !png.height || png.frames.length > 1) fail("INVALID_REFERENCE", "Expected one PNG artwork image");
        return {width: png.width, height: png.height, pixels: new Uint8Array(UPNG.toRGBA8(png)[0])};
    } catch (error) { fail("INVALID_REFERENCE", `Invalid PNG: ${error.message}`); }
}
async function assessCorpus(options) { return processCorpus(options); }
async function verifyCorpus(options) {
    if (typeof options.acceptancePath !== "string" || !options.acceptancePath.trim()) fail("INVALID_ACCEPTANCE", "Verification requires a reviewed acceptance manifest");
    const approved = parseJson(await readBounded(options.acceptancePath, 1024 * 1024), 1024 * 1024);
    if (approved.version !== 1 || !["p1a-canvas-clipped-v1", "lunaglyph-packaged-v1"].includes(approved.id) ||
        !Array.isArray(approved.fixtures) || approved.fixtures.length !== ids.length) fail("INVALID_ACCEPTANCE", "Expected exactly 31 reviewed outcomes");
    if (approved.id === "lunaglyph-packaged-v1" && !isDeepStrictEqual(approved.rendering, options.rendering)) {
        fail("RESOURCE_MISMATCH", "Reviewed rendering configuration differs");
    }
    const reviewed = new Map();
    for (const row of approved.fixtures) {
        if (!row || !ids.includes(row.id) || reviewed.has(row.id) || row.review?.accepted !== true ||
            typeof row.review.note !== "string" || !row.review.note.trim() || !Array.isArray(row.diagnostics) ||
            !["supported", "supported-with-diagnostics", "blocked"].includes(row.status) ||
            !/^[0-9a-f]{64}$/.test(row.rawHash) || !/^[0-9a-f]{64}$/.test(row.referenceHash)) fail("INVALID_ACCEPTANCE", "Missing, duplicate or unreviewed outcome");
        if (row.status === "blocked") {
            const primary = row.diagnostics[0];
            if (!primary || !unsupported.has(primary.code) || !(primary.offset === null || Number.isInteger(primary.offset) && primary.offset >= 0)) fail("INVALID_ACCEPTANCE", "Blocked outcome requires reviewed primary code and offset");
        } else if (row.diagnostics.some(d => typeof d !== "string" || !d.trim()) ||
            (row.status === "supported") !== (row.diagnostics.length === 0)) fail("INVALID_ACCEPTANCE", "Supported outcome requires exact warning diagnostics");
        reviewed.set(row.id, row);
    }
    return processCorpus(options, reviewed);
}
function verifyOutcome(row, expected) {
    if (row.rawHash !== expected.rawHash || row.referenceHash !== expected.referenceHash) fail("RESOURCE_MISMATCH", `Reviewed source/reference differs: ${row.id}`);
    if (row.status !== expected.status) fail("OUTCOME_MISMATCH", `Reviewed status differs: ${row.id}`);
    if (row.status === "blocked") {
        if (row.diagnostics[0]?.code !== expected.diagnostics[0].code || row.diagnostics[0]?.offset !== expected.diagnostics[0].offset) fail("OUTCOME_MISMATCH", `Reviewed blocked reason differs: ${row.id}`);
        if (!isDeepStrictEqual(row.diagnostics.filter(d => typeof d === "string"), expected.diagnostics.filter(d => typeof d === "string"))) fail("OUTCOME_MISMATCH", `Reviewed blocked warnings differ: ${row.id}`);
    } else if (!isDeepStrictEqual(row.diagnostics, expected.diagnostics)) fail("OUTCOME_MISMATCH", `Reviewed warnings differ: ${row.id}`);
}
// One inventory/import/render path; only assessment owns filesystem writes.
async function processCorpus({manifestPath = defaultManifest, intakeRoot = defaultRoot, profile, font, rendering, renderer, out}, reviewed) {
    if (!reviewed && !out) fail("INVALID_OUTPUT", "Assessment requires a new output directory");
    const manifest = parseJson(await readBounded(manifestPath, 16 * 1024 * 1024), 16 * 1024 * 1024);
    if (!Array.isArray(manifest.files) || manifest.files.length !== 62) fail("INVALID_INVENTORY", "Expected 31 raw/reference pairs");
    const root = await fs.realpath(intakeRoot), seen = new Set(), paths = new Set(), assets = new Map();
    // Validate every asset before unsupported content can produce ordinary blocked rows.
    for (const record of manifest.files) {
        if (!record || typeof record.sample_id !== "string" || seen.has(record.sample_id) || !["raw", "reference-image"].includes(record.file_role) ||
            typeof record.relative_path !== "string" || path.isAbsolute(record.relative_path) || !/^[0-9a-f]{64}$/.test(record.sha256_before) ||
            !Number.isInteger(record.byte_size) || record.byte_size < 0 || typeof record.supplied_number !== "string") fail("INVALID_INVENTORY", "Malformed or duplicate inventory record");
        seen.add(record.sample_id);
        const real = await fs.realpath(path.resolve(root, record.relative_path));
        const relative = path.relative(root, real);
        if (!relative || relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) fail("PATH_ESCAPE", "Input escapes intake root");
        if (paths.has(real)) fail("INVALID_INVENTORY", "Duplicate asset path"); paths.add(real);
        const bytes = await readBounded(real, record.file_role === "raw" ? 2 * 1024 * 1024 : 16 * 1024 * 1024);
        if (bytes.length !== record.byte_size || hash(bytes) !== record.sha256_before || (record.sha256_after && record.sha256_after !== record.sha256_before)) fail("RESOURCE_MISMATCH", "Corpus differs from inventory");
        assets.set(record.sample_id, {record, bytes, ...(record.file_role === "reference-image" ? {image: decode(bytes)} : {})});
    }
    const rawRecords = manifest.files.filter(record => record.file_role === "raw");
    const referenceRecords = manifest.files.filter(record => record.file_role === "reference-image");
    if (rawRecords.length !== ids.length || referenceRecords.length !== ids.length ||
        ids.some(id => assets.get(id)?.record.file_role !== "raw")) fail("INVALID_INVENTORY", "Expected exactly 31 raw IDs and 31 references");
    const consumedReferences = new Set();
    const pairs = ids.map(id => {
        const raw = assets.get(id), refs = manifest.files.filter(f => f.file_role === "reference-image" && f.supplied_number === raw?.record.supplied_number);
        if (raw?.record.file_role !== "raw" || refs.length !== 1 || consumedReferences.has(refs[0]?.sample_id) ||
            raw.record.reference_ids?.length !== 1 || raw.record.reference_ids[0] !== refs[0].sample_id) fail("INVALID_INVENTORY", `Missing or ambiguous pair: ${id}`);
        consumedReferences.add(refs[0].sample_id);
        return {id, raw, reference: assets.get(refs[0].sample_id)};
    });
    if (consumedReferences.size !== referenceRecords.length || referenceRecords.some(record => !consumedReferences.has(record.sample_id))) fail("INVALID_INVENTORY", "Unpaired reference inventory record");
    let output;
    if (!reviewed) {
        const requestedOutput = path.resolve(out);
        const outputParent = await fs.realpath(path.dirname(requestedOutput));
        output = path.join(outputParent, path.basename(requestedOutput));
        if (output === root || output.startsWith(root + path.sep)) fail("INVALID_OUTPUT", "Output must not modify intake");
        await fs.mkdir(output); // Exclusive: never overwrite previous evidence.
    }
    const report = {version: 1, status: reviewed ? "pass-reviewed-outcomes" : "pending-review", profileId: profile.id, profileHash: profile.fingerprint, rendering,
        fontHash: font.fontHash || rendering.fontHash, derivedFontHash: font.fingerprint || null, fixtures: []};
    const finish = row => { if (reviewed) verifyOutcome(row, reviewed.get(row.id)); report.fixtures.push(row); };
    for (const {id, raw, reference} of pairs) {
        const row = {id, rawHash: hash(raw.bytes), referenceHash: hash(reference.bytes), status: "blocked", diagnostics: [], dimensions: {reference: {width: reference.image.width, height: reference.image.height}},
            mappingCoverage: {checked: 0, missing: [], complete: false}, glyphCoverage: {checked: 0, missing: [], geometric: [], complete: false}, visualStatus: "blocked", comparison: {status: "not-performed"}};
        let state;
        try { state = importAnsi(raw.bytes, profile, rendering); }
        catch (error) {
            if (!unsupported.has(error.code)) throw error;
            row.diagnostics.push({code: error.code, offset: error.offset ?? null, message: error.message});
            if (error.code === "UNMAPPED_PAIR" && Number.isInteger(error.offset)) {
                // The importer reports the lead offset; the trail can follow interbyte SGR.
                let trail = error.offset + 1;
                while (raw.bytes[trail] === 27) {
                    const sgr = /^\x1b\[[0-9;]*m/.exec(raw.bytes.subarray(trail).toString("latin1"));
                    if (!sgr) throw error;
                    trail += sgr[0].length;
                }
                row.mappingCoverage.missing.push(Buffer.from([raw.bytes[error.offset], raw.bytes[trail]]).toString("hex"));
            }
            finish(row); continue;
        }
        const identities = new Map();
        for (const cell of state.cells) if (cell.bytes) identities.set(Buffer.from(cell.bytes).toString("hex"), profile.lookup(cell.bytes));
        row.mappingCoverage = {checked: identities.size, missing: [], complete: true};
        const missing = new Set(), geometric = new Set();
        const geometry = rendering.geometryVersion;
        for (const entry of identities.values()) {
            const width = entry.width * rendering.cellWidth, height = rendering.cellHeight;
            if (geometricMask(entry.unicode, width, height, geometry) ||
                ([SHARP_DRAWING_GEOMETRY, PTT_DRAWING_GEOMETRY].includes(geometry) && sharpDrawingMask(entry.unicode, width, height, geometry))) {
                geometric.add(entry.unicode);
            }
            if (renderer.glyphStatus(entry.bytes).available) continue;
            // Some imported bytes are deliberately absent from the picker but still render.
            try {
                await renderer.renderGlyph({bytes: entry.bytes, rendering,
                    attrs: Array.from({length: entry.width}, () => ({fg: 7, bg: 0}))});
            } catch (error) {
                if (error.code !== "MISSING_GLYPH") throw error;
                missing.add(entry.unicode);
            }
        }
        row.glyphCoverage = {checked: identities.size, missing: [...missing], geometric: [...geometric], complete: true};
        row.dimensions = {actual: {width: state.columns * 10, height: state.rows * 20}, reference: row.dimensions.reference, columns: state.columns, rows: state.rows};
        row.diagnostics = [...state.source.diagnostics];
        if (row.glyphCoverage.missing.length) {
            row.diagnostics.unshift({code: "MISSING_GLYPH", offset: null, message: "Renderer lacks a required glyph"});
            finish(row); continue;
        }
        const encoded = Buffer.from(await renderer.exportPng(state)), actual = decode(encoded);
        if (actual.width !== row.dimensions.actual.width || actual.height !== row.dimensions.actual.height) fail("RENDER_FAILED", "Renderer output differs from grid");
        row.comparison = actual.width !== reference.image.width || actual.height !== reference.image.height ? {status: "dimension-mismatch"} :
            {status: "diagnostic-only", ...comparePixels(actual.pixels, reference.image.pixels, state, profile)};
        row.status = row.diagnostics.length ? "supported-with-diagnostics" : "supported"; row.visualStatus = "pending-review";
        const context = {width: actual.width, height: actual.height, rawHash: row.rawHash, referenceHash: row.referenceHash,
            profileHash: profile.fingerprint, fontHash: report.fontHash, derivedFontHash: report.derivedFontHash,
            faceIndex: rendering.faceIndex, baselinePx: rendering.baselinePx, geometryVersion: rendering.geometryVersion, runtimeFingerprint: rendering.runtimeFingerprint};
        Object.assign(row, context, {rgbaHash: hash(actual.pixels)});
        if (reviewed) {
            verifyOutcome(row, reviewed.get(id));
            verifySnapshot(actual.pixels, context, reviewed.get(id));
            row.visualStatus = "reviewed-exact-match";
        } else {
            row.candidatePath = path.join(output, `${id}-candidate.png`);
            await fs.writeFile(row.candidatePath, encoded, {flag: "wx"});
        }
        finish(row);
    }
    if (!reviewed) {
        report.reportPath = path.join(output, "report.json");
        await fs.writeFile(report.reportPath, JSON.stringify(report, null, 2) + "\n", {flag: "wx"});
    }
    return report;
}
async function run({configPath, manifestPath = defaultManifest, intakeRoot = defaultRoot, out, mode = "assess", acceptancePath, checkRendering = false}) {
    if (!["assess", "verify"].includes(mode) || mode === "assess" && acceptancePath !== undefined) fail("UNSUPPORTED_MODE", "Expected assess or verify mode");
    if (mode === "verify" && (typeof acceptancePath !== "string" || !acceptancePath.trim())) fail("INVALID_ACCEPTANCE", "Verification requires acceptancePath");
    if (mode === "verify" && (out !== undefined || checkRendering)) fail("INVALID_OUTPUT", "Verification cannot write candidates or rendering checks");
    const {loadResourceBundle} = require("../app/big5/resource-bundle");
    const bundle = await loadResourceBundle(configPath);
    const options = {manifestPath, intakeRoot, out, acceptancePath, ...bundle};
    const report = mode === "verify" ? await verifyCorpus(options) : await assessCorpus(options);
    if (checkRendering) {
        const checks = await require("../test/electron/corpus-tests").run({...options, report});
        await fs.writeFile(path.join(path.dirname(report.reportPath), "rendering-checks.json"), JSON.stringify(checks, null, 2) + "\n", {flag: "wx"});
        report.renderingChecks = checks;
    }
    return report;
}
module.exports = {assessCorpus, verifyCorpus, run};
