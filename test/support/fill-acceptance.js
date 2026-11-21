"use strict";
const {createBlank,validateState}=require("../../app/big5/model");

// Authored test artwork and expectations only. Never call the Fill planner to
// construct the sheet or its expected outcomes.
function buildFillAcceptance(profile,rendering){
    const state=structuredClone(createBlank({columns:80,rows:80,profile,rendering})),cases=[];
    const put=(x,y,byte=32,fg=7,bg=0)=>{const owner=y*80+x;state.cells[owner]={owner,bytes:[byte],fg,bg,blink:false};};
    const glyph=(x,y,bytes,attrs)=>{const owner=y*80+x;bytes.forEach((_,half)=>{state.cells[owner+half]={owner,bytes:half?null:[...bytes],blink:false,...attrs[half]};});};
    const text=(x,y,value)=>{for(const ch of value)put(x++,y,ch.charCodeAt(0));};
    const point=(x,y)=>({x,y,pixelX:5,pixelY:5});
    function panel(title){
        const n=cases.length,x=n%2?42:0,y=Math.floor(n/2)*8,id=`A${String(n+1).padStart(2,"0")}`;
        for(let py=y;py<y+8;py++)for(let px=x;px<x+38;px++)put(px,py,py===y||py===y+7?45:px===x||px===x+37?124:32);
        text(x+2,y,`[${id}]`);
        const c={id,title,bounds:{x,y,width:38,height:8},protected:[],barrierSeeds:[],normal:{status:"changed",seed:point(x+5,y+3),filled:[]},bright:{status:"changed",seed:point(x+5,y+3),filled:[]}};
        cases.push(c);
        const pos=(cx,cy)=>[x+cx,y+cy];
        const space=(cx,cy,bg=2,fg=7)=>put(x+cx,y+cy,32,fg,bg);
        const block=(cx,cy,trail,attrs=[{fg:2,bg:0},{fg:2,bg:0}])=>glyph(x+cx,y+cy,[0xa2,trail],attrs);
        const protect=(cx,cy,width=1)=>{for(let half=0;half<width;half++)c.protected.push(pos(cx+half,cy));};
        const seed=(cx,cy)=>{c.normal.seed=c.bright.seed=point(x+cx,y+cy);};
        const fill=(coords)=>{c.normal.filled=c.bright.filled=coords.map(([cx,cy])=>pos(cx,cy));};
        return {c,x,y,pos,space,block,protect,seed,fill,letter:(cx,cy,ch="A")=>{put(x+cx,y+cy,ch.charCodeAt(0));protect(cx,cy);}};
    }
    let a=panel("Single space trapped between letters");
    a.letter(4,3);a.space(5,3);a.letter(6,3,"B");a.fill([[5,3]]);a.c.bright={...a.c.bright,status:"skipped",filled:[]};

    a=panel("Two spaces trapped between letters");
    a.letter(4,3);a.space(5,3);a.space(6,3);a.letter(7,3,"B");a.fill([[5,3],[6,3]]);

    a=panel("Three spaces: maximum safe coverage");
    a.letter(4,3);for(const x of [5,6,7])a.space(x,3);a.letter(8,3,"B");a.fill([[5,3],[6,3],[7,3]]);
    a.c.bright.filled=[a.pos(5,3),a.pos(6,3)];a.c.bright.unchanged=[a.pos(7,3)];

    a=panel("Background around words and their single separator");
    text(a.x+4,a.y+3,"ONE TWO");for(const x of [4,5,6,8,9,10])a.protect(x,3);a.seed(2,1);a.fill([[2,1],[7,3]]);
    a.c.bright.filled=[a.pos(2,1)];a.c.bright.unchanged=[a.pos(7,3)];

    a=panel("A necessary blue blank helper keeps its colour");
    a.letter(4,3);a.space(5,3);a.space(6,3,4);a.letter(7,3,"B");a.fill([[5,3]]);
    a.c.normal.preservedColors=a.c.bright.preservedColors=[{position:a.pos(6,3),color:4}];

    a=panel("Space joins an existing solid block");
    a.space(4,3);a.block(5,3,0x69);a.seed(4,3);a.fill([[4,3],[5,3],[6,3]]);a.c.exactUnits=[{position:a.pos(5,3),bytes:[0xa2,0x69]}];

    a=panel("Split solid block: blue half stays blue");
    a.space(4,3);a.block(5,3,0x69,[{fg:2,bg:0},{fg:4,bg:0}]);a.space(7,3,4);a.seed(4,3);a.fill([[4,3],[5,3]]);a.protect(6,3);a.protect(7,3);

    a=panel("Grey partial at an even numbered column (1-based)");
    {const cx=a.x%2?4:5;a.block(cx,3,0x65,[{fg:7,bg:0},{fg:8,bg:0}]);a.c.partialOwners=[a.pos(cx,3)];a.seed(2,1);a.fill([[2,1]]);}

    a=panel("Grey partial at an odd numbered column (1-based)");
    {const cx=a.x%2?5:6;a.block(cx,3,0x65,[{fg:7,bg:0},{fg:8,bg:0}]);a.c.partialOwners=[a.pos(cx,3)];a.seed(2,1);a.fill([[2,1]]);}

    a=panel("Hidden text in all8 colours; true spaces beneath");
    for(let color=0;color<8;color++){
        const cx=3+color*4;put(a.x+cx,a.y+3,65,color,color);a.space(cx,4,color,15);a.protect(cx,3);a.c.barrierSeeds.push(point(a.x+cx,a.y+3));
    }
    glyph(a.x+3,a.y+5,[0xa4,0x40],[{fg:0,bg:0},{fg:0,bg:0}]);a.protect(3,5,2);
    glyph(a.x+9,a.y+5,[0xa2,0xcc],[{fg:2,bg:2},{fg:4,bg:4}]);a.protect(9,5,2);
    for(const cx of [3,4,9,10])a.c.barrierSeeds.push(point(a.x+cx,a.y+5));
    a.seed(3,3);a.c.normal.status=a.c.bright.status="barrier";

    a=panel("Hidden full and partial blocks in all8 colours");
    for(let color=0;color<8;color++)for(const [cy,trail]of [[3,0x69],[4,0x65]]){
        const cx=3+color*4;a.block(cx,cy,trail,[{fg:color,bg:color},{fg:color,bg:color}]);a.protect(cx,cy,2);
        for(const half of [0,1])a.c.barrierSeeds.push(point(a.x+cx+half,a.y+cy));
    }
    a.seed(3,3);a.c.normal.status=a.c.bright.status="barrier";

    a=panel("All seven lower-height partial blocks");
    a.c.foregroundSeeds=[];
    for(let i=0;i<7;i++){const cx=3+i*4;a.block(cx,3,0x62+i,[{fg:2,bg:0},{fg:4,bg:0}]);a.c.foregroundSeeds.push({glyph:"▁▂▃▄▅▆▇"[i],seed:{...point(a.x+cx,a.y+3),pixelX:0,pixelY:19}});}
    a.c.bright.unchanged=[];for(let i=0;i<7;i++){const cx=3+i*4;a.c.bright.unchanged.push(a.pos(cx,3),a.pos(cx+1,3));}a.seed(2,1);

    a=panel("All seven left-width partial blocks");
    a.c.foregroundSeeds=[];
    for(let i=0;i<7;i++){const cx=3+i*4;a.block(cx,3,0x6a+i,[{fg:2,bg:0},{fg:4,bg:0}]);a.c.foregroundSeeds.push({glyph:"▏▎▍▌▋▊▉"[i],seed:{...point(a.x+cx,a.y+3),pixelX:0}});}
    a.c.bright.unchanged=[];for(let i=0;i<7;i++){const cx=3+i*4;a.c.bright.unchanged.push(a.pos(cx,3),a.pos(cx+1,3));}a.seed(2,1);

    a=panel("Visible lines, triangle and text stay protected");
    for(const [cx,bytes]of [[5,[0xa2,0x77]],[10,[0xa2,0xa8]],[13,[0xa2,0x7a]]]){glyph(a.x+cx,a.y+3,bytes,[{fg:7,bg:0},{fg:7,bg:0}]);a.protect(cx,3,2);}
    text(a.x+18,a.y+3,"TEXT");for(let cx=18;cx<22;cx++)a.protect(cx,3);a.seed(2,1);a.fill([[2,1]]);

    a=panel("Four-way L region, diagonal island stays separate");
    for(const [cx,cy]of [[4,2],[5,2],[5,3],[6,3],[7,4]])a.space(cx,cy);a.seed(4,2);a.fill([[4,2],[5,2],[5,3],[6,3]]);a.protect(7,4);

    a=panel("Ring fills while its blue hole stays blue");
    const ring=[[5,2],[6,2],[7,2],[5,3],[7,3],[5,4],[6,4],[7,4]];
    for(const [cx,cy]of ring)a.space(cx,cy);a.space(6,3,4);a.seed(5,2);a.fill(ring);a.c.normal.preservedColors=a.c.bright.preservedColors=[{position:a.pos(6,3),color:4}];

    a=panel("Same-colour no-op: normal red / bright green");
    a.space(5,3,1);a.block(12,3,0x69,[{fg:10,bg:0},{fg:10,bg:0}]);a.c.normal.status=a.c.bright.status="noop";a.c.bright.seed=point(a.x+12,a.y+3);

    a=panel("One-cell vertical corridor between text walls");
    for(let cy=1;cy<=6;cy++){a.letter(4,cy,"|");a.space(5,cy);a.letter(6,cy,"|");a.c.normal.filled.push(a.pos(5,cy));}
    a.seed(5,2);a.c.bright.status="skipped";

    // Actual terminal edges, not merely panel edges. These sparse slots must
    // never be paired/traversed by treating flat-array neighbours as row mates.
    for(let y=72;y<80;y++)for(let x=0;x<80;x++)put(x,y,35);
    text(2,72,"[A19]  RIGHT EDGE / NEXT ROW LEFT EDGE");text(2,78,"[A20]  BOTTOM ROW RIGHT PAIR / LEFT ISLAND");
    put(79,75,32,7,2);put(0,76,32,7,2);
    cases.push({id:"A19",title:"No wrapping from right edge to next row",bounds:{x:0,y:72,width:80,height:6},protected:[[0,76]],barrierSeeds:[],normal:{status:"changed",seed:point(79,75),filled:[[79,75]]},bright:{status:"skipped",seed:point(79,75),filled:[]}});
    for(const x of [0,1,78,79])put(x,79,32,7,2);
    cases.push({id:"A20",title:"Bottom-right pair; bottom-left island stays separate",bounds:{x:0,y:78,width:80,height:2},protected:[[0,79],[1,79]],barrierSeeds:[],normal:{status:"changed",seed:point(79,79),filled:[[78,79],[79,79]]},bright:{status:"changed",seed:point(79,79),filled:[[78,79],[79,79]]}});
    validateState(state,profile);
    authorExpectedCells(state,cases);
    return {version:1,state,cases};
}

