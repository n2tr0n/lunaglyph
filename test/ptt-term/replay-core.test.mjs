import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { readSample, readUpstream, sha256 } from "./replay-inputs.mjs";
import { accountForInstances } from "./replay-core.mjs";

test("resolves a selected original without rewriting bytes and rejects changed or redirected inputs", () => {
    const root = mkdtempSync(join(tmpdir(), "ptt-input-test-"));
    try {
        const dir = join(root, "intake", "ANS");
        mkdirSync(dir, { recursive: true });
        const file = join(dir, "1.ans");
        const input = Buffer.from("A\r\n".repeat(10) + "Z");
        const hash = sha256(input);
        const record = { sample_id: "B5-0021", file_role: "raw", relative_path: "ANS/1.ans",
            byte_size: input.length, sha256_before: hash, sha256_after: hash };
        const manifest = overrides => writeFileSync(join(root, "intake-manifest.json"),
            JSON.stringify({ files: [{ ...record, ...overrides }] }));
        manifest();
        assert.throws(() => readSample(root, record.sample_id), { code: "ENOENT" });
        writeFileSync(file, input);
        assert.deepEqual(readSample(root, record.sample_id), { file, bytes: input, checkpoints: [
            { name: "ordinary", offset: 28 }, { name: "eof", offset: 31 }
        ] });
        writeFileSync(file, Buffer.alloc(input.length));
        assert.throws(() => readSample(root, record.sample_id), /Source hash or byte length mismatch/);
        manifest({ relative_path: "ANS/2.ans" });
        symlinkSync(file, join(dir, "2.ans"));
        assert.throws(() => readSample(root, record.sample_id), /symlink/);
        manifest({ relative_path: "ANS/../1.ans" });
        assert.throws(() => readSample(root, record.sample_id), /Invalid intake record/);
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
