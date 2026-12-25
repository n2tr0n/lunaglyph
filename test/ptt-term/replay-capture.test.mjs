import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import upng from "upng-js";

test("captures repeatable control checkpoints with both blink phases", {
    skip: !process.env.PTT_REPLAY_ELECTRON && "requires an isolated Xvfb Electron run"
}, () => {
    const { PTT_REPLAY_ELECTRON: electron, PTT_REPLAY_UPSTREAM: upstream } = process.env;
    assert.ok(upstream, "Set PTT_REPLAY_UPSTREAM");
    const root = mkdtempSync(join(tmpdir(), "ptt-capture-test-"));
    const harness = fileURLToPath(new URL("./replay-harness.cjs", import.meta.url));
    const run = (out, assets = upstream) =>
        spawnSync(electron, [harness, "--upstream", assets, "--controls", "--out", out], { encoding: "utf8" });
    try {
        const first = join(root, "first");
        const second = join(root, "second");
        const incomplete = join(root, "incomplete");
        mkdirSync(incomplete);
        const rejected = run(join(root, "rejected"), incomplete);
        assert.notEqual(rejected.status, 0);
        assert.match(rejected.stderr, /Missing pinned ptt-term asset/);
        assert.deepEqual(readdirSync(root), ["incomplete"]);
        const conflict = spawnSync(electron, [harness, "--upstream", upstream, "--controls", "--sample=",
            "--out", join(root, "conflict")], { encoding: "utf8" });
        assert.notEqual(conflict.status, 0);
        assert.match(conflict.stderr, /Usage:/);
        assert.deepEqual(readdirSync(root), ["incomplete"]);

        for (const out of [first, second]) {
            const result = run(out);
            assert.equal(result.status, 0, result.stderr);
        }
        const read = (directory, file) => readFileSync(join(directory, file));
        const report = JSON.parse(read(first, "report.json"));
        assert.deepEqual(read(first, "report.json"), read(second, "report.json"));
        assert.equal(report.environment.dpr, 1);
        const capture = name => {
            const checkpoint = report.checkpoints.find(entry => entry.name === name);
            assert.equal(checkpoint.prefixEquivalent, true);
            assert.deepEqual(read(first, `${name}.cells.json`), read(second, `${name}.cells.json`));
            assert.deepEqual([checkpoint.visible.width, checkpoint.visible.height], [1040, 624]);
            return { checkpoint, cells: JSON.parse(read(first, `${name}.cells.json`)) };
        };
        const layout = capture("layout").cells;
        assert.equal(layout[0][0].ch, "A");
        assert.equal(layout[0][1].ch, "中");
        assert.equal(layout[0][2].isDBCSTrail, true);
        assert.equal(layout[0][3].ch, "B");
        assert.equal(layout[1][78].ch, "中");
        assert.equal(layout[1][79].isDBCSTrail, true);
        assert.equal(layout[2][79].ch, "Z");
        assert.equal(layout[3][0].ch, "中");
        assert.equal(layout[3][1].isDBCSTrail, true);
        assert.equal(layout[5][1].ch, "L");
        assert.equal(layout[5][0].ch, "C");
        assert.equal(layout[6][1].ch, " ");
        assert.equal(layout[6][0].ch, "X");
        assert.equal(layout[7][0].ch, " ");
        assert.equal(capture("before-scroll").cells[0][0].ch, "T");
        const scroll = capture("after-scroll").cells;
        assert.equal(scroll[0][0].ch, "N");
        assert.equal(scroll[22][79].ch, "Z");
        assert.equal(scroll[23][0].ch, "中");
        const { checkpoint, cells } = capture("attributes");
        assert.deepEqual(cells[0].slice(0, 4).map(({ fg, bg, bright, blink }) => [fg, bg, bright, blink]), [
            [1, 4, true, true], [2, 1, false, false], [7, 0, false, false], [3, 6, false, true]
        ]);
        assert.deepEqual(checkpoint.changedCells.map(({ row, column }) => [row, column]), [[0, 0], [0, 3]]);
        assert.ok(checkpoint.changedCells.every(({ hiddenInk, visibleInk, backgroundMismatches }) =>
            hiddenInk === 0 && visibleInk > 0 && backgroundMismatches === 0));
        assert.ok(checkpoint.probes.every(({ ink }) => ink > 0));
        assert.notEqual(checkpoint.visible.rgbaSha256, checkpoint.hidden.rgbaSha256);
        const backgrounds = ["0,0,128,255", "128,0,0,255", "0,0,0,255", "0,128,128,255"];
        const foregrounds = ["255,0,0,255", "0,128,0,255", "192,192,192,255", "128,128,0,255"];
        for (const phase of ["visible", "hidden"]) {
            const png = read(first, `attributes.${phase}.png`);
            const image = upng.decode(png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength));
            const pixels = new Uint8Array(upng.toRGBA8(image)[0]);
            for (const [column, background] of backgrounds.entries()) {
                const colours = new Set();
                for (let y = 0; y < 26; y++) {
                    for (let x = column * 13; x < (column + 1) * 13; x++) {
                        const start = (y * image.width + x) * 4;
                        colours.add(pixels.subarray(start, start + 4).join(","));
                    }
                }
                if (phase === "hidden" && cells[0][column].blink) {
                    assert.deepEqual(colours, new Set([background]));
                } else {
                    assert.ok(colours.has(background), `${phase} column ${column}: missing background`);
                    assert.ok(colours.has(foregrounds[column]), `${phase} column ${column}: missing foreground`);
                }
            }
        }

        const collision = run(first);
        assert.notEqual(collision.status, 0);
        assert.match(collision.stderr, /Output directory already exists/);
        assert.deepEqual(read(first, "report.json"), read(second, "report.json"));
    } finally {
        rmSync(root, { recursive: true });
    }
});

