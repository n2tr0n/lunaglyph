"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {profile,rendering}=require("./helpers"),{createBlank}=require("../../app/big5/model"),{createEditorSnapshot}=require("../../app/big5/edit-cursor"),{applyOperation}=require("../../app/big5/operations");
const p=profile();
function base(){let s=createBlank({columns:5,rows:1,profile:p,rendering:rendering()});s=applyOperation(s,{type:"place",x:0,y:0,bytes:[65],attrs:[{fg:4,bg:4}]},p).state;s=applyOperation(s,{type:"place",x:1,y:0,bytes:[0xa2,0xcc],attrs:[{fg:4,bg:1},{fg:9,bg:4}]},p).state;s=applyOperation(s,{type:"place",x:3,y:0,bytes:[32],attrs:[{fg:4,bg:4}]},p).state;s=structuredClone(s);s.cells[2].blink=true;return createEditorSnapshot(s,{},p);}
test("replaces only the targeted physical half, preserving its partner, Blink and source context",()=>{
 const {planReplaceBatch}=require("../../app/big5/replace-edit"),before=base(),want=structuredClone(before);
 want.state.cells[0].fg=12;want.state.cells[0].bg=4;
 want.state.cells[1].fg=4;want.state.cells[1].bg=1;
 want.state.cells[2].fg=9;want.state.cells[2].bg=4;
 want.state.cells[3].fg=12;want.state.cells[3].bg=4;
 const untouched=structuredClone(before),result=planReplaceBatch(before,{from:4,to:12,targets:[{x:0,y:0},{x:2,y:0},{x:3,y:0}]},p);
 assert.deepEqual(result.snapshot,want);assert.deepEqual(result.transaction,{before:structuredClone(before),after:want});assert.deepEqual(result.diagnostics,[]);assert.deepEqual(result.skipped,[]);
 assert.deepEqual(before,untouched);
});
test("does not match source index one against bright foreground nine",()=>{
 const {planReplaceBatch}=require("../../app/big5/replace-edit"),before=base(),want=structuredClone(before);
 const result=planReplaceBatch(before,{from:1,to:12,targets:[{x:2,y:0}]},p);
 assert.deepEqual(result.snapshot,want);assert.equal(result.transaction,null);
});
test("darkens only matching backgrounds, handles every destination and preserves redo-worthy no-ops",()=>{
 const {planReplaceBatch}=require("../../app/big5/replace-edit"),before=base();
 for(let to=0;to<16;to++){const changed=structuredClone(before);changed.state.cells[0].fg=to;changed.state.cells[0].bg=to%8;const r=planReplaceBatch(before,{from:4,to,targets:[{x:0,y:0}]},p);assert.deepEqual(r.snapshot,changed);}
 const bgOnly=planReplaceBatch(before,{from:4,to:12,targets:[{x:2,y:0}]},p);assert.equal(bgOnly.transaction,null);
 assert.equal(planReplaceBatch(before,{from:4,to:4,targets:[{x:0,y:0}]},p).transaction,null);
 assert.equal(planReplaceBatch(before,{from:6,to:15,targets:[{x:3,y:0}]},p).transaction,null);
});
test("rejects a valid active rectangle and out-of-state targets atomically",()=>{
 const {planReplaceBatch}=require("../../app/big5/replace-edit"),before=base();
 const {createRectangle}=require("../../app/big5/selection"),selected=createEditorSnapshot(before.state,{},p,createRectangle(before.state,{x:0,y:0},{x:1,y:0},p));
 assert.throws(()=>planReplaceBatch(selected,{from:4,to:12,targets:[{x:0,y:0}]},p),{code:"RECTANGLE_ACTIVE"});
 for(const targets of [[{x:5,y:0}],[{x:0,y:1}]]) assert.throws(()=>planReplaceBatch(before,{from:4,to:12,targets},p));
 assert.deepEqual(before,base());
});
test("duplicate physical targets are idempotent and preserve both halves when only owner is addressed",()=>{
 const {planReplaceBatch}=require("../../app/big5/replace-edit"),before=base(),want=structuredClone(before);
 want.state.cells[1].fg=12;want.state.cells[1].bg=1;
 const result=planReplaceBatch(before,{from:4,to:12,targets:[{x:1,y:0},{x:1,y:0}]},p);
 assert.deepEqual(result.snapshot,want);assert.equal(result.snapshot.state.cells[2].fg,9);assert.equal(result.snapshot.state.cells[2].bg,4);
});
