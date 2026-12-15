"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {encodeProject, decodeProject} = require("../../app/big5/project");
const {importAnsi} = require("../../app/big5/import");
const {applyOperation} = require("../../app/big5/operations");
const {createHistory} = require("../../app/big5/history");
const {profile, rendering} = require("./helpers");
const p = profile(), r = rendering();
const state = () => importAnsi(Buffer.from([0xa2, 0xcc, 27, 91, 51, 49, 109, 65]), p, r);
const resources = () => ({profile: p, font: {fontHash: r.fontHash, faceIndex: 0}, runtimeFingerprint: r.runtimeFingerprint});
const serialized = value => Buffer.from(JSON.stringify(value));

test("editable project space metadata cannot mark a character or a cell outside the canvas", () => {
    const {withAnsiDimensions} = require("../../app/big5/ansi-sauce");
    const original = importAnsi(withAnsiDimensions(Buffer.from("A "), 3, 1), p, r);
    const bytes = encodeProject(original, p);
    assert.deepEqual(decodeProject(bytes, resources).state, original);
    for (const value of ["AQ==", "gA==", "Ag=A", "AgA="]) {
        const altered = {...JSON.parse(bytes), explicitSpaces: value};
        assert.throws(() => decodeProject(serialized(altered), resources), {code: "INVALID_PROJECT"});
    }
});

test("bundled keyboard shortcut artwork uses the current editable rendering policy", () => {
    const fs = require("node:fs");
    const path = require("node:path");
    const config = require("../../app/big5/data/private-slots-default-config.json");
    const candidate = require("../../app/big5/profile-config").createPttDigitProfile(require("../../app/big5/data/ruby-uao-v1.json"));
    const assets = path.resolve(__dirname, "../../assets");
    for (const file of ["lunaglyph-shortcuts.mb5", ...["drawing","editing","workspace","dialogs"].map(page=>`shortcuts/${page}.mb5`)]) {
        const bytes = fs.readFileSync(path.join(assets,file));
        const {state,blockedReasons} = decodeProject(bytes, state=>({profile:candidate,
            rendering:state.rendering, font:{fontHash:config.fontHash,faceIndex:config.faceIndex},
            runtimeFingerprint:state.rendering.runtimeFingerprint}));
        assert.deepEqual(blockedReasons,[],file);
        assert.equal(state.rendering.supplement.policyId,config.observedGlyphPolicy,file);
    }
});
test("observed glyph projects bind both roles without changing the older save contracts", () => {
    const serif={fontHash:"234301038e76e7c35c43113785024700c4e4fe7bdce1d1fbbc42fca7e6683798",faceIndex:0};
    const deJavu={fontHash:"b4c632e3cdf9acc7f28758fb5a323c8524d7fc6660d46904d9b6cbe2809c419c",faceIndex:0};
    const supplement={policyId:"observed-six-pairs-v1",baselinePx:18,serif,deJavu};
    const rendering={...r,id:"converter-canvas-observed-v1",supplement};
    const original={...state(),rendering};
    const bytes=encodeProject(original,p);
    assert.equal(JSON.parse(bytes).version,4);
    const read=rendering=>decodeProject(bytes,()=>({...resources(),rendering}));
    assert.deepEqual(read(rendering),{state:original,blockedReasons:[]});
    assert.deepEqual(read(r).blockedReasons,["FONT_UNAVAILABLE"]);
    assert.deepEqual(read({...rendering,supplement:{...supplement,deJavu:{...deJavu,fontHash:"a".repeat(64)}}}).blockedReasons,["FONT_MISMATCH"]);
    for(const alter of [v=>{v.version=3;},v=>{v.state.rendering.supplement.serif.path="/tmp/font";},
        v=>{Object.assign(v.state.rendering.supplement,{serif:deJavu,deJavu:serif});}]){
        const v=JSON.parse(bytes);alter(v);
        assert.throws(()=>decodeProject(serialized(v)),{code:"INVALID_PROJECT"});
    }
    assert.equal(JSON.parse(encodeProject(state(),p)).version,2);
});

