const fs = require("node:fs/promises");
const path = require("node:path");
const UPNG = require("upng-js");
const {fail, hash, parseJson, readBounded} = require("../app/big5/util");
const {geometricMask} = require("../app/big5/geometry");

function comparePixels(actual, reference, state, profile) {
    const width = state.columns * 10, height = state.rows * 20;
    if (actual.length !== width * height * 4 || reference.length !== actual.length) fail("DIMENSION_MISMATCH", "Comparison dimensions differ");
    const result = {differentPixels: 0, geometricPixelsDifferent: 0, glyphRegionPixelsDifferent: 0,
        blankPixelsDifferent: 0, splitBoundaryPixelsDifferent: 0, interiorColorPixelsDifferent: 0, glyphEdgePixelsDifferent: 0, differentCells: 0, geometricMismatchRowsWithinCell: {}};
    const cells = new Set(), units = new Map();
    for (let i = 0; i < actual.length; i += 4) {
        if (actual[i] === reference[i] && actual[i + 1] === reference[i + 1] && actual[i + 2] === reference[i + 2] && actual[i + 3] === reference[i + 3]) continue;
        result.differentPixels++;
        const pixel = i / 4, x = pixel % width, y = Math.floor(pixel / width);
        const index = Math.floor(y / 20) * state.columns + Math.floor(x / 10), owner = state.cells[index].owner;
        let unit = units.get(owner);
        if (!unit) {
            const entry = profile.lookup(state.cells[owner].bytes);
            unit = {entry, geometric: geometricMask(entry.unicode) !== null}; units.set(owner, unit);
        }
        cells.add(index);
        if (unit.entry.unicode === " ") result.blankPixelsDifferent++;
        else if (unit.geometric) {
            result.geometricPixelsDifferent++;
            result.geometricMismatchRowsWithinCell[y % 20] = (result.geometricMismatchRowsWithinCell[y % 20] || 0) + 1;
        }
        else result.glyphRegionPixelsDifferent++;
        const gx = x - (owner % state.columns) * 10;
        if (unit.entry.width === 2 && (gx === 9 || gx === 10)) result.splitBoundaryPixelsDifferent++;
        if (state.rendering?.palette) {
            const cell = state.cells[index], palette = state.rendering.palette;
            const expectedHex = [actual[i], actual[i + 1], actual[i + 2]].map(b => b.toString(16).padStart(2, "0")).join("");
            if (expectedHex === palette[cell.bg] || expectedHex === palette[cell.fg]) result.interiorColorPixelsDifferent++;
            else result.glyphEdgePixelsDifferent++;
        }
    }
    result.differentCells = cells.size;
    return result;
}

