import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { readUpstream } from "./replay-inputs.mjs";
import { withAnsiDimensions } from "../../app/big5/ansi-sauce.js";

test("corpus inventory retains deterministic representatives and detects source changes", async () => {
    const { inventoryCorpus, verifyCorpus } = await import("./replay-corpus.mjs");
    const dir = mkdtempSync(join(tmpdir(), "ptt-corpus-test-"));
    try {
        const first = join(dir, "a.ans");
        writeFileSync(join(dir, "b.ans"), "same");
        writeFileSync(first, "same");
        writeFileSync(join(dir, "binary.ans"), Buffer.from([255, 216, 255]));
        const records = inventoryCorpus(dir, new Set(["binary.ans"]));
        assert.deepEqual(records.map(({ name, disposition, duplicateOf }) => [name, disposition, duplicateOf]), [
            ["a.ans", "included", undefined], ["b.ans", "duplicate", "a.ans"],
            ["binary.ans", "binary", undefined]
        ]);
        assert.doesNotThrow(() => verifyCorpus(dir, records));
        writeFileSync(first, "different");
        assert.throws(() => verifyCorpus(dir, records), /a\.ans/);
        assert.equal(readFileSync(join(dir, "b.ans"), "utf8"), "same");
    } finally {
        rmSync(dir, { recursive: true });
    }
});

test("comparison detects changed content that has scrolled off an otherwise identical viewport", async () => {
    const { compareCorpusReplay } = await import("./replay-core.mjs");
    const cell = ch => ({ ch, fg: 7, bg: 0, blink: false });
    const replay = (ch, column = 0) => ({
        departed: [[cell(ch)]], cells: [[cell(" ")]], end: { row: 0, column }
    });
    assert.deepEqual(compareCorpusReplay(replay("中"), replay("中")).patterns, []);
    assert.deepEqual(compareCorpusReplay(replay("中"), replay("文")).patterns, ["ptt:scrolled:identity"]);
    assert.deepEqual(compareCorpusReplay(replay("中"), replay("中", 1)).patterns, ["ptt:cursor"]);
});

test("replay refuses an output inside the original corpus before writing", async () => {
    const { collectionOutputPath } = await import("./replay-corpus.mjs");
    const root = mkdtempSync(join(tmpdir(), "ptt-corpus-test-"));
    try {
        const input = join(root, "input");
        mkdirSync(input);
        assert.throws(() => collectionOutputPath(input, join(input, "output")), /outside the source directory/);
    } finally {
        rmSync(root, { recursive: true });
    }
});

test("a rejected SAUCE footer returns raw replay bytes with a separate diagnostic", async () => {
    const { corpusArtwork } = await import("./replay-corpus.mjs");
    const bytes = withAnsiDimensions(Buffer.from("A"), 1, 1);
    bytes[bytes.length - 128 + 105] = 1; // iCE colours
    const result = corpusArtwork(bytes);
    assert.deepEqual(result.artwork, bytes);
    assert.equal(result.error.code, "INVALID_ANSI_SAUCE");
});

test("pinned replay captures split-colour cells before their row is cleared by scrolling",
    { skip: !process.env.PTT_REPLAY_UPSTREAM && "requires the pinned upstream snapshot" }, async () => {
        const dir = process.env.PTT_REPLAY_UPSTREAM;
        readUpstream(dir);
        const load = file => import(pathToFileURL(join(dir, file)));
        const { AnsiParser } = await load("src/js/ansi_parser.js");
        const { TermBuf } = await load("src/js/term_buf.js");
        const { initUAO } = await load("src/conv/uao.js");
        const { replayCorpusStream } = await import("./replay-core.mjs");
        initUAO();
        const bytes = Buffer.from("\x1b[31m\xa4\x1b[32m\xa4" + "\r\n".repeat(25), "latin1");
        const { departed, cells } = replayCorpusStream(bytes, { AnsiParser, TermBuf });
        assert.equal(departed.length, 2);
        const [lead, trail] = departed[0];
        assert.equal(lead.ch, "中");
        assert.ok(lead.isDBCSLead && trail.isDBCSTrail);
        assert.deepEqual([lead.fg, trail.fg], [1, 2]);
        assert.equal(cells.flat().some(cell => cell.ch === "中"), false);
        const { departed: deleted } = replayCorpusStream(
            Buffer.from("A\x1b[24;1HB\x1b[M"), { AnsiParser, TermBuf });
        assert.equal(deleted[0][0].ch, "A");
        assert.throws(() => replayCorpusStream(Buffer.from("\r\n".repeat(2300)), { AnsiParser, TermBuf }),
            /scroll capture exceeds/);
    });