test("captures selected originals before scroll and at EOF using verified source bytes", {
    skip: !process.env.PTT_REPLAY_ELECTRON && "requires an isolated Xvfb Electron run"
}, () => {
    const { PTT_REPLAY_ELECTRON: electron, PTT_REPLAY_UPSTREAM: upstream, PTT_REPLAY_CORPUS: corpus } = process.env;
    assert.ok(upstream && corpus, "Set PTT_REPLAY_UPSTREAM and PTT_REPLAY_CORPUS");
    const root = mkdtempSync(join(tmpdir(), "ptt-original-test-"));
    const harness = fileURLToPath(new URL("./replay-harness.cjs", import.meta.url));
    const run = (sample, out) => spawnSync(electron, [harness, "--upstream", upstream,
        "--sample", sample, "--corpus", corpus, "--out", out], { encoding: "utf8" });
    try {
        const unknown = run("B5-0099", join(root, "unknown"));
        assert.notEqual(unknown.status, 0);
        assert.match(unknown.stderr, /Unsupported sample/);
        const manifest = JSON.parse(readFileSync(join(corpus, "intake-manifest.json")));
        for (const sample of ["B5-0021", "B5-0012", "B5-0022", "B5-0027"]) {
            const out = join(root, sample);
            const result = run(sample, out);
            assert.equal(result.status, 0, result.stderr);
            const report = JSON.parse(readFileSync(join(out, "report.json")));
            const record = manifest.files.find(entry => entry.sample_id === sample);
            assert.equal(report.inputSha256, record.sha256_before);
            assert.equal(report.feedEquivalent, true);
            assert.equal(report.checkpoints.at(-1).offset, record.byte_size);
            assert.ok(report.checkpoints.every(entry => entry.prefixEquivalent && entry.probes.length > 0));
            const selected = report.checkpoints[0];
            assert.ok(selected.offset < record.byte_size);
            const cells = JSON.parse(readFileSync(join(out, `${selected.name}.cells.json`)));
            const probe = (row, column) => selected.probes.find(p => p.row === row && p.column === column);
            switch (sample) {
            case "B5-0021":
                assert.equal(cells[0][2].ch, "╔");
                assert.equal(cells[0][3].isDBCSTrail, true);
                assert.ok(probe(0, 2).ink > 0 && !probe(0, 2).split);
                break;
            case "B5-0012":
                assert.equal(cells[1][11].ch, "◤");
                assert.deepEqual(cells[1].slice(11, 13).map(({ fg, bg }) => [fg, bg]), [[7, 0], [0, 7]]);
                assert.ok(probe(1, 11).ink > 0 && probe(1, 11).split);
                break;
            case "B5-0022":
                assert.equal(cells[1][4].ch, "★");
                assert.equal(selected.changedCells.length, 10);
                assert.ok(selected.changedCells.every(({ row, column, hiddenInk, backgroundMismatches }) =>
                    cells[row][column].blink && hiddenInk === 0 && backgroundMismatches === 0));
                assert.ok(selected.changedCells.some(({ row, column }) => row === 1 && column === 4));
                break;
            case "B5-0027":
                assert.equal(selected.name, "long-row");
                assert.deepEqual([selected.end.row, selected.end.column], [15, 10]);
                assert.ok(probe(15, 9).ink > 0);
                break;
            }
        }
    } finally {
        rmSync(root, { recursive: true });
    }
});

