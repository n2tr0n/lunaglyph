"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {createBlank}=require("../../app/big5/model"),{createEditorSnapshot}=require("../../app/big5/edit-cursor");
const {profile,rendering,profileData}=require("./helpers"),{createProfile}=require("../../app/big5/profile");
let api={};try{api=require("../../app/big5/half-block-shape-edit");}catch(e){if(e.code!=="MODULE_NOT_FOUND")throw e;}
const points=mask=>[0,1,2,3].filter(q=>mask&(1<<q)).map(q=>({x:q%2,hy:q>>1}));
function blank(p=profile(),columns=2,rows=1){return createEditorSnapshot(createBlank({columns,rows,profile:p,rendering:rendering()}),{},p);}
function run(before,color,targets,p){
    assert.equal(typeof api.createHalfBlockShapeWork,"function","Whole-pair Half Block shape planner is missing");
    let w=api.createHalfBlockShapeWork(before,color,p);
    for(let i=0;i<targets.length;i+=128)w=api.collectHalfBlockShapeTargets(w,targets.slice(i,i+128));
    return api.finishHalfBlockShape(w);
}
function pixels(snapshot,p,hidden=false){
    const cells=snapshot.state.cells,cp=p.lookup(cells[0].bytes).unicode.codePointAt(0);
    const heights={0x2581:3,0x2582:5,0x2583:8,0x2584:10,0x2585:13,0x2586:15,0x2587:18,0x2588:20};
    const widths={0x2589:16,0x258a:13,0x258b:11,0x258c:8,0x258d:6,0x258e:3,0x258f:1};
    return Array.from({length:400},(_,i)=>{const x=i%20,y=Math.floor(i/20),c=cells[x<10?0:1];
        const ink=cells[0].bytes.length===2&&(heights[cp]?y>=20-heights[cp]:x<widths[cp]);return hidden&&c.blink?c.bg:ink?c.fg:c.bg;});
}
test("complete shape intent gives exact brights while invisible gray preserves bytes/context",()=>{
    const p=profile(),b=blank(p),one=run(b,14,points(1),p),whole=run(b,14,points(5),p),gray=run(b,8,points(1),p);
    assert.equal(one.snapshot.state.cells[0].bg,6);assert.equal(one.summary.approximated,1);
    assert.equal(whole.snapshot.state.cells[0].fg,14);assert.deepEqual(whole.snapshot.state.cells[0].bytes,[0xa2,0x69]);
    assert.equal(whole.summary.approximated,0);assert.equal(gray.transaction,null);assert.deepEqual(gray.snapshot,b);assert.equal(gray.summary.approximated,1);
});
test("complete pair refusal never accepts a subset; complete masks bypass sequential refusal",()=>{
    const p=profile(),state=structuredClone(blank(p,4).state);
    state.cells[0]={owner:0,bytes:[0xa2,0x65],fg:2,bg:4,blink:false};state.cells[1]={owner:0,bytes:null,fg:3,bg:5,blink:true};
    const b=createEditorSnapshot(state,{},p),subset=run(b,6,points(4),p);
    assert.notDeepEqual(subset.snapshot,b);
    const refused=run(b,6,[...points(6),{x:2,hy:1}],p);
    assert.deepEqual(refused.snapshot.state.cells.slice(0,2),state.cells.slice(0,2));assert.equal(refused.summary.skipped,2);
    assert.equal(refused.snapshot.state.cells[2].fg,6,"safe other pair succeeds");
    const together=run(b,6,points(14),p);assert.equal(together.summary.skipped,0);assert.equal(together.snapshot.state.cells[1].fg,6);
    for(const order of [points(14),points(14).reverse(),[...points(14),...points(14)]])assert.deepEqual(run(b,6,order,p),together);
});
function matrix(profiles){
    for(const p of profiles)
    for(let bg=0;bg<8;bg++)for(let color=0;color<16;color++)for(let flags=0;flags<4;flags++)for(let mask=1;mask<16;mask++){
        const state=structuredClone(blank(p).state);state.cells.forEach((c,h)=>{c.bg=bg;c.blink=!!(flags&(1<<h));});
        const b=createEditorSnapshot(state,{},p),r=run(b,color,points(mask),p),v=pixels(r.snapshot,p),h=pixels(r.snapshot,p,true);
        const refused=r.summary.skipped>0;if(color<8&&!flags)assert.equal(refused,false);
        for(let q=0;q<4;q++){
            const values=new Set();for(let y=(q>>1)*10;y<(q>>1)*10+10;y++)for(let x=q%2*10;x<q%2*10+10;x++){
                const i=y*20+x;if(refused||!(mask&(1<<q))){assert.equal(v[i],bg);assert.equal(h[i],bg);}else{values.add(v[i]);assert.equal(h[i],flags&(1<<(x<10?0:1))?r.snapshot.state.cells[x<10?0:1].bg:v[i]);}
            }
            if(!refused&&(mask&(1<<q))){assert.equal(values.size,1);assert.ok(values.has(color)||color>=8&&values.has(color-8));}
        }
        assert.deepEqual(r.snapshot.state.cells.map(c=>c.blink),state.cells.map(c=>c.blink));
    }
}
test("all subset/colour/BG/Blink combinations preserve both phases and uniform quarters",()=>matrix([profile(),createProfile(require('../../app/big5/data/ruby-uao-v1.json'))]));
test("active shape repertoire preserves complete pair masks and both phases", async () => {
    const configPath = process.env.MOEB5_LOCAL_CONFIG || 'app/big5/data/private-slots-default-config.json';
    const {profile: activeProfile} = await require('../../app/big5/profile-config').loadLocalConfig(configPath);
    matrix([activeProfile]);
});
test("batch boundaries, deduplication, immutable work and strict collection cannot affect decisions",()=>{
    const p=profile(),b=blank(p,80,2),filler=Array.from({length:127},(_,i)=>({x:2+i%78,hy:Math.floor(i/78)}));
    const a=[{x:0,hy:0},...filler,{x:0,hy:1}],r=run(b,14,a,p);
    assert.equal(r.snapshot.state.cells[0].fg,14);assert.deepEqual(run(b,14,a.toReversed(),p),r);
    const w=api.createHalfBlockShapeWork(b,1,p),named=[{x:0,hy:0}];named.extra=true;
    for(const values of [[],Array(2),named,Array(129).fill({x:0,hy:0}),[{x:0,y:0}],[{x:80,hy:0}]])assert.throws(()=>api.collectHalfBlockShapeTargets(w,values));
    let reads=0;const getter={get x(){reads++;return 0;},hy:0};assert.throws(()=>api.collectHalfBlockShapeTargets(w,[getter]));assert.equal(reads,0);
    assert.equal(api.finishHalfBlockShape(w).transaction,null);assert.equal(Object.isFrozen(w),true);
});
test("exact aliases, protected invisible text, odd owners and edge pairs remain intact",()=>{
    const data=profileData();data.pairs.fefe='▄';const p=createProfile(data),state=structuredClone(blank(p,5).state);
    state.cells[1]={owner:1,bytes:[254,254],fg:2,bg:4,blink:false};state.cells[2]={owner:1,bytes:null,fg:3,bg:5,blink:false};
    const b=createEditorSnapshot(state,{},p),r=run(b,1,[{x:1,hy:1},{x:4,hy:0},{x:0,hy:0}],p);
    assert.deepEqual(r.snapshot.state.cells[1],{...state.cells[1],fg:1});assert.deepEqual(r.snapshot.state.cells[2],state.cells[2]);assert.equal(r.summary.skipped,2);
    const text=structuredClone(blank(p).state);text.cells[1]={owner:1,bytes:[65],fg:0,bg:0,blink:false};const tb=createEditorSnapshot(text,{},p);
    assert.deepEqual(run(tb,1,points(15),p).snapshot,tb);
});
test('shared candidate inventory cannot be mutated between Draw and shape solving',()=>{
    const {halfBlockRepertoire}=require('../../app/big5/half-block-pair'),p=profile(),entries=halfBlockRepertoire(p);
    assert.throws(()=>entries.pop(),TypeError);assert.throws(()=>entries[0].bytes[0]=0,TypeError);assert.throws(()=>entries[0].mask[0]=1,TypeError);
    assert.equal(run(blank(p),14,points(5),p).summary.approximated,0);
});
