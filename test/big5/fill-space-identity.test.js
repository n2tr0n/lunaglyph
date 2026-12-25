const test=require("node:test"),assert=require("node:assert/strict");
const {encodeAnsi} = require("../../app/big5/ansi-write");
const {profileData,rendering}=require("./helpers"),{createProfile}=require("../../app/big5/profile");
const {createBlank}=require("../../app/big5/model"),{findFillRegion}=require("../../app/big5/fill-surface");
const {createEditorSnapshot}=require("../../app/big5/edit-cursor"),{planFill}=require("../../app/big5/fill-edit");
const {createSession}=require("../../app/big5/session");
const data=profileData();Array.from("▁▂▃▄▅▆▇█▏▎▍▌▋▊▉").forEach((ch,i)=>{data.pairs[(0xa262+i).toString(16)]=ch;});
const p=createProfile(data),blank=(columns,rows=1)=>structuredClone(createBlank({columns,rows,profile:p,rendering:rendering()}));
const point=(x=0,y=0)=>({x,y,pixelX:5,pixelY:5});
const request=(state,x=0,y=0,color=3)=>({type:"fillColor",...point(x,y),color,documentEpoch:0,profileHash:state.profileHash});
const fill=(s,x=0,y=0,color=3)=>planFill(createEditorSnapshot(s,{},p),request(s,x,y,color),p);
function unit(s,owner,bytes,attrs){bytes.forEach((_,half)=>{s.cells[owner+half]={owner,bytes:half?null:bytes,blink:false,...attrs[half]};});return s;}
const blocks=Array.from({length:15},(_,i)=>[0xa2,0x62+i]);

// Break caught: treating equal attributes as empty, or checking equality before space identity.
test("genuine spaces match BG independently of FG, including equal attributes in all8 colours",()=>{
    for(let bg=0;bg<8;bg++)for(const fg of [bg,(bg+1)%8]){
        const s=blank(2);s.cells.forEach(c=>{c.fg=fg;c.bg=bg;});
        const expected=structuredClone(s),color=(bg+1)%8;expected.cells.forEach(c=>{c.bg=color;});
        assert.deepEqual(fill(s,0,0,color).snapshot.state,expected);
        const bright=fill(s,0,0,10);assert.equal(bright.refused,false);
        assert.deepEqual(bright.snapshot.state.cells,[{owner:0,bytes:[0xa2,0x69],fg:10,bg,blink:false},{owner:0,bytes:null,fg:10,bg,blink:false}]);
    }
});

test("all8 equal-attribute colours protect ordinary text, Big5 aliases and all15 blocks from either half",()=>{
    for(let color=0;color<8;color++)for(const bytes of [[65],[0xa4,0x40],[0xa2,0xcc],...blocks]){
        const s=unit(blank(bytes.length),0,bytes,bytes.map(()=>({fg:color,bg:color})));
        for(let x=0;x<bytes.length;x++){
            assert.equal(findFillRegion(s,point(x),p),null,`${bytes} colour${color} half${x}`);
            for(const destination of [(color+1)%8,10]){
                const r=fill(s,x,0,destination);assert.equal(r.transaction,null);assert.deepEqual(r.snapshot.state,s);
                assert.equal(r.refused,true);assert.deepEqual(r.diagnostics,[{code:"FILL_BARRIER",x,y:0}]);
            }
        }
    }
});

test("hidden units cannot bridge matching spaces horizontally or across either Big5 half vertically",()=>{
    for(const bytes of [[65],[0xa2,0xcc],[0xa2,0x69],[0xa2,0x65]]){
        const s=unit(blank(bytes.length+2),1,bytes,bytes.map(()=>({fg:2,bg:2})));s.cells[0].bg=s.cells.at(-1).bg=2;
        assert.deepEqual(findFillRegion(s,point(),p),{color:2,writes:[{index:0,channels:["bg"]}]});
        const expected=structuredClone(s);expected.cells[0].bg=3;assert.deepEqual(fill(s).snapshot.state,expected);
    }
    const s=blank(4,3);for(let i=0;i<s.cells.length;i++)s.cells[i]={owner:i,bytes:[35],fg:7,bg:0, blink: false};
    unit(s,5,[0xa2,0xcc],[{fg:0,bg:0},{fg:0,bg:0}]);
    for(const i of [1,2,9,10])s.cells[i]={owner:i,bytes:[32],fg:7,bg:0, blink: false};
    for(const x of [1,2])assert.deepEqual(findFillRegion(s,point(x),p),{color:0,writes:[{index:1,channels:["bg"]},{index:2,channels:["bg"]}]});
});

