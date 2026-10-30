const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {createProfile}=require("../../app/big5/profile"),{validateState}=require("../../app/big5/model");
const {rendering}=require("./helpers"),{createEditorSnapshot}=require("../../app/big5/edit-cursor"),{planFill}=require("../../app/big5/fill-edit");
const p=createProfile(require("../../app/big5/data/ruby-uao-v1.json"));
function fixture(){
    const api=fs.existsSync("test/support/fill-acceptance.js")?require("../support/fill-acceptance"):{};
    assert.equal(typeof api.buildFillAcceptance,"function","reproducible acceptance sheet builder exists");
    return api.buildFillAcceptance(p,rendering());
}
test("acceptance sheet is deterministic, valid, isolated and contains20 cases without changing rendering inputs",()=>{
    const sheet=fixture();assert.equal(sheet.state.columns,80);assert.equal(sheet.state.rows,80);validateState(sheet.state,p);
    assert.equal(sheet.cases.length,20);assert.equal(new Set(sheet.cases.map(c=>c.id)).size,20);
    assert.deepEqual(fixture(),sheet);
    for(const c of sheet.cases)for(const mode of ["normal","bright"]){const s=c[mode].seed;
        assert.ok(s.x>=c.bounds.x&&s.x<c.bounds.x+c.bounds.width&&s.y>=c.bounds.y&&s.y<c.bounds.y+c.bounds.height);
    }
    assert.deepEqual(JSON.parse(JSON.stringify(sheet)).state,sheet.state);
    const input=rendering(),copy=structuredClone(input);require("../support/fill-acceptance").buildFillAcceptance(p,input);
    assert.deepEqual(input,copy);assert.equal(Object.isFrozen(input),false);
});
test("every hidden marker on the sheet is a real barrier in both destinations",()=>{
    const sheet=fixture();
    for(const c of sheet.cases)for(const seed of c.barrierSeeds)for(const color of [1,10]){
        const r=planFill(createEditorSnapshot(sheet.state,{},p),{type:"fillColor",...seed,color,documentEpoch:0,profileHash:p.fingerprint},p);
        assert.equal(r.refused,true);assert.equal(r.transaction,null);assert.deepEqual(r.snapshot.state,sheet.state);
    }
});
test("foreground clicks on each of the14 partials recolour only the selected cell",()=>{
    const sheet=fixture();
    for(const id of ["A12","A13"]){const c=sheet.cases.find(c=>c.id===id);assert.equal(c.foregroundSeeds?.length,7);
        for(const target of c.foregroundSeeds)for(const color of [1,10]){
            const expected=structuredClone(sheet.state),owner=target.seed.y*80+target.seed.x;
            expected.cells[owner].fg=color;
            const r=planFill(createEditorSnapshot(sheet.state,{},p),{type:"fillColor",...target.seed,color,documentEpoch:0,profileHash:p.fingerprint},p);
            assert.equal(r.refused,false);assert.deepEqual(r.snapshot.state,expected,`${id} glyph${target.glyph} colour${color}`);
        }
    }
});
test("acceptance oracle rejects incomplete connected fills and corruption of supposedly protected labels",()=>{
    const sheet=fixture(),c=sheet.cases.find(c=>c.id==="A04"),{assertCaseState}=require("../support/assert-fill-acceptance");
    const incomplete=structuredClone(sheet.state);for(const [x,y]of c.normal.filled)incomplete.cells[y*80+x].bg=1;
    assert.throws(()=>assertCaseState(sheet.state,incomplete,c,"normal"),assert.AssertionError,"two sampled changed cells cannot stand in for the whole connected region");
    const r=planFill(createEditorSnapshot(sheet.state,{},p),{type:"fillColor",...c.normal.seed,color:1,documentEpoch:0,profileHash:p.fingerprint},p);
    const corrupt=structuredClone(r.snapshot.state);corrupt.cells[c.bounds.y*80+c.bounds.x+2].fg=12;
    assert.throws(()=>assertCaseState(sheet.state,corrupt,c,"normal"),assert.AssertionError,"labels and every other unlisted cell must remain exact");
});
test("all authored normal and bright acceptance outcomes match the unchanged Fill implementation",async t=>{
    const sheet=fixture(),{assertCaseState}=require("../support/assert-fill-acceptance");
    for(const c of sheet.cases)for(const mode of ["normal","bright"])await t.test(`${c.id} ${mode} ${c[mode].status}`,()=>{
        const expected=c[mode],before=createEditorSnapshot(sheet.state,{},p);
        const r=planFill(before,{type:"fillColor",...expected.seed,color:mode==="normal"?1:10,documentEpoch:0,profileHash:p.fingerprint},p);
        assertCaseState(sheet.state,r.snapshot.state,c,mode);
        assert.equal(!!r.transaction,expected.status==="changed");assert.equal(r.refused,expected.status==="barrier");
        if(expected.status==="skipped")assert.equal(r.diagnostics[0].code,"FILL_SKIPPED");
        if(expected.status==="noop")assert.deepEqual(r.diagnostics,[]);
        assert.deepEqual(before.state,sheet.state,"fixture is not mutated by a case");
    });
});
