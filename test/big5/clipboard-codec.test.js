"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {encodeClipboard, decodeClipboard} = require("../../app/big5/clipboard-codec");
const {extractBlock} = require("../../app/big5/block-edit");
const {editingFixture} = require("./edit-helpers");
const {parseEnvelope, VERSION} = require("../../app/big5/clipboard-envelope");
const {shapedFixture, htmlFor, envelope, legacyBlock} = require("./clipboard-shape-helpers");

const rect = {x:1,y:0,columns:2,rows:1};
test("clipboard codec exposes the approved API and round trips detached exact block metadata", () => {
    const {state,profile} = editingFixture();
    const block = extractBlock(state,rect,profile);
    const representations = encodeClipboard(block,profile);
    assert.equal(typeof representations.text,"string");
    assert.match(representations.html,/data-moeb5-clipboard/);
    const decoded = decodeClipboard({text:representations.text,html:representations.html},profile,{fg:7,bg:0});
    assert.deepEqual(decoded.block,{...block,reference:{x:0,y:0}});
    assert.notStrictEqual(decoded.block,block);
});

test("only a whole character in a marked block can request direct cell paste", () => {
    const {state, profile} = editingFixture();
    const colors = {fg: 7, bg: 0};
    const pair = extractBlock(state, rect, profile);
    const copied = encodeClipboard(pair, profile, {cell: true});
    assert.equal(decodeClipboard(copied, profile, colors).cell, true);
    const block = {...copied, html: copied.html.replace(' data-moeb5-intent="cell"', "")};
    assert.equal(decodeClipboard(block, profile, colors).cell, undefined);
    assert.deepEqual(decodeClipboard(block, profile, colors).block, decodeClipboard(copied, profile, colors).block);
    const multi = encodeClipboard(extractBlock(state, {x: 0, y: 0, columns: 3, rows: 1}, profile), profile);
    multi.html = multi.html.replace("<div ", '<div data-moeb5-intent="cell" ');
    assert.throws(() => decodeClipboard(multi, profile, colors), {code: "INVALID_CLIPBOARD"});
});

test("recognized malformed envelopes fail closed", () => {
    const {state,profile} = editingFixture();
    const html = '<meta charset="utf-8"><div data-moeb5-clipboard="%%%">x</div>';
    assert.throws(() => decodeClipboard({text:"external",html},profile,{fg:7,bg:0}), {code:"INVALID_CLIPBOARD"});
});

test("external text uses fixed-cell rows and typing-colour padding", () => {
    const {profile} = editingFixture();
    const decoded = decodeClipboard({text:"A十\r\nB",html:"<p>B</p>"},profile,{fg:6,bg:2});
    assert.deepEqual([decoded.block.columns,decoded.block.rows],[3,2]);
    assert.deepEqual(decoded.block.reference,{x:0,y:0});
    assert.deepEqual(decoded.block.cells.map(c=>[c.owner,c.bytes,c.fg,c.bg]),[
        [0,[65],6,2],[1,[0xa2,0xcc],6,2],[1,null,6,2],
        [3,[66],6,2],[4,[32],6,2],[5,[32],6,2]
    ]);
});

