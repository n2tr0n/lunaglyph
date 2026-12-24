"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createClipboardAdapter: createAdapter} = require("../../app/big5/clipboard");
const {encodeClipboard}=require("../../app/big5/clipboard-codec");
const {extractBlock}=require("../../app/big5/block-edit");
const {editingFixture}=require("./edit-helpers");
const {shapedFixture,htmlFor,envelope,legacyBlock}=require("./clipboard-shape-helpers");
function representations(){const {state,profile}=editingFixture();return encodeClipboard(extractBlock(state,{x:1,y:0,columns:2,rows:1},profile),profile);}
function createClipboardAdapter(clipboard) {
    return createAdapter({
        write: value => clipboard.write(value),
        read: () => ({text: clipboard.readText(), html: clipboard.readHTML()})
    });
}

test("clipboard verification waits for the asynchronous write before reading", async () => {
    let stored;
    const expected = representations();
    const adapter = createAdapter({
        async write(value) {
            await new Promise(resolve => setImmediate(resolve));
            stored = value;
        },
        async read() { return stored; }
    });
    assert.equal(await adapter.write(expected), true);
    assert.deepEqual(await adapter.read(), expected);
});

test("clipboard adapter writes text and HTML once and verifies semantic readback", async () => {
    let writes=0, stored;
    const electron = {readText:()=>stored.text,readHTML:()=>'<meta charset="utf-8">'+stored.html,
        write:value=>{writes++;stored=value;}};
    const adapter=createClipboardAdapter(electron);
    const reps=representations();
    await adapter.write(reps);
    assert.equal(writes,1);
    assert.equal((await adapter.read()).text,reps.text);
});

test("clipboard adapter propagates failed write/readback", async () => {
    const adapter=createClipboardAdapter({readText:()=>"changed",readHTML:()=>"",write:()=>{}});
    await assert.rejects(adapter.write(representations()),{code:"CLIPBOARD_VERIFY_FAILED"});
});

test("R4 malformed strict readback cannot certify a clipboard write",async()=>{
    // Keep this original regression pinned to genuine v1 legacy fields.
    const {state,profile}=editingFixture();
    const source=extractBlock(state,{x:1,y:0,columns:2,rows:1},profile);
    const payload={format:"moeb5ius-clipboard",version:1,block:{...source,cells:source.cells.map(({blink,...cell})=>cell)}};
    const json=JSON.stringify(payload),reps={text:representations().text,html:`<div data-moeb5-clipboard="${Buffer.from(json).toString("base64")}"></div>`};
    const malformed=[json.replace('"version":1','"version":99,"version":1'),json.replace('"version":1','"version":1,"__proto__":{}'),json.replace('"version":1','"version":99'),json.replace('"version":1','"version":1,"extra":0'),Buffer.from([0xff])];
    for(const value of malformed){let writes=0;
        const adapter=createClipboardAdapter({write(){writes++;},readText:()=>reps.text,readHTML:()=>`<div data-moeb5-clipboard="${Buffer.from(value).toString("base64")}"></div>`});
        await assert.rejects(adapter.write(reps),{code:"CLIPBOARD_VERIFY_FAILED"});assert.equal(writes,1);
    }
});

test("adapter and codec share marker recognition and reject oversized or malformed readback",async()=>{
    const reps=representations();
    const malformed=[reps.html.replace("data-moeb5-clipboard","xdata-moeb5-clipboard"),"<!--"+reps.html+"-->",'<p title="data-moeb5-clipboard">text</p>',"<div data-moeb5-clipboard>",reps.html+reps.html," ".repeat(4*1024*1024+1)];
    for(const html of malformed){let writes=0;const adapter=createClipboardAdapter({write(){writes++;},readText:()=>reps.text,readHTML:()=>html});
        await assert.rejects(adapter.write(reps),{code:"CLIPBOARD_VERIFY_FAILED"});assert.equal(writes,1);
    }
});

for (const name of ["xmp", "iframe", "noembed", "noframes", "plaintext"]) {
    test(`shared recognizer does not certify apparent metadata inside ${name}`, async () => {
        const reps = representations();
        const html = `<${name}>${reps.html}</${name}>`;
        let writes = 0;
        const adapter = createClipboardAdapter({write(){writes++;}, readText:()=>reps.text, readHTML:()=>html});
        await assert.rejects(adapter.write({text: reps.text, html}), {code: "INVALID_CLIPBOARD"});
        assert.equal(writes, 0);
        await assert.rejects(adapter.write(reps), {code: "CLIPBOARD_VERIFY_FAILED"});
        assert.equal(writes, 1);
        if (name !== "plaintext") {
            const prefixed = createClipboardAdapter({write(){}, readText:()=>reps.text,
                readHTML:()=>`<${name}><div data-moeb5-clipboard="bad"></div></${name}>` + reps.html});
            assert.equal(await prefixed.write(reps), true);
        }
    });
}

