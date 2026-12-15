const {validateState} = require("./model");
const {MAX_ANSI_BYTES} = require("./import");
const {fail, freeze, hash, parseJson} = require("./util");
const {SUPPLEMENT_RENDERING_ID, SUPPLEMENT_POLICY_ID, SUPPLEMENT_BASELINE_PX, sameSupplement} = require("./supplement-policy");
const {OBSERVED_RENDERING_ID, observedPolicy, compatibleMapping, usesPttDigitMapping, candidateBaseMatches} = require("./supplement-policy");
// The largest grid, 5 MiB source encoded as base64, and escaped diagnostics need under 26 MiB.
const MAX_PROJECT_MIB = 26;
const MAX_PROJECT_BYTES = MAX_PROJECT_MIB * 1024 * 1024;
const PROJECT_VERSION = 2;
const SUPPLEMENT_PROJECT_VERSION = 3;
const OBSERVED_PROJECT_VERSION = 4;
const projectVersionFor = state => state?.rendering?.id === OBSERVED_RENDERING_ID ? OBSERVED_PROJECT_VERSION :
    state?.rendering?.id === SUPPLEMENT_RENDERING_ID ? SUPPLEMENT_PROJECT_VERSION : PROJECT_VERSION;
const digest = value => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
const identifier = value => typeof value === "string" && /^[a-z0-9-]{1,80}$/.test(value);

function objectKeys(value, expected) {
    if (!value || typeof value !== "object" || Array.isArray(value) ||
        Object.keys(value).length !== expected.length || expected.some(key => !Object.hasOwn(value, key))) fail("INVALID_PROJECT", "Unexpected or incomplete object fields");
}

function validateProjectState(state, profile, version = PROJECT_VERSION, inMemory = false) {
    const legacy = inMemory && state && Object.hasOwn(state, "legacyAnsiPadding");
    objectKeys(state, ["columns", "rows", "cells", "profileId", "profileHash", "rendering", "source",
        ...(legacy ? ["legacyAnsiPadding"] : [])]);
    if (legacy && state.legacyAnsiPadding !== true) fail("INVALID_PROJECT", "Invalid legacy padding setting");
    if (!identifier(state.profileId) || !digest(state.profileHash)) fail("INVALID_PROJECT", "Invalid mapping metadata");
    if (!Array.isArray(state.cells)) fail("INVALID_PROJECT", "Invalid cell grid");
    for (const cell of state.cells) objectKeys(cell, ["owner", "bytes", "fg", "bg", ...(version !== 1 ? ["blink"] : []),
        ...(inMemory && cell && Object.hasOwn(cell, "explicitSpace") ? ["explicitSpace"] : [])]);
    // Validate the exact old shape before adding any canonical fields.
    if (version === 1) state = {...state, cells: state.cells.map(cell => ({...cell, blink: false}))};
    validateState(state, profile);
    const r = state.rendering;
    const enhanced = version === SUPPLEMENT_PROJECT_VERSION, observed = version === OBSERVED_PROJECT_VERSION;
    objectKeys(r, ["id", "fontHash", "faceIndex", "cellWidth", "cellHeight", "fontSize", "baselinePx", "palette", "geometryVersion", "runtimeFingerprint",
        ...(enhanced || observed ? ["supplement"] : [])]);
    if (enhanced !== (r.id === SUPPLEMENT_RENDERING_ID) || observed !== (r.id === OBSERVED_RENDERING_ID)) fail("INVALID_PROJECT", "Incompatible project rendering schema");
    if(!compatibleMapping(observed?r.supplement?.policyId:undefined,state.profileId,state.profileHash)) fail("INVALID_PROJECT","Incompatible observed glyph mapping");
    if (enhanced) {
        const s = r.supplement;
        objectKeys(s, ["fontHash", "faceIndex", "policyId", "baselinePx"]);
        if (!digest(s.fontHash) || s.faceIndex !== 0 || !identifier(s.policyId) || !Number.isInteger(s.baselinePx) ||
            s.baselinePx < 0 || s.baselinePx > 20) fail("INVALID_PROJECT", "Invalid supplement metadata");
    }
    if (observed) {
        const s = r.supplement;
        const policy=observedPolicy(s?.policyId);
        if (!policy || s.baselinePx !== SUPPLEMENT_BASELINE_PX) fail("INVALID_PROJECT", "Invalid observed glyph policy");
        if (usesPttDigitMapping(s.policyId)&&!candidateBaseMatches(r.fontHash,r.faceIndex))
            fail("INVALID_PROJECT","Candidate requires the pinned UMing base face");
        objectKeys(s, ["policyId","baselinePx",...Object.keys(policy.hashes)]);
        for (const [role,fontHash] of Object.entries(policy.hashes)) {
            objectKeys(s[role],["fontHash","faceIndex"]);
            if (s[role].fontHash !== fontHash || s[role].faceIndex !== 0) fail("INVALID_PROJECT", "Invalid observed glyph face");
        }
    }
    if (!identifier(r.id) || !identifier(r.geometryVersion) || !digest(r.fontHash) || !Number.isInteger(r.faceIndex) || r.faceIndex < 0 || r.faceIndex > 255 ||
        !Number.isInteger(r.cellWidth) || r.cellWidth < 1 || r.cellWidth > 100 || !Number.isInteger(r.cellHeight) || r.cellHeight < 1 || r.cellHeight > 100 ||
        !Number.isFinite(r.fontSize) || r.fontSize <= 0 || r.fontSize > 100 || !Number.isFinite(r.baselinePx) || r.baselinePx < 0 || r.baselinePx > 100 ||
        !Array.isArray(r.palette) || r.palette.length !== 16 || Array.from(r.palette).some(color => typeof color !== "string" || !/^[0-9a-f]{6}$/i.test(color)) ||
        typeof r.runtimeFingerprint !== "string" || !/^[\x20-\x7e]{1,160}$/.test(r.runtimeFingerprint)) fail("INVALID_PROJECT", "Invalid rendering metadata");
    if (state.source !== null) {
        const source = state.source;
        objectKeys(source, ["bytesBase64", "sha256", "importProfileId", "diagnostics"]);
        if (typeof source.bytesBase64 !== "string" || source.bytesBase64.length > Math.ceil(MAX_ANSI_BYTES / 3) * 4 ||
            !/^[A-Za-z0-9+/]*={0,2}$/.test(source.bytesBase64) || !digest(source.sha256) || source.importProfileId !== state.profileId ||
            !Array.isArray(source.diagnostics) || source.diagnostics.length > 100 || Array.from(source.diagnostics).some(d => typeof d !== "string" || d.length > 1024)) fail("INVALID_PROJECT", "Invalid original-source metadata");
        const bytes = Buffer.from(source.bytesBase64, "base64");
        if (bytes.length > MAX_ANSI_BYTES || bytes.toString("base64") !== source.bytesBase64 || hash(bytes) !== source.sha256) fail("INVALID_PROJECT", "Original-source integrity mismatch");
    }
}

