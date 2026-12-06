const {captureState} = require("./model");
const {geometricMask} = require("./geometry");
const {fail} = require("./util");
const {encodePng} = require("./png-encode");
const {SUPPLEMENT_RENDERING_ID, supplementDescriptor, supplementIdentityFor, sameSupplement} = require("./supplement-policy");
const {OBSERVED_RENDERING_ID, compatibleMapping, observedPolicy, observedGlyphFor, observedDescriptor, usesPttDigitMapping, candidateBaseMatches, PRIVATE_SLOTS_POLICY_ID, isPrivateSlot, isRetiredPrivatePair} = require("./supplement-policy");

const palette = ["000000", "800000", "008000", "808000", "000080", "800080", "008080", "c0c0c0", "808080", "ff0000", "00ff00", "ffff00", "0000ff", "ff00ff", "00ffff", "ffffff"];
const EAGER_CELLS = 24_000, BAND_ROWS = 16;

function createRenderer({profile, font, supplement, observedGlyphFonts, canvasFactory = () => document.createElement("canvas")}) {
    const policy=observedGlyphFonts ? observedPolicy(observedGlyphFonts.policyId) : null;
    if(!compatibleMapping(policy?.policyId,profile.id,profile.fingerprint)) fail("RESOURCE_MISMATCH","Incompatible observed glyph mapping");
    if(usesPttDigitMapping(policy?.policyId)&&!candidateBaseMatches(font.fontHash,font.faceIndex))
        fail("RESOURCE_MISMATCH","Candidate requires the pinned UMing base face");
    if (observedGlyphFonts && (!policy || supplement || Object.entries(policy.hashes).some(([role,hash])=>
        observedGlyphFonts[role]?.fontHash!==hash || observedGlyphFonts[role].faceIndex!==0) ||
        policy.pairs.some(([a,b,u,role])=>{
            const entry=profile.lookup([a,b]);
            return entry?.unicode!==u || entry.width!==2 || !observedGlyphFonts[role].hasGlyph(u);
        }))) fail("RESOURCE_MISMATCH", "Observed glyph batch requires exact pairs and verified faces");
    const renderingId = observedGlyphFonts ? OBSERVED_RENDERING_ID : supplement ? SUPPLEMENT_RENDERING_ID : "converter-canvas-v1";
    const descriptor = policy ? observedDescriptor(observedGlyphFonts,policy.policyId) : supplement ? supplementDescriptor(supplement) : undefined;
    if (supplement && [[0x93,0x49],[0xc8,0xbe]].some(bytes => {
        const expected = supplementIdentityFor(bytes);
        return profile.lookup(bytes)?.unicode !== expected || !supplement.hasGlyph(expected);
    })) fail("RESOURCE_MISMATCH", "Supplement requires the verified Big5 pair identities");
    let revision = 0;
    const masks = new Map();
    const canvas = (width, height) => {
        const c = canvasFactory(); c.width = width; c.height = height;
        if (!c.getContext("2d")) fail("RENDER_FAILED", "Canvas 2D context unavailable");
        return c;
    };
    function validateRendering(r) {
        if (!r || r.fontHash !== font.fontHash || r.faceIndex !== font.faceIndex) fail("RESOURCE_MISMATCH", "Rendering requires a different pinned font face");
        if (r.id !== renderingId || !sameSupplement(r.supplement, descriptor)) fail("RESOURCE_MISMATCH", "Rendering requires an exact supplement configuration");
        if (r.cellWidth !== 10 || r.cellHeight !== 20 || r.fontSize !== 20 ||
            r.geometryVersion !== "converter-shapes-v1" || !Number.isFinite(r.baselinePx) || r.baselinePx < 0 || r.baselinePx > 20 ||
            !Array.isArray(r.palette) || r.palette.length !== 16 || r.palette.some((color, i) => typeof color !== "string" || color.toLowerCase() !== palette[i])) fail("INVALID_RENDERING", "Unsupported rendering profile");
    }
    function eligibleGlyph(entry,bytes) {
        if (policy) {
            const candidate=observedGlyphFor(bytes,policy.pairs);
            if (candidate?.unicode===entry.unicode) return {face:observedGlyphFonts[candidate.face],baselinePx:candidate.baselinePx,fontSize:candidate.fontSize ?? 20};
        }
        if (supplement && supplementIdentityFor(bytes) === entry.unicode) return {face:supplement,baselinePx:descriptor.baselinePx};
        return null;
    }
    function glyphStatus(bytes) {
        const entry = profile.lookup(bytes);
        if (!entry) fail("INVALID_INPUT", "Character is outside the active profile");
        const available = !isRetiredPrivatePair(entry) &&
            (isPrivateSlot(policy?.policyId,entry) || !!geometricMask(entry.unicode, entry.width * 10, 20) || font.hasGlyph(entry.unicode) || !!eligibleGlyph(entry, bytes));
        return Object.freeze({available, reason: available ? null : "MISSING_GLYPH"});
    }
    const blankPrivateMask = new Uint8Array(20 * 20);
    function maskFor(entry, r, bytes) {
        if (isPrivateSlot(policy?.policyId,entry) ||
            (policy?.policyId === PRIVATE_SLOTS_POLICY_ID && isRetiredPrivatePair(entry))) return blankPrivateMask;
        const glyphWidth = entry.width * 10;
        // Faces are fixed per renderer. The pair-policy bit separates eligible
        // entries from identical Unicode aliases that must not use the supplement.
        const eligible = eligibleGlyph(entry, bytes);
        const key = `${r.baselinePx}:${glyphWidth}:${eligible?.face.family ?? ""}:${eligible?.baselinePx ?? ""}:${eligible?.fontSize ?? 20}:${entry.unicode}`;
        let mask = masks.get(key);
        if (!mask) {
            mask = geometricMask(entry.unicode, glyphWidth, 20);
            if (!mask) {
                const face = font.hasGlyph(entry.unicode) ? font : eligible?.face;
                if (!face) fail("MISSING_GLYPH", "Pinned face lacks a supported character");
                const baseline = face === font ? r.baselinePx : eligible.baselinePx;
                const glyph = canvas(glyphWidth, 20), g = glyph.getContext("2d");
                g.font = `${face === font ? 20 : eligible.fontSize ?? 20}px "${face.family}"`; g.textBaseline = "alphabetic";
                g.fillStyle = "#ffffff"; g.fillText(entry.unicode, 0, baseline);
                const rgba = g.getImageData(0, 0, glyphWidth, 20).data;
                mask = Uint8Array.from({length: glyphWidth * 20}, (_, i) => rgba[i * 4 + 3]);
            }
            masks.set(key, mask);
        }
        return mask;
    }
    const colorsFor = r => r.palette.map(hex => [0, 2, 4].map(offset => parseInt(hex.slice(offset, offset + 2), 16)));
    function paintGlyph(image, width, x, y, entry, attrs, r, colors, bytes) {
        const glyphWidth = entry.width * 10, mask = maskFor(entry, r, bytes);
        for (let gy = 0; gy < 20; gy++) for (let gx = 0; gx < glyphWidth; gx++) {
            const half = Math.floor(gx / 10), cell = attrs[half];
            const bg = colors[cell.bg], fg = colors[cell.fg], alpha = mask[gy * glyphWidth + gx];
            const pos = ((y * 20 + gy) * width + x * 10 + gx) * 4;
            for (let channel = 0; channel < 3; channel++) image.data[pos + channel] = Math.round((fg[channel] * alpha + bg[channel] * (255 - alpha)) / 255);
            image.data[pos + 3] = 255;
        }
    }
    function rasterRows(state, data, rowStart, rowCount, colors) {
        const width = state.columns * 10;
        const tiles = new Map();
        for (let y = rowStart; y < rowStart + rowCount; y++) {
            for (let x = 0; x < state.columns; x++) {
                const owner = y * state.columns + x, cell = state.cells[owner];
                if (cell.owner !== owner) continue;
                const trail = cell.bytes.length === 2 ? state.cells[owner + 1] : null;
                const key = ((cell.bytes[0] * 256 + (cell.bytes[1] ?? 0)) * 128 + cell.fg * 8 + cell.bg) * 128 +
                    (trail ? trail.fg * 8 + trail.bg : 0);
                let lines = tiles.get(key);
                if (!lines) {
                    const entry = profile.lookup(cell.bytes), tileWidth = entry.width * 10;
                    const tile = new Uint8ClampedArray(tileWidth * 20 * 4);
                    paintGlyph({data: tile}, tileWidth, 0, 0, entry, trail ? [cell, trail] : [cell], state.rendering, colors, cell.bytes);
                    lines = Array.from({length: 20}, (_, py) => tile.subarray(py * tileWidth * 4, (py + 1) * tileWidth * 4));
                    if (tiles.size === 2048) tiles.clear();
                    tiles.set(key, lines);
                }
                for (let py = 0; py < 20; py++) {
                    const dest = (((y - rowStart) * 20 + py) * width + x * 10) * 4;
                    data.data.set(lines[py], dest);
                }
            }
        }
    }
    function paintBand(state, rowStart, rowCount, colors, hasBlink) {
        const width = state.columns * 10;
        const visible = canvas(width, rowCount * 20), ctx = visible.getContext("2d");
        const image = ctx.createImageData(width, rowCount * 20);
        rasterRows(state, image, rowStart, rowCount, colors);
        ctx.putImageData(image, 0, 0);
        if (!hasBlink) return {visible, hidden: null};
        const hidden = canvas(width, rowCount * 20);
        for (let y = rowStart; y < rowStart + rowCount; y++) for (let x = 0; x < state.columns; x++) {
            const cell = state.cells[y * state.columns + x];
            if (!cell.blink) continue;
            const bg = colors[cell.bg];
            for (let py = 0; py < 20; py++) for (let px = 0; px < 10; px++) {
                const offset = (((y - rowStart) * 20 + py) * width + x * 10 + px) * 4;
                for (let channel = 0; channel < 3; channel++) image.data[offset + channel] = bg[channel];
            }
        }
        hidden.getContext("2d").putImageData(image, 0, 0);
        return {visible, hidden};
    }
    function thumbnail(state, scale, colors, glyphMasks) {
        const width = Math.max(1, Math.round(state.columns * 10 / scale));
        const height = Math.max(1, Math.round(state.rows * 20 / scale));
        const preview = canvas(width, height), ctx = preview.getContext("2d");
        const image = ctx.createImageData(width, height);
        for (let y = 0; y < height; y++) {
            const py = Math.min(state.rows * 20 - 1, Math.floor((y + 0.5) * scale));
            const row = Math.floor(py / 20) * state.columns;
            for (let x = 0; x < width; x++) {
                const px = Math.min(state.columns * 10 - 1, Math.floor((x + 0.5) * scale));
                const cell = state.cells[row + Math.floor(px / 10)];
                const bytes = state.cells[cell.owner].bytes;
                const mask = glyphMasks.get(bytes[0] * 256 + (bytes[1] ?? 0));
                const alpha = mask[(py % 20) * bytes.length * 10 + px - (cell.owner % state.columns) * 10];
                const fg = colors[cell.fg], bg = colors[cell.bg], offset = (y * width + x) * 4;
                for (let channel = 0; channel < 3; channel++) {
                    image.data[offset + channel] = Math.round((fg[channel] * alpha + bg[channel] * (255 - alpha)) / 255);
                }
                image.data[offset + 3] = 255;
            }
        }
        ctx.putImageData(image, 0, 0);
        preview.style.width = `${state.columns * 10 / scale}px`;
        preview.style.height = `${state.rows * 20 / scale}px`;
        return preview;
    }
    async function renderGlyph(request) {
        const originalAttrs = request?.attrs;
        if (!Array.isArray(originalAttrs) || ![1, 2].includes(originalAttrs.length) ||
            Array.from({length: originalAttrs.length}, (_, i) => Object.getOwnPropertyDescriptor(originalAttrs, String(i))).some(d => !d || !Object.hasOwn(d, "value"))) fail("INVALID_INPUT", "Invalid glyph preview attributes");
        for (const a of originalAttrs) {
            const keys = ["fg", "bg", ...(a && Object.hasOwn(a, "blink") ? ["blink"] : [])];
            if (!a || typeof a !== "object" || Reflect.ownKeys(a).length !== keys.length ||
                !keys.every(key => { const d = Object.getOwnPropertyDescriptor(a, key); return d?.enumerable && Object.hasOwn(d, "value"); }) ||
                (keys.length === 3 && typeof a.blink !== "boolean")) fail("INVALID_INPUT", "Invalid glyph preview attributes");
        }
        const {bytes, rendering: r, attrs} = structuredClone(request);
        const entry = profile.lookup(bytes);
        if (!entry || !Array.isArray(attrs) || attrs.length !== entry.width ||
            Array.from({length: attrs.length}, (_, i) => attrs[i]).some(a => !a || !Object.hasOwn(a, "fg") || !Object.hasOwn(a, "bg") || !Number.isInteger(a.fg) || a.fg < 0 || a.fg > 15 || !Number.isInteger(a.bg) || a.bg < 0 || a.bg > 7)) fail("INVALID_INPUT", "Invalid glyph preview attributes");
        validateRendering(r);
        // This yield and painting share masks, never artwork's request revision.
        await Promise.resolve();
        const width = entry.width * 10, c = canvas(width, 20), ctx = c.getContext("2d");
        const image = ctx.createImageData(width, 20);
        paintGlyph(image, width, 0, 0, entry, attrs, r, colorsFor(r), bytes);
        ctx.putImageData(image, 0, 0);
        return {canvas: c, width, height: 20};
    }
    async function render(state) {
        const requested = ++revision;
        state = captureState(state, profile);
        validateRendering(state.rendering);
        // Yield before painting so superseded requests cannot publish stale canvases.
        await Promise.resolve();
        if (requested !== revision) fail("STALE_RENDER", "A newer render superseded this revision");
        const r = state.rendering, width = state.columns * 10, height = state.rows * 20;
        const colors = colorsFor(r);
        const hasBlink = state.cells.some(cell => cell.blink);
        const canvases = [], hiddenCanvases = hasBlink ? [] : null;
        if (state.cells.length > EAGER_CELLS || (state.rows > 300 && height * 260 / width > 2600)) {
            // Validate every used glyph before a session commits, including
            // glyphs outside the viewport. Pixel buffers are built on demand.
            const glyphMasks = new Map();
            for (const cell of state.cells) {
                if (cell.bytes === null) continue;
                const bytes = cell.bytes, key = bytes[0] * 256 + (bytes[1] ?? 0);
                if (!glyphMasks.has(key)) glyphMasks.set(key, maskFor(profile.lookup(bytes), r, bytes));
            }
            const previewScale = Math.max(width / 260, height / 2600);
            return {revision: requested, canvases, hiddenCanvases, hasBlink, width, height, previewScale,
                bandRows: BAND_ROWS,
                paintBand: row => paintBand(state, row, Math.min(BAND_ROWS, state.rows - row), colors, hasBlink),
                paintThumbnail: () => thumbnail(state, previewScale, colors, glyphMasks)};
        }
        for (let rowStart = 0; rowStart < state.rows; rowStart += 100) {
            const rowCount = Math.min(100, state.rows - rowStart);
            const {visible, hidden} = paintBand(state, rowStart, rowCount, colors, hasBlink);
            canvases.push(visible);
            if (hidden) hiddenCanvases.push(hidden);
        }
        return {revision: requested, canvases, hiddenCanvases, hasBlink, width, height};
    }
    async function exportPng(state) {
        const requested = ++revision;
        state = captureState(state, profile);
        validateRendering(state.rendering);
        const width = state.columns * 10, height = state.rows * 20, colors = colorsFor(state.rendering);
        function* strips() {
            for (let row = 0; row < state.rows; row += 8) {
                if (requested !== revision) fail("STALE_RENDER", "A newer render superseded PNG export");
                const count = Math.min(8, state.rows - row);
                const data = new Uint8ClampedArray(width * count * 20 * 4);
                rasterRows(state, {data}, row, count, colors);
                yield data;
            }
        }
        let bytes;
        try {
            bytes = await encodePng(width, height, strips());
        } catch (error) {
            if (requested !== revision) fail("STALE_RENDER", "A newer render superseded PNG export");
            if (["MISSING_GLYPH", "RENDER_FAILED"].includes(error.code)) throw error;
            fail("PNG_FAILED", `PNG encoding failed: ${error.message}`);
        }
        if (requested !== revision) fail("STALE_RENDER", "A newer render superseded PNG export");
        return new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    }
    return Object.freeze({render, exportPng, glyphStatus, renderGlyph});
}
module.exports = {createRenderer};
