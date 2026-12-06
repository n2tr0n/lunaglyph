const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const {hash} = require("../../app/big5/util");
const {loadLocalConfig,createPttDigitProfile} = require("../../app/big5/profile-config");

test("local config resolves the supplement as an all-or-nothing pinned resource", async t => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "mb5-supplement-"));
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const base = require("../../app/big5/data/default-config.json");
    const config = {...base, profilePath: path.resolve(__dirname, "../../app/big5/data/ruby-uao-v1.json"), fontPath: "base.ttf", fontHash: hash(Buffer.from("base"))};
    const file = path.join(dir,"config.json");
    await fs.writeFile(path.join(dir,"base.ttf"),"base");
    const load = async extra => {
        await fs.writeFile(file, JSON.stringify({...config, ...extra}));
        return loadLocalConfig(file);
    };
    assert.equal((await load({})).supplement, undefined);
    assert.deepEqual((await load({observedGlyphFonts:{serifPath:"serif.otf",deJavuPath:"dejavu.ttf"}})).observedGlyphFonts,
        {serifPath:path.join(dir,"serif.otf"),deJavuPath:path.join(dir,"dejavu.ttf")});
    const expanded={serifPath:"s.otf",deJavuPath:"d.ttf",deJavuMonoPath:"m.ttf",wenKaiPath:"w.ttf"};
    assert.deepEqual((await load({observedGlyphFonts:expanded})).observedGlyphFonts,
        Object.fromEntries(Object.entries(expanded).map(([k,v])=>[k,path.join(dir,v)])));
    await assert.rejects(load({observedGlyphFonts:{serifPath:"s.otf",deJavuPath:"d.ttf",wenKaiPath:"w.ttf"}}),{code:"INVALID_RESOURCE"});
    for (const observedGlyphFonts of [null,{}, {serifPath:"a"},{serifPath:"a",deJavuPath:""}, {serifPath:"a",deJavuPath:"b",extra:true}]) {
        await assert.rejects(load({observedGlyphFonts}),{code:"INVALID_RESOURCE"});
    }
    const fontHash = "76da3fd1f7bf0ab29fa36b8bb934a5e96c811f4370005e00a75630271287be58";
    await assert.rejects(load({supplementFontPath:"noto.otf",supplementFontHash:fontHash,
        observedGlyphFonts:{serifPath:"a",deJavuPath:"b"}}),{code:"INVALID_RESOURCE"});
    assert.deepEqual((await load({supplementFontPath:"noto.otf", supplementFontHash:fontHash})).supplement,
        {fontPath:path.join(dir,"noto.otf"), fontHash});
    for (const extra of [{supplementFontPath:"noto.otf"},{supplementFontHash:fontHash},
        {supplementFontPath:"noto.otf",supplementFontHash:"not-a-digest"}]) {
        await assert.rejects(load(extra), {code:"INVALID_RESOURCE"});
    }
});

test("PTT digit candidate changes only ten identities and requires its exact mapping and font roles", async t => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(),"mb5-ptt-digits-"));
    t.after(()=>fs.rm(dir,{recursive:true,force:true}));
    const base = require("../../app/big5/data/default-config.json");
    const source = require("../../app/big5/data/ruby-uao-v1.json");
    const configPath=path.join(dir,"config.json"), profilePath=path.join(dir,"map.json");
    await fs.writeFile(profilePath,JSON.stringify(source));
    await fs.writeFile(path.join(dir,"base.ttf"),"base");
    const fields={...base,profilePath:"map.json",fontPath:"base.ttf",fontHash:hash(Buffer.from("base"))};
    const read=async delta=>{
        await fs.writeFile(configPath,JSON.stringify({...fields,...delta}));
        return loadLocalConfig(configPath);
    };
    const original=(await read({})).profile;
    const variant={mappingVariant:"ptt-digits-v1",profileHash:"0ad4749b9b77e4ebd65ab3dc0ee32f31b51774890e591b15ea7f8516e8652df8",
        observedGlyphFonts:{serifPath:"s",deJavuPath:"d",deJavuMonoPath:"m",wenKaiPath:"w"}};
    const candidate=createPttDigitProfile(source);
    assert.equal(candidate.id,"converter-ruby-uao-ptt-digits-v1");
    assert.equal(original.fingerprint,base.profileHash);
    assert.equal(candidate.fingerprint,variant.profileHash);
    assert.equal(candidate.entries().length,19877);
    const changes=[];
    for(const [i,entry] of candidate.entries().entries()){
        const prior=original.entries()[i];
        assert.deepEqual(entry.bytes,prior.bytes);
        assert.equal(entry.width,prior.width);
        if(entry.unicode!==prior.unicode)changes.push(entry);
    }
    assert.deepEqual(changes.map(e=>e.unicode),Array.from("❶❷❸❹❺❻❼❽❾❿"));
    for(const [i,e] of changes.entries()){
        assert.deepEqual(e.bytes,[0x98,0x41+i]);
        assert.deepEqual(candidate.encodeExact(e.unicode),e.bytes);
        assert.equal(original.encodeExact(e.unicode),null);
    }
    await assert.rejects(read(variant),{code:"RESOURCE_MISMATCH",message:/pinned UMing/});
    await assert.rejects(read({...variant,fontHash:base.fontHash,faceIndex:1}),{code:"RESOURCE_MISMATCH",message:/pinned UMing/});
    await assert.rejects(read({...variant,fontHash:base.fontHash,profileHash:base.profileHash}),{code:"RESOURCE_MISMATCH"});
    const trialId="observed-ptt-digits-defined-trial-v1";
    await assert.rejects(read({...variant,observedGlyphPolicy:trialId}),{code:"RESOURCE_MISMATCH"});
    const hkId="observed-ptt-digits-defined-hk-trial-v1";
    await assert.rejects(read({...variant,observedGlyphPolicy:hkId}),{code:"INVALID_RESOURCE"});
    await assert.rejects(read({...variant,observedGlyphPolicy:"observed-ptt-digits-defined-hk-private-slots-v1"}),{code:"INVALID_RESOURCE"});
    await assert.rejects(read({...variant,observedGlyphPolicy:hkId,observedGlyphFonts:{...variant.observedGlyphFonts,umingHKPath:"h"}}),{code:"INVALID_RESOURCE"});
    await assert.rejects(read({...variant,observedGlyphPolicy:"unknown"}),{code:"INVALID_RESOURCE"});
    await assert.rejects(read({...variant,mappingVariant:undefined,observedGlyphPolicy:trialId}),{code:"INVALID_RESOURCE"});
    await assert.rejects(read({...variant,mappingVariant:"future"}),{code:"INVALID_RESOURCE"});
    await assert.rejects(read({...variant,observedGlyphFonts:undefined}),{code:"INVALID_RESOURCE"});
    await fs.writeFile(profilePath,JSON.stringify({...source,pairs:{...source.pairs,"9841":"❶"}}));
    await assert.rejects(read({...variant,fontHash:base.fontHash}),{code:"RESOURCE_MISMATCH",message:/pinned Ruby/});
});

