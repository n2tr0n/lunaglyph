const test = require('node:test'), assert = require('node:assert/strict');
const {createSession} = require('../../app/big5/session');
const {captureCandidateCommand} = require('../../app/big5/line-command');
const {profile, rendering} = require('./helpers');
const context = s => { const {state,cursor,selection,rectangle} = s.snapshot(); return {state,cursor,selection,rectangle}; };
function setup(family, mode, origin, settings = {}, fill = 'outline') {
    const p = profile(), s = createSession({profile:p,rendering:rendering(),renderer:{glyphStatus:()=>({available:true}),async render(state){return {state};}}});
    const token = {lineId:1,documentEpoch:0,profileHash:p.fingerprint};
    return {s, begin:{type:`begin${family}`,...token,mode,origin,...(family === 'Line' ? {} : {fill}),
        ...(mode === 'character' ? {bytes:[162,204],attrs:[{fg:6,bg:3},{fg:12,bg:1}]} : {fg:6,bg:3,paintFg:true,paintBg:false}),...settings},
        update:endpoint=>({type:`update${family}`,...token,endpoint}),end:{type:`commit${family}`,...token}};
}
// Catches lost per-half attributes, physical rather than owner targeting, and channel leakage.
for (const family of ['Line','Rectangle','Ellipse']) {
    test(`${family} split Character keeps physical left/right in reverse paths and one complete history step`, async () => {
        const {s,begin,update,end} = setup(family,'character',{x:7,y:0});
        const before = context(s), want = structuredClone(before);
        for (const x of (family === 'Ellipse' ? [3,5,7,9,11] : [3,5,7])) { want.state.cells[x] = {owner:x,bytes:[162,204],fg:6,bg:3, blink: false}; want.state.cells[x+1] = {owner:x,bytes:null,fg:12,bg:1, blink: false}; }
        assert.equal((await s.dispatch(begin)).ok,true);
        await s.dispatch(update({x:3,y:0}));
        assert.deepEqual(context(s),before); assert.deepEqual(s.snapshot().line.render.state,want.state);
        await s.dispatch(end); assert.deepEqual(context(s),want);
        await s.dispatch({type:'undo'}); assert.deepEqual(context(s),before);
        await s.dispatch({type:'redo'}); assert.deepEqual(context(s),want);
    });
    for (const split of [false,true]) for (const [paintFg,paintBg] of [[true,false],[false,true],[true,true],[false,false]]) {
        test(`${family} Colorize owner from continuation split=${split} masks=${paintFg}/${paintBg}`, async () => {
            const {s,begin,end} = setup(family,'colorize',{x:3,y:0},{bg:11,paintFg,paintBg,...(split ? {right:{fg:12,bg:9}} : {})});
            await s.dispatch({type:'place',x:2,y:0,bytes:[162,204],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});
            await s.dispatch({type:'place',x:20,y:0,bytes:[65]}); await s.dispatch({type:'undo'});
            const before = context(s), want = structuredClone(before);
            if(paintFg){want.state.cells[2].fg=6;want.state.cells[3].fg=split?12:6;}
            if(paintBg){
                want.state.cells[2].bg=3;want.state.cells[3].bg=split?1:3;
                want.state.cells[2].blink=want.state.cells[3].blink=!split;
            }
            assert.equal((await s.dispatch(begin)).ok,true); await s.dispatch(end); assert.deepEqual(context(s),want);
            if(paintFg||paintBg){await s.dispatch({type:'undo'});assert.deepEqual(context(s),before);await s.dispatch({type:'redo'});assert.deepEqual(context(s),want);}
            else assert.equal(s.snapshot().canRedo,true);
        });
    }
    test(`${family} ASCII split attributes use only sidebar`,async()=>{
        const {s,begin,end}=setup(family,'character',{x:3,y:0},{bytes:[65],attrs:[{fg:6,bg:3}]});
        assert.equal((await s.dispatch(begin)).ok,true);await s.dispatch(end);
        assert.deepEqual(s.snapshot().state.cells[3],{owner:3,bytes:[65],fg:6,bg:3, blink: false});
        assert.deepEqual(s.snapshot().state.cells[4],{owner:4,bytes:[32],fg:7,bg:0, blink: false});
    });
}
test('shape attrs and Right capture is immutable and rejects hostile data without invoking traps',()=>{
    const {begin}=setup('Rectangle','character',{x:3,y:0});
    const captured=captureCandidateCommand(begin);begin.attrs[1].fg=0;begin.bytes[1]=81;
    assert.deepEqual(captured.attrs,[{fg:6,bg:3,blink:false},{fg:12,bg:1,blink:false}]);assert.deepEqual(captured.bytes,[162,204]);assert.ok(Object.isFrozen(captured.attrs[1]));
    let reads=0;
    const getter=Object.defineProperty({bg:1},'fg',{enumerable:true,get(){reads++;return 12;}});
    const proxy=new Proxy({fg:12,bg:1},{getPrototypeOf(){reads++;return Object.prototype;}});
    for(const attrs of [[{fg:6,bg:3},getter],[{fg:6,bg:3},proxy],[,{fg:12,bg:1}],Object.assign([{fg:6,bg:3},{fg:12,bg:1}],{extra:1}),new Proxy([{fg:6,bg:3},{fg:12,bg:1}],{}),[{fg:6,bg:3},{fg:16,bg:1}], [{fg:6,bg:3}]])
        assert.throws(()=>captureCandidateCommand({...begin,attrs}),e=>e.code==='INVALID_COMMAND');
    const color=setup('Line','colorize',{x:3,y:0},{right:{fg:12,bg:1}}).begin;
    const right=captureCandidateCommand(color);color.right.fg=0;assert.deepEqual(right.right,{fg:12,bg:1});assert.ok(Object.isFrozen(right.right));
    for(const value of [getter,proxy,{fg:12,bg:1,extra:1},{fg:12,bg:16},null])assert.throws(()=>captureCandidateCommand({...color,right:value}),e=>e.code==='INVALID_COMMAND');
    assert.equal(reads,0);
});
for(const fill of ['outline','filled'])for(const split of [false,true])test(`rectangle ${fill} owner expansion across 128-target boundaries split=${split}`,async()=>{
    const {s,begin,update,end}=setup('Rectangle','colorize',{x:78,y:3},{paintBg:true,...(split?{right:{fg:12,bg:1}}:{})},fill);
    // Alternating aliases share Unicode identity but their encoded bytes must survive.
    for(let y=0;y<4;y++)for(let x=1;x<79;x+=2)await s.dispatch({type:'place',x,y,bytes:x%4===1?[162,204]:[164,81],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});
    const before=context(s),want=structuredClone(before);
    for(let y=0;y<4;y++)for(let x=1;x<79;x+=2)if(fill==='filled'||y===0||y===3||x===1||x===77){
        want.state.cells[y*80+x].fg=6;want.state.cells[y*80+x].bg=3;
        want.state.cells[y*80+x+1].fg=split?12:6;want.state.cells[y*80+x+1].bg=split?1:3;
    }
    await s.dispatch(begin);await s.dispatch(update({x:2,y:0}));assert.deepEqual(context(s),before);
    assert.deepEqual(s.snapshot().line.render.state,want.state);await s.dispatch(end);assert.deepEqual(context(s),want);
    await s.dispatch({type:'undo'});assert.deepEqual(context(s),before);await s.dispatch({type:'redo'});assert.deepEqual(context(s),want);
});
test('ellipse outline expands owners outside both edges without filling the interior',async()=>{
    const {s,begin,update,end}=setup('Ellipse','colorize',{x:4,y:1},{paintFg:false,paintBg:true,right:{fg:12,bg:1}});
    for(const x of [2,4])await s.dispatch({type:'place',x,y:1,bytes:[164,81],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});
    const before=context(s),want=structuredClone(before);
    // Outline (4,0),(3,1),(5,1),(4,2): continuation hits expand to owners 2 and 4.
    for(const i of [4,164])want.state.cells[i].bg=3;
    for(const i of [82,84]){want.state.cells[i].bg=3;want.state.cells[i+1].bg=1;}
    await s.dispatch(begin);await s.dispatch(update({x:5,y:2}));await s.dispatch(end);assert.deepEqual(context(s),want);
    await s.dispatch({type:'undo'});assert.deepEqual(context(s),before);
});
test('queued split command captures attrs and Right before an asynchronous renderer can yield',async t=>{
    for(const mode of ['character','colorize']){
        const p=profile();let gate=null,started;
        const s=createSession({profile:p,rendering:rendering(),renderer:{glyphStatus:()=>({available:true}),async render(state){if(gate){started();await gate;}return {state};}}});
        await s.dispatch({type:'place',x:2,y:0,bytes:[164,81],attrs:[{fg:9,bg:4, blink: false},{fg:14,bg:2, blink: false}]});
        const before=context(s),want=structuredClone(before),token={lineId:1,documentEpoch:0,profileHash:p.fingerprint};
        const command={type:'beginLine',...token,mode,origin:{x:3,y:0},...(mode==='character'?{bytes:[162,204],attrs:[{fg:6,bg:3},{fg:12,bg:1}]}:{fg:6,bg:3,paintFg:true,paintBg:false,right:{fg:12,bg:1}})};
        let release;gate=new Promise(r=>release=r);t.after(()=>release());const reached=new Promise(r=>started=r);
        const pending=s.dispatch(command);await reached;
        if(mode==='character'){command.attrs[0].fg=0;command.attrs[1].bg=7;command.bytes[1]=81;want.state.cells[2]={owner:2,bytes:[32],fg:9,bg:4, blink: false};want.state.cells[3]={owner:3,bytes:[162,204],fg:6,bg:3, blink: false};want.state.cells[4]={owner:3,bytes:null,fg:12,bg:1, blink: false};}
        else{command.right.fg=0;command.paintBg=true;want.state.cells[2].fg=6;want.state.cells[3].fg=12;}
        gate=null;release();assert.equal((await pending).ok,true);await s.dispatch({type:'commitLine',...token});assert.deepEqual(context(s),want);
        await s.dispatch({type:'undo'});assert.deepEqual(context(s),before);
    }
});