test("two differently coloured flat halves remain a whole barrier, while mixed visible blocks edit only matching colours",()=>{
    for(const bytes of [[0xa2,0xcc],[0xa2,0x69],[0xa2,0x65]]){
        const s=unit(blank(2),0,bytes,[{fg:2,bg:2},{fg:4,bg:4}]);
        for(const x of [0,1])assert.equal(findFillRegion(s,point(x),p),null);
    }
    const s=unit(blank(2),0,[0xa2,0x65],[{fg:2,bg:2},{fg:4,bg:2}]);
    const expected=structuredClone(s);expected.cells[0].fg=expected.cells[0].bg=expected.cells[1].bg=3;
    assert.deepEqual(fill(s).snapshot.state,expected,"partially hidden but visible block keeps its other colour and byte identity");
});

test("protected units are not skipped cells or blank helpers in bright matching",()=>{
    const s=unit(blank(3),1,[0xa2,0x65],[{fg:2,bg:2},{fg:2,bg:2}]);s.cells[0].bg=2;
    const r=fill(s,0,0,10);assert.equal(r.refused,false);assert.equal(r.transaction,null);assert.deepEqual(r.snapshot.state,s);
    assert.deepEqual(r.diagnostics,[{code:"FILL_SKIPPED",x:0,y:0,count:1}],"only selected unpairable space is counted");
});

test("hidden seeds preserve saved checkpoint, Redo, bytes and selected half without rendering; nearby space Undo is exact",async()=>{
    const state=unit(blank(4),1,[0xa2,0xcc],[{fg:2,bg:2},{fg:2,bg:2}]);state.cells[0].bg=state.cells[3].bg=2;
    let renders=0;const s=createSession({profile:p,rendering:rendering(),ansiDefaults:{profile:p,rendering:rendering()},io:{async openAnsi(file){return {bytes:encodeAnsi(state,{profile:p,rendering:rendering()}),canonicalPath:file};}},renderer:{async render(state){renders++;return {state};},glyphStatus:()=>({available:true})}});
    await s.dispatch({type:"open",kind:"ansi",path:"/identity.ans"});
    await s.dispatch({type:"place",x:3,y:0,bytes:[65]});await s.dispatch({type:"undo"});await s.dispatch({type:"select",x:2,y:0});
    const context=()=>{const {state,cursor,selection,rectangle}=s.snapshot();return {state,cursor,selection,rectangle};},before=context(),count=renders;
    for(const x of [1,2]){
        const r=await s.fillArtwork({...request(state,x,0,3),documentEpoch:s.snapshot().documentEpoch},()=>true);
        assert.equal(r.refused,true);assert.deepEqual(r.diagnostics,[{code:"FILL_BARRIER",x,y:0}]);
        assert.deepEqual(context(),before);assert.equal(s.snapshot().canRedo,true);assert.equal(s.snapshot().dirty,false);
    }
    assert.equal(renders,count);
    const expected=structuredClone(before);expected.state.cells[0].bg=3;
    assert.equal((await s.fillArtwork({...request(state),documentEpoch:s.snapshot().documentEpoch},()=>true)).changed,true);
    assert.deepEqual(context(),expected);await s.dispatch({type:"undo"});assert.deepEqual(context(),before);assert.equal(s.snapshot().dirty,false);
    await s.dispatch({type:"redo"});assert.deepEqual(context(),expected);
});
