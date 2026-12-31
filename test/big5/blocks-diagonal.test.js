"use strict";
const assert = require("node:assert/strict");
const {test} = require("node:test");
const {createStairStepPath} = require("../../app/big5/stair-step-path");
const {createHalfBlockWork, planHalfBlockBatch, planBlocksPath} = require("../../app/big5/half-block-edit");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {createBlank} = require("../../app/big5/model");
const {createProfile} = require("../../app/big5/profile");
const {rendering} = require("./helpers");
const {halfBlockPairPixels} = require("../../app/big5/half-block-pair");

test("diagonal samples carry a tangent even when interpolation crosses a tile", () => {
    const origin = {x: 0, hy: 0, pixelX: 0, pixelY: 0};
    const path = createStairStepPath(origin, {edge: "bottom", step: false, triangles: true}, {columns: 4, rows: 2});
    path.take(1);
    path.push({x: 2, hy: 2, pixelX: 0, pixelY: 0});
    const points = path.take(128);
    assert.deepEqual(points[0].tangent, [1, 1]);
    assert.ok(points.some(point => point.x === 2 && point.hy === 2));
});

function artwork() {
    const profile = createProfile(require("../../app/big5/data/ruby-uao-v1.json"));
    return {profile, state: structuredClone(createBlank({columns: 2, rows: 1, profile, rendering: rendering()}))};
}

test("fitting a diagonal preserves artwork outside the filled side", () => {
    const {profile, state} = artwork();
    state.cells[0] = {owner: 0, bytes: [0xa2, 0x63], fg: 2, bg: 0, blink: false};
    state.cells[1] = {owner: 0, bytes: null, fg: 2, bg: 0, blink: false};
    const work = createHalfBlockWork(createEditorSnapshot(state, {}, profile), 4, profile, {edge: "top", step: false, triangles: true});
    const target = {x: 0, hy: 0, pixelX: 0, pixelY: 4, tangent: [1, 1]};
    const result = planHalfBlockBatch(work, [target]);
    const before = halfBlockPairPixels(state.cells, profile).visible;
    const after = halfBlockPairPixels(result.snapshot.state.cells, profile).visible;
    for (let i = 0; i < 400; i++) if (Math.floor(i / 20) > 4 + i % 20) assert.equal(after[i], before[i], `outside pixel ${i}`);
});

test("a horizontal half-step can continue straight in the other column", () => {
    const {profile, state} = artwork();
    const work = createHalfBlockWork(createEditorSnapshot(state, {}, profile), 4, profile, {edge: "top", step: true, triangles: true});
    const first = planHalfBlockBatch(work, [{x: 0, hy: 1, pixelX: 5, pixelY: 16, tangent: [1, 1]}]);
    const second = planHalfBlockBatch(first.work, [{x: 1, hy: 1, pixelX: 5, pixelY: 19}]);
    const before = halfBlockPairPixels(first.snapshot.state.cells, profile).visible;
    const after = halfBlockPairPixels(second.snapshot.state.cells, profile).visible;
    assert.ok(first.changed);
    for (let i = 0; i < 400; i++) assert.equal(after[i], i % 20 < 10 ? before[i] : 4);
});

test("superseding a staged path discards its draft", async () => {
    const profile = createProfile(require("../../app/big5/data/ruby-uao-v1.json"));
    const state = createBlank({columns: 100, rows: 10, profile, rendering: rendering()});
    const work = createHalfBlockWork(createEditorSnapshot(state, {}, profile), 4, profile, {edge: "top", step: false, triangles: true});
    let checks = 0;
    const result = await planBlocksPath(work, {x: 0, hy: 0, pixelX: 0, pixelY: 0},
        {x: 99, hy: 19, pixelX: 0, pixelY: 19}, null, () => ++checks < 3);
    assert.equal(result, null);
    assert.ok(state.cells.every(cell => cell.bytes[0] === 32));
});

test("offset 45-degree strokes use a joined run of corner triangles", async () => {
    const {profile} = artwork();
    const state = createBlank({columns: 16, rows: 9, profile, rendering: rendering()});
    const snapshot = createEditorSnapshot(state, {}, profile);
    const point = (x, y) => ({x: Math.floor(x / 10), hy: Math.floor(y / 10), pixelX: x % 10, pixelY: y % 20});
    for (const offset of [3, 10]) {
        const options = {edge: "bottom", step: false, triangles: true};
        const work = createHalfBlockWork(snapshot, 7, profile, options);
        const result = await planBlocksPath(work, point(20, 20 + offset), point(135, 135 + offset), null, () => true);
        for (let row = 2; row <= 5; row++) {
            const glyphs = result.snapshot.state.cells.slice(row * 16, (row + 1) * 16)
                .flatMap(cell => cell.bytes?.length === 2 ? [profile.lookup(cell.bytes).unicode] : []);
            assert.deepEqual(glyphs, ["◣"], `row ${row}, offset ${offset}`);
        }
    }
});