test("R4 expected representations are descriptor-safe bounded and valid before write",async()=>{
    let writes=0,reads=0;const adapter=createClipboardAdapter({write(){writes++;},readText(){reads++;return "";},readHTML(){reads++;return "";}});
    let getters=0;const hostile={html:representations().html};Object.defineProperty(hostile,"text",{enumerable:true,get(){getters++;return "A";}});
    for(const reps of [hostile,{text:"A",html:""},{text:"A",html:'<div data-moeb5-clipboard="e30="></div>'}])await assert.rejects(adapter.write(reps),{code:"INVALID_CLIPBOARD"});
    await assert.rejects(adapter.write({text:"x".repeat(2*1024*1024+1),html:representations().html}),{code:"CLIPBOARD_TOO_LARGE"});
    await assert.rejects(adapter.write({text:"A",html:" ".repeat(4*1024*1024+1)}),{code:"CLIPBOARD_TOO_LARGE"});
    assert.equal(writes,0);assert.equal(reads,0);assert.equal(getters,0);
});

test("native write errors propagate, read errors fail verification, expected values are captured",async()=>{
    const reps=representations(),native=Object.assign(Error("native write"),{code:"NATIVE_WRITE"});
    await assert.rejects(createClipboardAdapter({write(){throw native;},readText(){throw Error("must not read");},readHTML(){throw Error("must not read");}}).write(reps),e=>e===native);
    await assert.rejects(createClipboardAdapter({write(){},readText(){throw Error("native read");},readHTML(){return "";}}).write(reps),{code:"CLIPBOARD_VERIFY_FAILED"});
    let stored;const adapter=createClipboardAdapter({write(value){stored=value;reps.text="changed";reps.html="";},readText:()=>stored.text,readHTML:()=>stored.html});
    assert.equal(await adapter.write(reps),true);assert.notEqual(stored.text,reps.text);
});

test("adapter independently certifies v1/v2 legacy and v3 shaped semantics under Chromium wrappers", async t => {
    const {block,text}=shapedFixture();
    const {state,profile}=editingFixture(),dense=extractBlock(state,{x:1,y:0,columns:2,rows:1},profile);
    for(const [version,value,plain] of [[1,legacyBlock(dense),representations().text],[2,legacyBlock(block),text],[3,block,text]]) await t.test(`version ${version}`,async()=>{
        let writes=0,stored;
        const reps={text:plain,html:htmlFor(envelope(value,version))};
        const adapter=createClipboardAdapter({write(v){writes++;stored=v;},readText:()=>stored.text,
            readHTML:()=>'<html><head><meta charset="utf-8"></head><body><!--StartFragment-->'+stored.html+'<!--EndFragment--></body></html>'});
        assert.equal(await adapter.write(reps),true);assert.equal(writes,1);
        assert.deepEqual(stored,reps);
    });
    // Native transport is intentionally mapping/profile agnostic.
    const unknown=structuredClone(block);unknown.profileId="unknown";unknown.cells[1].bytes=[0xff,0xff];
    let stored;const adapter=createClipboardAdapter({write(v){stored=v;},readText:()=>stored.text,readHTML:()=>stored.html});
    assert.equal(await adapter.write({text,html:htmlFor(envelope(unknown))}),true);
});

