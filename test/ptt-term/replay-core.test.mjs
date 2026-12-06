import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { readFixture, readUpstream } from "./replay-inputs.mjs";
import { accountForInstances, replayFixture } from "./replay-core.mjs";

test("rejects a different fixture before replay", () => {
    const root = mkdtempSync(join(tmpdir(), "ptt-input-test-"));
    try {
        const file = join(root, "wrong.ans");
        writeFileSync(file, Buffer.alloc(4644));
        assert.throws(() => readFixture(file), /fixture SHA-256/);
    } finally {
        rmSync(root, { recursive: true });
    }
});

test("rejects missing and changed pinned assets before importing them", () => {
    const root = mkdtempSync(join(tmpdir(), "ptt-assets-test-"));
    try {
        assert.throws(() => readUpstream(root), /Missing pinned ptt-term asset: LICENSE/);
        writeFileSync(join(root, "LICENSE"), "wrong");
        assert.throws(() => readUpstream(root), /Pinned ptt-term asset hash mismatch: LICENSE/);
    } finally {
        rmSync(root, { recursive: true });
    }
});

test("keeps expected cases when the client emits a different identity or emits nothing", () => {
    const expected = [
        { offsets: [9, 10], row: 0, column: 5, ch: "甲", colors: [[7, 0], [7, 0]] },
        { offsets: [20, 29], row: 0, column: 8, ch: "甲", colors: [[1, 0], [2, 4]] }
    ];
    const actual = { offsets: [9, 10], row: 0, column: 5, ch: "乙" };
    const cells = [Array.from({ length: 80 }, () => ({}))];
    const { instances, unexpected } = accountForInstances(expected, [actual], cells);
    assert.equal(instances.length, 2);
    assert.ok(instances[0].differences.includes("identity"));
    assert.deepEqual(instances[0].observed, actual);
    assert.deepEqual(instances[1].differences, ["missing"]);
    assert.equal(instances[1].observed, null);
    assert.deepEqual(unexpected, []);
});

const corpus = process.env.PTT_REPLAY_CORPUS;
const upstream = process.env.PTT_REPLAY_UPSTREAM;

test("replays all original ordinary and split samples at their source locations", {
    skip: !corpus && !upstream && "requires the local corpus and pinned upstream checkout"
}, async () => {
    assert.ok(corpus && upstream, "Set both PTT_REPLAY_CORPUS and PTT_REPLAY_UPSTREAM");
    readUpstream(upstream);
    const load = file => import(pathToFileURL(join(upstream, "src", file)).href);
    const [{AnsiParser}, {TermBuf}, {initUAO, b2uTable}] = await Promise.all([
        load("js/ansi_parser.js"), load("js/term_buf.js"), load("conv/uao.js")
    ]);
    initUAO();
    const bytes = readFixture(join(corpus, "glyph-investigation 2026-11-22", "uming-hk-129-review.ans"));
    const allowlist = JSON.parse(readFileSync(new URL("../../app/big5/data/uming-hk-trial-v1.json", import.meta.url)));
    const { cells, instances, diagnostics } = replayFixture(bytes, { AnsiParser, TermBuf, b2uTable }, allowlist);
    assert.equal(cells.length, 24);
    assert.ok(cells.every(row => row.length === 80));
    assert.equal(instances.length, 258);
    const pairs = Map.groupBy(instances, entry => entry.expected.pair);
    assert.equal(pairs.size, 129);
    for (const entries of pairs.values()) {
        assert.deepEqual(entries.map(entry => entry.expected.variant), ["ordinary", "split"]);
    }
    const [ordinary, split] = instances;
    assert.deepEqual(ordinary.observed.offsets, [9, 10]);
    assert.deepEqual(split.observed.offsets, [20, 29]);
    assert.deepEqual([ordinary.observed.row, ordinary.observed.column], [0, 5]);
    assert.deepEqual([split.observed.row, split.observed.column], [0, 8]);
    assert.deepEqual(cells[0].slice(5, 7).map(cell => [cell.fg, cell.bg]), [[7, 0], [7, 0]]);
    assert.deepEqual(cells[0].slice(8, 10).map(cell => [cell.fg, cell.bg]), [[1, 0], [2, 4]]);
    assert.deepEqual(cells[0].slice(8, 10).map(cell => [cell.isDBCSLead, cell.isDBCSTrail]),
        [[true, false], [false, true]]);
    assert.equal(diagnostics.feedEquivalent, true);
    assert.equal(diagnostics.end.pendingLead, null);
    assert.equal(diagnostics.end.escapeState, AnsiParser.STATE_TEXT);
});