test("expanded observed projects require all four roles and cannot bind to the six-pair profile", () => {
    const supplement={policyId:"observed-screened-55-v1",baselinePx:18,
        serif:{fontHash:"234301038e76e7c35c43113785024700c4e4fe7bdce1d1fbbc42fca7e6683798",faceIndex:0},
        deJavu:{fontHash:"b4c632e3cdf9acc7f28758fb5a323c8524d7fc6660d46904d9b6cbe2809c419c",faceIndex:0},
        deJavuMono:{fontHash:"a54dca07c76d6289e717e75e0a58c0128f6d7269ef3faf76417c9d7d3bba37ab",faceIndex:0},
        wenKai:{fontHash:"df2106b94c199e600f3eae6b376cc43e9cd65b4c2e6d727d0f62ab339f289b59",faceIndex:0}};
    const rendering={...r,id:"converter-canvas-observed-v1",supplement};
    const original={...state(),rendering};
    const bytes=encodeProject(original,p);
    assert.equal(JSON.parse(bytes).version,4);
    assert.deepEqual(decodeProject(bytes,()=>({...resources(),rendering})),{state:original,blockedReasons:[]});
    const {serif,deJavu}=supplement;
    const old={...rendering,supplement:{policyId:"observed-six-pairs-v1",baselinePx:18,serif,deJavu}};
    assert.deepEqual(decodeProject(bytes,()=>({...resources(),rendering:old})).blockedReasons,["FONT_MISMATCH"]);
    assert.deepEqual(decodeProject(encodeProject({...original,rendering:old},p),()=>({...resources(),rendering})).blockedReasons,["FONT_MISMATCH"]);
    for(const role of ["deJavuMono","wenKai"]){
        const invalid=JSON.parse(bytes);delete invalid.state.rendering.supplement[role];
        assert.throws(()=>decodeProject(serialized(invalid)),{code:"INVALID_PROJECT"});
    }
});

test("PTT digit v4 policy cannot be saved with an earlier mapping or resolved by earlier resources", () => {
    const source=require("../../app/big5/data/ruby-uao-v1.json");
    const {createProfile}=require("../../app/big5/profile");
    const prior=createProfile(source);
    const pairs={...source.pairs};
    for(const [i,char] of Array.from("❶❷❸❹❺❻❼❽❾❿").entries())pairs[(0x9841+i).toString(16)]=char;
    const candidate=createProfile({...source,id:"converter-ruby-uao-ptt-digits-v1",pairs});
    const oldRendering={...r,id:"converter-canvas-observed-v1",supplement:{policyId:"observed-screened-55-v1",baselinePx:18,
        serif:{fontHash:"234301038e76e7c35c43113785024700c4e4fe7bdce1d1fbbc42fca7e6683798",faceIndex:0},
        deJavu:{fontHash:"b4c632e3cdf9acc7f28758fb5a323c8524d7fc6660d46904d9b6cbe2809c419c",faceIndex:0},
        deJavuMono:{fontHash:"a54dca07c76d6289e717e75e0a58c0128f6d7269ef3faf76417c9d7d3bba37ab",faceIndex:0},
        wenKai:{fontHash:"df2106b94c199e600f3eae6b376cc43e9cd65b4c2e6d727d0f62ab339f289b59",faceIndex:0}}};
    const rendering={...oldRendering,fontHash:"fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2",
        supplement:{...oldRendering.supplement,policyId:"observed-ptt-digits-65-v1"}};
    const original=importAnsi(Buffer.of(0x98,0x44),candidate,rendering);
    const encoded=encodeProject(original,candidate);
    const trial={...rendering,supplement:{...rendering.supplement,policyId:"observed-ptt-digits-defined-trial-v1"}};
    const trialState=importAnsi(Buffer.of(0x9d,0x45,0x9d,0x49),candidate,trial);
    const trialBytes=encodeProject(trialState,candidate);
    const bind=rendering=>()=>({...resources(),profile:candidate,rendering,font:{fontHash:rendering.fontHash,faceIndex:0}});
    assert.equal(JSON.parse(trialBytes).version,4);
    assert.deepEqual(decodeProject(trialBytes,bind(trial)),{state:trialState,blockedReasons:[]});
    assert.deepEqual(decodeProject(trialBytes,bind(rendering)).blockedReasons,["FONT_MISMATCH"]);
    assert.deepEqual(decodeProject(encoded,bind(trial)).blockedReasons,["FONT_MISMATCH"]);
    const hk={...trial,supplement:{...trial.supplement,policyId:"observed-ptt-digits-defined-hk-trial-v1",
        umingHK:{fontHash:rendering.fontHash,faceIndex:1}}};
    for (const policyId of [hk.supplement.policyId,"observed-ptt-digits-defined-hk-private-slots-v1"]) {
        const hkRendering={...hk,supplement:{...hk.supplement,policyId}};
        const hkState=importAnsi(Buffer.of(0x92,0x65),candidate,hkRendering);
        const hkBytes=serialized({format:"moeB5ius-experiment",version:4,state:hkState});
        assert.throws(()=>encodeProject(hkState,candidate),{code:"INVALID_PROJECT"});
        assert.throws(()=>decodeProject(hkBytes,bind(hkRendering)),{code:"INVALID_PROJECT"});
    }
    const slots={...trial,supplement:{...trial.supplement,policyId:"observed-ptt-digits-defined-private-slots-v1"}};
    const slotState=importAnsi(Buffer.of(0x82,0x64),candidate,slots);
    const slotBytes=encodeProject(slotState,candidate);
    assert.deepEqual(decodeProject(slotBytes,bind(slots)),{state:slotState,blockedReasons:[]});
    assert.deepEqual(decodeProject(slotBytes,bind(trial)).blockedReasons,["FONT_MISMATCH"]);
    assert.deepEqual(decodeProject(trialBytes,bind(slots)).blockedReasons,["FONT_MISMATCH"]);
    const extraFace={...slots,supplement:{...slots.supplement,umingHK:hk.supplement.umingHK}};
    assert.throws(()=>encodeProject({...slotState,rendering:extraFace},candidate),{code:"INVALID_PROJECT"});
    for (const wrong of [{fontHash:"a".repeat(64)},{faceIndex:1}]) {
        assert.throws(()=>encodeProject({...trialState,rendering:{...trial,...wrong}},candidate),{code:"INVALID_PROJECT"});
    }
    assert.deepEqual(decodeProject(encoded,()=>({...resources(),profile:candidate,rendering,
        font:{fontHash:rendering.fontHash,faceIndex:0}})),{state:original,blockedReasons:[]});
    assert.deepEqual(decodeProject(encoded,()=>({...resources(),profile:prior,rendering:oldRendering})).blockedReasons,["PROFILE_MISMATCH","FONT_MISMATCH"]);
    assert.throws(()=>encodeProject(importAnsi(Buffer.of(0x98,0x44),prior,rendering),prior),{code:"INVALID_PROJECT"});
    assert.throws(()=>encodeProject(importAnsi(Buffer.of(0x98,0x44),candidate,oldRendering),candidate),{code:"INVALID_PROJECT"});
    for(const fault of [{fontHash:"a".repeat(64)},{faceIndex:1}]){
        const unreviewed={...rendering,...fault};
        assert.throws(()=>encodeProject(importAnsi(Buffer.of(0x98,0x44),candidate,unreviewed),candidate),{code:"INVALID_PROJECT"});
    }
});

