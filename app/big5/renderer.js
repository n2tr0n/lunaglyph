const {captureState} = require("./model");
const {geometricMask, sharpDrawingMask, CONVERTER_GEOMETRY, SHARP_DRAWING_GEOMETRY, PTT_DRAWING_GEOMETRY} = require("./geometry");
const {fail} = require("./util");
const {encodePng} = require("./png-encode");
const {blockPaint} = require("./ansi-smoothing");
const {SUPPLEMENT_RENDERING_ID, supplementDescriptor, supplementIdentityFor, sameSupplement} = require("./supplement-policy");
const {OBSERVED_RENDERING_ID, compatibleMapping, observedPolicy, observedGlyphFor, observedDescriptor, usesPttDigitMapping, candidateBaseMatches, PRIVATE_SLOTS_POLICY_ID, isPrivateSlot, isRetiredPrivatePair} = require("./supplement-policy");

const palette = ["000000", "800000", "008000", "808000", "000080", "800080", "008080", "c0c0c0", "808080", "ff0000", "00ff00", "ffff00", "0000ff", "ff00ff", "00ffff", "ffffff"];
const EAGER_CELLS = 24_000, BAND_ROWS = 16, EAGER_BAND_ROWS = 100;

function createRenderer({profile, font, supplement, observedGlyphFonts, geometryVersion = CONVERTER_GEOMETRY, canvasFactory = () => document.createElement("canvas")}) {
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
    let revision = 0, stairPreviewRevision = 0;
    const masks = new Map(), ramps = new Map();
    let display = {smoothAnsiArt: false, smoothText: true};
    const blinkCounts = new WeakMap();
    let previewThumbnailBase;
    const canvas = (width, height) => {
        const c = canvasFactory(); c.width = width; c.height = height;
        if (!c.getContext("2d")) fail("RENDER_FAILED", "Canvas 2D context unavailable");
        return c;
    };
    function validateRendering(r) {
        if (!r || r.fontHash !== font.fontHash || r.faceIndex !== font.faceIndex) fail("RESOURCE_MISMATCH", "Rendering requires a different pinned font face");
        if (r.id !== renderingId || !sameSupplement(r.supplement, descriptor)) fail("RESOURCE_MISMATCH", "Rendering requires an exact supplement configuration");
        if (r.cellWidth !== 10 || r.cellHeight !== 20 || r.fontSize !== 20 ||
            r.geometryVersion !== geometryVersion || !Number.isFinite(r.baselinePx) || r.baselinePx < 0 || r.baselinePx > 20 ||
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
    function drawingMask(entry) {
        const width = entry.width * 10;
        return geometricMask(entry.unicode, width, 20, geometryVersion) ??
            (geometryVersion === SHARP_DRAWING_GEOMETRY || geometryVersion === PTT_DRAWING_GEOMETRY ?
                sharpDrawingMask(entry.unicode, width, 20, geometryVersion) : null);
    }
    function asciiLowLineMask() {
        // The pinned ptt-term raster has a solid core on the bottom row,
        // with softer end pixels and a lighter fringe above it.
        const mask = new Uint8Array(200);
        mask.fill(97, 180, 190);
        mask[180] = mask[189] = 64;
        mask.fill(255, 190);
        mask[190] = mask[199] = 168;
        return mask;
    }
    function glyphStatus(bytes) {
        const entry = profile.lookup(bytes);
        if (!entry) fail("INVALID_INPUT", "Character is outside the active profile");
        const available = !isRetiredPrivatePair(entry) &&
            (isPrivateSlot(policy?.policyId,entry) || !!drawingMask(entry) || font.hasGlyph(entry.unicode) || !!eligibleGlyph(entry, bytes));
        return Object.freeze({available, reason: available ? null : "MISSING_GLYPH"});
    }
    const blankPrivateMask = new Uint8Array(20 * 20);
    function maskFor(entry, r, bytes, smoothText) {
        if (isPrivateSlot(policy?.policyId,entry) ||
            (policy?.policyId === PRIVATE_SLOTS_POLICY_ID && isRetiredPrivatePair(entry))) return blankPrivateMask;
        const glyphWidth = entry.width * 10;
        // Faces are fixed per renderer. The pair-policy bit separates eligible
        // entries from identical Unicode aliases that must not use the supplement.
        const eligible = eligibleGlyph(entry, bytes);
        const key = `${smoothText}:${r.baselinePx}:${glyphWidth}:${eligible?.face.family ?? ""}:${eligible?.baselinePx ?? ""}:${eligible?.fontSize ?? 20}:${entry.unicode}`;
        let mask = masks.get(key);
        if (!mask) {
            const lowLine = entry.unicode === "_" && geometryVersion === PTT_DRAWING_GEOMETRY;
            const drawing = drawingMask(entry);
            mask = lowLine ? asciiLowLineMask() : drawing;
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
            if (!drawing && !smoothText) mask = mask.map(alpha => alpha >= 128 ? 255 : 0);
            masks.set(key, mask);
        }
        return mask;
    }
    const colorsFor = r => r.palette.map(hex => [0, 2, 4].map(offset => parseInt(hex.slice(offset, offset + 2), 16)));
    function artworkPaint(state, read, entry, x, y, cell, mode) {
        const mask = maskFor(entry, state.rendering, cell.bytes, mode.smoothText);
        return (mode.smoothAnsiArt && blockPaint(state, read, profile.lookup, entry, x, y, mask, ramps)) || {mask};
    }
    function paintGlyph(image, width, x, y, glyphWidth, attrs, colors, mask, foreground) {
        for (let gy = 0; gy < 20; gy++) for (let gx = 0; gx < glyphWidth; gx++) {
            const half = Math.floor(gx / 10), cell = attrs[half];
            const sample = gy * glyphWidth + gx;
            const bg = colors[cell.bg], fg = colors[foreground?.[sample]] ?? colors[cell.fg], alpha = mask[sample];
            const pos = ((y * 20 + gy) * width + x * 10 + gx) * 4;
            for (let channel = 0; channel < 3; channel++) image.data[pos + channel] = Math.round((fg[channel] * alpha + bg[channel] * (255 - alpha)) / 255);
            image.data[pos + 3] = 255;
        }
    }
    function rasterRows(state, data, rowStart, rowCount, colors, mode, left = 0, right = state.columns, read = index => state.cells[index]) {
        const width = (right - left) * 10;
        const tiles = new Map(), maskIds = new Map();
        for (let y = rowStart; y < rowStart + rowCount; y++) {
            for (let x = left; x < right; x++) {
                const owner = y * state.columns + x, cell = read(owner);
                if (cell.owner !== owner) continue;
                const trail = cell.bytes.length === 2 ? read(owner + 1) : null;
                const paint = mode.smoothAnsiArt ? artworkPaint(state, read, profile.lookup(cell.bytes), x, y, cell, mode) : null;
                const mask = paint?.mask;
                if (mask && !maskIds.has(mask)) maskIds.set(mask, maskIds.size);
                const id = mask ? maskIds.get(mask) : cell.bytes[0] * 256 + (cell.bytes[1] ?? 0);
                const key = (id * 128 + cell.fg * 8 + cell.bg) * 128 +
                    (trail ? trail.fg * 8 + trail.bg : 0);
                let lines = tiles.get(key);
                if (!lines) {
                    const tileWidth = cell.bytes.length * 10;
                    const tile = new Uint8ClampedArray(tileWidth * 20 * 4);
                    paintGlyph({data: tile}, tileWidth, 0, 0, tileWidth, trail ? [cell, trail] : [cell], colors,
                        mask ?? maskFor(profile.lookup(cell.bytes), state.rendering, cell.bytes, mode.smoothText), paint?.foreground);
                    lines = Array.from({length: 20}, (_, py) => tile.subarray(py * tileWidth * 4, (py + 1) * tileWidth * 4));
                    if (tiles.size === 2048) tiles.clear();
                    tiles.set(key, lines);
                }
                for (let py = 0; py < 20; py++) {
                    const dest = (((y - rowStart) * 20 + py) * width + (x - left) * 10) * 4;
                    data.data.set(lines[py], dest);
                }
            }
        }
    }
    function paintBand(state, rowStart, rowCount, colors, hasBlink, mode, left = 0, right = state.columns, read = index => state.cells[index]) {
        const width = (right - left) * 10;
        const visible = canvas(width, rowCount * 20), ctx = visible.getContext("2d");
        const image = ctx.createImageData(width, rowCount * 20);
        rasterRows(state, image, rowStart, rowCount, colors, mode, left, right, read);
        ctx.putImageData(image, 0, 0);
        if (!hasBlink) return {visible, hidden: null};
        const hidden = canvas(width, rowCount * 20);
        if (mode.smoothAnsiArt) {
            // Rebuild joins using the colors visible in this blink phase.
            rasterRows(state, image, rowStart, rowCount, colors, mode, left, right, index => {
                const cell = read(index);
                return cell.blink ? {...cell, fg: cell.bg} : cell;
            });
            hidden.getContext("2d").putImageData(image, 0, 0);
            return {visible, hidden};
        }
        for (let y = rowStart; y < rowStart + rowCount; y++) for (let x = left; x < right; x++) {
            const cell = read(y * state.columns + x);
            if (!cell.blink) continue;
            const bg = colors[cell.bg];
            for (let py = 0; py < 20; py++) for (let px = 0; px < 10; px++) {
                const offset = (((y - rowStart) * 20 + py) * width + (x - left) * 10 + px) * 4;
                for (let channel = 0; channel < 3; channel++) image.data[offset + channel] = bg[channel];
            }
        }
        hidden.getContext("2d").putImageData(image, 0, 0);
        return {visible, hidden};
    }
    function thumbnailRegion(state, scale, colors, glyphPaints, mode, ctx, left, top, right, bottom, read = index => state.cells[index]) {
        if (right <= left || bottom <= top) return;
        const width = right - left, image = ctx.createImageData(width, bottom - top);
        for (let y = top; y < bottom; y++) {
            const py = Math.min(state.rows * 20 - 1, Math.floor((y + 0.5) * scale));
            const row = Math.floor(py / 20) * state.columns;
            for (let x = left; x < right; x++) {
                const px = Math.min(state.columns * 10 - 1, Math.floor((x + 0.5) * scale));
                const cell = read(row + Math.floor(px / 10));
                const lead = read(cell.owner), bytes = lead.bytes;
                const key = mode.smoothAnsiArt ? cell.owner : bytes[0] * 256 + (bytes[1] ?? 0);
                let paint = glyphPaints.get(key);
                if (!paint) {
                    paint = artworkPaint(state, read, profile.lookup(bytes), cell.owner % state.columns, Math.floor(py / 20), lead, mode);
                    glyphPaints.set(key, paint);
                }
                const sample = (py % 20) * bytes.length * 10 + px - (cell.owner % state.columns) * 10;
                const alpha = paint.mask[sample];
                const fg = colors[paint.foreground?.[sample]] ?? colors[cell.fg], bg = colors[cell.bg];
                const offset = ((y - top) * width + x - left) * 4;
                for (let channel = 0; channel < 3; channel++) {
                    image.data[offset + channel] = Math.round((fg[channel] * alpha + bg[channel] * (255 - alpha)) / 255);
                }
                image.data[offset + 3] = 255;
            }
        }
        ctx.putImageData(image, left, top);
    }
    function thumbnail(state, scale, colors, glyphMasks, mode, read) {
        const width = Math.max(1, Math.round(state.columns * 10 / scale));
        const height = Math.max(1, Math.round(state.rows * 20 / scale));
        const preview = canvas(width, height), ctx = preview.getContext("2d");
        thumbnailRegion(state, scale, colors, glyphMasks, mode, ctx, 0, 0, width, height, read);
        preview.style.width = `${state.columns * 10 / scale}px`;
        preview.style.height = `${state.rows * 20 / scale}px`;
        return preview;
    }
    function baseThumbnail(state, scale, colors, glyphMasks, mode) {
        if (previewThumbnailBase?.state.deref() !== state || previewThumbnailBase.mode !== mode) {
            // Keep one private raster. Display canvases can be patched in place,
            // and the cache must not keep an old document state alive.
            previewThumbnailBase = {state: new WeakRef(state), mode, canvas: thumbnail(state, scale, colors, glyphMasks, mode)};
        }
        return previewThumbnailBase.canvas;
    }
    function copyThumbnail(base) {
        const preview = canvas(base.width, base.height);
        preview.style.width = base.style.width;
        preview.style.height = base.style.height;
        preview.getContext("2d").drawImage(base, 0, 0);
        return preview;
    }
    function changedRowSpans(state, read, changes) {
        const rows = new Map();
        for (const index of changes.keys()) {
            const row = Math.floor(index / state.columns);
            // A retained continuation still changes visually if its owner
            // changes. Cover the complete units in both the base and preview.
            const oldOwner = state.cells[index].owner, newOwner = read(index).owner;
            const left = Math.min(oldOwner, newOwner) % state.columns;
            const right = Math.max(oldOwner + state.cells[oldOwner].bytes.length, newOwner + read(newOwner).bytes.length) - row * state.columns;
            const span = rows.get(row);
            if (span) {
                span.left = Math.min(span.left, left);
                span.right = Math.max(span.right, right);
            } else rows.set(row, {left, right});
        }
        return rows;
    }
    function blockPreviewThumbnail(state, scale, colors, glyphMasks, mode, read, changes) {
        if (mode.smoothAnsiArt) return thumbnail(state, scale, colors, new Map(), mode, read);
        const preview = copyThumbnail(baseThumbnail(state, scale, colors, new Map(), mode));
        const ctx = preview.getContext("2d");
        const rows = changedRowSpans(state, read, changes);
        // Include the nearest samples on both sides to cover rounding at a
        // cell boundary, and include the clamped sample at the far edge.
        const sampleBoundary = pixel => Math.ceil(pixel / scale - 0.5);
        for (const [row, {left, right}] of rows) {
            thumbnailRegion(state, scale, colors, glyphMasks, mode, ctx,
                Math.max(0, sampleBoundary(left * 10) - 1), Math.max(0, sampleBoundary(row * 20) - 1),
                right === state.columns ? preview.width : Math.min(preview.width, sampleBoundary(right * 10) + 1),
                row + 1 === state.rows ? preview.height : Math.min(preview.height, sampleBoundary((row + 1) * 20) + 1), read);
        }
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
        paintGlyph(image, width, 0, 0, width, attrs, colorsFor(r), maskFor(entry, r, bytes, display.smoothText));
        ctx.putImageData(image, 0, 0);
        return {canvas: c, width, height: 20};
    }
    function previewHasBlink(state, changes) {
        let count = blinkCounts.get(state);
        if (count === undefined) {
            count = state.cells.reduce((sum, cell) => sum + Number(cell.blink), 0);
            blinkCounts.set(state, count);
        }
        for (const [index, cell] of changes) count += Number(cell.blink) - Number(state.cells[index].blink);
        return count > 0;
    }
    async function renderArtwork(state, textBase, changes, stairPreview = false, baseRender) {
        const requested = stairPreview ? ++stairPreviewRevision : ++revision;
        const mode = display;
        state = captureState(state, profile);
        validateRendering(state.rendering);
        // Yield before painting so superseded requests cannot publish stale canvases.
        await Promise.resolve();
        if (requested !== (stairPreview ? stairPreviewRevision : revision)) fail("STALE_RENDER", "A newer render superseded this revision");
        const r = state.rendering, width = state.columns * 10, height = state.rows * 20;
        const colors = colorsFor(r);
        const read = changes && (index => changes.get(index) ?? state.cells[index]);
        const hasBlink = changes ? previewHasBlink(state, changes) : state.cells.some(cell => cell.blink);
        const lazy = state.cells.length > EAGER_CELLS || (state.rows > 300 && height * 260 / width > 2600);
        const artwork = {revision: requested, ...(changes ? {} : {state}), width, height, hasBlink, displayMode: mode, bandRows: lazy ? BAND_ROWS : EAGER_BAND_ROWS};
        if (lazy) {
            artwork.previewScale = Math.max(width / 260, height / 2600);
            artwork.paintBand = row => paintBand(state, row, Math.min(BAND_ROWS, state.rows - row), colors, hasBlink, mode, 0, state.columns, read);
        }
        if (stairPreview && !lazy && baseRender?.state === state && baseRender.displayMode === mode && baseRender.canvases &&
            baseRender.hasBlink === hasBlink) {
            const changedRows = changedRowSpans(state, read, changes);
            let rows = changedRows;
            if (mode.smoothAnsiArt) {
                rows = new Map();
                // Smoothing joins can reach adjacent rows and nearby
                // glyphs in the same row. Repaint those rows in full.
                for (const row of changedRows.keys()) {
                    for (let y = Math.max(0, row - 1); y < Math.min(state.rows, row + 2); y++) {
                        rows.set(y, {left: 0, right: state.columns});
                    }
                }
            }
            const canvases = [...baseRender.canvases], hiddenCanvases = hasBlink ? [...baseRender.hiddenCanvases] : null;
            const copied = new Set();
            for (const [row, {left, right}] of rows) {
                const band = Math.floor(row / artwork.bandRows);
                if (!copied.has(band)) {
                    canvases[band] = copyThumbnail(canvases[band]);
                    if (hasBlink) hiddenCanvases[band] = copyThumbnail(hiddenCanvases[band]);
                    copied.add(band);
                }
                const {visible, hidden} = paintBand(state, row, 1, colors, hasBlink, mode, left, right, read);
                const y = (row % artwork.bandRows) * 20;
                canvases[band].getContext("2d").drawImage(visible, left * 10, y);
                if (hasBlink) hiddenCanvases[band].getContext("2d").drawImage(hidden, left * 10, y);
            }
            return {...artwork, canvases, hiddenCanvases};
        }
        function full() {
            const canvases = [], hiddenCanvases = hasBlink ? [] : null;
            if (!lazy) {
                for (let row = 0; row < state.rows; row += EAGER_BAND_ROWS) {
                    const {visible, hidden} = paintBand(state, row, Math.min(EAGER_BAND_ROWS, state.rows - row), colors, hasBlink, mode, 0, state.columns, read);
                    canvases.push(visible);
                    if (hidden) hiddenCanvases.push(hidden);
                }
                return {...artwork, canvases, hiddenCanvases};
            }
            // The preview's base was already rendered. Only changed glyphs
            // can introduce a missing mask; commits still check the whole grid.
            const glyphMasks = new Map();
            for (const cell of changes ? changes.values() : state.cells) {
                if (cell.bytes === null) continue;
                const bytes = cell.bytes, key = bytes[0] * 256 + (bytes[1] ?? 0);
                if (!glyphMasks.has(key)) glyphMasks.set(key, {mask: maskFor(profile.lookup(bytes), r, bytes, mode.smoothText)});
            }
            return {...artwork, canvases, hiddenCanvases,
                paintThumbnail: () => changes
                    ? blockPreviewThumbnail(state, artwork.previewScale, colors, glyphMasks, mode, read, changes)
                    : copyThumbnail(baseThumbnail(state, artwork.previewScale, colors, mode.smoothAnsiArt ? new Map() : glyphMasks, mode))};
        }
        if (!textBase) return full();
        // A single typed token can change only its original row.
        const {state: before, cursor: {y: row}} = textBase, start = row * state.columns;
        let left = 0, right = state.columns;
        while (left < right && before.cells[start + left] === state.cells[start + left]) left++;
        if (left === right) return full();
        let top = row, bottom = row + 1;
        if (mode.smoothAnsiArt) {
            // Joins inspect the original cells in the same row and one row
            // above and below. Paint complete rows to include horizontal joins.
            top = Math.max(0, row - 1);
            bottom = Math.min(state.rows, row + 2);
            left = 0;
        } else {
            while (before.cells[start + right - 1] === state.cells[start + right - 1]) right--;
            left = Math.min(before.cells[start + left].owner, state.cells[start + left].owner) - start;
            for (const {cells} of [before, state]) {
                const owner = cells[start + right - 1].owner;
                right = Math.max(right, owner - start + cells[owner].bytes.length);
            }
        }
        const strips = [];
        for (let first = top; first < bottom;) {
            const band = Math.floor(first / artwork.bandRows);
            const end = Math.min(bottom, (band + 1) * artwork.bandRows);
            strips.push({band, row: first, ...paintBand(state, first, end - first, colors, hasBlink, mode, left, right)});
            first = end;
        }
        const patch = {base: before, left, strips};
        if (lazy) {
            const scale = artwork.previewScale;
            const sampleBoundary = pixel => Math.ceil(pixel / scale - 0.5);
            // Pad by one sample: the inverse and forward transforms can round
            // in different directions at an exact cell boundary.
            patch.paintThumbnail = preview => thumbnailRegion(state, scale, colors, new Map(), mode, preview.getContext("2d"),
                Math.max(0, sampleBoundary(left * 10) - 1), Math.max(0, sampleBoundary(top * 20) - 1),
                right === state.columns ? preview.width : Math.min(preview.width, sampleBoundary(right * 10) + 1),
                bottom === state.rows ? preview.height : Math.min(preview.height, sampleBoundary(bottom * 20) + 1));
        }
        return {...artwork, patch, full};
    }
    async function exportPng(state) {
        const requested = ++revision;
        const mode = display;
        state = captureState(state, profile);
        validateRendering(state.rendering);
        const width = state.columns * 10, height = state.rows * 20, colors = colorsFor(state.rendering);
        function* strips() {
            for (let row = 0; row < state.rows; row += 8) {
                if (requested !== revision) fail("STALE_RENDER", "A newer render superseded PNG export");
                const count = Math.min(8, state.rows - row);
                const data = new Uint8ClampedArray(width * count * 20 * 4);
                rasterRows(state, {data}, row, count, colors, mode);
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
    return Object.freeze({
        render: (state, textBase) => renderArtwork(state, textBase),
        renderBlockPreview: (base, changes) => renderArtwork(base, undefined, changes),
        renderStairPreview: (base, changes, baseRender) => renderArtwork(base, undefined, changes, true, baseRender),
        setDisplay: ({smoothAnsiArt, smoothText}) => { display = {smoothAnsiArt, smoothText}; },
        exportPng, glyphStatus, renderGlyph,
        glyphMask(bytes, rendering) {
            if (!glyphStatus(bytes).available) return null;
            validateRendering(rendering);
            return maskFor(profile.lookup(bytes), rendering, bytes, display.smoothText).slice();
        }
    });
}
module.exports = {createRenderer};
