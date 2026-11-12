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