function encodeProject(state, profile) {
    if (!profile || typeof profile.lookup !== "function") fail("INVALID_PROJECT", "Encoding requires the exact mapping profile");
    const version = projectVersionFor(state);
    validateProjectState(state, profile, version, true);
    const spaces = Buffer.alloc(Math.ceil(state.cells.length / 8));
    let marked = false;
    const cells = state.cells.map((cell, index) => {
        if (!cell.explicitSpace) return cell;
        marked = true;
        spaces[index >> 3] |= 1 << (index % 8);
        const {explicitSpace, ...plain} = cell;
        return plain;
    });
    // Store one bit per cell, so dense explicit spaces still fit the existing file limit.
    const {legacyAnsiPadding, ...projectState} = state;
    const envelope = {format: "moeB5ius-experiment", version, state: {...projectState, cells}};
    // An empty field records a new project with no explicit spaces. Older files
    // have no field and retain their original ANSI padding behavior.
    if (marked || !legacyAnsiPadding) envelope.explicitSpaces = marked ? spaces.toString("base64") : "";
    if (marked && legacyAnsiPadding) envelope.legacyAnsiPadding = true;
    const bytes = Buffer.from(JSON.stringify(envelope), "utf8");
    if (bytes.length > MAX_PROJECT_BYTES) fail("RESOURCE_LIMIT", `Project exceeds ${MAX_PROJECT_MIB} MiB`);
    return bytes;
}

