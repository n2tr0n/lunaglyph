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

function make({columns = 80, rows = 23, width = 1, origin = {x: 0, y: 0}, brushSize = 1} = {}) {
    return createStrokePath({columns, rows, width, origin, brushSize});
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
    for (const brushSize of [0,10,1.5,"3",NaN]) assert.throws(() => make({brushSize}), TypeError);
    assert.throws(() => make({origin: {x: 0.5, y: 0}}), TypeError);
    const path = make();
    assert.throws(() => path.push({x: 0.5, y: 0}), TypeError);
    assert.throws(() => path.push({x: 80, y: 0}), RangeError);
});

test("larger click queues origin first and all other footprint targets after it", () => {
    const path = make({brushSize:2, width:2, origin:{x:3,y:2}});
    assert.deepEqual(path.take(1), [{x:3,y:2}], "begin consumes only its origin");
    assert.deepEqual(path.take(128), [{x:1,y:1},{x:3,y:1},{x:1,y:2}]);
});

test("covered centers still grow the stroke; duplicate movement never duplicates targets", () => {
    const path = make({brushSize:3, origin:{x:2,y:2}});
    assert.equal(path.take(128).length,9);
    path.push({x:3,y:2});
    assert.deepEqual(path.take(128), [{x:4,y:1},{x:4,y:2},{x:4,y:3}]);
    path.push({x:3,y:3});
    assert.deepEqual(path.take(128), [{x:2,y:4},{x:3,y:4},{x:4,y:4}]);
    path.push({x:2,y:2}); path.push({x:3,y:3});
    assert.deepEqual(path.take(128), []);
});

test("larger two-cell footprints retain press phase and clipped no-fit slots", () => {
    const path = make({columns:8,rows:3,brushSize:3,width:2,origin:{x:3,y:0}});
    assert.deepEqual(path.take(128), [
        {x:3,y:0},{x:1,y:0},{x:5,y:0},{x:1,y:1},{x:3,y:1},{x:5,y:1}
    ]);
    path.push({x:0,y:0});
    assert.deepEqual(path.take(128), [{x:-1,y:0},{x:-1,y:1}]);
    path.push({x:7,y:2});
    const points = path.take(128);
    assert.ok(points.some(p => p.x === 7), "right-edge no-fit is not rephased");
    assert.ok(points.every(p => p.x >= -1 && p.x < 8 && p.x % 2 !== 0 && p.y >= 0 && p.y < 3));
});

test("largest footprints stay unique and bounded through multiple immutable batches and finish", () => {
    for (const width of [1,2]) {
        const path = make({columns:80,rows:300,width,brushSize:9,origin:{x:1,y:0}});
        for (let y=0; y<300; y++) path.push({x:y%2 ? 0 : 79,y});
        const count = path.pendingCount();
        assert.ok(count <= 81*300);
        path.finish(); path.push({x:40,y:1});
        assert.equal(path.pendingCount(), count);
        const all = [];
        while (path.pendingCount()) {
            const batch = path.take(128);
            assert.ok(batch.length <= 128 && Object.isFrozen(batch) && batch.every(Object.isFrozen));
            all.push(...batch);
        }
        assert.equal(new Set(all.map(p => `${p.x},${p.y}`)).size, all.length);
        assert.equal(all.length, width === 1 ? 24000 : 12300);
    }
});
