const test = require("node:test"), assert = require("node:assert/strict");
const {createEllipseTargets} = require("../../app/big5/stroke-path");
const targets = (rx,ry,fill="outline",origin={x:30,y:30},width=1,endpoint={x:origin.x+rx*width,y:origin.y+ry}) => createEllipseTargets({columns:80,rows:300,width,origin,endpoint,fill});
const picture = (rows,origin={x:0,y:0},width=1) => rows.flatMap((row,y)=>[...row].flatMap((c,x)=>c==="#"?[{x:origin.x+x*width,y:origin.y+y}]:[]));
// Literal fixtures catch corner anchoring, changed rounding, and rectangular fills.
test("center radius one cross and radius two rounded raster remain literal",()=>{
    for(const [outline,filled] of [
        [[".#.","#.#",".#."],[".#.","###",".#."]],
        [[".###.","#...#","#...#","#...#",".###."],[".###.","#####","#####","#####",".###."]],
        [[".#####.","#.....#",".#####."],[".#####.","#######",".#####."]],
        [[".#.","#.#","#.#","#.#","#.#","#.#",".#."],[".#.","###","###","###","###","###",".#."]]
    ])for(const [fill,want] of [["outline",outline],["filled",filled]]){
        const rx=(want[0].length-1)/2,ry=(want.length-1)/2;
        assert.deepEqual(targets(rx,ry,fill),picture(want,{x:30-rx,y:30-ry}));
    }
});
test("all quadrants and odd physical Big5 deltas have identical center and anchor parity",()=>{
    for(const width of [1,2])for(const fill of ["outline","filled"])for(const sx of [-1,1])for(const sy of [-1,1]){
        const want=picture(fill==="filled"?[".#.","###",".#."]:[".#.","#.#",".#."],{x:9-width,y:8},width);
        for(const delta of width===2?[2,3]:[1]) assert.deepEqual(targets(1,1,fill,{x:9,y:9},width,{x:9+sx*delta,y:9+sy}),want);
    }
});
test("click and flat or thin degenerates extend equally on both sides",()=>{
    for(const fill of ["outline","filled"]){
        assert.deepEqual(targets(0,0,fill,{x:9,y:9},2),[{x:9,y:9}]);
        assert.deepEqual(targets(3,0,fill,{x:9,y:9},2),picture(["#######"],{x:3,y:9},2));
        assert.deepEqual(targets(0,3,fill,{x:9,y:9},2),picture(["#","#","#","#","#","#","#"],{x:9,y:6},2));
    }
});
test("edge clipping retains the full centered curve and only width two may emit minus one",()=>{
    for(const fill of ["outline","filled"]){
        assert.deepEqual(targets(2,2,fill,{x:0,y:0}),picture(fill==="filled"?["###","###","##."]:["..#","..#","##."]));
        assert.deepEqual(targets(1,1,fill,{x:1,y:1},2,{x:3,y:2}),picture(fill==="filled"?[".#.","###",".#."]:[".#.","#.#",".#."],{x:-1,y:0},2));
        assert.deepEqual(targets(1,0,fill,{x:79,y:1},2,{x:77,y:1}),[{x:77,y:1},{x:79,y:1}]);
    }
});
test("exhaustive unclipped center radii are deduplicated symmetric connected and filled without holes",()=>{
    for(let rx=0;rx<=19;rx++)for(let ry=0;ry<=19;ry++){
        const outline=targets(rx,ry),filled=targets(rx,ry,"filled"),keys=ps=>new Set(ps.map(p=>`${p.x},${p.y}`)),o=keys(outline),f=keys(filled);
        assert.equal(o.size,outline.length);assert.equal(f.size,filled.length);
        for(const [ps,set] of [[filled,f],[outline,o]])for(const p of ps){assert.ok(p.x>=30-rx&&p.x<=30+rx&&p.y>=30-ry&&p.y<=30+ry);assert.ok(set.has(`${60-p.x},${p.y}`));assert.ok(set.has(`${p.x},${60-p.y}`));}
        for(const p of outline)assert.ok(f.has(`${p.x},${p.y}`));
        const seen=new Set(),queue=[outline[0]];while(queue.length){const p=queue.pop(),key=`${p.x},${p.y}`;if(seen.has(key))continue;seen.add(key);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(o.has(`${p.x+dx},${p.y+dy}`)&&!seen.has(`${p.x+dx},${p.y+dy}`))queue.push({x:p.x+dx,y:p.y+dy});}assert.equal(seen.size,o.size,`${rx},${ry} connected`);
        for(let y=30-ry;y<=30+ry;y++){const xs=filled.filter(p=>p.y===y).map(p=>p.x);assert.ok(xs.length);assert.equal(xs.length,Math.max(...xs)-Math.min(...xs)+1);}
        for(let x=30-rx;x<=30+rx;x++){const ys=filled.filter(p=>p.x===x).map(p=>p.y);assert.ok(ys.length);assert.equal(ys.length,Math.max(...ys)-Math.min(...ys)+1);}
    }
});
test("maximum corner-clipped oval keeps original curve not a recentered canvas oval",()=>{
    for(const width of [1,2])for(const fill of ["outline","filled"]){
        const result=targets(0,0,fill,{x:79,y:299},width,{x:0,y:0}),has=(x,y)=>result.some(p=>p.x===x&&p.y===y);
        assert.ok(result.length>128&&result.length<=24000);assert.equal(new Set(result.map(p=>`${p.x}:${p.y}`)).size,result.length);
        assert.ok(Object.isFrozen(result)&&result.every(Object.isFrozen));assert.ok(result.every(p=>p.x>=(width===2?-1:0)&&p.x<=79&&p.y>=0&&p.y<=299));
        // Center is bottom-right: its top pole survives, but the opposite corner
        // is outside the ellipse. A canvas-bounds oval has neither property.
        assert.ok(has(79,0));assert.equal(has(width===2?1:0,0),false);assert.equal(has(79,299),fill==="filled");
        assert.ok(has(width===2?1:0,299));
        if(width===2)assert.ok(result.every(p=>p.x%2!==0));
    }
});
test("malformed and unbounded API coordinates are rejected not normalized",()=>{
    const good={columns:80,rows:300,width:1,origin:{x:0,y:0},endpoint:{x:79,y:299},fill:"outline"};
    for(const delta of [{columns:301},{rows:1001},{columns:0},{rows:0},{width:3},{fill:"rectangle"},{fill:true},{endpoint:{x:80,y:0}},{endpoint:{x:-1,y:0}},{origin:{x:.5,y:0}},{endpoint:{x:1,y:NaN}},{endpoint:{x:Number.MAX_SAFE_INTEGER,y:0}},{origin:{x:0,y:Infinity}}])assert.throws(()=>createEllipseTargets({...good,...delta}));
});
