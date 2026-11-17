"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
let createHalfBlockPath;
try { ({createHalfBlockPath} = require("../../app/big5/half-block-path")); }
catch (e) { if (e.code !== "MODULE_NOT_FOUND" || !e.message.includes("../../app/big5/half-block-path")) throw e; }
test("half-grid interpolation includes both halves and deduplicates diagonal reverse/turn paths", () => {
    assert.equal(typeof createHalfBlockPath, "function", "Half Block path absent");
    const p = createHalfBlockPath({columns: 4, rows: 2, origin: {x: 0, hy: 0}});
    p.push({x: 0, hy: 1}); p.push({x: 2, hy: 3}); p.push({x: 0, hy: 1}); p.push({x: 3, hy: 1});
    assert.deepEqual(p.take(128), [{x:0,hy:0},{x:0,hy:1},{x:1,hy:2},{x:2,hy:3},{x:1,hy:1},{x:2,hy:1},{x:3,hy:1}]);
    p.finish(); p.push({x:3,hy:0}); assert.equal(p.pendingCount(),0);
});
test("maximum derived half-grid remains bounded with 128-target batches; discard revokes queued work", () => {
    assert.equal(typeof createHalfBlockPath, "function", "Half Block path absent");
    const p = createHalfBlockPath({columns:80,rows:300,origin:{x:0,hy:0}});
    for(let hy=0;hy<600;hy++) { p.push({x:0,hy}); p.push({x:79,hy}); }
    assert.equal(p.pendingCount(),48000); assert.equal(p.take(1).length,1);
    let count=1; while(p.pendingCount()) { const batch=p.take(128); assert.ok(batch.length<=128); count+=batch.length; }
    assert.equal(count,48000); assert.throws(()=>p.take(129)); assert.throws(()=>p.push({x:80,hy:0}));
    const q=createHalfBlockPath({columns:2,rows:1,origin:{x:0,hy:0}}); q.discard(); q.push({x:1,hy:1}); assert.equal(q.pendingCount(),0);
});

test("size2/3/9 half-cell footprints use origin-first delivery, clip and never re-center", () => {
    const axes = {2:[9,10],3:[9,10,11],9:[6,7,8,9,10,11,12,13,14]};
    for (const brushSize of [2,3,9]) {
        const p=createHalfBlockPath({columns:30,rows:15,origin:{x:10,hy:10},brushSize});
        assert.deepEqual(p.take(1),[{x:10,hy:10}]);
        assert.deepEqual(p.take(128), axes[brushSize].flatMap(hy=>axes[brushSize].filter(x=>x!==10||hy!==10).map(x=>({x,hy}))));
    }
    const p=createHalfBlockPath({columns:3,rows:1,origin:{x:2,hy:1},brushSize:3});
    assert.deepEqual(p.take(128),[{x:2,hy:1},{x:1,hy:0},{x:2,hy:0},{x:1,hy:1}]);
    const q=createHalfBlockPath({columns:1,rows:1,origin:{x:0,hy:0},brushSize:9});
    assert.deepEqual(q.take(128),[{x:0,hy:0},{x:0,hy:1}]);
    for(const brushSize of [0,10,1.5,"3",NaN])assert.throws(()=>createHalfBlockPath({columns:3,rows:1,origin:{x:0,hy:0},brushSize}),TypeError);
});
test("already-covered half-cell centers still expand, retrace deduplicates and finish retains queued tips", () => {
    const p=createHalfBlockPath({columns:8,rows:4,origin:{x:2,hy:2},brushSize:3});
    assert.equal(p.take(128).length,9);
    p.push({x:3,hy:2}); assert.deepEqual(p.take(128),[{x:4,hy:1},{x:4,hy:2},{x:4,hy:3}]);
    p.push({x:3,hy:3});p.push({x:2,hy:2});p.push({x:3,hy:3});
    p.finish();p.push({x:7,hy:7});
    assert.deepEqual(p.take(128),[{x:2,hy:4},{x:3,hy:4},{x:4,hy:4}]);
});
test("largest half-cell brush bounds full 48000-target queue and immutable delivery", () => {
    const p=createHalfBlockPath({columns:80,rows:300,origin:{x:0,hy:0},brushSize:9});
    for(let hy=0;hy<600;hy++)p.push({x:hy%2?0:79,hy});
    assert.equal(p.pendingCount(),48000);
    const seen=new Set();
    while(p.pendingCount()){
        const batch=p.take(128);assert.ok(Object.isFrozen(batch)&&batch.every(Object.isFrozen)&&batch.length<=128);
        for(const point of batch){const key=`${point.x},${point.hy}`;assert.equal(seen.has(key),false);seen.add(key);}
    }
    assert.equal(seen.size,48000);
    const q=createHalfBlockPath({columns:8,rows:4,origin:{x:3,hy:3},brushSize:9});
    q.discard();q.push({x:0,hy:0});assert.deepEqual(q.take(128),[]);
});