test("verified configuration rejects a self-consistently hashed but unreviewed CFF face", async t => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(),"mb5-unreviewed-"));
    t.after(()=>fs.rm(dir,{recursive:true,force:true}));
    const base = require("../../app/big5/data/default-config.json");
    const bytes = fixture();
    await fs.writeFile(path.join(dir,"alternate.otf"),bytes);
    await fs.writeFile(path.join(dir,"base.ttf"),"base");
    const file = path.join(dir,"config.json");
    await fs.writeFile(file,JSON.stringify({...base,profilePath:path.resolve(__dirname,"../../app/big5/data/ruby-uao-v1.json"),
        fontPath:"base.ttf",fontHash:hash(Buffer.from("base")),supplementFontPath:"alternate.otf",supplementFontHash:hash(bytes)}));
    await assert.rejects(loadLocalConfig(file),{code:"RESOURCE_MISMATCH"});
});

function fixture({format = "OTTO", firstGlyph = 1} = {}) {
    const cmap = Buffer.alloc(52);
    cmap.writeUInt16BE(1,2); cmap.writeUInt16BE(3,4); cmap.writeUInt16BE(10,6); cmap.writeUInt32BE(12,8);
    cmap.writeUInt16BE(12,12); cmap.writeUInt32BE(40,16); cmap.writeUInt32BE(2,24);
    for (const [i, scalar] of [0x6226,0xff66].entries()) {
        const at = 28+i*12;
        cmap.writeUInt32BE(scalar,at); cmap.writeUInt32BE(scalar,at+4); cmap.writeUInt32BE(i ? 2 : firstGlyph,at+8);
    }
    const tables = [["CFF ",Buffer.from([1,0,4,1])],["cmap",cmap],["maxp",Buffer.from([0,0,0x50,0,0,3])]];
    const bytes = Buffer.alloc(60+tables.reduce((n,[,b])=>n+b.length,0));
    bytes.write(format,0); bytes.writeUInt16BE(3,4);
    let offset=60;
    tables.forEach(([tag,b],i)=>{
        const row=12+i*16;
        bytes.write(tag,row); bytes.writeUInt32BE(offset,row+8); bytes.writeUInt32BE(b.length,row+12);
        b.copy(bytes,offset); offset+=b.length;
    });
    return bytes;
}

test("supplement loads unchanged CFF bytes only after hash and both cmap entries are verified", async t => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(),"mb5-cff-"));
    t.after(()=>fs.rm(dir,{recursive:true,force:true}));
    const fontPath = path.join(dir,"font.otf");
    let sent, calls=0;
    const platform = {FontFace:class {
        constructor(_family,bytes) { sent=Buffer.from(bytes); calls++; }
        async load() {}
    }, fonts:{add(){},ready:Promise.resolve()}};
    const {loadSupplementFont} = require("../../app/big5/supplement-font");
    const good = fixture();
    for (const [bytes,fontHash,code] of [
        [good,"0".repeat(64),"RESOURCE_MISMATCH"],
        [fixture({format:"ttcf"}),null,"INVALID_FONT"],
        [fixture({firstGlyph:0}),null,"INVALID_FONT"]
    ]) {
        await fs.writeFile(fontPath,bytes);
        await assert.rejects(loadSupplementFont({fontPath,fontHash:fontHash||hash(bytes)},platform),{code});
        assert.equal(calls,0);
    }
    await fs.writeFile(fontPath,good);
    const f=await loadSupplementFont({fontPath,fontHash:hash(good)},platform);
    assert.deepEqual(sent,good);
    assert.equal(f.faceIndex,0);
    assert.equal(f.hasGlyph("戦"),true);
    assert.equal(f.hasGlyph("ｦ"),true);
    assert.equal(f.hasGlyph("中"),false);
});
