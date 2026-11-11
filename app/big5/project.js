const {validateState} = require("./model");
const {fail, freeze, hash, parseJson} = require("./util");
const MAX_PROJECT_BYTES = 16 * 1024 * 1024;
const PROJECT_VERSION = 2;
const digest = value => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
const identifier = value => typeof value === "string" && /^[a-z0-9-]{1,80}$/.test(value);

function objectKeys(value, expected) {
    if (!value || typeof value !== "object" || Array.isArray(value) ||
        Object.keys(value).length !== expected.length || expected.some(key => !Object.hasOwn(value, key))) fail("INVALID_PROJECT", "Unexpected or incomplete object fields");
}

function validateProjectState(state, profile, version = PROJECT_VERSION) {
    objectKeys(state, ["columns", "rows", "cells", "profileId", "profileHash", "rendering", "source"]);
    if (!identifier(state.profileId) || !digest(state.profileHash)) fail("INVALID_PROJECT", "Invalid mapping metadata");
    if (!Array.isArray(state.cells)) fail("INVALID_PROJECT", "Invalid cell grid");
    for (const cell of state.cells) objectKeys(cell, ["owner", "bytes", "fg", "bg", ...(version === 2 ? ["blink"] : [])]);
    // Validate the exact old shape before adding any canonical fields.
    if (version === 1) state = {...state, cells: state.cells.map(cell => ({...cell, blink: false}))};
    validateState(state, profile);
    const r = state.rendering;
    objectKeys(r, ["id", "fontHash", "faceIndex", "cellWidth", "cellHeight", "fontSize", "baselinePx", "palette", "geometryVersion", "runtimeFingerprint"]);
    if (!identifier(r.id) || !identifier(r.geometryVersion) || !digest(r.fontHash) || !Number.isInteger(r.faceIndex) || r.faceIndex < 0 || r.faceIndex > 255 ||
        !Number.isInteger(r.cellWidth) || r.cellWidth < 1 || r.cellWidth > 100 || !Number.isInteger(r.cellHeight) || r.cellHeight < 1 || r.cellHeight > 100 ||
        !Number.isFinite(r.fontSize) || r.fontSize <= 0 || r.fontSize > 100 || !Number.isFinite(r.baselinePx) || r.baselinePx < 0 || r.baselinePx > 100 ||
        !Array.isArray(r.palette) || r.palette.length !== 16 || Array.from(r.palette).some(color => typeof color !== "string" || !/^[0-9a-f]{6}$/i.test(color)) ||
        typeof r.runtimeFingerprint !== "string" || !/^[\x20-\x7e]{1,160}$/.test(r.runtimeFingerprint)) fail("INVALID_PROJECT", "Invalid rendering metadata");
    if (state.source !== null) {
        const source = state.source;
        objectKeys(source, ["bytesBase64", "sha256", "importProfileId", "diagnostics"]);
        if (typeof source.bytesBase64 !== "string" || source.bytesBase64.length > Math.ceil(2 * 1024 * 1024 / 3) * 4 ||
            !/^[A-Za-z0-9+/]*={0,2}$/.test(source.bytesBase64) || !digest(source.sha256) || source.importProfileId !== state.profileId ||
            !Array.isArray(source.diagnostics) || source.diagnostics.length > 100 || Array.from(source.diagnostics).some(d => typeof d !== "string" || d.length > 1024)) fail("INVALID_PROJECT", "Invalid original-source metadata");
        const bytes = Buffer.from(source.bytesBase64, "base64");
        if (bytes.length > 2 * 1024 * 1024 || bytes.toString("base64") !== source.bytesBase64 || hash(bytes) !== source.sha256) fail("INVALID_PROJECT", "Original-source integrity mismatch");
    }
}

function encodeProject(state, profile) {
    if (!profile || typeof profile.lookup !== "function") fail("INVALID_PROJECT", "Encoding requires the exact mapping profile");
    validateProjectState(state, profile);
    const bytes = Buffer.from(JSON.stringify({format: "moeB5ius-experiment", version: PROJECT_VERSION, state}), "utf8");
    if (bytes.length > MAX_PROJECT_BYTES) fail("RESOURCE_LIMIT", "Project exceeds 16 MiB");
    return bytes;
}

function decodeProject(bytes, profileResolver = () => null) {
    if (!(bytes instanceof Uint8Array)) fail("INVALID_PROJECT", "Project requires UTF-8 bytes");
    const envelope = parseJson(bytes, MAX_PROJECT_BYTES);
    objectKeys(envelope, ["format", "version", "state"]);
    if (![1, PROJECT_VERSION].includes(envelope.version)) fail("UNSUPPORTED_VERSION", "Unsupported editable project version");
    if (envelope.format !== "moeB5ius-experiment") fail("INVALID_PROJECT", "Not a MoeB5ius experiment project");
    let state = envelope.state;
    validateProjectState(state, undefined, envelope.version);
    if (envelope.version === 1) state = {...state, cells: state.cells.map(cell => ({...cell, blink: false}))};
    // Resource availability never substitutes for structural/source validation.
    const resources = profileResolver(freeze(structuredClone(state))) || {};
    if (typeof resources !== "object" || resources.then) fail("INVALID_PROJECT", "Codec resolver must return synchronous resources");
    const blockedReasons = [];
    const profile = resources.profile, font = resources.font, r = state.rendering;
    if (!profile) blockedReasons.push("PROFILE_UNAVAILABLE");
    else if (profile.id !== state.profileId || profile.fingerprint !== state.profileHash) blockedReasons.push("PROFILE_MISMATCH");
    else validateState(state, profile);
    if (!font) blockedReasons.push("FONT_UNAVAILABLE");
    else if (font.fontHash !== r.fontHash || font.faceIndex !== r.faceIndex) blockedReasons.push("FONT_MISMATCH");
    if (!resources.runtimeFingerprint) blockedReasons.push("RUNTIME_UNAVAILABLE");
    else if (resources.runtimeFingerprint !== r.runtimeFingerprint) blockedReasons.push("RUNTIME_MISMATCH");
    const palette = ["000000", "800000", "008000", "808000", "000080", "800080", "008080", "c0c0c0", "808080", "ff0000", "00ff00", "ffff00", "0000ff", "ff00ff", "00ffff", "ffffff"];
    if (r.id !== "converter-canvas-v1" || r.geometryVersion !== "converter-shapes-v1" || r.cellWidth !== 10 || r.cellHeight !== 20 || r.fontSize !== 20 || r.baselinePx !== 17 || r.palette.some((c, i) => c.toLowerCase() !== palette[i])) blockedReasons.push("RENDERING_UNSUPPORTED");
    return {state: freeze(state), blockedReasons: freeze(blockedReasons)};
}
module.exports = {encodeProject, decodeProject, PROJECT_VERSION};
