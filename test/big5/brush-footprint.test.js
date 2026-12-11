"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
let expandBrushFootprint;
try { ({expandBrushFootprint} = require("../../app/big5/brush-footprint")); }
catch (error) { if (error.code !== "MODULE_NOT_FOUND" || !error.message.includes("../../app/big5/brush-footprint")) throw error; }
const expand = options => {
    assert.equal(typeof expandBrushFootprint, "function", "shared footprint expansion exists");
    return expandBrushFootprint({x: 10, y: 10, columns: 80, rows: 23, unitWidth: 1, size: 1, ...options});
};
const grid = (xs, ys) => ys.flatMap(y => xs.map(x => ({x, y})));

test("square brush sizes 1–9 use literal centered/up-left intervals", () => {
    const axes = [[10], [9,10], [9,10,11], [8,9,10,11], [8,9,10,11,12],
        [7,8,9,10,11,12], [7,8,9,10,11,12,13], [6,7,8,9,10,11,12,13], [6,7,8,9,10,11,12,13,14]];
    axes.forEach((axis, index) => assert.deepEqual(expand({size: index + 1}), grid(axis, axis)));
});
test("complete character spacing changes columns, not row spacing", () => {
    assert.deepEqual(expand({x:4,y:3,size:2}), grid([3,4], [2,3]));
    assert.deepEqual(expand({x:4,y:3,size:2,unitWidth:2}), grid([2,4], [2,3]));
    assert.deepEqual(expand({x:4,y:3,size:3,unitWidth:2}), grid([2,4,6], [2,3,4]));
});
test("clip all edges without recentering and retain two-cell no-fit slots", () => {
    assert.deepEqual(expand({x:0,y:0,size:3}), grid([0,1], [0,1]));
    assert.deepEqual(expand({x:79,y:22,size:3}), grid([78,79], [21,22]));
    assert.deepEqual(expand({x:0,y:22,size:2}), [{x:0,y:21},{x:0,y:22}]);
    assert.deepEqual(expand({x:79,y:0,size:2}), grid([78,79], [0]));
    assert.deepEqual(expand({x:1,y:0,size:3,unitWidth:2}), grid([-1,1,3], [0,1]));
    assert.deepEqual(expand({x:79,y:22,size:3,unitWidth:2}), grid([77,79], [21,22]));
    assert.deepEqual(expand({x:-1,y:0,size:3,unitWidth:2}), grid([-1,1], [0,1]));
    assert.deepEqual(expand({x:0,y:0,columns:1,rows:1,size:9,unitWidth:2}), [{x:0,y:0}]);
    assert.deepEqual(expand({x:0,y:0,columns:1,rows:1,size:9}), [{x:0,y:0}]);
    assert.deepEqual(expand({x:0,y:599,columns:1,rows:600,size:2}), grid([0], [598,599]));
});
test("footprints are immutable and reject invalid geometry or size without coercion", () => {
    const result = expand({size:3});
    assert.ok(Object.isFrozen(result) && result.every(Object.isFrozen));
    for (const options of [{columns:0},{columns:301},{rows:0},{rows:1601},{unitWidth:3},
        {size:0},{size:10},{size:1.5},{size:"3"},{size:NaN},{x:-1},{x:80},{y:-1},{y:23},{x:0.5}]) {
        assert.throws(() => expand(options), TypeError, JSON.stringify(options));
    }
});
