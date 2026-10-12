"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createStrokePath} = require("../../app/big5/stroke-path");

test("brush phase captures the origin rather than retaining a caller-owned point", () => {
    const origin = {x: 3, y: 0};
    const path = createStrokePath({columns: 8, rows: 1, width: 2, origin});
    assert.deepEqual(path.take(128), [{x: 3, y: 0}]);
    origin.x = 4; path.push({x: 6, y: 0});
    assert.deepEqual(path.take(128), [{x: 5, y: 0}]);
});

function make({columns = 80, rows = 23, width = 1, origin = {x: 0, y: 0}} = {}) {
    return createStrokePath({columns, rows, width, origin});
}

test("width-two path stays on the physical starting-column phase and supports reverse motion", () => {
    const path = make({width: 2, origin: {x: 3, y: 0}});
    path.push({x: 7, y: 0});
    assert.deepEqual(path.take(128), [{x: 3, y: 0}, {x: 5, y: 0}, {x: 7, y: 0}]);
    path.push({x: 1, y: 0});
    assert.deepEqual(path.take(128), [{x: 1, y: 0}]);
    path.push({x: 0, y: 0});
    assert.deepEqual(path.take(128), [{x: -1, y: 0}]);
});

test("odd-origin left-edge target is retained without clamping", () => {
    const path = make({width: 2, origin: {x: 3, y: 0}});
    path.push({x: 0, y: 0});
    assert.deepEqual(path.take(128), [{x: 3, y: 0}, {x: 1, y: 0}, {x: -1, y: 0}]);
});

test("width-one horizontal, vertical, diagonal tie and reverse paths use legacy raster geometry", () => {
    const horizontal = make();
    horizontal.push({x: 3, y: 0});
    assert.deepEqual(horizontal.take(128), [{x: 0, y: 0}, {x: 1, y: 0}, {x: 2, y: 0}, {x: 3, y: 0}]);
    const vertical = make();
    vertical.push({x: 0, y: 3});
    assert.deepEqual(vertical.take(128), [{x: 0, y: 0}, {x: 0, y: 1}, {x: 0, y: 2}, {x: 0, y: 3}]);
    const diagonal = make({origin: {x: 0, y: 0}});
    diagonal.push({x: 2, y: 1});
    assert.deepEqual(diagonal.take(128), [{x: 0, y: 0}, {x: 1, y: 0}, {x: 2, y: 1}]);
    diagonal.push({x: 0, y: 0});
    assert.deepEqual(diagonal.take(128), [{x: 1, y: 1}]);
});

test("retrace, duplicate samples, and an intermediate bend visit each anchor once", () => {
    const path = make({origin: {x: 2, y: 2}});
    path.push({x: 4, y: 2});
    path.push({x: 4, y: 4});
    path.push({x: 2, y: 2});
    path.push({x: 2, y: 2});
    assert.deepEqual(path.take(128), [
        {x: 2, y: 2}, {x: 3, y: 2}, {x: 4, y: 2},
        {x: 4, y: 3}, {x: 4, y: 4}, {x: 3, y: 3}
    ]);
});

test("batches are immutable, bounded, and finishing only stops admission", () => {
    const path = make({columns: 80, rows: 300});
    for (let y = 0; y < 300; y++) {
        if (y > 0) path.push({x: y % 2 ? 0 : 79, y});
        path.push({x: y % 2 ? 79 : 0, y});
    }
    assert.ok(path.pendingCount() > 20000);
    assert.ok(path.pendingCount() <= 24000);
    assert.throws(() => path.take(0), RangeError);
    assert.throws(() => path.take(129), RangeError);
    const batch = path.take(128);
    assert.equal(batch.length, 128);
    assert.ok(Object.isFrozen(batch));
    assert.ok(batch.every(Object.isFrozen));
    assert.throws(() => { batch[0].x = 99; }, TypeError);
    const remaining = path.pendingCount();
    assert.equal(remaining, 23921 - 128);
    path.finish();
    path.push({x: 0, y: 0});
    assert.equal(path.pendingCount(), remaining);
    while (path.pendingCount()) path.take(128);
    assert.deepEqual(path.take(128), []);
});

test("rejects invalid dimensions, origin, and samples", () => {
    assert.throws(() => make({columns: 0}), TypeError);
    assert.throws(() => make({width: 3}), TypeError);
    assert.throws(() => make({origin: {x: 0.5, y: 0}}), TypeError);
    const path = make();
    assert.throws(() => path.push({x: 0.5, y: 0}), TypeError);
    assert.throws(() => path.push({x: 80, y: 0}), RangeError);
});
