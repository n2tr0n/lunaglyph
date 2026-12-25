"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {hash} = require("../../app/big5/util");
const {loadLocalConfig} = require("../../app/big5/profile-config");
const {extractFace} = require("../../app/big5/font-resource");

const ids = ["B5-0021", "B5-0012", "B5-0030"];
const root = path.resolve(__dirname, "../..");
const originalConfig = path.join(root, ".local-corpus/moebius-experiment/profile-v1/config.json");
const expandedConfig = path.join(root, ".local-corpus/moebius-experiment/profile-p1a-v1/config.json");
const acceptancePath = path.join(root, ".local-corpus/moebius-experiment/accepted-p1a-v1/acceptance.json");

// Also callable in plain Node BEFORE Electron launch; no optional authentic skips.
async function verifyResources() {
    const preserved = new Map();
    async function capture(file) {
        const bytes = await fs.readFile(file); preserved.set(file, hash(bytes)); return bytes;
    }
    const configs = [];
    for (const file of [originalConfig, expandedConfig]) {
        await capture(file);
        const config = await loadLocalConfig(file);
        await capture(config.profilePath);
        const face = extractFace(await capture(config.fontPath), config.faceIndex);
        assert.equal(face.sourceHash, config.fontHash);
        assert.equal(face.faceName, "AR PL UMing CN");
        configs.push({file, profileHash: config.profile.fingerprint, fontHash: config.fontHash, derivedFontHash: face.fingerprint, faceIndex: config.faceIndex});
    }
    const manifestPath = path.join(root, ".local-corpus/intake-manifest.json");
    const manifest = JSON.parse(await capture(manifestPath));
    const accepted = JSON.parse(await capture(acceptancePath));
    const fixtures = [];
    for (const id of ids) {
        const record = manifest.files.find(f => f.sample_id === id), acceptance = accepted.fixtures.find(f => f.id === id);
        assert.ok(record && acceptance, `${id}: required local evidence`);
        assert.equal(acceptance.status, id === "B5-0030" ? "supported-with-diagnostics" : "supported");
        assert.equal(acceptance.review.accepted, true);
        const rawPath = path.join(root, ".local-corpus/intake", record.relative_path);
        const raw = await capture(rawPath);
        assert.equal(hash(raw), record.sha256_before); assert.equal(hash(raw), acceptance.rawHash);
        fixtures.push({id, rawPath, configPath: id === "B5-0030" ? expandedConfig : originalConfig, acceptance});
    }
    for (const key of ["profileHash", "fontHash", "derivedFontHash", "faceIndex"]) {
        assert.equal(configs[1][key], fixtures[2].acceptance[key], `expanded accepted ${key}`);
    }
    return {configs, fixtures, preserved: Array.from(preserved)};
}

async function assertPreserved(preserved) {
    for (const [file, fingerprint] of preserved) assert.equal(hash(await fs.readFile(file)), fingerprint, `Immutable original: ${file}`);
}