test("supplemented projects require their exact rendering resource, without changing old saves", () => {
    const legacy = state();
    const supplement = {fontHash:"b".repeat(64),faceIndex:0,policyId:"noto-two-pairs-v1",baselinePx:18};
    const rendering = {...r,id:"converter-canvas-noto-v1",supplement};
    const enhanced = {...legacy,rendering};
    const bytes = encodeProject(enhanced,p);
    assert.equal(JSON.parse(bytes).version,3);
    assert.equal(JSON.parse(encodeProject(legacy,p)).version,2);
    assert.deepEqual(decodeProject(bytes,()=>({...resources(),rendering})),{state:enhanced,blockedReasons:[]});
    assert.deepEqual(decodeProject(bytes,resources),{state:enhanced,blockedReasons:["FONT_UNAVAILABLE"]});
    assert.deepEqual(decodeProject(bytes,()=>({...resources(),rendering:{...rendering,supplement:{...supplement,fontHash:"c".repeat(64)}}})).blockedReasons,["FONT_MISMATCH"]);
    assert.deepEqual(decodeProject(encodeProject(legacy,p),()=>({...resources(),rendering})).blockedReasons,["FONT_MISMATCH"]);
    for (const alter of [
        e=>{e.version=2;}, e=>{delete e.state.rendering.supplement;},
        e=>{e.state.rendering.supplement.path="/local/font";},
    ]) {
        const e=JSON.parse(bytes); alter(e);
        assert.throws(()=>decodeProject(serialized(e)),{code:"INVALID_PROJECT"});
    }
});

test("warning_survives_edit_save_reopen", () => {
    for (const tail of [[27], [27, 91]]) {
        const raw = Buffer.from([0xa4, 0x40, ...tail]);
        const imported = importAnsi(raw, p, r);
        const expected = ["INCOMPLETE_ESCAPE_TAIL at byte offset 2: retained incomplete final escape; not rendered"];
        const h = createHistory(imported);
        h.commit(applyOperation(h.snapshot(), {type: "colors", x: 1, y: 0, target: "right", fg: 15, bg: 4}, p));
        const edited = h.snapshot();
        assert.deepEqual(edited.source.diagnostics, expected);
        h.undo(); assert.deepEqual(h.snapshot(), imported);
        h.redo(); assert.deepEqual(h.snapshot(), edited);
        const encoded = encodeProject(edited, p);
        assert.equal(JSON.parse(encoded).version, 2);
        const reopened = decodeProject(encoded, resources);
        assert.deepEqual(reopened.blockedReasons, []);
        assert.deepEqual(reopened.state, edited);
        const continued = applyOperation(reopened.state, {type: "replace", x: 1, y: 0, bytes: [0xa4, 0x51]}, p).state;
        assert.deepEqual(continued.cells[0].bytes, [0xa4, 0x51]);
        assert.deepEqual(continued.source.diagnostics, expected);
        assert.deepEqual(continued.source, imported.source);
        assert.deepEqual(Buffer.from(continued.source.bytesBase64, "base64"), raw);
        assert.equal(Object.isFrozen(reopened.state.source.diagnostics), true);
    }
});