test("freehand pointer jitter does not interrupt a diagonal run", () => {
    const {profile} = artwork();
    const state = createBlank({columns: 16, rows: 9, profile, rendering: rendering()});
    const snapshot = createEditorSnapshot(state, {}, profile);
    const point = (x, y) => ({x: Math.floor(x / 10), hy: Math.floor(y / 10), pixelX: x % 10, pixelY: y % 20});
    const options = {edge: "bottom", step: false, triangles: true};
    const path = createStairStepPath(point(20, 23), options, state, true);
    for (let x = 21; x <= 135; x++) path.push(point(x, x + 3 + (x % 5 === 0 ? 2 : 0)));
    path.finish();
    const work = createHalfBlockWork(snapshot, 7, profile, options);
    const result = planHalfBlockBatch(work, path.take(128));
    const glyphs = result.snapshot.state.cells.flatMap(cell => cell.bytes?.length === 2 ? [[cell.owner, profile.lookup(cell.bytes).unicode]] : []);
    assert.deepEqual(glyphs, [[18, "◣"], [36, "◣"], [54, "◣"], [72, "◣"], [90, "◣"], [108, "◣"]]);
});

test("a shallow bottom-grown line leaves no detached top bars", async () => {
    const {profile} = artwork();
    const state = createBlank({columns: 36, rows: 12, profile, rendering: rendering()});
    const base = createEditorSnapshot(state, {}, profile);
    const work = createHalfBlockWork(base, 7, profile, {edge: "bottom", step: false, triangles: true});
    const point = (x, y) => ({x: Math.floor(x / 10), hy: Math.floor(y / 10), pixelX: x % 10, pixelY: y % 20});
    const result = await planBlocksPath(work, point(22, 23), point(262, 90), null, () => true);
    assert.ok(result.changed);
    const cells = result.snapshot.state.cells;
    for (const [owner, cell] of cells.entries()) {
        if (cell.bytes?.length !== 2) continue;
        const pixels = halfBlockPairPixels(cells.slice(owner, owner + 2), profile).visible;
        assert.ok(pixels.slice(380).includes(7), `paint at ${owner % 36},${Math.floor(owner / 36)} must touch the bottom edge`);
    }
});

test("Auto Curve paints the shallow and steep parts with their respective axes", async () => {
    const {profile} = artwork();
    const state = createBlank({columns: 18, rows: 9, profile, rendering: rendering()});
    const base = createEditorSnapshot(state, {}, profile);
    const work = createHalfBlockWork(base, 7, profile, {edge: "bottom", step: false});
    const point = (x, y) => ({x: Math.floor(x / 10), hy: Math.floor(y / 10), pixelX: x % 10, pixelY: y % 20});
    const result = await planBlocksPath(work, point(23, 23), point(126, 126), point(126, 23), () => true, "left");
    const glyphs = result.snapshot.state.cells.map(c => c.bytes?.length === 2 ? profile.lookup(c.bytes).unicode : "");
    assert.ok(glyphs.slice(18, 36).some(glyph => glyph && "▁▂▃▄▅▆▇▔".includes(glyph)), "the shallow start uses horizontal blocks");
    assert.ok(glyphs.slice(5 * 18).some(glyph => glyph && "▏▎▍▌▋▊▉▕".includes(glyph)), "the steep finish uses vertical blocks");
});

test("Half Block Step bridges an unrepresentable join on blank cells", () => {
    const {profile, state} = artwork();
    const work = createHalfBlockWork(createEditorSnapshot(state, {}, profile), 7, profile, {edge: "bottom", step: true});
    const result = planHalfBlockBatch(work, [
        {x: 0, hy: 1, pixelX: 5, pixelY: 16},
        {x: 1, hy: 0, pixelX: 5, pixelY: 3}
    ]);
    const pixels = halfBlockPairPixels(result.snapshot.state.cells, profile).visible;
    assert.ok([...pixels.slice(380)].every(color => color === 7), "an unequal-height split must not leave one side empty");
});
