"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const {captureReplaceCommand, captureReplacePlan} = require("../../app/big5/replace-command");
const hash = "a".repeat(64), identity = {strokeId:1, documentEpoch:0, profileHash:hash};
test("captures detached, frozen begin/extend/end commands and plans", () => {
    const origin = {x:0,y:0}, target = {x:1,y:0}, targets = [target];
    const begin = captureReplaceCommand({type:"beginReplace",...identity,origin,from:4,to:12});
    const extend = captureReplaceCommand({type:"extendReplace",...identity,targets});
    const end = captureReplaceCommand({type:"endReplace",...identity});
    const plan = captureReplacePlan({from:4,to:12,targets});
    origin.x = 9; target.x = 8; targets.push({x:2,y:0});
    assert.deepEqual(begin.origin,{x:0,y:0}); assert.deepEqual(extend.targets,[{x:1,y:0}]);
    assert.deepEqual(plan,{from:4,to:12,targets:[{x:1,y:0}]});
    for (const value of [begin,begin.origin,extend,extend.targets,extend.targets[0],end,plan,plan.targets,plan.targets[0]]) assert.ok(Object.isFrozen(value));
});
test("rejects malformed identity, colour and coordinate values with INVALID_COMMAND", () => {
    const begin = (overrides={}) => captureReplaceCommand({type:"beginReplace",...identity,origin:{x:0,y:0},from:0,to:0,...overrides});
    for (const overrides of [{strokeId:0},{documentEpoch:-1},{documentEpoch:0.5},{profileHash:"A".repeat(64)},{origin:{x:-1,y:0}},{origin:{x:0.5,y:0}},{from:-1},{from:16},{from:1.5},{to:-1},{to:16},{to:1.5}]) assert.throws(()=>begin(overrides),{code:"INVALID_COMMAND"});
});
test("captures a bright source as its exact colour, without masking it into a dark colour", () => {
    const result = captureReplaceCommand({type:"beginReplace",...identity,origin:{x:0,y:0},from:12,to:2});
    assert.equal(result.from,12);assert.equal(captureReplacePlan({from:15,to:2,targets:[{x:0,y:0}]}).from,15);
});
test("rejects accessors without evaluating them and nested proxies without triggering traps", () => {
    let reads=0,traps=0;
    const accessor=Object.defineProperty({x:0},"y",{enumerable:true,get(){reads++;return 0;}});
    assert.throws(()=>captureReplaceCommand({type:"beginReplace",...identity,origin:accessor,from:0,to:0}),{code:"INVALID_COMMAND"});
    const nested=new Proxy({x:0,y:0},{get(){traps++;throw Error("trap");},ownKeys(){traps++;throw Error("trap");},getPrototypeOf(){traps++;throw Error("trap");}});
    assert.throws(()=>captureReplacePlan({from:0,to:0,targets:[nested]}),{code:"INVALID_COMMAND"});
    assert.equal(reads,0);assert.equal(traps,0);
});
test("rejects sparse, empty, oversized, named and symbol-bearing target arrays", () => {
    const sparse=new Array(1);sparse[0]={x:0,y:0};delete sparse[0];
    const named=[{x:0,y:0}];named.extra=1;
    const symbol=[{x:0,y:0}];symbol[Symbol("extra")]=1;
    for(const targets of [[],new Array(129),sparse,named,symbol]) assert.throws(()=>captureReplacePlan({from:0,to:0,targets}),{code:"INVALID_COMMAND"});
});
test("rejects proxies and unknown or symbol command fields", () => {
    assert.throws(()=>captureReplaceCommand(new Proxy({type:"endReplace",...identity},{})),{code:"INVALID_COMMAND"});
    assert.throws(()=>captureReplaceCommand({type:"endReplace",...identity,extra:true}),{code:"INVALID_COMMAND"});
    const symbol={type:"endReplace",...identity};symbol[Symbol("extra")]=1;
    assert.throws(()=>captureReplaceCommand(symbol),{code:"INVALID_COMMAND"});
});
