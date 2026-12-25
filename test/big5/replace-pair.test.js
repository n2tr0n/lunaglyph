const test=require('node:test'),assert=require('node:assert/strict');
const {profile}=require('./helpers');
const p=profile(),cell=(owner,bytes,fg,bg,blink=false)=>({owner,bytes,fg,bg,blink});
const spaces=(a=4,b=2,blink=[false,false])=>[cell(0,[32],7,a,blink[0]),cell(1,[32],6,b,blink[1])];
const pair=(bytes,a,b,blink=[false,false],owner=0)=>[cell(owner,bytes,a.fg,a.bg,blink[0]),cell(owner,null,b.fg,b.bg,blink[1])];
function solve(sourceCells,targets=[0],from=4,to=12,owner=0,profile=p){return require('../../app/big5/replace-pair').solveReplacePair({sourceCells,targets,from,to,owner,profile});}

test('Replace converts a blue space to bright foreground block while its helper remains green',()=>{
    const source=spaces(),copy=structuredClone(source),r=solve(source);
    assert.deepEqual(r.cells,[cell(0,[0xa2,0x69],12,4),cell(0,null,2,2)]);
    assert.deepEqual(r.darkenedOffsets,[]);assert.equal(r.converted,true);assert.deepEqual(source,copy);
});
test('Replace can change a two-colour block representation, preserving both physical colours',()=>{
    const source=pair([0xa2,0x65],{fg:2,bg:2},{fg:4,bg:4});
    const r=solve(source,[1]);
    assert.deepEqual(r.cells,[cell(0,[0xa2,0x69],2,2),cell(0,null,12,4)]);
    assert.equal(r.converted,true);assert.deepEqual(r.darkenedOffsets,[]);
});
test('Replace darkens only necessary fragments, never the already representable foreground',()=>{
    // Lower-half ink becomes12; upper-half background needs4. Other physical half stays untouched.
    const source=pair([0xa2,0x65],{fg:4,bg:4},{fg:2,bg:1});
    const r=solve(source);
    assert.deepEqual(r.cells,[cell(0,[0xa2,0x65],12,4),source[1]]);
    assert.deepEqual(r.darkenedOffsets,[0]);assert.equal(r.converted,false);
});
test('Replace preserves original flags and independently constrains visible and hidden phases',()=>{
    for(const flags of [[false,false],[true,false],[false,true],[true,true]]){
        const source=spaces(4,2,flags),r=solve(source);
        assert.deepEqual(r.cells,[cell(0,[0xa2,0x69],12,4,flags[0]),cell(0,null,2,2,flags[1])]);
        assert.deepEqual(r.darkenedOffsets,flags[0]?[0]:[],'a blinking selected hidden BG needs the dark counterpart');
    }
    const source=pair([0xa2,0x65],{fg:2,bg:4},{fg:3,bg:1},[true,false]);
    const r=solve(source);
    assert.deepEqual(r.cells,source,'unmatched visible ink prevents an inverse/full-block shortcut');
    assert.deepEqual(r.darkenedOffsets,[0]);
});
test('Replace never matches a bright colour to a dark colour plus Blink',()=>{
    const source=pair([0xa2,0x69],{fg:12,bg:4},{fg:4,bg:4},[false,true]);
    const r=solve(source,[0,1],12,2);
    assert.deepEqual(r.cells,[{...source[0],fg:2},source[1]]);assert.deepEqual(r.darkenedOffsets,[]);
});
test('Replace keeps original alias and latent exact edits when conversion offers no visible gain',()=>{
    const source=spaces(),latent=solve(source,[0],7,12);
    assert.deepEqual(latent.cells,[{...source[0],fg:12},source[1]]);assert.equal(latent.converted,false);
    const blocks=pair([0xa2,0x69],{fg:4,bg:1},{fg:2,bg:1});
    const unchanged=solve(blocks,[0],4,4);assert.deepEqual(unchanged.cells,blocks);assert.equal(unchanged.converted,false);
    const {createProfile}=require('../../app/big5/profile'),data=require('./helpers').profileData();data.pairs.a2cc='█';const alias=createProfile(data);
    const original=pair([0xa2,0xcc],{fg:4,bg:1},{fg:2,bg:1});
    assert.deepEqual(solve(original,[0],4,12,0,alias).cells,[{...original[0],fg:12},original[1]]);
});
test('Replace handles odd owners and profile without convertible block repertoire',()=>{
    const source=spaces();source[0].owner=3;source[1].owner=4;
    assert.deepEqual(solve(source,[0],4,12,3).cells,[cell(3,[0xa2,0x69],12,4),cell(3,null,2,2)]);
    const {createProfile}=require('../../app/big5/profile'),data=require('./helpers').profileData();for(const key of Object.keys(data.pairs))data.pairs[key]='一';const empty=createProfile(data);
    assert.deepEqual(solve(spaces(),[0],4,12,0,empty).cells,[{...spaces()[0],bg:4},spaces()[1]]);
});
test('Replace cross-hue changes constrain hidden BG separately and preserve a blinking helper',()=>{
    const source=spaces(4,1,[true,true]),r=solve(source,[0],4,10);
    assert.deepEqual(r.cells,[cell(0,[0xa2,0x69],10,2,true),cell(0,null,1,1,true)]);
    assert.deepEqual(r.darkenedOffsets,[0]);
    const mixed=pair([0xa2,0x65],{fg:1,bg:4},{fg:3,bg:1},[true,false]);
    assert.deepEqual(solve(mixed,[0],4,10).cells,[{...mixed[0],bg:2},mixed[1]],'unmatched red visible ink remains1; hidden blue BG becomes green2');
});
