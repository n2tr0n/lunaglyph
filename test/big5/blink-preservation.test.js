"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {profile, rendering} = require("./helpers");
const {createBlank, validateState, unitAt} = require("../../app/big5/model");
const {importAnsi} = require("../../app/big5/import");
const {applyOperation} = require("../../app/big5/operations");
const {encodeProject, decodeProject} = require("../../app/big5/project");
const {encodeClipboard, decodeClipboard} = require("../../app/big5/clipboard-codec");
const {extractBlock, planBlockEdit} = require("../../app/big5/block-edit");
const {editRow} = require("../../app/big5/row-edit");
const {createHistory} = require("../../app/big5/history");
const p = profile(), r = rendering();
const blank = () => createBlank({columns: 6, rows: 1, profile: p, rendering: r});
const imported = () => importAnsi(Buffer.from([0xa2, 0xcc, 65]), p, r);
const marked = () => {
    const state = structuredClone(imported());
    state.cells[0].blink = true; state.cells[1].blink = false;
    return state;
};
const resources = () => ({profile: p, font: {fontHash: r.fontHash, faceIndex: 0}, runtimeFingerprint: r.runtimeFingerprint});
const envelope = value => Buffer.from(JSON.stringify(value));
const html = payload => `<div data-moeb5-clipboard="${envelope(payload).toString("base64")}"></div>`;

test("blank_cells_require_boolean_blink", () => {
    assert.equal(blank().cells[0].blink, false);
    for (const value of [undefined, null, 0, 1, "false"]) {
        const state = structuredClone(blank()); state.cells[0].blink = value;
        assert.throws(() => validateState(state, p), {code: "INVALID_STATE"});
    }
    const state = marked();
    assert.deepEqual(unitAt(state, 1, 0).attrs, [{fg: 7, bg: 0, blink: true}, {fg: 7, bg: 0, blink: false}]);
});

test("canonical_cell_schema_rejects_unknown_and_accessor_blink_without_reading", () => {
    let reads=0;
    const getter=structuredClone(blank());Object.defineProperty(getter.cells[0],"blink",{enumerable:true,get(){reads++;return false;}});
    const extra=structuredClone(blank());extra.cells[0].extra=false;
    for(const state of [getter,extra])assert.throws(()=>validateState(state,p),{code:"INVALID_STATE"});
    assert.equal(reads,0);
});

test("legacy_project_migrates_false_without_dirty_or_source_changes", () => {
    const state = structuredClone(imported());
    state.cells.forEach(cell => delete cell.blink);
    const bytes = envelope({format: "moeB5ius-experiment", version: 1, state});
    const before = Buffer.from(bytes);
    const result = decodeProject(bytes, resources);
    assert.ok(result.state.cells.every(cell => cell.blink === false));
    assert.deepEqual(result.state.source, state.source);
    assert.deepEqual(bytes, before);
    assert.equal(createHistory(result.state).isDirty(), false);
    assert.deepEqual(result.blockedReasons, []);
});

test("v2_project_roundtrip_preserves_each_half", () => {
    const state = marked(), bytes = encodeProject(state, p);
    assert.equal(JSON.parse(bytes).version, 2);
    assert.deepEqual(decodeProject(bytes, resources).state, state);
    for (const version of [1, 2]) for (const corrupt of [
        cell => delete cell.blink,
        cell => {cell.blink = 1;},
        cell => {cell.extra = false;}
    ]) {
        const payload = JSON.parse(bytes); payload.version = version;
        corrupt(payload.state.cells[0]);
        // v1 missing blink is valid only if *all* cells use the old schema.
        assert.throws(() => decodeProject(envelope(payload), () => {throw Error("resolver ran");}),
            error => ["INVALID_PROJECT", "INVALID_STATE"].includes(error.code));
    }
});

