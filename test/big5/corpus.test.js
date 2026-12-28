const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const UPNG = require("upng-js");
const {hash} = require("../../app/big5/util");
const {profile, rendering} = require("./helpers");
const {assessCorpus, verifyCorpus, run} = require("../../scripts/big5-corpus");

async function fixture(t, first = Buffer.from("A"), width = 800) {
    const root = await fs.mkdtemp("/tmp/opencode/corpus-test-");
    t.after(() => fs.rm(root, {recursive: true, force: true}));
    const intakeRoot = path.join(root, "intake"); await fs.mkdir(intakeRoot);
    const png = Buffer.from(UPNG.encode([new Uint8Array(width * 460 * 4).buffer], width, 460, 0));
    const files = [];
    for (let i = 1; i <= 31; i++) {
        const id = `B5-${String(i).padStart(4, "0")}`, raw = i === 1 ? first : Buffer.from("A");
        for (const [role, bytes, name, sample] of [["raw", raw, `${i}.ans`, id], ["reference-image", png, `${i}.png`, `R-${i}`]]) {
            await fs.writeFile(path.join(intakeRoot, name), bytes);
            files.push({sample_id: sample, file_role: role, relative_path: name, supplied_number: String(i), byte_size: bytes.length,
                sha256_before: hash(bytes), ...(role === "raw" ? {reference_ids: [`R-${i}`], raw_inspection: {pair_counts: {}}} : {})});
        }
    }
    const manifestPath = path.join(root, "manifest.json");
    const save = () => fs.writeFile(manifestPath, JSON.stringify({files})); await save();
    const mapping = profile(), font = {hasGlyph: () => true};
    return {files, save, options: {manifestPath, intakeRoot, profile: mapping, rendering: rendering(), font,
        renderer: {
            glyphStatus: bytes => {
                const entry = mapping.lookup(bytes);
                return {available: entry.unicode === "█" || font.hasGlyph(entry.unicode)};
            },
            renderGlyph: async () => { throw Object.assign(Error("Fixture cannot render glyph"), {code: "MISSING_GLYPH"}); },
            exportPng: async state => Buffer.from(UPNG.encode([new Uint8Array(state.columns * state.rows * 800).buffer], state.columns * 10, state.rows * 20, 0))
        }, out: path.join(root, "out")}};
}
test("all_31_ids_once", async t => {
    const {options, files} = await fixture(t); const report = await assessCorpus(options);
    assert.equal(report.fixtures.length, 31); assert.equal(new Set(report.fixtures.map(r => r.id)).size, 31);
    for (const row of report.fixtures) { assert.equal(row.status, "supported"); assert.equal(row.visualStatus, "pending-review"); assert.ok(row.candidatePath); }
    assert.equal(report.status, "pending-review");
    for (const file of files) assert.equal(hash(await fs.readFile(path.join(options.intakeRoot, file.relative_path))), file.sha256_before);
});
test("inventory_hash_mismatch_aborts", async t => {
    const f = await fixture(t); f.files[0].sha256_before = "f".repeat(64); await f.save();
    await assert.rejects(assessCorpus(f.options), {code: "RESOURCE_MISMATCH"});
});
test("realpath_escape_rejects", async t => {
    const f = await fixture(t); await fs.unlink(path.join(f.options.intakeRoot, "1.ans"));
    await fs.symlink(f.options.manifestPath, path.join(f.options.intakeRoot, "1.ans"));
    await assert.rejects(assessCorpus(f.options), {code: "PATH_ESCAPE"});
});
test("existing_output_rejects", async t => {
    const f = await fixture(t); await fs.mkdir(f.options.out);
    await assert.rejects(assessCorpus(f.options), {code: "EEXIST"});
});
test("tail_warning_distinct_from_blocked_sgr", async t => {
    const f = await fixture(t, Buffer.from("A\x1b["));
    const r = (await assessCorpus(f.options)).fixtures[0]; assert.equal(r.status, "supported-with-diagnostics");
    assert.match(r.diagnostics[0], /INCOMPLETE_ESCAPE_TAIL/);
    const g = await fixture(t, Buffer.from("A\x1b[6m")); const b = (await assessCorpus(g.options)).fixtures[0];
    assert.equal(b.status, "blocked"); assert.equal(b.diagnostics[0].code, "UNSUPPORTED_SGR"); assert.equal(b.diagnostics[0].offset, 1);
    assert.equal(b.glyphCoverage.complete, false); assert.equal(b.candidatePath, undefined);
});
test("missing_font_glyph_is_explicit", async t => {
    const f = await fixture(t, Buffer.from([0xa4, 0x40])); f.options.font.hasGlyph = u => u !== "一";
    const r = (await assessCorpus(f.options)).fixtures[0]; assert.equal(r.status, "blocked"); assert.deepEqual(r.glyphCoverage.missing, ["一"]);
    const g = await fixture(t, Buffer.from([0xa2, 0x69])); g.options.font.hasGlyph = u => u !== "█";
    const s = (await assessCorpus(g.options)).fixtures[0]; assert.equal(s.status, "supported"); assert.ok(s.glyphCoverage.geometric.includes("█"));
});
test("corpus uses the renderer's exact-byte coverage even when the base font lacks a glyph", async t => {
    const {options} = await fixture(t, Buffer.from([0xa4, 0x40]));
    options.font.hasGlyph = unicode => unicode !== "一";
    const checked = [];
    options.renderer.glyphStatus = bytes => {
        checked.push([...bytes]);
        return {available: true};
    };
    const {fixtures} = await assessCorpus(options);
    assert.equal(fixtures[0].status, "supported");
    assert.deepEqual(fixtures[0].glyphCoverage.missing, []);
    assert.ok(checked.some(bytes => bytes.length === 2 && bytes[0] === 0xa4 && bytes[1] === 0x40));
});
test("dimension_mismatch_never_crops", async t => {
    const f = await fixture(t, Buffer.from("A"), 790); const r = (await assessCorpus(f.options)).fixtures[0];
    assert.equal(r.status, "supported"); assert.equal(r.comparison.status, "dimension-mismatch");
    assert.deepEqual(r.dimensions, {actual: {width: 800, height: 460}, reference: {width: 790, height: 460}, columns: 80, rows: 23});
    assert.equal(r.comparison.differentPixels, undefined);
    const wider = await fixture(t, Buffer.from("A"), 810);
    const w = (await assessCorpus(wider.options)).fixtures[0];
    assert.equal(w.status, "supported"); assert.equal(w.comparison.status, "dimension-mismatch");
    assert.equal(w.dimensions.reference.width, 810);
});
test("malformed_inventory_aborts", async t => {
    const f = await fixture(t); f.files[2].sample_id = f.files[0].sample_id; await f.save();
    await assert.rejects(assessCorpus(f.options), {code: "INVALID_INVENTORY"});
});
test("reference_pairing_is_bijective_and_exact", async t => {
    const f = await fixture(t);
    const raw = f.files.find(r => r.sample_id === "B5-0002");
    raw.supplied_number = "1";
    raw.reference_ids = ["R-1"];
    await f.save();
    await assert.rejects(assessCorpus(f.options), {code: "INVALID_INVENTORY"});
    assert.equal(await fs.stat(f.options.out).then(() => true, () => false), false);
});
test("surplus_inventory_record_rejects_before_output_creation", async t => {
    const f = await fixture(t);
    f.files.push({...f.files[0], sample_id: "B5-extra", relative_path: "1.ans"});
    await f.save();
    await assert.rejects(assessCorpus(f.options), {code: "INVALID_INVENTORY"});
    assert.equal(await fs.stat(f.options.out).then(() => true, () => false), false);
});
test("symlinked_output_parent_into_intake_rejects_without_intake_writes", async t => {
    const f = await fixture(t);
    const alias = path.join(path.dirname(f.options.intakeRoot), "intake-alias");
    await fs.symlink(f.options.intakeRoot, alias, "dir");
    f.options.out = path.join(alias, "review-output");
    const before = (await fs.readdir(f.options.intakeRoot)).sort();
    await assert.rejects(assessCorpus(f.options), {code: "INVALID_OUTPUT"});
    assert.deepEqual((await fs.readdir(f.options.intakeRoot)).sort(), before);
    await assert.rejects(fs.stat(path.join(f.options.intakeRoot, "review-output")), {code: "ENOENT"});
});
test("unmapped_interbyte_pair_reports_identity_not_escape_bytes", async t => {
    const f = await fixture(t, Buffer.from([0xa4, 27, 91, 51, 49, 109, 0x52]));
    f.files[0].raw_inspection.pair_counts = {a452: 1}; await f.save();
    const r = (await assessCorpus(f.options)).fixtures[0];
    assert.equal(r.diagnostics[0].code, "UNMAPPED_PAIR"); assert.equal(r.diagnostics[0].offset, 0);
    assert.deepEqual(r.mappingCoverage.missing, ["a452"]); assert.equal(r.mappingCoverage.complete, false);
});
test("renderer_resource_failure_aborts_not_blocked", async t => {
    const f = await fixture(t); f.options.renderer.exportPng = async () => { const e = Error("wrong resource"); e.code = "RESOURCE_MISMATCH"; throw e; };
    await assert.rejects(assessCorpus(f.options), {code: "RESOURCE_MISMATCH"});
});

