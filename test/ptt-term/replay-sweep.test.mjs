import assert from "node:assert/strict";
import test from "node:test";
import { classifySweepTile, makeSweepPage, sweepInventory, sweepPageSize } from "./replay-sweep.mjs";

test("inventories every mapped pair separately, even when two pairs share an identity", () => {
    const table = new Uint16Array(65536);
    table[0x8140] = table[0x81a1] = 0x4e2d;
    table[0xfefe] = 0xe000;
    const entries = sweepInventory(table);
    assert.deepEqual(entries, [[0x8140, "中"], [0x81a1, "中"], [0xfefe, "\ue000"]]);
    table[0x817f] = 0x4e2d;
    assert.throws(() => sweepInventory(table), /Mapped slot 817F/);
});

test("writes raw pairs at fixed coordinates without crossing the terminal edges", () => {
    const entries = Array.from({ length: sweepPageSize }, () => [0x8140, "中"]);
    const { bytes, expected } = makeSweepPage(entries);
    assert.deepEqual([...bytes.subarray(0, 4)], [0x20, 0x81, 0x40, 0x20]);
    assert.deepEqual(expected[0].offsets, [1, 2]);
    assert.deepEqual([expected[18].row, expected[18].column], [0, 73]);
    assert.deepEqual([...bytes.subarray(76, 81)], [13, 10, 13, 10, 32]);
    assert.deepEqual([expected[19].row, expected[19].column, ...expected[19].offsets], [2, 1, 81, 82]);
    assert.equal(expected.length, 228);
    assert.deepEqual([expected.at(-1).row, expected.at(-1).column], [22, 73]);
    assert.deepEqual([...bytes.slice(-2)], [13, 10]);
    assert.throws(() => makeSweepPage([...entries, entries[0]]), /page size/);
});

test("a blank control cannot turn a blank tile into a suspected placeholder", () => {
    const blank = Uint8ClampedArray.of(0, 0, 0, 255, 0, 0, 0, 255);
    const replacement = Uint8ClampedArray.of(1, 1, 1, 255, 0, 0, 0, 255);
    const other = Uint8ClampedArray.of(0, 0, 0, 255, 1, 1, 1, 255);
    const controls = { replacement, missing: blank };
    assert.equal(classifySweepTile(blank, blank, controls, 1, "X").appearance, "blank");
    assert.equal(classifySweepTile(replacement, blank, controls, 1, "X").appearance, "suspected-placeholder");
    assert.equal(classifySweepTile(replacement, blank, controls, 1, "\ufffd").appearance, "visible");
    assert.equal(classifySweepTile(other, blank, controls, 1, "X").appearance, "visible");
});