test("clipboard_v1_v2_migrate_and_v3_preserves_blink", () => {
    const block = structuredClone(extractBlock(marked(), {x: 0, y: 0, columns: 2, rows: 1}, p));
    const encoded = encodeClipboard(block, p);
    const payload = JSON.parse(Buffer.from(/data-moeb5-clipboard="([^"]+)"/.exec(encoded.html)[1], "base64"));
    assert.equal(payload.version, 3);
    assert.deepEqual(decodeClipboard(encoded, p).block.cells.map(cell => cell.blink), [true, false]);
    for (const version of [1, 2]) {
        const legacy = structuredClone(payload); legacy.version = version;
        legacy.block.cells.forEach(cell => delete cell.blink);
        if (version === 1) delete legacy.block.reference;
        const decoded = decodeClipboard({text: "十", html: html(legacy)}, p);
        assert.deepEqual(decoded.block.cells.map(cell => cell.blink), [false, false]);
        assert.deepEqual(decoded.block.reference, {x: 0, y: 0});
    }
});

test("recognized_bad_blink_payload_does_not_fall_back_to_text", () => {
    const block = structuredClone(extractBlock(marked(), {x: 0, y: 0, columns: 2, rows: 1}, p));
    block.reference = {x: 0, y: 0};
    for (const blink of [undefined, null, 0, "true"]) {
        block.cells[0].blink = blink;
        assert.throws(() => decodeClipboard({text: "十", html: html({format: "moeb5ius-clipboard", version: 3, block})}, p), {code: "INVALID_CLIPBOARD"});
    }
});

test("replace_preserves_attributes_new_placements_and_clears_do_not", () => {
    const state = marked();
    const replaced = applyOperation(state, {type: "replace", x: 1, y: 0, bytes: [0xa4, 0x51]}, p);
    assert.deepEqual(replaced.state.cells.slice(0, 2).map(cell => cell.blink), [true, false]);
    const history = createHistory(state); history.commit(replaced); history.undo();
    assert.deepEqual(history.snapshot(), state); history.redo();
    assert.deepEqual(history.snapshot(), replaced.state);
    const typed = editRow(state, {type: "overwrite", x: 0, y: 0, bytes: [65], fg: 7, bg: 0}, p);
    assert.deepEqual(typed.state.cells.slice(0, 2).map(cell => cell.blink), [false, false]);
    const b = structuredClone(blank()); b.cells[0].blink = true;
    assert.equal(applyOperation(b, {type: "place", x: 0, y: 0, bytes: [65]}, p).state.cells[0].blink, false);
    const resetSpace=applyOperation(b,{type:"place",x:0,y:0,bytes:[32]},p);
    assert.equal(resetSpace.state.cells[0].blink,false);
    assert.notEqual(resetSpace.transaction,null,"blink-only reset is not an equal-cell no-op");
});

test("moved_block_keeps_flags_and_structural_clear_resets_them", () => {
    const state = marked(), block = extractBlock(state, {x: 0, y: 0, columns: 2, rows: 1}, p);
    const snapshot = {state, cursor: {x: 0, y: 0, preferredX: 0}, selection: {x: 0, y: 0, half: 0}, rectangle: null};
    const result = planBlockEdit(snapshot, {type: "moveRectangle", source: {x: 0, y: 0, columns: 2, rows: 1}, block, x: 4, y: 0}, p);
    assert.deepEqual(result.snapshot.state.cells.slice(4, 6).map(cell => cell.blink), [true, false]);
    assert.deepEqual(result.snapshot.state.cells.slice(0, 2).map(cell => cell.blink), [false, false]);
});

test("v2_resource_recovery_does_not_construct_v1_with_new_fields", async () => {
    const {createResourceRegistry} = require("../../app/big5/resources");
    const {createSession} = require("../../app/big5/session");
    const bundle = {profile:p,rendering:r,font:{fontHash:r.fontHash,faceIndex:0,hasGlyph:()=>true},configPath:"/blink.json",resourceConfigPaths:[],
        renderer:{async render(state){return {state};},async exportPng(){return new Uint8Array();}}};
    const registry = createResourceRegistry({defaultConfigPath:"/blink.json",canonicalize:async path=>path,loadBundle:async()=>bundle});
    const resolved = await registry.resolve(marked());
    assert.equal(resolved.profile,p);
    const session = createSession({defaultBundle:resolved,resolveBundle:registry.resolve,
        io:{async open(){return {state:marked(),blockedReasons:[]};}}});
    const result = await session.dispatch({type:"open",kind:"project",path:"/test.mb5"});
    assert.equal(result.ok,true,JSON.stringify(result.error));
    assert.deepEqual(session.snapshot().state,marked());
});