test("saves edited Big5 ANSI in LunaGlyph and replays the exact cell and pixel changes", {
    skip: !process.env.PTT_REPLAY_ELECTRON && "requires an isolated Xvfb Electron run"
}, () => {
    const { PTT_REPLAY_ELECTRON: electron, PTT_REPLAY_UPSTREAM: upstream, PTT_REPLAY_CORPUS: corpus } = process.env;
    assert.ok(upstream && corpus, "Set PTT_REPLAY_UPSTREAM and PTT_REPLAY_CORPUS");
    const root = mkdtempSync(join(tmpdir(), "ptt-ansi-save-"));
    const product = fileURLToPath(new URL("../electron/ansi-save-harness.cjs", import.meta.url));
    const replay = fileURLToPath(new URL("./replay-harness.cjs", import.meta.url));
    const edited = join(root, "edited.ans");
    const out = join(root, "replay");
    try {
        const save = spawnSync(electron, [product, corpus, edited], { encoding: "utf8" });
        assert.equal(save.status, 0, save.stderr);
        assert.match(save.stdout, /reopened exact edited cells/);
        const capture = spawnSync(electron, [replay, "--upstream", upstream, "--sample", "B5-0022",
            "--corpus", corpus, "--edited", edited, "--out", out], { encoding: "utf8" });
        assert.equal(capture.status, 0, capture.stderr);
        const read = file => readFileSync(join(out, file));
        const original = JSON.parse(read("original.cells.json"));
        const changed = JSON.parse(read("edited.cells.json"));
        assert.equal(original[1][67].ch, "覺");
        assert.equal(original[1][4].ch, "★");
        assert.equal(original[1][5].blink, true);
        original[1][67].ch = "中";
        Object.assign(original[1][5], {fg: 2, bg: 1});
        assert.deepEqual(changed, original);
        for (const phase of ["visible", "hidden"]) {
            const pixels = name => {
                const png = read(`${name}.${phase}.png`);
                const image = upng.decode(png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength));
                return new Uint8Array(upng.toRGBA8(image)[0]);
            };
            const originalPixels = pixels("original");
            const editedPixels = pixels("edited");
            const changedTiles = new Set();
            let outside = null;
            for (let pixel = 0; pixel < originalPixels.length / 4; pixel++) {
                const i = pixel * 4;
                if (originalPixels[i] !== editedPixels[i] || originalPixels[i + 1] !== editedPixels[i + 1] ||
                    originalPixels[i + 2] !== editedPixels[i + 2] || originalPixels[i + 3] !== editedPixels[i + 3]) {
                    const x = pixel % 1040;
                    const y = Math.floor(pixel / 1040);
                    changedTiles.add(`${Math.floor(x / 13)},${Math.floor(y / 26)}`);
                    const recolouredHalf = x >= 65 && x < 78 && y >= 26 && y < 52;
                    // The pinned Canvas Han font draws up to two pixels above this tile.
                    const hanGlyph = x >= 871 && x < 897 && y >= 24 && y < 52;
                    if (!recolouredHalf && !hanGlyph) outside ??= [x, y];
                }
            }
            assert.ok(changedTiles.has("5,1") && changedTiles.has("67,1"), `${phase} displays both edits`);
            assert.equal(outside, null, `${phase} changed outside the measured edit bounds: ${outside}`);
        }
        for (const [name, label] of [["wide", "wrap"], ["small", "footer"], ["tall", "scroll"]]) {
            const file = join(root, `${name}.ans`);
            const folder = join(root, name);
            const capture = spawnSync(electron, [replay, "--upstream", upstream, "--file", file, "--out", folder],
                { encoding: "utf8" });
            assert.equal(capture.status, 0, capture.stderr);
            const report = JSON.parse(readFileSync(join(folder, "report.json")));
            const frame = checkpoint => JSON.parse(readFileSync(join(folder, `${checkpoint}.cells.json`)));
            const eof = report.checkpoints.at(-1);
            assert.ok(report.feedEquivalent && eof.visible.rgbaSha256);
            if (label === "footer") {
                assert.equal(readFileSync(file).length - eof.offset, 129);
                assert.equal(frame("eof")[0][0].ch, "A");
                assert.ok(!frame("eof").some(row => row.map(cell => cell.ch).join("").includes("SAUCE00")));
            } else {
                assert.equal(eof.offset, readFileSync(file).length);
                const first = report.checkpoints[0];
                if (label === "wrap") {
                    assert.equal(first.end.row, 1);
                    assert.equal(first.end.column, 40);
                } else {
                    assert.equal(first.end.row, 0);
                    assert.equal(eof.end.row, 23);
                    assert.equal(frame(first.name)[0][0].ch, "A");
                    assert.notDeepEqual(frame(first.name), frame("eof"));
                }
            }
        }
        const compare = join(root, "compare-small");
        const small = join(root, "small.ans");
        const comparison = spawnSync(electron, [replay, "--upstream", upstream, "--sample", "B5-0022",
            "--corpus", corpus, "--edited", small, "--out", compare], { encoding: "utf8" });
        assert.equal(comparison.status, 0, comparison.stderr);
        const comparisonReport = JSON.parse(readFileSync(join(compare, "report.json")));
        assert.equal(readFileSync(small).length - comparisonReport.checkpoints[1].offset, 129);
        assert.deepEqual(readFileSync(join(compare, "edited.cells.json")), readFileSync(join(root, "small", "eof.cells.json")));
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test("sweeps the complete pinned table and writes one raw pair per report row", {
    skip: !process.env.PTT_REPLAY_ELECTRON && "requires an isolated Xvfb Electron run"
}, () => {
    const { PTT_REPLAY_ELECTRON: electron, PTT_REPLAY_UPSTREAM: upstream } = process.env;
    assert.ok(upstream, "Set PTT_REPLAY_UPSTREAM");
    const root = mkdtempSync(join(tmpdir(), "ptt-sweep-test-"));
    const harness = fileURLToPath(new URL("./replay-harness.cjs", import.meta.url));
    const out = join(root, "sweep");
    try {
        const result = spawnSync(electron, [harness, "--upstream", upstream, "--sweep", "--out", out], { encoding: "utf8" });
        assert.equal(result.status, 0, result.stderr);
        const report = JSON.parse(readFileSync(join(out, "report.json")));
        assert.equal(report.inventory.mappedPairs, 19782);
        assert.equal(report.inventory.distinctIdentities, 19316);
        const instances = report.pages.flatMap(page => page.instances);
        const space = instances.find(entry => entry.expected.pair === "A140");
        assert.equal(space.observed.ch, "\u3000");
        assert.equal(space.outcome, "blank", "Ink from a neighboring row must not count for an ideographic space");
        assert.equal(report.pages.length, 87);
        assert.equal(report.pages[0].instances.length, 228);
        assert.equal(report.pages.at(-1).instances.length, 174);
        const pairKeys = new Set();
        for (const page of report.pages) {
            assert.equal(page.diagnostics.feedEquivalent, true);
            assert.deepEqual(page.diagnostics.unexpected, [], `${page.name}: unexpected DBCS emissions`);
            assert.match(page.screen.rgbaSha256, /^[0-9a-f]{64}$/);
            const raw = readFileSync(join(out, `${page.name}.ans`));
            for (const { expected, differences, outcome } of page.instances) {
                assert.ok(!pairKeys.has(expected.pair), `duplicate pair ${expected.pair}`);
                pairKeys.add(expected.pair);
                assert.equal(Buffer.from(expected.offsets.map(offset => raw[offset])).toString("hex").toUpperCase(),
                    expected.pair);
                assert.deepEqual(differences, [], `${expected.pair}: pinned replay must match its expected cells`);
                assert.ok(["visible", "blank", "suspected-placeholder"].includes(outcome), expected.pair);
            }
        }
        assert.equal(pairKeys.size, 19782);
        const han = instances.find(entry => entry.expected.pair === "A4A4");
        assert.equal(han.observed.ch, "中");
        assert.equal(han.outcome, "visible");
    } finally {
        rmSync(root, { recursive: true });
    }
});

test("compares the full byte inventory in both renderers and measures the repeated moon block", {
    skip: !process.env.PTT_REPLAY_ELECTRON && "requires an isolated Xvfb Electron run"
}, () => {
    const { PTT_REPLAY_ELECTRON: electron, PTT_REPLAY_UPSTREAM: upstream } = process.env;
    const root = mkdtempSync(join(tmpdir(), "ptt-character-audit-"));
    const out = join(root, "audit");
    try {
        const harness = fileURLToPath(new URL("./replay-harness.cjs", import.meta.url));
        const result = spawnSync(electron, [harness, "--upstream", upstream, "--audit", "--out", out],
            { encoding: "utf8", timeout: 240_000 });
        assert.equal(result.status, 0, result.error?.message ?? result.stderr);
        const report = JSON.parse(readFileSync(join(out, "report.json")));
        const entries = report.pages.flatMap(page => page.entries);
        assert.equal(new Set(entries.map(entry => entry.hex)).size, entries.length);
        assert.equal(entries.filter(entry => entry.ptt.expected && entry.hex.length === 4).length, 19782);
        assert.equal(entries.filter(entry => entry.hex.length === 2).length, 95);
        assert.deepEqual(report.inventory, { union: 19877, ptt: 19877, editor: 19877 });
        assert.equal(entries.length, 19877);
        assert.equal(report.counts.identity ?? 0, 0);
        assert.equal(report.counts["ptt-decode"] ?? 0, 0);
        assert.equal(entries.find(entry => entry.hex === "A140").ptt.status, "blank");
        assert.equal(entries.find(entry => entry.hex === "A3BC").ptt.status, "blank");
        const retired = entries.filter(entry => entry.editor.retiredPrivate);
        assert.equal(retired.length, 129);
        for (const entry of retired) {
            assert.equal(entry.editor.status, "blank");
            for (const side of [entry.editor, entry.ptt]) {
                assert.deepEqual(Object.values(side.pixels).map(result => result.ink), [0, 0, 0], entry.hex);
            }
        }
        const rim = entries.find(entry => entry.ptt.expected === "▕" && entry.editor.expected === "▕");
        assert.equal(rim.ptt.cells[0].ch, "▕");
        assert.deepEqual(rim.editor.cells[0].bytes, rim.hex.match(/../g).map(byte => parseInt(byte, 16)));
        assert.ok(rim.ptt.pixels.vertical.solidJoin > 0);
        assert.ok(rim.editor.pixels.vertical.solidJoin > 0);
        assert.ok(rim.ptt.unsmoothed.vertical);
        const logo = report.fixtures.find(fixture => fixture.name === "welcome-logo");
        assert.equal(logo.scrolledRows, 0);
        for (const [label, x, start, end] of [["ptt", 153, 208, 286], ["editor", 118, 160, 220]]) {
            const png = readFileSync(join(out, `welcome-logo.${label}.png`));
            const image = upng.decode(png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength));
            const rgba = new Uint8Array(upng.toRGBA8(image)[0]);
            for (let y = start; y < end; y++) {
                const offset = (y * image.width + x) * 4;
                assert.deepEqual([...rgba.subarray(offset, offset + 4)], [192, 192, 192, 255], `${label} rim row ${y}`);
            }
        }
        const mixed = report.fixtures.find(fixture => fixture.name === "mixed-drawing");
        const mixedCells = JSON.parse(readFileSync(join(out, "mixed-drawing.ptt.cells.json")));
        for (const cells of [mixedCells, mixed.editor.cells]) {
            assert.deepEqual(cells[3].slice(0, 2).map(({ fg, bg, blink }) => [fg, bg, blink]),
                [[2, 4, false], [1, 0, true]]);
        }
        for (const { visible, hidden } of Object.values(mixed.screens)) {
            assert.notEqual(visible.rgbaSha256, hidden.rgbaSha256, "Blink must change pixels");
        }
        for (const page of report.pages) {
            const raw = readFileSync(join(out, `${page.name}.ans`));
            for (const {hex, placements} of page.entries) {
                for (const {offset} of placements) {
                    assert.equal(raw.subarray(offset, offset + hex.length / 2).toString("hex").toUpperCase(), hex);
                }
            }
        }
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});
