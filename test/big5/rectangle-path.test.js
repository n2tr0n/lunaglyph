const test = require("node:test"), assert = require("node:assert/strict");
const path = require("../../app/big5/stroke-path");
const points = values => values.map(([x,y]) => ({x,y}));
const targets = (origin,endpoint,width=1,fill="outline",columns=80,rows=300) => {
    assert.equal(typeof path.createRectangleTargets,"function","Rectangle geometry is supported");
    return path.createRectangleTargets({columns,rows,width,origin,endpoint,fill});
};
// Catches wrong corner normalization, inclusion and outline interior painting.
test("literal inclusive rectangle quadrants and reverse directions",()=>{
    for(const [origin,endpoint] of [[{x:2,y:2},{x:4,y:4}],[{x:4,y:2},{x:2,y:4}],[{x:2,y:4},{x:4,y:2}],[{x:4,y:4},{x:2,y:2}]]) {
        assert.deepEqual(targets(origin,endpoint),points([[2,2],[3,2],[4,2],[2,3],[4,3],[2,4],[3,4],[4,4]]));
        assert.deepEqual(targets(origin,endpoint,1,"filled"),points([[2,2],[3,2],[4,2],[2,3],[3,3],[4,3],[2,4],[3,4],[4,4]]));
    }
});
test("Big5 grid stays start anchored on odd reverse edges and allows footprint beyond pointer",()=>{
    assert.deepEqual(targets({x:3,y:1},{x:6,y:3},2,"filled"),points([[3,1],[5,1],[3,2],[5,2],[3,3],[5,3]]));
    assert.deepEqual(targets({x:3,y:1},{x:0,y:3},2),points([[-1,1],[1,1],[3,1],[-1,2],[3,2],[-1,3],[1,3],[3,3]]));
    assert.deepEqual(targets({x:79,y:0},{x:78,y:1},2),points([[77,0],[79,0],[77,1],[79,1]]));
    assert.deepEqual(targets({x:4,y:3},{x:1,y:1},2,"filled"),points([[0,1],[2,1],[4,1],[0,2],[2,2],[4,2],[0,3],[2,3],[4,3]]));
});
test("degenerate cell row column has no duplicate perimeter",()=>{
    for(const fill of ["outline","filled"]) {
        assert.deepEqual(targets({x:3,y:2},{x:3,y:2},2,fill),points([[3,2]]));
        assert.deepEqual(targets({x:3,y:2},{x:7,y:2},2,fill),points([[3,2],[5,2],[7,2]]));
        assert.deepEqual(targets({x:3,y:2},{x:3,y:4},2,fill),points([[3,2],[3,3],[3,4]]));
    }
});
test("maximum geometry remains bounded and immutable including no-fit edge slots",()=>{
    const all=targets({x:0,y:0},{x:79,y:299},1,"filled");
    assert.equal(all.length,24000);assert.deepEqual(all[0],{x:0,y:0});assert.deepEqual(all[23999],{x:79,y:299});
    assert.equal(new Set(all.map(p=>`${p.x}:${p.y}`)).size,24000);assert.ok(Object.isFrozen(all)&&all.every(Object.isFrozen));
    assert.equal(targets({x:0,y:0},{x:79,y:299}).length,756);
    assert.equal(targets({x:79,y:299},{x:0,y:0},2,"filled").length,12300);
});
test("malformed rectangle geometry rejects instead of normalizing",()=>{
    assert.equal(typeof path.createRectangleTargets,"function");
    const good={columns:80,rows:300,width:1,origin:{x:0,y:0},endpoint:{x:79,y:299},fill:"outline"};
    for(const delta of [{columns:301},{rows:1001},{width:3},{fill:"ellipse"},{fill:true},{endpoint:{x:80,y:0}},{endpoint:{x:-1,y:0}},{origin:{x:0.5,y:0}},{endpoint:{x:1,y:NaN}}]) assert.throws(()=>path.createRectangleTargets({...good,...delta}));
});
