const test = require("node:test"), assert = require("node:assert/strict");
const geometry = require("../../app/big5/stroke-path");
// Catches wrong Bresenham tie branches, owner snapping, or truncation instead of floor.
test("line endpoints use literal all-direction and tie geometry", () => {
    assert.equal(typeof geometry.createLineTargets, "function", "Endpoint line geometry is available");
    for (const [end, want] of [
        [[6,4], [[4,4],[5,4],[6,4]]], [[2,4], [[4,4],[3,4],[2,4]]],
        [[4,6], [[4,4],[4,5],[4,6]]], [[4,2], [[4,4],[4,3],[4,2]]],
        [[6,5], [[4,4],[5,4],[6,5]]], [[2,5], [[4,4],[3,4],[2,5]]],
        [[6,3], [[4,4],[5,4],[6,3]]], [[2,3], [[4,4],[3,4],[2,3]]],
        [[5,6], [[4,4],[4,5],[5,6]]], [[3,6], [[4,4],[4,5],[3,6]]],
        [[5,2], [[4,4],[4,3],[5,2]]], [[3,2], [[4,4],[4,3],[3,2]]],
        [[6,6], [[4,4],[5,5],[6,6]]], [[2,2], [[4,4],[3,3],[2,2]]],
        [[6,2], [[4,4],[5,3],[6,2]]], [[2,6], [[4,4],[3,5],[2,6]]]
    ]) assert.deepEqual(geometry.createLineTargets({columns: 80, rows: 23, width: 1, origin: {x:4,y:4}, endpoint: {x:end[0],y:end[1]}}), want.map(([x,y])=>({x,y})));
});
test("two-cell line spacing keeps physical odd anchor and no-fit edge slots", () => {
    assert.equal(typeof geometry.createLineTargets, "function");
    const line = (x, endpoint, width=2) => geometry.createLineTargets({columns:8,rows:3,width,origin:{x,y:0},endpoint});
    assert.deepEqual(line(3,{x:0,y:2}), [{x:3,y:0},{x:1,y:1},{x:-1,y:2}]);
    assert.deepEqual(line(3,{x:7,y:0}), [{x:3,y:0},{x:5,y:0},{x:7,y:0}]);
    assert.deepEqual(line(3,{x:4,y:0}), [{x:3,y:0}]);
    assert.deepEqual(line(7,{x:7,y:0}), [{x:7,y:0}]);
    assert.deepEqual(line(3,{x:3,y:0},1), [{x:3,y:0}]);
    assert.throws(()=>line(3,{x:8,y:0})); assert.throws(()=>line(3,{x:1e12,y:0}));
    const maximum = geometry.createLineTargets({columns:80,rows:300,width:2,origin:{x:79,y:299},endpoint:{x:0,y:0}});
    assert.equal(maximum.length,300);assert.deepEqual(maximum[0],{x:79,y:299});assert.deepEqual(maximum[299],{x:-1,y:0});
});
