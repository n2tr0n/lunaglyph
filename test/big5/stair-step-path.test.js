"use strict";
const assert = require("node:assert/strict");
const {test} = require("node:test");
const {createStairStepPath} = require("../../app/big5/stair-step-path");

test("a long sampled drag keeps pending interpolation in segments", () => {
    const top = {x: 0, hy: 0, pixelX: 1, pixelY: 0};
    const bottom = {x: 0, hy: 1999, pixelX: 1, pixelY: 19};
    const path = createStairStepPath(top, {edge: "left", step: true}, {columns: 300, rows: 1000});
    path.push(bottom);
    path.push(top);
    assert.ok(path.pendingCount() <= 3, "pending work retains sampled points instead of one record per crossed pixel");
    const points = [];
    while (path.pendingCount()) {
        const batch = path.take(128);
        assert.ok(batch.length <= 128);
        points.push(...batch);
    }
    assert.equal(points.length, 2000);
    assert.deepEqual(points.slice(0, 2).map(point => point.hy), [0, 1]);
    assert.equal(points.at(-1).hy, 1999);
});