// Complete authored outcomes, not samples of the planner's output. These row
// starts and masks are independently specified for this fixed sheet. No flood
// traversal, geometric mask or matching/DP implementation is reused here.
function authorExpectedCells(state,cases){
    for(const c of cases){
        const local=(x,y)=>[c.bounds.x+x,c.bounds.y+y],idx=([x,y])=>y*80+x;
        const normal={bg:[],fg:[],full:[],pairs:[]},bright={bg:[],fg:[],full:[],pairs:[]};
        const pair=(x,y,fg=[10,10])=>bright.pairs.push({position:local(x,y),fg});
        if(["A01","A02","A03","A05","A15","A16","A18","A19","A20"].includes(c.id))normal.bg=c.normal.filled;
        if(["A04","A08","A09","A12","A13","A14"].includes(c.id)){
            for(let y=1;y<=6;y++)for(let x=1;x<=36;x++){
                const position=local(x,y),cell=state.cells[idx(position)];if(cell.bytes?.length===1&&cell.bytes[0]===32)normal.bg.push(position);
            }
            normal.full=(c.id==="A08"||c.id==="A09")?[]:c.partialOwners||(c.foregroundSeeds||[]).map(t=>[t.seed.x,t.seed.y]);
            if(c.id==="A08"||c.id==="A09"){
                const x=c.id==="A08"?5:6;normal.bg.push(local(x,3),local(x+1,3));
            }
            if(c.id==="A12"||c.id==="A13"){
                normal.full=[];
                for(let i=0;i<7;i++){
                    const x=3+i*4;
                    if(c.id==="A12"||i<4)normal.bg.push(local(x,3),local(x+1,3));
                    else normal.bg.push(local(x+1,3));
                }
            }
            for(let y=1;y<=6;y++){
                // The word row has runs1..3,7,11..36; pairs cover1..2 and11..36.
                // The barrier row has runs1..4,7..9,12,15..17,22..36.
                const starts=y===3&&c.id==="A08"?[1,3,7,9,11,13,15,17,19,21,23,25,27,29,31,33,35]:
                    y===3&&c.id==="A09"?[1,3,8,10,12,14,16,18,20,22,24,26,28,30,32,34]:
                    y===3&&(c.id==="A12"||c.id==="A13")?[1,5,9,13,17,21,25,29,31,33,35]:
                    y===3&&c.id==="A04"?[1,11,13,15,17,19,21,23,25,27,29,31,33,35]:
                    y===3&&c.id==="A14"?[1,3,7,15,22,24,26,28,30,32,34]:Array.from({length:18},(_,i)=>1+i*2);
                for(const x of starts)pair(x,y);
            }
        }
        switch(c.id){
            case "A02":case "A03":pair(5,3);break;
            case "A05":pair(5,3,[10,4]);break;
            case "A06":normal.bg=[local(4,3)];normal.fg=[local(5,3),local(6,3)];pair(3,3,[0,10]);bright.fg=[local(5,3),local(6,3)];break;
            case "A07":normal.bg=[local(4,3)];normal.fg=[local(5,3)];pair(3,3,[0,10]);bright.fg=[local(5,3)];break;
            case "A15":pair(4,2);pair(5,3);break;
            case "A16":for(const y of [2,3,4]){pair(4,y,[0,10]);pair(6,y,[y===3?4:10,10]);}break;
            case "A20":bright.pairs=[{position:[78,79],fg:[10,10]}];break;
        }
        for(const [mode,ops]of [["normal",normal],["bright",bright]]){
            const color=mode==="normal"?1:10,changes=new Map();
            const cell=index=>{if(!changes.has(index))changes.set(index,structuredClone(state.cells[index]));return changes.get(index);};
            for(const position of ops.bg)cell(idx(position)).bg=color;
            for(const position of ops.fg)cell(idx(position)).fg=color;
            for(const {position,fg}of [...ops.full.map(position=>({position,fg:[color,color]})),...ops.pairs]){
                const owner=idx(position);
                changes.set(owner,{owner,bytes:[0xa2,0x69],fg:fg[0],bg:state.cells[owner].bg,blink:false});
                changes.set(owner+1,{owner,bytes:null,fg:fg[1],bg:state.cells[owner+1].bg,blink:false});
            }
            c[mode].expectedCells=[...changes].sort(([a],[b])=>a-b).map(([index,cell])=>({index,cell}));
        }
    }
}
module.exports={buildFillAcceptance};