async function run({scratch, verified}) {
    const UPNG = require("upng-js");
    const {loadResourceBundle} = require("../../app/big5/resource-bundle");
    const {importAnsi} = require("../../app/big5/import");
    const {validateState} = require("../../app/big5/model");
    const {createEditorSnapshot, moveCursor} = require("../../app/big5/edit-cursor");
    const {planTextEdit} = require("../../app/big5/text-edit");
    const {createEditHistory} = require("../../app/big5/edit-history");
    const {createProjectIO} = require("../../app/big5/project-io");
    const bundles = new Map();
    for (const {file} of verified.configs) bundles.set(file, await loadResourceBundle(file));
    async function rgba(renderer, state) {
        const bytes = await renderer.exportPng(state);
        const png = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
        assert.equal(png.width, state.columns * state.rendering.cellWidth);
        assert.equal(png.height, state.rows * state.rendering.cellHeight);
        return new Uint8Array(UPNG.toRGBA8(png)[0]);
    }
    for (const {id, rawPath, configPath, acceptance} of verified.fixtures) {
        const {profile, rendering, renderer, font} = bundles.get(configPath);
        const raw = await fs.readFile(rawPath), state = importAnsi(raw, profile, rendering);
        assert.deepEqual(state.source.diagnostics, acceptance.diagnostics, `${id}: accepted warnings`);
        if (id === "B5-0030") assert.equal(state.source.diagnostics.length, 1);
        // Prefer authentic split attributes; stable first owner with room for all commands.
        const candidates = state.cells.map((cell, owner) => ({cell, owner})).filter(({cell, owner}) => cell.bytes?.length === 2 && owner % state.columns <= state.columns - 8);
        assert.ok(candidates.length, `${id}: editable encoded unit required`);
        const split = candidates.find(({cell, owner}) => cell.fg !== state.cells[owner + 1].fg || cell.bg !== state.cells[owner + 1].bg);
        if (id === "B5-0012") assert.ok(split, "Authentic split-colour fixture must exercise split preservation");
        const {cell, owner} = split || candidates[0], x = owner % state.columns, y = Math.floor(owner / state.columns);
        console.log(`STAGE: ${id} selected encoded owner ${x},${y}; split=${Boolean(split)}`);
        const initial = createEditorSnapshot(state, {x, y}, profile), h = createEditHistory(initial, profile);
        const beforePng = await rgba(renderer, state);
        function commit(command) {
            const result = planTextEdit(h.snapshot(), command, profile);
            assert.ok(result.transaction, `${id}: command must edit artwork`);
            h.commit(result); validateState(h.snapshot().state, profile);
            assert.deepEqual(h.snapshot().state.source, state.source);
            assert.deepEqual(h.snapshot().state.rendering, state.rendering);
            assert.equal(h.snapshot().state.profileHash, state.profileHash);
        }
        commit({type: "type", mode: "insert", bytes: [65], fg: 9, bg: 4});
        assert.deepEqual(h.snapshot().state.cells.slice(owner + 1, owner + 3), state.cells.slice(owner, owner + 2).map(c => ({...c, owner: owner + 1})), `${id}: row shift retains exact bytes and both attributes`);
        commit({type: "type", mode: "overwrite", bytes: [66], fg: 10, bg: 2});
        assert.deepEqual(h.snapshot().state.cells[owner + 1], {blink: false, owner: owner + 1, bytes: [66], fg: 10, bg: 2});
        const beforeBatch = h.snapshot();
        commit({type: "paste", mode: "overwrite", tokens: [{bytes: [67]}, {bytes: [...cell.bytes]}], fg: 15, bg: 1});
        const edited = h.snapshot();
        assert.deepEqual(edited.state.cells.slice(owner + 2, owner + 5), [
            {blink: false, owner: owner + 2, bytes: [67], fg: 15, bg: 1},
            {blink: false, owner: owner + 3, bytes: [...cell.bytes], fg: 15, bg: 1},
            {blink: false, owner: owner + 3, bytes: null, fg: 15, bg: 1}
        ], `${id}: both prepared encoded tokens must be applied`);
        assert.deepEqual(h.undo(), beforeBatch, `${id}: batch is one undo`);
        assert.deepEqual(h.redo(), edited);
        const editedPng = await rgba(renderer, edited.state);
        const io = createProjectIO({resolveResources: saved => {
            assert.equal(saved.profileHash, profile.fingerprint);
            return {profile, font, runtimeFingerprint: rendering.runtimeFingerprint};
        }});
        const destination = path.join(scratch, `${id}.mb5`);
        const saved = await io.save({state: edited.state, profile, destination, sourcePath: rawPath});
        assert.deepEqual(saved.savedState, edited.state); h.markSaved(edited); assert.equal(h.isDirty(), false);
        const reopened = await io.open(destination);
        assert.deepEqual(reopened.blockedReasons, []); assert.deepEqual(reopened.state, edited.state);
        const continued = createEditHistory(createEditorSnapshot(reopened.state, {x, y}, profile), profile);
        continued.commit(planTextEdit(continued.snapshot(), {type: "type", bytes: [68], fg: 11, bg: 3}, profile));
        assert.deepEqual(continued.snapshot().state.cells[owner], {blink: false, owner, bytes: [68], fg: 11, bg: 3});
        assert.deepEqual(continued.undo().state, edited.state); assert.equal(continued.isDirty(), false);
        assert.deepEqual(await rgba(renderer, continued.snapshot().state), editedPng, `${id}: reopened continued-edit Undo artwork-only PNG RGBA`);
        h.undo(); h.undo(); h.undo(); assert.equal(h.canUndo(), false);
        assert.deepEqual(h.snapshot(), initial, `${id}: original encoded cells, attributes, source diagnostics and context`);
        assert.deepEqual(await rgba(renderer, h.snapshot().state), beforePng, `${id}: original/restored artwork-only PNG RGBA`);
        assert.equal(hash(Buffer.from(h.snapshot().state.source.bytesBase64, "base64")), acceptance.rawHash);
        h.move(moveCursor(h.snapshot(), {type: "right"}, profile));
        assert.deepEqual(h.snapshot().state, state, `${id}: navigation cannot alter artwork`);
        console.log(`PASS: ${id} row shift/overwrite/encoded batch/undo/redo/save/reopen/continued edit/exact artwork-only PNG RGBA/source warnings`);
    }
    await assertPreserved(verified.preserved);
    return "PASS: P2a authentic core contracts";
}

module.exports = {verifyResources, assertPreserved, run};
