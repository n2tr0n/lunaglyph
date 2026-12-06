import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("captures repeatable screen and cell data and checks foreground against split backgrounds", {
    skip: !process.env.PTT_REPLAY_ELECTRON && "requires an isolated Xvfb Electron run"
}, () => {
    const { PTT_REPLAY_ELECTRON: electron, PTT_REPLAY_CORPUS: corpus, PTT_REPLAY_UPSTREAM: upstream } = process.env;
    assert.ok(corpus && upstream, "Set PTT_REPLAY_CORPUS and PTT_REPLAY_UPSTREAM");
    const root = mkdtempSync(join(tmpdir(), "ptt-capture-test-"));
    const harness = fileURLToPath(new URL("./replay-harness.cjs", import.meta.url));
    const fixture = join(corpus, "glyph-investigation 2026-11-22", "uming-hk-129-review.ans");
    const run = (out, assets = upstream) =>
        spawnSync(electron, [harness, "--upstream", assets, "--fixture", fixture, "--out", out], { encoding: "utf8" });
    try {
        const first = join(root, "first");
        const second = join(root, "second");
        const incomplete = join(root, "incomplete");
        mkdirSync(incomplete);
        const rejected = run(join(root, "rejected"), incomplete);
        assert.notEqual(rejected.status, 0);
        assert.match(rejected.stderr, /Missing pinned ptt-term asset/);
        assert.deepEqual(readdirSync(root), ["incomplete"]);

        for (const out of [first, second]) {
            const result = run(out);
            assert.equal(result.status, 0, result.stderr);
            assert.deepEqual(readdirSync(out).sort(), ["cells.json", "controls.png", "report.json", "screen.png"]);
        }
        const read = (directory, file) => readFileSync(join(directory, file));
        const report = JSON.parse(read(first, "report.json"));
        assert.deepEqual(read(first, "cells.json"), read(second, "cells.json"));
        assert.deepEqual(read(first, "report.json"), read(second, "report.json"));
        assert.deepEqual([report.screen.width, report.screen.height, report.environment.dpr], [1040, 624, 1]);
        assert.equal(report.instances.length, 258);
        assert.ok(report.instances.every(entry => entry.pixels || entry.pixelUnavailableReason));
        assert.deepEqual(report.controls.blank.inkByHalf, [0, 0]);
        assert.ok(report.controls.han.inkByHalf.some(count => count > 0));
        assert.ok(report.controls.question.inkByHalf.some(count => count > 0));
        assert.deepEqual(report.controls.splitBlank.backgrounds, [[0, 0, 0, 255], [0, 0, 128, 255]]);
        assert.deepEqual(report.controls.splitBlank.inkByHalf, [0, 0]);
        assert.ok(report.controls.splitHan.inkByHalf.every(count => count > 0));
        assert.match(report.screen.rgbaSha256, /^[a-f0-9]{64}$/);
        assert.match(report.controlsImage.rgbaSha256, /^[a-f0-9]{64}$/);

        const collision = run(first);
        assert.notEqual(collision.status, 0);
        assert.match(collision.stderr, /Output directory already exists/);
        assert.deepEqual(read(first, "report.json"), read(second, "report.json"));
    } finally {
        rmSync(root, { recursive: true });
    }
});

test("sweeps the complete pinned table and writes one raw pair per report row", {
    skip: !process.env.PTT_REPLAY_ELECTRON && "requires an isolated Xvfb Electron run"
}, () => {
    const { PTT_REPLAY_ELECTRON: electron, PTT_REPLAY_UPSTREAM: upstream, PTT_REPLAY_CORPUS: corpus } = process.env;
    assert.ok(upstream && corpus, "Set PTT_REPLAY_UPSTREAM and PTT_REPLAY_CORPUS");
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
        const fixture = join(corpus, "glyph-investigation 2026-11-22", "uming-hk-129-review.ans");
        const hkOut = join(root, "hk");
        const hkResult = spawnSync(electron, [harness, "--upstream", upstream, "--fixture", fixture, "--out", hkOut],
            { encoding: "utf8" });
        assert.equal(hkResult.status, 0, hkResult.stderr);
        const hk = JSON.parse(readFileSync(join(hkOut, "report.json")));
        const byPair = new Map(instances.map(entry => [entry.expected.pair, entry]));
        for (const entry of hk.instances.filter(entry => entry.expected.variant === "ordinary")) {
            assert.equal(byPair.get(entry.expected.pair).outcome === "blank", entry.pixels.appearance === "blank",
                `${entry.expected.pair}: sweep must preserve the original fixture's blank/ink observation`);
        }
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