test("adapter v1/v2 strict invalid expected metadata fails before every native side effect", async t => {
    const {block,text}=shapedFixture();
    const dense={...structuredClone(block)};delete dense.reference;
    dense.columns=1;dense.rows=1;dense.cells=[{owner:0,bytes:[65],fg:7,bg:0}];
    const cases=[
        ["v1 reference",envelope({...dense,reference:{x:0,y:0}},1)],
        ["v1 holes",envelope({...dense,cells:[null]},1)],
        ["v2 absent reference",envelope(dense,2)],
        ["v2 null reference",envelope({...legacyBlock(block),reference:null},2)],
        ["v2 out of bounds",envelope({...legacyBlock(block),reference:{x:5,y:0}},2)],
        ["v2 half unit",envelope({...legacyBlock(block),cells:legacyBlock(block).cells.map((c,i)=>i===2?null:c)},2)],
        ["unsupported version",envelope(block,4)]
    ];
    for(const [name,payload] of cases) await t.test(name,async()=>{
        let writes=0,reads=0;
        const adapter=createClipboardAdapter({write(){writes++;},readText(){reads++;return text;},readHTML(){reads++;return "";}});
        await assert.rejects(adapter.write({text,html:htmlFor(payload)}),{code:name==="unsupported version"?"INCOMPATIBLE_CLIPBOARD":"INVALID_CLIPBOARD"});
        assert.equal(writes,0);assert.equal(reads,0);
    });
});

test("v2 adapter rejects malformed and semantically changed readback after exactly one write", async t => {
    const {block,text}=shapedFixture(),reps={text,html:htmlFor(envelope(block))};
    const cases=[
        ["missing reference",p=>delete p.block.reference],
        ["out of bounds reference",p=>p.block.reference.y=2],
        ["half hole",p=>p.block.cells[1]=null],
        ["extra shape field",p=>p.block.mask=[]],
        ["valid changed reference",p=>p.block.reference.x=0],
        ["valid changed hole/space",p=>p.block.cells[0]={owner:0,bytes:[32],fg:7,bg:0, blink: false}],
        ["same Unicode different bytes",p=>p.block.cells[1].bytes=[0xa2,0xcc]],
        ["independent continuation attrs",p=>p.block.cells[2].fg=5],
        ["profile hash",p=>p.block.profileHash="0".repeat(64)],
        ["unknown version",p=>p.version=4]
    ];
    for(const [name,mutate] of cases) await t.test(name,async()=>{
        const payload=envelope(structuredClone(block));mutate(payload);let writes=0;
        const adapter=createClipboardAdapter({write(){writes++;},readText:()=>text,readHTML:()=>htmlFor(payload)});
        await assert.rejects(adapter.write(reps),{code:"CLIPBOARD_VERIFY_FAILED"});assert.equal(writes,1);
    });
    for(const [name,html,plain] of [["duplicate marker",reps.html+reps.html,text],["mismatch text",reps.html,"changed"],
        ["duplicate version",reps.html.replace(/data-moeb5-clipboard="[^"]+"/,`data-moeb5-clipboard="${Buffer.from(JSON.stringify(envelope(block)).replace('"version":3','"version":3,"version":3')).toString("base64")}"`),text]])
        await t.test(name,async()=>{
            let writes=0;const adapter=createClipboardAdapter({write(){writes++;},readText:()=>plain,readHTML:()=>html});
            await assert.rejects(adapter.write(reps),{code:"CLIPBOARD_VERIFY_FAILED"});assert.equal(writes,1);
        });
});

test("adapter keeps versions distinct even for identical canonical dense semantics", async () => {
    const {state,profile}=editingFixture(),dense=extractBlock(state,{x:1,y:0,columns:2,rows:1},profile),text=representations().text;
    for(const [expected,actual] of [[1,2],[2,1],[1,3],[3,1],[2,3],[3,2]]) {
        const blockFor=v=>v===1?legacyBlock(dense):{...(v===2?legacyBlock(dense):dense),reference:{x:0,y:0}};
        let writes=0;const adapter=createClipboardAdapter({write(){writes++;},readText:()=>text,readHTML:()=>htmlFor(envelope(blockFor(actual),actual))});
        await assert.rejects(adapter.write({text,html:htmlFor(envelope(blockFor(expected),expected))}),{code:"CLIPBOARD_VERIFY_FAILED"});
        assert.equal(writes,1);
    }
});

test("v2 adapter representation getter denial remains before native reads/writes", async () => {
    const {block,text}=shapedFixture();let getters=0,writes=0,reads=0;
    const adapter=createClipboardAdapter({write(){writes++;},readText(){reads++;return text;},readHTML(){reads++;return htmlFor(envelope(block));}});
    for(const key of ["text","html"]) {
        const reps={text,html:htmlFor(envelope(block))};
        Object.defineProperty(reps,key,{enumerable:true,get(){getters++;throw Error("must not invoke");}});
        await assert.rejects(adapter.write(reps),{code:"INVALID_CLIPBOARD"});
    }
    assert.equal(getters,0);assert.equal(writes,0);assert.equal(reads,0);
});
