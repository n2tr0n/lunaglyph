const test=require('node:test'),assert=require('node:assert/strict');
const {profile,rendering}=require('./helpers'),{createBlank}=require('../../app/big5/model'),{createEditorSnapshot,validateEditorSnapshot}=require('../../app/big5/edit-cursor');
const p=profile();
function before(columns=6,rows=1){const s=structuredClone(createBlank({columns,rows,profile:p,rendering:rendering()}));for(const c of s.cells)c.bg=4;return createEditorSnapshot(s,{},p);}
function funcs(){return require('../../app/big5/replace-work');}
test('Replace work converts a pair from either physical endpoint and re-solves accumulated intent from source',()=>{
    const {createReplaceWork,planReplaceWorkBatch}=funcs(),base=before();
    const work=createReplaceWork(base,{from:4,to:12},p);
    const a=planReplaceWorkBatch(work,[{x:1,y:0}]);
    assert.deepEqual(a.snapshot.state.cells.slice(0,2),[{owner:0,bytes:[0xa2,0x69],fg:4,bg:4,blink:false},{owner:0,bytes:null,fg:12,bg:4,blink:false}]);
    const b=planReplaceWorkBatch(a.work,[{x:0,y:0}]);
    assert.deepEqual(b.snapshot.state.cells.slice(0,2),[{owner:0,bytes:[0xa2,0x69],fg:12,bg:4,blink:false},{owner:0,bytes:null,fg:12,bg:4,blink:false}]);
    assert.deepEqual(b.summary,{darkenedCells:0,convertedPairs:1});assert.deepEqual(base,before());
    for(const points of [[{x:0,y:0},{x:1,y:0}],[{x:1,y:0},{x:0,y:0}]])assert.deepEqual(planReplaceWorkBatch(work,points).snapshot,b.snapshot);
    const repeat=planReplaceWorkBatch(b.work,[{x:1,y:0}]);assert.equal(repeat.transaction,null);assert.deepEqual(repeat.summary,b.summary);
});
test('Replace work preserves protected text and a last-column space without consuming neighbors',()=>{
    const {createReplaceWork,planReplaceWorkBatch}=funcs(),s=structuredClone(before(5));s.state.cells[0].bytes=[65];
    const base=createEditorSnapshot(s.state,{},p),r=planReplaceWorkBatch(createReplaceWork(base,{from:4,to:12},p),[{x:0,y:0},{x:1,y:0},{x:4,y:0}]);
    assert.equal(r.transaction,null);assert.deepEqual(r.snapshot,base);assert.deepEqual(r.summary,{darkenedCells:3,convertedPairs:0});
});
test('Replace work validation is atomic, strict and source-captured',()=>{
    const {createReplaceWork,planReplaceWorkBatch}=funcs(),base=structuredClone(before()),colors={from:4,to:12},w=createReplaceWork(base,colors,p);
    base.state.cells[0].bg=1;colors.to=2;
    assert.throws(()=>planReplaceWorkBatch(w,[{x:0,y:0},{x:6,y:0}]),{code:'INVALID_COMMAND'});
    const r=planReplaceWorkBatch(w,[{x:0,y:0}]);assert.equal(r.snapshot.state.cells[0].fg,12);assert.equal(r.snapshot.state.cells[0].bg,4);
    assert.throws(()=>planReplaceWorkBatch({},[{x:0,y:0}]),{code:'INVALID_COMMAND'});
    const {createRectangle}=require('../../app/big5/selection'),selected=createEditorSnapshot(before().state,{},p,createRectangle(before().state,{x:0,y:0},{x:1,y:0},p));
    assert.throws(()=>createReplaceWork(selected,{from:4,to:12},p),{code:'RECTANGLE_ACTIVE'});
    assert.throws(()=>createReplaceWork(before(),{from:16,to:0},p),{code:'INVALID_COMMAND'});
});
test('Replace work retains physical cursor/selection focus when spaces become a Big5 owner',()=>{
    const {createReplaceWork,planReplaceWorkBatch}=funcs(),base=createEditorSnapshot(before().state,{x:1,y:0},p),r=planReplaceWorkBatch(createReplaceWork(base,{from:4,to:12},p),[{x:1,y:0}]);
    assert.equal(r.snapshot.cursor.x,0);assert.equal(r.snapshot.cursor.preferredX,1);assert.deepEqual(r.snapshot.selection,{x:0,y:0,half:1});
    validateEditorSnapshot(r.snapshot,p);
});
test('Replace work batching across128 targets and all24000 cells is deterministic and source bounded',()=>{
    const {createReplaceWork,planReplaceWorkBatch}=funcs(),base=before(80,300),points=Array.from({length:24000},(_,i)=>({x:i%80,y:Math.floor(i/80)}));
    let forward=createReplaceWork(base,{from:4,to:12},p),reverse=createReplaceWork(base,{from:4,to:12},p),a,b;
    for(let start=0;start<points.length;start+=128){a=planReplaceWorkBatch(forward,points.slice(start,start+128));forward=a.work;}
    points.reverse();for(let start=0;start<points.length;start+=128){b=planReplaceWorkBatch(reverse,points.slice(start,start+128));reverse=b.work;}
    assert.deepEqual(a.snapshot,b.snapshot);assert.deepEqual(a.summary,{darkenedCells:0,convertedPairs:12000});
    validateEditorSnapshot(a.snapshot,p);
});
test('Replace existing odd-origin block protects neighbors and mixed phases across target batches',()=>{
    const {createReplaceWork,planReplaceWorkBatch}=funcs(),state=structuredClone(before(8).state);
    state.cells[2]={owner:2,bytes:[65],fg:9,bg:1,blink:true};
    state.cells[3]={owner:3,bytes:[0xa2,0x65],fg:4,bg:4,blink:false};
    state.cells[4]={owner:3,bytes:null,fg:2,bg:2,blink:true};
    state.cells[5]={owner:5,bytes:[66],fg:3,bg:1,blink:false};
    const base=createEditorSnapshot(state,{x:3,y:0},p),want=structuredClone(base);
    want.state.cells[3]={owner:3,bytes:[0xa2,0x69],fg:12,bg:4,blink:false};
    // The blinking helper must stay green in visible and hidden phases.
    want.state.cells[4]={owner:3,bytes:null,fg:2,bg:2,blink:true};
    for(const targets of [[3,4],[4,3]]){
        let work=createReplaceWork(base,{from:4,to:12},p),result;
        for(const x of targets){result=planReplaceWorkBatch(work,[{x,y:0}]);work=result.work;}
        assert.deepEqual(result.snapshot,want);assert.deepEqual(result.summary,{darkenedCells:0,convertedPairs:1});
    }
});
