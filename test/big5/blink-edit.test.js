const test=require("node:test"),assert=require("node:assert/strict");
const {profile,rendering}=require("./helpers"),{createBlank}=require("../../app/big5/model"),{createEditorSnapshot}=require("../../app/big5/edit-cursor");
const {applyOperation}=require("../../app/big5/operations");
test("blink planner changes only addressed physical cell including continuation",()=>{
    const {planBlinkBatch}=require("../../app/big5/blink-edit"),p=profile();
    const state=applyOperation(createBlank({columns:4,rows:1,profile:p,rendering:rendering()}),{type:"place",x:0,y:0,bytes:[0xa2,0xcc],attrs:[{fg:14,bg:4},{fg:9,bg:2}]},p).state;
    const before=createEditorSnapshot(state,{},p),want=structuredClone(before);want.state.cells[1].blink=true;
    const result=planBlinkBatch(before,{blink:true,targets:[{x:1,y:0}]},p);
    assert.deepEqual(result.snapshot,want);assert.deepEqual(result.transaction.before,before);
    assert.equal(planBlinkBatch(result.snapshot,{blink:true,targets:[{x:1,y:0}]},p).transaction,null);
    assert.deepEqual(planBlinkBatch(result.snapshot,{blink:false,targets:[{x:1,y:0}]},p).snapshot,before);
});