test("tagged payload rejects version, field, ownership, mismatch, and base64 violations", () => {
    const {state,profile}=editingFixture();
    // Pin the original v1 transport regression independently of today's encoder.
    const canonical=extractBlock(state,rect,profile),legacy=legacyBlock(canonical);
    const encoded={text:encodeClipboard(canonical,profile).text,html:htmlFor(envelope(legacy,1))};
    assert.deepEqual(decodeClipboard(encoded,profile,{fg:7,bg:0}).block,{...canonical,reference:{x:0,y:0}});
    const getPayload=()=>envelope(structuredClone(legacy),1);
    const payload=getPayload(); payload.version=99;
    assert.throws(()=>decodeClipboard({text:encoded.text,html:htmlFor(payload)},profile,{fg:7,bg:0}),{code:"INCOMPATIBLE_CLIPBOARD"});
    const extra=getPayload(); extra.filePath="/secret";
    assert.throws(()=>decodeClipboard({text:encoded.text,html:htmlFor(extra)},profile,{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
    assert.throws(()=>decodeClipboard({text:"wrong",html:encoded.html},profile,{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
    assert.throws(()=>decodeClipboard({text:"",html:'<div data-moeb5-clipboard="%%%"></div>'},profile,{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
    const broken=getPayload(); broken.block.cells[1].owner=1;
    assert.throws(()=>decodeClipboard({text:encoded.text,html:htmlFor(broken)},profile,{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
});

test("external text preserves empty rows, substitutes unsupported scalars, and rejects controls and overflow", () => {
    const {profile}=editingFixture();
    const decoded=decodeClipboard({text:"\nA\n",html:"<p>untrusted</p>"},profile,{fg:2,bg:3});
    assert.deepEqual([decoded.block.columns,decoded.block.rows],[1,3]);
    assert.deepEqual(decoded.block.cells.map(c=>c.bytes),[[32],[65],[32]]);
    const substituted=decodeClipboard({text:"e\u0301\ud800",html:""},profile,{fg:2,bg:3});
    assert.equal(substituted.diagnostics.length,2);
    assert.deepEqual(substituted.block.cells.map(c=>c.bytes),[[0x65],[0x3f],[0x3f]]);
    assert.deepEqual(substituted.diagnostics,[{code:"UNSUPPORTED_TEXT_SCALAR",row:0,column:1,tokenIndex:1,original:"\u0301",substitute:"?"},{code:"UNSUPPORTED_TEXT_SCALAR",row:0,column:2,tokenIndex:2,original:"\ud800",substitute:"?"}]);
    for(const text of ["a\tb","a\rb","a\u0001b"])
        assert.throws(()=>decodeClipboard({text,html:""},profile,{fg:2,bg:3}),{code:"INVALID_TEXT_INPUT"});
    assert.throws(()=>decodeClipboard({text:"x".repeat(301),html:""},profile,{fg:2,bg:3}),{code:"CLIPBOARD_TOO_LARGE"});
    assert.equal(decodeClipboard({text:"",html:""},profile,{fg:2,bg:3}),null);
});

test("R1 external bounds and colours reject before unbounded conversion", async t => {
    const {profile}=editingFixture();let calls=0;
    const counted={...profile,encodeExact(s){calls++;return profile.encodeExact(s);}};
    const decode=(text,colors={fg:2,bg:3})=>decodeClipboard({text,html:""},counted,colors);
    await t.test("row count before conversion",()=>{assert.throws(()=>decode("\n".repeat(150000)),{code:"CLIPBOARD_TOO_LARGE"});assert.equal(calls,0);});calls=0;
    await t.test("scalar lower bound before conversion",()=>{assert.throws(()=>decode("A".repeat(301)),{code:"CLIPBOARD_TOO_LARGE"});assert.equal(calls,0);});calls=0;
    await t.test("cell overflow bounded conversion",()=>{assert.throws(()=>decode("十".repeat(300)+"\nB"),{code:"CLIPBOARD_TOO_LARGE"});assert.equal(calls,151);});
    calls=0;let reads=0;
    const colors={bg:0};Object.defineProperty(colors,"fg",{enumerable:true,get(){reads++;return 7;}});
    await t.test("colours before conversion",()=>{assert.throws(()=>decode("A".repeat(80),colors),{code:"INVALID_CLIPBOARD"});assert.equal(calls,0);assert.equal(reads,0);});calls=0;
    await t.test("controls before conversion",()=>{assert.throws(()=>decode("A\tB"),{code:"INVALID_TEXT_INPUT"});assert.equal(calls,0);});
});

test("R2 unchecked deep fields and oversize arrays fail before traversal or lookup", async t => {
    const {state,profile}=editingFixture();const block=structuredClone(extractBlock(state,rect,profile));
    let extra={};for(let i=0;i<15000;i++)extra={nested:extra};block.extra=extra;
    let lookups=0;const counted={...profile,lookup(b){lookups++;return profile.lookup(b);}};
    await t.test("deep caller extra",()=>{assert.throws(()=>encodeClipboard(block,counted),{code:"INVALID_CLIPBOARD"});assert.equal(lookups,0);});lookups=0;
    const deepJSON=`{"format":"moeb5ius-clipboard","version":1,"block":{"columns":2,"rows":1,"profileId":${JSON.stringify(profile.id)},"profileHash":${JSON.stringify(profile.fingerprint)},"cells":[],"extra":${"{\"nested\":".repeat(15000)}0${"}".repeat(15000)}}}`;
    await t.test("deep tagged extra",()=>{assert.throws(()=>decodeClipboard({text:"",html:`<div data-moeb5-clipboard="${Buffer.from(deepJSON).toString("base64")}"></div>`},counted,{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});assert.equal(lookups,0);});lookups=0;
    delete block.extra;block.cells.length=100000;
    Object.defineProperty(block.cells,"99999",{enumerable:true,get(){throw Error("must not visit");}});
    await t.test("array length before entries",()=>{assert.throws(()=>encodeClipboard(block,counted),{code:"INVALID_CLIPBOARD"});assert.equal(lookups,0);});
    let visits=0;
    block.columns=200; block.rows=121;
    block.cells=Array(24001).fill(new Proxy({}, {getPrototypeOf(target){visits++;return Reflect.getPrototypeOf(target);}}));
    assert.throws(()=>encodeClipboard(block,counted),{code:"CLIPBOARD_TOO_LARGE"});assert.equal(visits,0);
});

test("R3 only exact HTML attributes recognize internal metadata", () => {
    const {state,profile}=editingFixture();const reps=encodeClipboard(extractBlock(state,rect,profile),profile);
    const ordinary=["<p>Documentation: data-moeb5-clipboard</p>","<!-- <div data-moeb5-clipboard='bad'> -->",'<p title="data-moeb5-clipboard=bad">A</p>','<p title="<div data-moeb5-clipboard=bad>">A</p>',"<script><div data-moeb5-clipboard='bad'></script>","<textarea><div data-moeb5-clipboard='bad'></textarea>",reps.html.replace("data-moeb5-clipboard","xdata-moeb5-clipboard"),reps.html.replace("data-moeb5-clipboard","data-moeb5-clipboard-x")];
    for(const html of ordinary) assert.deepEqual(decodeClipboard({text:"A",html},profile,{fg:7,bg:0}).block.cells,[{owner:0,bytes:[65],fg:7,bg:0, blink: false}]);
    for(const html of ['<div data-moeb5-clipboard>','<div data-moeb5-clipboard="unterminated','<div data-moeb5-clipboard="bad">','<div data-moeb5-clipboard="" data-moeb5-clipboard="">',reps.html+reps.html,reps.html.replace("div","span")])
        assert.throws(()=>decodeClipboard({text:"A",html},profile,{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
    assert.deepEqual(decodeClipboard({text:reps.text,html:'<meta charset="utf-8"><!--StartFragment-->'+reps.html+'<!--EndFragment-->'},profile,{fg:7,bg:0}).block.cells,[{owner:0,bytes:[0xa2,0x69],fg:3,bg:0, blink: false},{owner:0,bytes:null,fg:4,bg:1, blink: false}]);
});

for (const name of ["xmp", "iframe", "noembed", "noframes", "plaintext"]) {
    test(`R3 text-only ${name} content is external, actual attributes fail closed`, () => {
        const {profile} = editingFixture();
        const apparent = '<div data-moeb5-clipboard="bad"></div>';
        const html = `<${name}>${apparent}</${name}>` + (name === "plaintext" ? apparent : "");
        const decoded = decodeClipboard({text: "A", html}, profile, {fg: 7, bg: 0});
        assert.deepEqual(decoded.block.cells, [{owner: 0, bytes: [65], fg: 7, bg: 0, blink: false}]);
        assert.deepEqual(decoded.diagnostics, []);
        assert.equal(decoded.originalText, "A");
        assert.throws(() => decodeClipboard({text: "A", html: `<${name} data-moeb5-clipboard="bad">`}, profile, {fg: 7, bg: 0}), {code: "INVALID_CLIPBOARD"});
        if (name !== "plaintext") {
            assert.throws(() => decodeClipboard({text: "A", html: html + apparent}, profile, {fg: 7, bg: 0}), {code: "INVALID_CLIPBOARD"});
            assert.deepEqual(decodeClipboard({text: "A", html: `<${name.toUpperCase()}>${apparent}</${name.toUpperCase()}>`}, profile, {fg: 7, bg: 0}).block.cells, [{owner: 0, bytes: [65], fg: 7, bg: 0, blink: false}]);
        }
    });
}

test("wide and tall clipboard blocks round-trip within a 24,000-cell budget", () => {
    const {profile} = editingFixture();
    const colors = {fg: 7, bg: 0};
    for (const [columns, rows] of [[200, 120], [30, 800]]) {
        const text = Array(rows).fill("A".repeat(columns)).join("\n");
        const {block} = decodeClipboard({text, html: ""}, profile, colors);
        assert.deepEqual([block.columns, block.rows, block.cells.length], [columns, rows, 24_000]);
        assert.deepEqual(decodeClipboard(encodeClipboard(block, profile), profile, colors).block, block);
    }
    const text = ["A".repeat(200), ...Array(120).fill("")].join("\n");
    assert.throws(() => decodeClipboard({text, html: ""}, profile, colors), {code: "CLIPBOARD_TOO_LARGE"});
});

test("strict tagged bounds, aliases, profile and malformed JSON use precise codes",()=>{
    const {profile}=editingFixture();
    const block={columns:4,rows:1,profileId:profile.id,profileHash:profile.fingerprint,cells:[{owner:0,bytes:[0xa4,0x51],fg:2,bg:1, blink: false},{owner:0,bytes:null,fg:4,bg:3, blink: false},{owner:2,bytes:[0xa2,0xcc],fg:6,bg:5, blink: false},{owner:2,bytes:null,fg:8,bg:7, blink: false}]};
    const reps=encodeClipboard(block,profile);
    assert.equal(reps.text,"十十");
    assert.deepEqual(decodeClipboard(reps,profile,{fg:7,bg:0}).block.cells,[{owner:0,bytes:[0xa4,0x51],fg:2,bg:1, blink: false},{owner:0,bytes:null,fg:4,bg:3, blink: false},{owner:2,bytes:[0xa2,0xcc],fg:6,bg:5, blink: false},{owner:2,bytes:null,fg:8,bg:7, blink: false}]);
    const legacyReps={text:"十十",html:htmlFor(envelope(legacyBlock(block),1))};
    assert.deepEqual(decodeClipboard(legacyReps,profile,{fg:7,bg:0}).block,{...block,reference:{x:0,y:0}});
    assert.throws(()=>decodeClipboard(reps,{...profile,id:"other"},{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
    assert.throws(()=>decodeClipboard(legacyReps,{...profile,id:"other"},{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
    const htmlForBytes=bytes=>`<div data-moeb5-clipboard="${Buffer.from(bytes).toString("base64")}"></div>`;
    for(const bytes of ["{",'{"format":"moeb5ius-clipboard","version":1,"version":1,"block":{}}','{"format":"moeb5ius-clipboard","version":1,"__proto__":{},"block":{}}',Buffer.from([0xff])])
        assert.throws(()=>decodeClipboard({text:"A",html:htmlForBytes(bytes)},profile,{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
    assert.throws(()=>decodeClipboard({text:"A",html:htmlForBytes(" ".repeat(2*1024*1024+1))},profile,{fg:7,bg:0}),{code:"CLIPBOARD_TOO_LARGE"});
    assert.throws(()=>decodeClipboard({text:"A",html:" ".repeat(4*1024*1024+1)},profile,{fg:7,bg:0}),{code:"CLIPBOARD_TOO_LARGE"});
    const max=decodeClipboard({text:Array(300).fill("A".repeat(80)).join("\n"),html:""},profile,{fg:15,bg:7});
    assert.deepEqual([max.block.columns,max.block.rows,max.block.cells.length],[80,300,24000]);
    assert.deepEqual(max.block.cells[23999],{owner:23999,bytes:[65],fg:15,bg:7, blink: false});
});

test("R5 codec and planner reject array decorations and shared mutable byte records", async t => {
    const {planBlockEdit}=require("../../app/big5/block-edit");const {state,profile}=editingFixture();
    const snapshot={state,cursor:{x:0,y:0,preferredX:0},selection:{x:0,y:0,half:0},rectangle:null};
    for(const decorate of [b=>{b.cells["4294967295"]=0;},b=>{b.cells[1].bytes=b.cells[0].bytes;},b=>{b.cells[0].bytes["4294967295"]=0;},b=>{b.cells[0].extra={};},b=>{b.cells[0].bytes[0]=256;},b=>{delete b.cells[0];}]){
        const block={columns:2,rows:1,profileId:profile.id,profileHash:profile.fingerprint,cells:[{owner:0,bytes:[65],fg:7,bg:0, blink: false},{owner:1,bytes:[66],fg:7,bg:0, blink: false}]};decorate(block);
        await t.test(decorate.toString(),()=>{
            assert.throws(()=>encodeClipboard(block,profile),{code:"INVALID_CLIPBOARD"});
            assert.throws(()=>planBlockEdit(snapshot,{type:"placeBlock",block,x:0,y:0},profile),{code:"INVALID_BLOCK"});
        });
    }
});

test("mutable hostile caller values are rejected without invoking getters or freezing input", () => {
    const {state,profile}=editingFixture();
    const block=structuredClone(extractBlock(state,rect,profile));
    let reads=0;
    Object.defineProperty(block.cells[0],"fg",{enumerable:true,get(){reads++;return 3;}});
    assert.throws(()=>encodeClipboard(block,profile),{code:"INVALID_CLIPBOARD"});
    assert.equal(reads,0);
    const ordinary=structuredClone(extractBlock(state,rect,profile)); encodeClipboard(ordinary,profile);
    assert.equal(Object.isFrozen(ordinary),false);
    let representationReads=0;
    const hostile={};Object.defineProperty(hostile,"text",{enumerable:true,get(){representationReads++;return "A";}});
    Object.defineProperty(hostile,"html",{enumerable:true,value:""});
    assert.throws(()=>decodeClipboard(hostile,profile,{fg:2,bg:3}),{code:"INVALID_CLIPBOARD"});
    assert.equal(representationReads,0);
});

test("v3 emits literal shape, alignment text, exact aliases/half attributes and detached reference", () => {
    const {block,profile,text}=shapedFixture(),expected=structuredClone(block);
    const reps=encodeClipboard(block,profile);
    assert.equal(VERSION,3);
    assert.equal(reps.text,text);
    assert.deepEqual(parseEnvelope(reps.html),envelope(expected));
    const result=decodeClipboard(reps,profile,{fg:0,bg:0});
    assert.deepEqual(result,{block:expected,diagnostics:[]});
    assert.notStrictEqual(result.block.reference,block.reference);
    assert.notStrictEqual(result.block.cells,block.cells);
    assert.notStrictEqual(result.block.cells[1].bytes,block.cells[1].bytes);
    block.reference.x=0;block.cells[1].bytes[0]=0;block.cells[3].bg=0;
    assert.deepEqual(result.block,expected);
    assert.equal(Object.isFrozen(block),false);
    const external=decodeClipboard({text,html:""},profile,{fg:9,bg:4});
    assert.deepEqual(external.block.reference,{x:0,y:0});
    assert.equal(external.block.cells.every(c=>c!==null),true);
    assert.deepEqual(external.block.cells[0],{owner:0,bytes:[32],fg:9,bg:4, blink: false, explicitSpace: true});
});

test("encoder canonicalizes dense blocks to explicit v3 zero reference", () => {
    const {state,profile}=editingFixture(),block=extractBlock(state,rect,profile);
    assert.equal(Object.hasOwn(block,"reference"),false);
    const payload=parseEnvelope(encodeClipboard(block,profile).html,profile);
    assert.equal(payload.version,3);
    assert.deepEqual(payload.block,{...block,reference:{x:0,y:0}});
    assert.equal(Object.hasOwn(block,"reference"),false);
});

test("v1 genuine dense legacy payload normalizes reference while preserving semantic version", () => {
    const {state,profile}=editingFixture(),block=extractBlock(state,rect,profile);
    assert.deepEqual(Reflect.ownKeys(block).sort(),["cells","columns","profileHash","profileId","rows"]);
    const html=htmlFor(envelope(legacyBlock(block),1)),text=encodeClipboard(block,profile).text;
    const expected={...block,reference:{x:0,y:0}};
    assert.deepEqual(parseEnvelope(html),envelope(expected,1));
    assert.deepEqual(decodeClipboard({text,html},profile,{fg:0,bg:0}),{block:expected,diagnostics:[]});
    assert.equal(Object.hasOwn(block,"reference"),false);
});

test("v1 never infers shape and v2 never infers a missing reference", async t => {
    const {state,profile}=editingFixture(),dense=legacyBlock(extractBlock(state,rect,profile));
    const cases=[
        ["v1 explicit zero",{...dense,reference:{x:0,y:0}},1],
        ["v1 offset",{...dense,reference:{x:1,y:0}},1],
        ["v1 null hole",{...dense,cells:[null,null]},1],
        ["v1 extra shape",{...dense,mask:[true,true]},1],
        ["v1 orphan",{...dense,cells:[{owner:0,bytes:null,fg:7,bg:0},{owner:1,bytes:[65],fg:7,bg:0}]},1],
        ["v2 no reference",dense,2]
    ];
    for(const [name,block,version] of cases) await t.test(name,()=>{
        const html=htmlFor(envelope(block,version));
        assert.throws(()=>parseEnvelope(html),{code:"INVALID_CLIPBOARD"});
        assert.throws(()=>decodeClipboard({text:"fallback",html},profile,{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
    });
});

test("v2 parser malformed shape/reference matrix fails structurally without profile lookups", async t => {
    const {block,profile}=shapedFixture();let lookups=0;
    const counted={...profile,lookup(bytes){lookups++;return profile.lookup(bytes);}};
    const cases=[
        ["negative x",b=>b.reference.x=-1],["x at width",b=>b.reference.x=5],
        ["negative y",b=>b.reference.y=-1],["y at height",b=>b.reference.y=2],
        ["fraction",b=>b.reference.x=0.5],["null reference",b=>b.reference=null],
        ["extra reference",b=>b.reference.extra=0],["missing y",b=>delete b.reference.y],
        ["null owner half",b=>b.cells[1]=null],["null continuation half",b=>b.cells[2]=null],
        ["orphan owner",b=>b.cells[2].owner=2],["short cells",b=>b.cells.pop()],
        ["long cells",b=>b.cells.push(null)],["row crossing",b=>{b.cells[4]={owner:4,bytes:[0xa4,0x51],fg:7,bg:0};b.cells[5]={owner:4,bytes:null,fg:7,bg:0};}],
        ["extra block",b=>b.mask=[]],["oversize dimensions",b=>b.rows=1001]
    ];
    for(const [name,mutate] of cases) await t.test(name,()=>{
        const changed=legacyBlock(block);mutate(changed);lookups=0;
        const html=htmlFor(envelope(changed,2));
        assert.throws(()=>parseEnvelope(html,counted),{code:"INVALID_CLIPBOARD"});
        assert.equal(lookups,0);
        assert.throws(()=>parseEnvelope(html),{code:"INVALID_CLIPBOARD"});
    });
});

test("v2 unsupported versions/profiles and text mismatch fail without fallback", () => {
    const {block,profile,text}=shapedFixture();
    for(const version of [0,4,99,"3",null]) assert.throws(()=>decodeClipboard({text:"A",html:htmlFor(envelope(block,version))},profile,{fg:7,bg:0}),{code:"INCOMPATIBLE_CLIPBOARD"});
    for(const changed of [{...profile,id:"other"},{...profile,fingerprint:"0".repeat(64)}])
        assert.throws(()=>decodeClipboard({text,html:htmlFor(envelope(block))},changed,{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
    assert.throws(()=>decodeClipboard({text:text.trim(),html:htmlFor(envelope(block))},profile,{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
    const unsupported=structuredClone(block);unsupported.cells[1].bytes=[0xff,0xff];
    assert.throws(()=>decodeClipboard({text,html:htmlFor(envelope(unsupported))},profile,{fg:7,bg:0}),{code:"INVALID_CLIPBOARD"});
    assert.deepEqual(parseEnvelope(htmlFor(envelope(unsupported))).block,unsupported);
});

test("v2 encoder reference/cells/bytes descriptor denial precedes reads and lookups", async t => {
    const {block,profile}=shapedFixture();let reads=0,lookups=0;
    const counted={...profile,lookup(bytes){lookups++;return profile.lookup(bytes);}};
    const getter=(obj,key)=>Object.defineProperty(obj,key,{enumerable:true,get(){reads++;return 0;}});
    const cases=[
        ["top reference",b=>getter(b,"reference")],["reference x",b=>getter(b.reference,"x")],
        ["reference y",b=>getter(b.reference,"y")],["cell",b=>getter(b.cells,"1")],
        ["byte",b=>getter(b.cells[1].bytes,"0")],["hidden x",b=>Object.defineProperty(b.reference,"x",{enumerable:false})],
        ["reference prototype",b=>Object.setPrototypeOf(b.reference,{})],
        ["cells prototype",b=>Object.setPrototypeOf(b.cells,{})],["sparse hole",b=>delete b.cells[0]],
        ["symbol",b=>b.reference[Symbol("extra")]=0]
    ];
    for(const [name,mutate] of cases) await t.test(name,()=>{
        const changed=structuredClone(block);mutate(changed);reads=0;lookups=0;
        assert.throws(()=>encodeClipboard(changed,counted),{code:"INVALID_CLIPBOARD"});
        assert.equal(reads,0);assert.equal(lookups,0);
    });
});

test("external emoji warning and trailing empty rows retain dense canonical padding", () => {
    const {profile}=editingFixture();
    const result=decodeClipboard({text:"A十\r\nB😀\r\n",html:""},profile,{fg:6,bg:2});
    assert.deepEqual(result.block.reference,{x:0,y:0});
    assert.deepEqual([result.block.columns,result.block.rows],[3,3]);
    assert.deepEqual(result.block.cells.slice(3),[
        {owner:3,bytes:[66],fg:6,bg:2, blink: false},{owner:4,bytes:[63],fg:6,bg:2, blink: false},{owner:5,bytes:[32],fg:6,bg:2, blink: false},
        {owner:6,bytes:[32],fg:6,bg:2, blink: false},{owner:7,bytes:[32],fg:6,bg:2, blink: false},{owner:8,bytes:[32],fg:6,bg:2, blink: false}
    ]);
    assert.deepEqual(result.diagnostics,[{code:"UNSUPPORTED_TEXT_SCALAR",row:1,column:1,tokenIndex:1,original:"😀",substitute:"?"}]);
    assert.equal(result.originalText,"A十\r\nB😀\r\n");
});