test("editable project preserves aliases, split attrs, source and rendering across continued edit/undo", () => {
    const original = applyOperation(state(), {type: "colors", x: 1, y: 0, target: "right", fg: 15, bg: 7}, p).state;
    const encoded = encodeProject(original, p);
    const decoded = decodeProject(encoded, resources);
    assert.deepEqual(decoded.state, original); assert.deepEqual(decoded.blockedReasons, []);
    assert.throws(() => { decoded.state.cells[0].bytes[0] = 0; }, TypeError);
    const h = createHistory(decoded.state);
    assert.equal(h.canUndo(), false); assert.equal(h.isDirty(), false);
    h.commit(applyOperation(h.snapshot(), {type: "replace", x: 1, y: 0, bytes: [0xa4, 0x51]}, p));
    assert.deepEqual(h.snapshot().cells[0].bytes, [0xa4, 0x51]);
    h.undo(); assert.deepEqual(h.snapshot(), original);
    assert.equal(JSON.parse(encoded).version, 2);
});

test("invalid envelope, encoding, source, cell and rendering schema reject without resource resolution", () => {
    const original = JSON.parse(encodeProject(state(), p));
    for (const corrupt of [
        s => { s.version = 99; }, s => { s.format = "ansi"; }, s => { s.state.rows = 301; },
        s => { s.state.cells[0].owner = 1; }, s => { s.state.cells[0].bytes = [0x80, 0x40]; },
        s => { s.state.cells[0].fg = 16; }, s => { s.state.source.bytesBase64 = "%%%"; },
        s => { s.state.source.bytesBase64 = "YQ"; }, s => { s.state.source.sha256 = "f".repeat(64); },
        s => { s.state.source.importProfileId = "wrong"; }, s => { s.state.profileHash = "not-a-hash"; },
        s => { s.state.rendering.palette[0] = "BAD"; }, s => { s.state.rendering.cellWidth = 0; },
        s => { s.state.rendering.faceIndex = -1; }, s => { s.state.rendering.fontHash = "bad"; },
        s => { s.state.rendering.baselinePx = null; }, s => { s.state.history = []; }
    ]) {
        const value = structuredClone(original); corrupt(value);
        assert.throws(() => decodeProject(serialized(value), () => { throw Error("Resolver must not run"); }), e => ["INVALID_PROJECT", "INVALID_STATE", "UNSUPPORTED_VERSION"].includes(e.code));
    }
    assert.throws(() => decodeProject(Buffer.alloc(26 * 1024 * 1024 + 1), resources), {code: "RESOURCE_LIMIT"});
    assert.throws(() => decodeProject(Buffer.from('{"version":1,"version":2}'), resources), {code: "INVALID_JSON"});
    assert.throws(() => decodeProject(Buffer.from('{"__proto__":{}}'), resources), {code: "INVALID_JSON"});
    assert.throws(() => decodeProject(Buffer.from([0xff]), resources), {code: "INVALID_JSON"});
});

test("unavailable or incompatible resources retain valid state but explicitly block use", () => {
    const original = state(), encoded = encodeProject(original, p);
    const missing = decodeProject(encoded, () => null);
    assert.deepEqual(missing.state, original);
    assert.deepEqual(missing.blockedReasons, ["PROFILE_UNAVAILABLE", "FONT_UNAVAILABLE", "RUNTIME_UNAVAILABLE"]);
    assert.deepEqual(decodeProject(encoded, () => ({...resources(), font: null})).blockedReasons, ["FONT_UNAVAILABLE"]);
    assert.deepEqual(decodeProject(encoded, () => ({...resources(), runtimeFingerprint: "other"})).blockedReasons, ["RUNTIME_MISMATCH"]);
    const wrong = {...p, fingerprint: "f".repeat(64)};
    assert.deepEqual(decodeProject(encoded, () => ({...resources(), profile: wrong})).blockedReasons, ["PROFILE_MISMATCH"]);
    const unmapped = {...p, lookup: () => null};
    assert.throws(() => decodeProject(encoded, () => ({...resources(), profile: unmapped})), {code: "INVALID_STATE"});
});

test("encoding cannot write a project that sparse fields or missing mapping make unreopenable", () => {
    assert.throws(() => encodeProject(state()), {code: "INVALID_PROJECT"});
    for (const field of ["palette", "diagnostics"]) {
        const input = structuredClone(state());
        if (field === "palette") input.rendering.palette = new Array(16);
        else input.source.diagnostics = new Array(1);
        assert.throws(() => encodeProject(input, p), {code: "INVALID_PROJECT"});
    }
});
