"use strict";
const {geometricMask} = require("./geometry");
const {fail, freeze} = require("./util");
const {types: {isProxy}} = require("node:util");

const horizontal = "▁▂▃▄▅▆▇█▔￣";
const vertical = "▏▎▍▌▋▊▉█▕";
const repertoires = new WeakMap();
const isHorizontal = edge => edge === "top" || edge === "bottom";
const acceptsStairGlyph = glyph => glyph.length === 1 && (horizontal + vertical).includes(glyph);
const isEditableStairGlyph = glyph => glyph !== "￣" && acceptsStairGlyph(glyph);

function captureStairOptions(options) {
    if (!options || isProxy(options) || ![Object.prototype, null].includes(Object.getPrototypeOf(options))) fail("INVALID_COMMAND", "Expected Stair Step options");
    const fields = Object.getOwnPropertyDescriptors(options);
    const keys = Object.hasOwn(fields, "triangles") ? ["edge", "step", "triangles"] : ["edge", "step"];
    if (Reflect.ownKeys(fields).length !== keys.length || !keys.every(key => fields[key]?.enumerable && Object.hasOwn(fields[key], "value"))) {
        fail("INVALID_COMMAND", "Invalid Stair Step fields");
    }
    const {edge, step} = {edge: fields.edge.value, step: fields.step.value};
    if (!["top", "bottom", "left", "right"].includes(edge) || typeof step !== "boolean") fail("INVALID_COMMAND", "Invalid Stair Step edge or increment");
    if (fields.triangles && typeof fields.triangles.value !== "boolean") fail("INVALID_COMMAND", "Invalid Triangles setting");
    return freeze({edge, step, ...(fields.triangles && {triangles: fields.triangles.value})});
}

function stairRepertoire(profile, geometryVersion) {
    if (!repertoires.has(profile)) repertoires.set(profile, new Map());
    const versions = repertoires.get(profile);
    if (!versions.has(geometryVersion)) {
        const entries = profile.entries()
            .filter(entry => entry.width === 2 && acceptsStairGlyph(entry.unicode))
            .map(entry => ({glyph: entry.unicode, bytes: [...entry.bytes],
                mask: geometricMask(entry.unicode, 20, 20, geometryVersion)}))
            .filter(entry => entry.mask);
        // Both overlines have the same mask. Prefer the block glyph so a
        // later stroke can edit it without treating typed punctuation as art.
        const blockOverline = entries.some(entry => entry.glyph === "▔");
        versions.set(geometryVersion, entries.filter(entry => !blockOverline || entry.glyph !== "￣"));
    }
    return versions.get(geometryVersion);
}

function stairAvailable(profile, geometryVersion, edge) {
    return stairRepertoire(profile, geometryVersion).some(({glyph}) => glyph !== "█" &&
        (isHorizontal(edge) ? horizontal : vertical).includes(glyph));
}

function stairPaint(profile, geometryVersion, options, target, ownerX, previous) {
    const {edge, step} = options;
    const h = isHorizontal(edge), forward = edge === "top" || edge === "left";
    const halfX = target.x - ownerX, halfY = target.hy % 2;
    const position = h ? target.pixelY : halfX * 10 + target.pixelX;
    const depth = forward ? position + 1 : 20 - position;
    const repertoire = stairRepertoire(profile, geometryVersion);
    const axis = repertoire.filter(({glyph}) => (h ? horizontal : vertical).includes(glyph));

    // With split colour, a half-height block can paint exactly one column.
    let closest = !h && step && depth === 10 ? 10 : 0;
    let error = closest ? 0 : Infinity;
    for (const {mask} of axis) {
        let size = 0;
        for (let i = 0; i < 20; i++) size += Number(!!mask[h ? i * 20 : i]);
        // For a strip anchored at the other edge, paint its complement.
        if (size !== 20 && !!mask[0] !== forward) size = 20 - size;
        const distance = Math.abs(depth - size);
        if (size && (distance < error || distance === error && size < closest)) {
            closest = size; error = distance;
        }
    }
    const part = step ? (h ? halfX : halfY) : 0;
    if (previous && previous.depths[part] >= closest) return {unchanged: true};
    const depths = previous ? [...previous.depths] : [0, 0];
    depths[part] = closest;
    return {depths, paint: stairPixels(edge, step, depths), candidates: step ? repertoire : axis, axis};
}

function stairPixels(edge, step, depths) {
    const h = isHorizontal(edge), forward = edge === "top" || edge === "left";
    const paint = new Uint8Array(400);
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
        const depth = depths[step ? Math.floor((h ? x : y) / 10) : 0];
        const coordinate = h ? y : x;
        if (forward ? coordinate < depth : coordinate >= 20 - depth) paint[y * 20 + x] = 1;
    }
    return paint;
}

function validateStairPixels({hy, pixelX, pixelY}) {
    if (!Number.isInteger(pixelX) || pixelX < 0 || pixelX >= 10 ||
        !Number.isInteger(pixelY) || pixelY < 0 || pixelY >= 20 || Math.floor(pixelY / 10) !== hy % 2) {
        fail("INVALID_COMMAND", "Invalid Stair Step pixel");
    }
}

function captureStairTangent(value) {
    if (!Array.isArray(value) || isProxy(value) || Object.getPrototypeOf(value) !== Array.prototype) fail("INVALID_COMMAND", "Invalid Stair Step tangent");
    const fields = Object.getOwnPropertyDescriptors(value);
    const dx = fields[0]?.value, dy = fields[1]?.value;
    if (Reflect.ownKeys(fields).length !== 3 || fields.length.value !== 2 ||
        !Number.isFinite(dx) || !Number.isFinite(dy) || Math.max(Math.abs(dx), Math.abs(dy)) !== 1) fail("INVALID_COMMAND", "Invalid Stair Step tangent");
    return [dx, dy];
}

module.exports = {isEditableStairGlyph, captureStairOptions, isHorizontal, stairAvailable, stairPaint, stairPixels, validateStairPixels, captureStairTangent};
