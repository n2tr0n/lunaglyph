"use strict";
const assert=require("node:assert/strict");
function flatColor(state,[x,y]){
    const cell=state.cells[y*80+x],bytes=state.cells[cell.owner].bytes;
    if(bytes.length===1&&bytes[0]===32)return cell.bg;
    assert.deepEqual(bytes,[0xa2,0x69],`expected a flat space/full block at ${x},${y}`);return cell.fg;
}
function assertCaseState(before,after,c,mode){
    const expected=c[mode],color=expected.color??(mode==="normal"?1:10),index=([x,y])=>y*80+x;
    const complete=structuredClone(before);
    for(const {index,cell}of expected.expectedCells)complete.cells[index]=structuredClone(cell);
    assert.deepEqual(after,complete,`${c.id} ${mode} complete authored document, including all unaffected cells and labels`);
    if(expected.status!=="changed")assert.deepEqual(after,before,`${c.id} ${mode} must not change artwork`);
    else assert.notDeepEqual(after,before,`${c.id} ${mode} must change artwork`);
    for(let i=0;i<before.cells.length;i++){
        const x=i%80,y=Math.floor(i/80),b=c.bounds;
        if(x<b.x||x>=b.x+b.width||y<b.y||y>=b.y+b.height)assert.deepEqual(after.cells[i],before.cells[i],`${c.id} escaped its isolated panel at ${x},${y}`);
    }
    for(const position of expected.filled)assert.equal(flatColor(after,position),color,`${c.id} ${mode} selected ${position}`);
    for(const position of [...c.protected,...(expected.unchanged||[])])assert.deepEqual(after.cells[index(position)],before.cells[index(position)],`${c.id} protected/skipped ${position}`);
    for(const {position,color:want}of expected.preservedColors||[])assert.equal(flatColor(after,position),want,`${c.id} helper/hole ${position}`);
    for(const {position,bytes}of c.exactUnits||[])assert.deepEqual(after.cells[index(position)].bytes,bytes,`${c.id} retained encoded identity`);
    assert.deepEqual(after.source,before.source);assert.deepEqual(after.rendering,before.rendering);
}
module.exports={assertCaseState};
