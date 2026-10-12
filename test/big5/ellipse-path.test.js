const test = require("node:test"), assert = require("node:assert/strict");
const path = require("../../app/big5/stroke-path");
const targets = (w,h,fill="outline",origin={x:0,y:0},width=1,endpoint={x:origin.x+(w-1)*width,y:origin.y+h-1}) => {
    assert.equal(typeof path.createEllipseTargets,"function","Ellipse geometry supported");
    return path.createEllipseTargets({columns:80,rows:300,width,origin,endpoint,fill});
};
const picture = (rows,origin={x:0,y:0},width=1) => rows.flatMap((row,y)=>[...row].flatMap((c,x)=>c==="#"?[{x:origin.x+x*width,y:origin.y+y}]:[]));
// Missing geometry, rectangular perimeter, asymmetry, or holes must fail these
// independently drawn small-grid fixtures; expectations never use production geometry.
test("literal rounded odd/even oval outlines and filled interiors",()=>{
    for(const [outline,filled] of [
        [["##","##"],["##","##"]],
        [[".#.","#.#",".#."],[".#.","###",".#."]],
        [[".##.","#..#","#..#",".##."],[".##.","####","####",".##."]],
        [[".###.","#...#","#...#","#...#",".###."],[".###.","#####","#####","#####",".###."]],
        [[".#####.","#.....#",".#####."],[".#####.","#######",".#####."]],
        [[".#.","#.#","#.#","#.#","#.#","#.#",".#."],[".#.","###","###","###","###","###",".#."]],
        [["#######","#######"],["#######","#######"]]
    ])for(const [fill,want] of [["outline",outline],["filled",filled]])assert.deepEqual(targets(want[0].length,want.length,fill),picture(want));
});
test("translated four quadrants preserve symmetric oval and start-anchored two-cell grid",()=>{
    const want=picture([".##.","#..#","#..#",".##."],{x:4,y:5});
    for(const [origin,endpoint] of [[{x:4,y:5},{x:7,y:8}],[{x:7,y:5},{x:4,y:8}],[{x:4,y:8},{x:7,y:5}],[{x:7,y:8},{x:4,y:5}]])assert.deepEqual(targets(4,4,"outline",origin,1,endpoint),want);
    assert.deepEqual(targets(3,3,"outline",{x:3,y:1},2,{x:6,y:3}),picture(["##","##","##"],{x:3,y:1},2));
    assert.deepEqual(targets(3,3,"outline",{x:3,y:1},2,{x:0,y:3}),picture([".#.","#.#",".#."],{x:-1,y:1},2));
    assert.deepEqual(targets(2,2,"filled",{x:79,y:0},2,{x:78,y:1}),picture(["##","##"],{x:77,y:0},2));
});
test("click and single row/brush-grid column become unique straight lines",()=>{
    for(const fill of ["outline","filled"]){
        assert.deepEqual(targets(1,1,fill,{x:3,y:2},2),[{x:3,y:2}]);
        assert.deepEqual(targets(4,1,fill,{x:3,y:2},2),picture(["####"],{x:3,y:2},2));
        assert.deepEqual(targets(1,4,fill,{x:3,y:2},2),picture(["#","#","#","#"],{x:3,y:2},2));
    }
});
test("exhaustive small ovals are deduplicated symmetric connected and filled without row or column holes",()=>{
    for(let w=1;w<=20;w++)for(let h=1;h<=20;h++){
        const outline=targets(w,h),filled=targets(w,h,"filled"),keys=ps=>new Set(ps.map(p=>`${p.x},${p.y}`)),o=keys(outline),f=keys(filled);
        assert.equal(o.size,outline.length);assert.equal(f.size,filled.length);
        for(const p of filled){assert.ok(p.x>=0&&p.x<w&&p.y>=0&&p.y<h);assert.ok(f.has(`${w-1-p.x},${p.y}`));assert.ok(f.has(`${p.x},${h-1-p.y}`));}
        for(const p of outline){assert.ok(f.has(`${p.x},${p.y}`));assert.ok(o.has(`${w-1-p.x},${p.y}`));assert.ok(o.has(`${p.x},${h-1-p.y}`));}
        // Eight-neighbour connected perimeter, including flat/tall small cases.
        const seen=new Set(),queue=[outline[0]];while(queue.length){const p=queue.pop(),key=`${p.x},${p.y}`;if(seen.has(key))continue;seen.add(key);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(o.has(`${p.x+dx},${p.y+dy}`)&&!seen.has(`${p.x+dx},${p.y+dy}`))queue.push({x:p.x+dx,y:p.y+dy});}assert.equal(seen.size,o.size,`${w}x${h} connected outline`);
        for(let y=0;y<h;y++){const xs=filled.filter(p=>p.y===y).map(p=>p.x);assert.ok(xs.length);assert.equal(xs.length,Math.max(...xs)-Math.min(...xs)+1);}
        for(let x=0;x<w;x++){const ys=filled.filter(p=>p.x===x).map(p=>p.y);assert.ok(ys.length);assert.equal(ys.length,Math.max(...ys)-Math.min(...ys)+1);}
    }
});
test("maximum 80x300 geometry is immutable bounded and retains odd reverse no-fit slots",()=>{
    for(const width of [1,2])for(const fill of ["outline","filled"]){
        const result=targets(80,300,fill,{x:79,y:299},width,{x:0,y:0});
        assert.ok(result.length>128&&result.length<=24000);assert.equal(new Set(result.map(p=>`${p.x}:${p.y}`)).size,result.length);
        assert.ok(Object.isFrozen(result)&&result.every(Object.isFrozen));assert.ok(result.every(p=>p.x>=-1&&p.x<=79&&p.y>=0&&p.y<=299));
        if(width===2){assert.ok(result.some(p=>p.x===-1));assert.ok(result.some(p=>p.x===79));assert.ok(result.every(p=>p.x%2!==0));}
    }
});
test("malformed bounds width style and endpoints are rejected not normalized",()=>{
    const good={columns:80,rows:300,width:1,origin:{x:0,y:0},endpoint:{x:79,y:299},fill:"outline"};
    for(const delta of [{columns:81},{rows:301},{columns:0},{rows:0},{width:3},{fill:"rectangle"},{fill:true},{endpoint:{x:80,y:0}},{endpoint:{x:-1,y:0}},{origin:{x:.5,y:0}},{endpoint:{x:1,y:NaN}}])assert.throws(()=>path.createEllipseTargets({...good,...delta}));
});