async function run({configPath, baselinePath = path.resolve(".local-corpus/moebius-experiment/accepted-baseline-v1/manifest.json")}) {
    const {loadLocalConfig} = require("../app/big5/profile-config");
    const {loadFontResource} = require("../app/big5/font-resource");
    const {importAnsi} = require("../app/big5/import");
    const {createRenderer} = require("../app/big5/renderer");
    const config = await loadLocalConfig(configPath), font = await loadFontResource(config);
    const renderer = createRenderer({profile: config.profile, font});
    const approved = parseJson(await readBounded(baselinePath, 1024 * 1024), 1024 * 1024);
    if (approved.version !== 1 || approved.id !== "canvas-clipped-v1" || !Array.isArray(approved.fixtures)) fail("INVALID_BASELINE", "Unsupported approved baseline manifest");
    const manifest = JSON.parse(await fs.readFile(".local-corpus/intake-manifest.json", "utf8"));
    const report = {status: "needs-baseline-review", fontHash: config.fontHash, faceIndex: config.faceIndex, faceName: font.faceName,
        derivedFontHash: font.fingerprint, runtime: {electron: process.versions.electron, chrome: process.versions.chrome, platform: process.platform, acceleration: "disabled"},
        geometryVersion: "converter-shapes-v1", tolerance: "none; exact comparison, baseline sweep is diagnostic only", fixtures: [], converterSources: {}};
    for (const file of ["lib/ansi_art/png_converter.rb", "lib/ansi_art/document.rb", "lib/ansi_art/buffer.rb"]) report.converterSources[file] = hash(await fs.readFile(path.resolve("../big5-ansiart-png-converter", file)));
    const out = path.resolve(".local-corpus/moebius-experiment", `render-comparison-${Date.now()}`);
    await fs.mkdir(out);
    for (const id of ["B5-0021", "B5-0012"]) {
        const rawRecord = manifest.files.find(f => f.sample_id === id);
        const imageRecord = manifest.files.find(f => f.file_role === "reference-image" && f.supplied_number === rawRecord.supplied_number);
        const raw = await fs.readFile(path.resolve(".local-corpus/intake", rawRecord.relative_path));
        const pngBytes = await fs.readFile(path.resolve(".local-corpus/intake", imageRecord.relative_path));
        if (hash(raw) !== rawRecord.sha256_before || hash(pngBytes) !== imageRecord.sha256_before) fail("RESOURCE_MISMATCH", "Corpus differs from inventory");
        const png = UPNG.decode(pngBytes.buffer.slice(pngBytes.byteOffset, pngBytes.byteOffset + pngBytes.byteLength));
        const reference = new Uint8Array(UPNG.toRGBA8(png)[0]);
        const fixture = {id, referenceId: imageRecord.sample_id, width: png.width, height: png.height, baselines: []};
        const snapshot = approved.fixtures.find(f => f.id === id);
        if (!snapshot) fail("INVALID_BASELINE", "Approved fixture snapshot missing");
        for (let baselinePx = 14; baselinePx <= 20; baselinePx++) {
            const rendering = {id: "converter-canvas-v1", fontHash: config.fontHash, faceIndex: config.faceIndex, cellWidth: 10, cellHeight: 20, fontSize: 20, baselinePx,
                palette: ["000000", "800000", "008000", "808000", "000080", "800080", "008080", "c0c0c0", "808080", "ff0000", "00ff00", "ffff00", "0000ff", "ff00ff", "00ffff", "ffffff"],
                geometryVersion: "converter-shapes-v1", runtimeFingerprint: `electron-${process.versions.electron}-chrome-${process.versions.chrome}-software`};
            const state = importAnsi(raw, config.profile, rendering);
            if (png.width !== state.columns * 10 || png.height !== state.rows * 20) fail("DIMENSION_MISMATCH", "Reference dimensions differ from grid");
            const encoded = await renderer.exportPng(state);
            const actualPng = UPNG.decode(encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength));
            const actual = new Uint8Array(UPNG.toRGBA8(actualPng)[0]);
            if (baselinePx === 17) {
                verifySnapshot(actual, {width: actualPng.width, height: actualPng.height, rawHash: hash(raw), referenceHash: hash(pngBytes),
                    profileHash: config.profile.fingerprint, fontHash: config.fontHash, derivedFontHash: font.fingerprint,
                    faceIndex: config.faceIndex, baselinePx, geometryVersion: rendering.geometryVersion, runtimeFingerprint: rendering.runtimeFingerprint}, snapshot);
                fixture.approvedSnapshot = "exact-pixel-match";
            }
            fixture.baselines.push({baselinePx, ...comparePixels(actual, reference, state, config.profile)});
            await fs.writeFile(path.join(out, `${id}-baseline-${baselinePx}.png`), encoded, {flag: "wx"});
        }
        fixture.bestDiagnosticBaseline = fixture.baselines.reduce((best, row) => row.differentPixels < best.differentPixels ? row : best);
        report.fixtures.push(fixture);
    }
    report.status = "pass-approved-working-baseline";
    report.approvedBaseline = {id: approved.id, path: baselinePath, guarantee: "Exact pixels and pinned resources at baseline 17; original converter differences remain diagnostics."};
    await fs.writeFile(path.join(out, "report.json"), JSON.stringify(report, null, 2) + "\n", {flag: "wx"});
    return JSON.stringify({reportPath: path.join(out, "report.json"), status: report.status, fixtures: report.fixtures.map(f => ({id: f.id, approvedSnapshot: f.approvedSnapshot, originalConverterDiagnostics: f.bestDiagnosticBaseline}))}, null, 2);
}
function verifySnapshot(pixels, context, expected) {
    for (const key of ["width", "height", "rawHash", "referenceHash", "profileHash", "fontHash", "derivedFontHash", "faceIndex", "baselinePx", "geometryVersion", "runtimeFingerprint"]) {
        if (!expected || expected[key] !== context[key]) fail("RESOURCE_MISMATCH", `Approved baseline ${key} differs`);
    }
    if (!(pixels instanceof Uint8Array) || pixels.length !== context.width * context.height * 4 ||
        !/^[0-9a-f]{64}$/.test(expected.rgbaHash) || hash(pixels) !== expected.rgbaHash) fail("BASELINE_MISMATCH", "Pixels differ from the frozen approved Canvas snapshot");
    return true;
}
module.exports = {comparePixels, verifySnapshot, run};
