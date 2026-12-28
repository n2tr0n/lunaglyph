const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const UPNG = require("upng-js");
const {importAnsi} = require("../../app/big5/import");
const {hash} = require("../../app/big5/util");
const {geometricMask} = require("../../app/big5/geometry");

async function run({report, profile, rendering, renderer, intakeRoot, manifestPath}) {
    const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
    const checks = [];
    for (const row of report.fixtures.filter(r => r.dimensions.actual)) {
        const record = manifest.files.find(f => f.sample_id === row.id);
        const raw = await fs.readFile(path.join(intakeRoot, record.relative_path));
        assert.equal(hash(raw), record.sha256_before);
        const state = importAnsi(raw, profile, rendering), counts = {};
        for (const cell of state.cells) if (cell.bytes?.length === 2) {
            const key = Buffer.from(cell.bytes).toString("hex"); counts[key] = (counts[key] || 0) + 1;
        }
        assert.deepEqual(counts, record.raw_inspection.pair_counts, `${row.id}: intake pair counts`);
        // Intake supplies independently recorded byte-slot coordinates and offsets.
        const attrsAt = offset => {
            let fg = 7, bg = 0, bright = false, blink = false;
            for (const match of raw.subarray(0, offset).toString("latin1").matchAll(/\x1b\[([0-9;]*)m/g)) {
                for (const p of match[1].split(";")) {
                    const v = Number(p);
                    if (v === 0) { fg = 7; bg = 0; bright = false; blink = false; }
                    else if (v === 1) bright = true;
                    else if (v === 5) blink = true;
                    else if (v === 25) blink = false;
                    else if (v >= 30 && v <= 37) fg = v - 30;
                    else if (v >= 40 && v <= 47) bg = v - 40;
                    else assert.fail("Unsupported SGR in successful import");
                }
            }
            return {fg: fg + (bright ? 8 : 0), bg, blink};
        };
        const examples = [...record.raw_inspection.boundary_pair_examples, ...record.raw_inspection.interbyte_examples];
        for (const example of examples) {
            const owner = (example.physical_line_1based - 1) * state.columns + example.lead_byte_slot_1based - 1;
            assert.equal(Buffer.from(state.cells[owner].bytes).toString("hex"), example.pair_hex, `${row.id}: encoded pair at ${owner}`);
            for (const [half, offset] of [[0, example.lead_offset], [1, example.trail_offset]]) {
                const cell = state.cells[owner + half]; assert.equal(cell.owner, owner);
                assert.deepEqual({fg: cell.fg, bg: cell.bg, blink: cell.blink}, attrsAt(offset), `${row.id}: independently observed half ${half} at ${owner}`);
            }
        }
        checks.push({id: row.id, pairCount: Object.values(counts).reduce((a, b) => a + b, 0), placementExamples: examples.length, sourceHashUnchanged: true});
    }
    const tall = report.fixtures.filter(r => r.status !== "blocked" && r.dimensions.rows > 100).sort((a, b) => b.dimensions.rows - a.dimensions.rows)[0];
    assert.ok(tall, "Authentic supported tall file required; synthetic coverage is not a substitute");
    const record = manifest.files.find(f => f.sample_id === tall.id);
    const state = importAnsi(await fs.readFile(path.join(intakeRoot, record.relative_path)), profile, rendering);
    const result = await renderer.render(state);
    assert.equal(result.width, state.columns * 10); assert.equal(result.height, state.rows * 20);
    const joined = new Uint8Array(result.width * result.height * 4);
    let rowStart = 0, geometricHalves = 0, splitHalves = 0;
    for (const canvas of result.canvases) {
        const rows = Math.min(100, state.rows - rowStart);
        assert.equal(canvas.width, result.width); assert.equal(canvas.height, rows * 20);
        const pixels = canvas.getContext("2d").getImageData(0, 0, result.width, canvas.height).data;
        joined.set(pixels, rowStart * 20 * result.width * 4);
        // Independent single-row renders detect duplicated, skipped or reordered chunk rows.
        for (let y = 0; y < rows; y++) {
            const single = structuredClone(state); single.rows = 1;
            const start = (rowStart + y) * state.columns;
            single.cells = single.cells.slice(start, start + state.columns).map(c => ({...c, owner: c.owner - start}));
            const one = await renderer.render(single);
            assert.deepEqual(Uint8Array.from(one.canvases[0].getContext("2d").getImageData(0, 0, result.width, 20).data),
                Uint8Array.from(pixels.slice(y * 20 * result.width * 4, (y + 1) * 20 * result.width * 4)), `row ${rowStart + y}`);
        }
        rowStart += rows;
    }
    assert.equal(rowStart, state.rows);
    for (let owner = 0; owner < state.cells.length; owner++) {
        const cell = state.cells[owner]; if (!cell.bytes) continue;
        const entry = profile.lookup(cell.bytes), mask = geometricMask(entry.unicode, entry.width * 10, 20, rendering.geometryVersion);
        if (!mask) continue;
        for (let half = 0; half < entry.width; half++) {
            const attrs = state.cells[owner + half]; geometricHalves++;
            if (entry.width === 2 && (cell.fg !== state.cells[owner + 1].fg || cell.bg !== state.cells[owner + 1].bg)) splitHalves++;
            for (let y = 0; y < 20; y++) for (let x = 0; x < 10; x++) {
                const alpha = mask[y * entry.width * 10 + half * 10 + x];
                const expected = [0, 2, 4].map(offset => Math.round((parseInt(rendering.palette[attrs.fg].slice(offset, offset + 2), 16) * alpha + parseInt(rendering.palette[attrs.bg].slice(offset, offset + 2), 16) * (255 - alpha)) / 255));
                const pixel = ((Math.floor(owner / state.columns) * 20 + y) * result.width + (owner % state.columns + half) * 10 + x) * 4;
                assert.deepEqual(Array.from(joined.slice(pixel, pixel + 4)), [...expected, 255]);
            }
        }
    }
    assert.ok(geometricHalves > 0); assert.ok(splitHalves > 0);
    const bytes = await renderer.exportPng(state), png = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    assert.equal(png.width, result.width); assert.equal(png.height, state.rows * 20);
    assert.deepEqual(new Uint8Array(UPNG.toRGBA8(png)[0]), joined);
    return {status: "pass-authentic-rendering-not-visual-acceptance", pairChecks: checks, tall: {id: tall.id, rows: state.rows, chunks: result.canvases.map(c => c.height / 20), geometricHalves, splitHalves, sequentialRows: rowStart, pngEquality: true}};
}
module.exports = {run};