function decodeProject(bytes, profileResolver = () => null) {
    if (!(bytes instanceof Uint8Array)) fail("INVALID_PROJECT", "Project requires UTF-8 bytes");
    const envelope = parseJson(bytes, MAX_PROJECT_BYTES);
    const marked = envelope && Object.hasOwn(envelope, "explicitSpaces");
    const legacy = envelope && Object.hasOwn(envelope, "legacyAnsiPadding");
    objectKeys(envelope, ["format", "version", "state", ...(marked ? ["explicitSpaces"] : []), ...(legacy ? ["legacyAnsiPadding"] : [])]);
    if (![1, PROJECT_VERSION, SUPPLEMENT_PROJECT_VERSION, OBSERVED_PROJECT_VERSION].includes(envelope.version)) fail("UNSUPPORTED_VERSION", "Unsupported editable project version");
    if (envelope.format !== "moeB5ius-experiment") fail("INVALID_PROJECT", "Not a LunaGlyph editable project");
    if ((marked && envelope.version === 1) || (legacy && (!marked || envelope.legacyAnsiPadding !== true))) {
        fail("INVALID_PROJECT", "Invalid ANSI space metadata");
    }
    let state = envelope.state;
    validateProjectState(state, undefined, envelope.version);
    if (marked && envelope.explicitSpaces !== "") {
        const length = Math.ceil(state.cells.length / 8);
        const encoded = envelope.explicitSpaces;
        if (typeof encoded !== "string" || encoded.length !== Math.ceil(length / 3) * 4) {
            fail("INVALID_PROJECT", "Invalid explicit space bitmap");
        }
        const spaces = Buffer.from(encoded, "base64");
        if (spaces.length !== length || spaces.toString("base64") !== encoded) fail("INVALID_PROJECT", "Invalid explicit space bitmap");
        for (let index = 0; index < spaces.length * 8; index++) {
            if (!(spaces[index >> 3] & (1 << (index % 8)))) continue;
            const cell = state.cells[index];
            if (cell?.bytes?.length !== 1 || cell.bytes[0] !== 32) fail("INVALID_PROJECT", "Invalid explicit space cell");
            cell.explicitSpace = true;
        }
    }
    if (!marked || legacy) state.legacyAnsiPadding = true;
    if (envelope.version === 1) state = {...state, cells: state.cells.map(cell => ({...cell, blink: false}))};
    // Resource availability never substitutes for structural/source validation.
    const resources = profileResolver(freeze(structuredClone(state))) || {};
    if (typeof resources !== "object" || resources.then) fail("INVALID_PROJECT", "Codec resolver must return synchronous resources");
    const blockedReasons = [];
    const profile = resources.profile, font = resources.font, r = state.rendering;
    if (!profile) blockedReasons.push("PROFILE_UNAVAILABLE");
    else if (profile.id !== state.profileId || profile.fingerprint !== state.profileHash) blockedReasons.push("PROFILE_MISMATCH");
    else validateState(state, profile);
    const availableSupplement = resources.rendering?.supplement;
    if (!font || (r.supplement && !availableSupplement)) blockedReasons.push("FONT_UNAVAILABLE");
    else if (font.fontHash !== r.fontHash || font.faceIndex !== r.faceIndex || !sameSupplement(r.supplement, availableSupplement)) blockedReasons.push("FONT_MISMATCH");
    if (!resources.runtimeFingerprint) blockedReasons.push("RUNTIME_UNAVAILABLE");
    else if (resources.runtimeFingerprint !== r.runtimeFingerprint) blockedReasons.push("RUNTIME_MISMATCH");
    const palette = ["000000", "800000", "008000", "808000", "000080", "800080", "008080", "c0c0c0", "808080", "ff0000", "00ff00", "ffff00", "0000ff", "ff00ff", "00ffff", "ffffff"];
    const supported = r.id === "converter-canvas-v1" || r.id === OBSERVED_RENDERING_ID || (r.id === SUPPLEMENT_RENDERING_ID &&
        r.supplement.policyId === SUPPLEMENT_POLICY_ID && r.supplement.baselinePx === SUPPLEMENT_BASELINE_PX);
    if (!supported || r.geometryVersion !== "converter-shapes-v1" || r.cellWidth !== 10 || r.cellHeight !== 20 || r.fontSize !== 20 || r.baselinePx !== 17 || r.palette.some((c, i) => c.toLowerCase() !== palette[i])) blockedReasons.push("RENDERING_UNSUPPORTED");
    return {state: freeze(state), blockedReasons: freeze(blockedReasons)};
}
module.exports = {encodeProject, decodeProject, PROJECT_VERSION, MAX_PROJECT_BYTES, projectVersionFor};