// Synthetic reviews only; pixels are independently specified zero RGBA.
async function reviewedFixture(t, first) {
    const f = await fixture(t, first); f.options.font.fingerprint = "a".repeat(64);
    const r = f.options.rendering;
    const acceptance = {version: 1, id: "p1a-canvas-clipped-v1", fixtures: Array.from({length: 31}, (_, i) => ({
        id: `B5-${String(i + 1).padStart(4, "0")}`, status: "supported", diagnostics: [],
        review: {accepted: true, note: "Synthetic test, not authentic artwork acceptance"},
        width: 800, height: 460, rawHash: f.files[i * 2].sha256_before, referenceHash: f.files[i * 2 + 1].sha256_before,
        profileHash: f.options.profile.fingerprint, fontHash: r.fontHash, derivedFontHash: "a".repeat(64),
        faceIndex: 0, baselinePx: 17, geometryVersion: "converter-shapes-v1", runtimeFingerprint: "synthetic",
        rgbaHash: hash(new Uint8Array(800 * 460 * 4))
    }))};
    const acceptancePath = path.join(path.dirname(f.options.manifestPath), "acceptance.json");
    const saveAcceptance = () => fs.writeFile(acceptancePath, JSON.stringify(acceptance)); await saveAcceptance();
    return {...f, options: {...f.options, acceptancePath}, acceptance, saveAcceptance};
}
test("parse_success_is_not_acceptance", async t => {
    const f = await fixture(t);
    await assert.rejects(verifyCorpus(f.options), {code: "INVALID_ACCEPTANCE"});
    await assert.rejects(run({mode: "verify"}), {code: "INVALID_ACCEPTANCE"});
});
test("missing_review_rejects", async t => {
    const f = await reviewedFixture(t);
    for (const review of [undefined, {accepted: false, note: "No"}, {accepted: true, note: " "}, {accepted: "true", note: "No"}]) {
        f.acceptance.fixtures[0].review = review; await f.saveAcceptance();
        await assert.rejects(verifyCorpus(f.options), {code: "INVALID_ACCEPTANCE"});
    }
});
test("packaged acceptance pins the complete rendering configuration", async t => {
    const f = await reviewedFixture(t);
    f.acceptance.id = "lunaglyph-packaged-v1";
    f.acceptance.rendering = structuredClone(f.options.rendering);
    await f.saveAcceptance();
    assert.equal((await verifyCorpus(f.options)).status, "pass-reviewed-outcomes");
    f.acceptance.rendering.supplement = {policyId: "different-policy"};
    await f.saveAcceptance();
    await assert.rejects(verifyCorpus(f.options), {code: "RESOURCE_MISMATCH", message: "Reviewed rendering configuration differs"});
});
test("exact_reviewed_inventory_required", async t => {
    const f = await reviewedFixture(t);
    for (const id of ["B5-0002", "B5-extra"]) {
        f.acceptance.fixtures[0].id = id; await f.saveAcceptance();
        await assert.rejects(verifyCorpus(f.options), {code: "INVALID_ACCEPTANCE"});
    }
    f.acceptance.fixtures.pop(); await f.saveAcceptance();
    await assert.rejects(verifyCorpus(f.options), {code: "INVALID_ACCEPTANCE"});
});
test("one_channel_pixel_change_fails", async t => {
    const f = await reviewedFixture(t);
    f.options.renderer.exportPng = async () => {
        const pixels = new Uint8Array(800 * 460 * 4); pixels[0] = 1;
        return Buffer.from(UPNG.encode([pixels.buffer], 800, 460, 0));
    };
    await assert.rejects(verifyCorpus(f.options), {code: "BASELINE_MISMATCH"});
});
test("changed_resource_or_source_fails", async t => {
    const f = await reviewedFixture(t);
    for (const key of ["rawHash", "referenceHash", "profileHash", "fontHash", "derivedFontHash", "faceIndex", "baselinePx", "geometryVersion", "runtimeFingerprint", "width", "height"]) {
        const old = f.acceptance.fixtures[0][key]; f.acceptance.fixtures[0][key] = typeof old === "number" ? old + 1 : "f".repeat(64);
        await f.saveAcceptance(); await assert.rejects(verifyCorpus(f.options), {code: "RESOURCE_MISMATCH"});
        f.acceptance.fixtures[0][key] = old;
    }
});
test("blocked_outcome_change_requires_review", async t => {
    const f = await reviewedFixture(t, Buffer.from("A\x1b[6m")), row = f.acceptance.fixtures[0];
    row.status = "blocked"; row.diagnostics = [{code: "UNSUPPORTED_SGR", offset: 1}]; await f.saveAcceptance();
    assert.equal((await verifyCorpus(f.options)).fixtures[0].status, "blocked");
    for (const reason of [{code: "ROW_OVERFLOW", offset: 1}, {code: "UNSUPPORTED_SGR", offset: 2}]) {
        row.diagnostics = [reason]; await f.saveAcceptance();
        await assert.rejects(verifyCorpus(f.options), {code: "OUTCOME_MISMATCH"});
    }
    row.status = "supported"; row.diagnostics = []; await f.saveAcceptance();
    await assert.rejects(verifyCorpus(f.options), {code: "OUTCOME_MISMATCH"});
});
test("warning_equality_is_exact", async t => {
    const f = await reviewedFixture(t, Buffer.from("A\x1b[")), row = f.acceptance.fixtures[0];
    row.status = "supported-with-diagnostics"; row.diagnostics = ["wrong warning"]; await f.saveAcceptance();
    await assert.rejects(verifyCorpus(f.options), {code: "OUTCOME_MISMATCH"});
    row.diagnostics = ["INCOMPLETE_ESCAPE_TAIL at byte offset 1: retained incomplete final escape; not rendered"]; await f.saveAcceptance();
    assert.equal((await verifyCorpus(f.options)).fixtures[0].status, "supported-with-diagnostics");
    row.diagnostics = []; await f.saveAcceptance();
    await assert.rejects(verifyCorpus(f.options), {code: "INVALID_ACCEPTANCE"});
});
test("blocked_glyph_outcome_retains_reviewed_tail_warning", async t => {
    const f = await reviewedFixture(t, Buffer.from([0xa4, 0x40, 27]));
    f.options.font.hasGlyph = u => u !== "一";
    const row = f.acceptance.fixtures[0]; row.status = "blocked";
    row.diagnostics = [{code: "MISSING_GLYPH", offset: null}, "INCOMPLETE_ESCAPE_TAIL at byte offset 2: retained incomplete final escape; not rendered"];
    await f.saveAcceptance(); assert.equal((await verifyCorpus(f.options)).fixtures[0].status, "blocked");
    row.diagnostics.pop(); await f.saveAcceptance();
    await assert.rejects(verifyCorpus(f.options), {code: "OUTCOME_MISMATCH"});
});
test("verify_never_writes_acceptance_or_candidates", async t => {
    const f = await reviewedFixture(t), root = path.dirname(f.options.manifestPath);
    const before = await fs.readFile(f.options.acceptancePath), names = await fs.readdir(root), intake = await fs.readdir(f.options.intakeRoot);
    const assetHashes = await Promise.all(f.files.map(async file => hash(await fs.readFile(path.join(f.options.intakeRoot, file.relative_path)))));
    const report = await verifyCorpus(f.options);
    assert.equal(report.status, "pass-reviewed-outcomes"); assert.equal(report.fixtures.length, 31);
    assert.equal(report.reportPath, undefined); assert.ok(report.fixtures.every(row => row.candidatePath === undefined));
    assert.deepEqual(await fs.readFile(f.options.acceptancePath), before);
    f.acceptance.fixtures[0].rgbaHash = "f".repeat(64); await f.saveAcceptance();
    const failedBefore = await fs.readFile(f.options.acceptancePath);
    await assert.rejects(verifyCorpus(f.options), {code: "BASELINE_MISMATCH"});
    assert.deepEqual(await fs.readFile(f.options.acceptancePath), failedBefore);
    assert.deepEqual(await fs.readdir(root), names); assert.deepEqual(await fs.readdir(f.options.intakeRoot), intake);
    assert.deepEqual(await Promise.all(f.files.map(async file => hash(await fs.readFile(path.join(f.options.intakeRoot, file.relative_path))))), assetHashes);
});
test("fixed62_role_and_id_substitution_rejects", async t => {
    const f = await fixture(t); f.files[0].sample_id = "B5-extra"; await f.save();
    await assert.rejects(assessCorpus(f.options), {code: "INVALID_INVENTORY"});
    f.files[0].sample_id = "B5-0001"; f.files[0].file_role = "reference-image";
    // Keep the substituted role's content valid: test inventory, not PNG decoding.
    const png = await fs.readFile(path.join(f.options.intakeRoot, "1.png"));
    await fs.writeFile(path.join(f.options.intakeRoot, "1.ans"), png);
    f.files[0].byte_size = png.length; f.files[0].sha256_before = hash(png); await f.save();
    await assert.rejects(assessCorpus(f.options), {code: "INVALID_INVENTORY"});
    await assert.rejects(fs.stat(f.options.out), {code: "ENOENT"});
});
