const {validateState} = require("./model");
const {geometricMask} = require("./geometry");
const {fail} = require("./util");

const palette = ["000000", "800000", "008000", "808000", "000080", "800080", "008080", "c0c0c0", "808080", "ff0000", "00ff00", "ffff00", "0000ff", "ff00ff", "00ffff", "ffffff"];

function createRenderer({profile, font, canvasFactory = () => document.createElement("canvas")}) {
    let revision = 0;
    const masks = new Map();
    const canvas = (width, height) => {
        const c = canvasFactory(); c.width = width; c.height = height;
        if (!c.getContext("2d")) fail("RENDER_FAILED", "Canvas 2D context unavailable");
        return c;
    };
    function validateRendering(r) {
        if (!r || r.fontHash !== font.fontHash || r.faceIndex !== font.faceIndex) fail("RESOURCE_MISMATCH", "Rendering requires a different pinned font face");
        if (r.id !== "converter-canvas-v1" || r.cellWidth !== 10 || r.cellHeight !== 20 || r.fontSize !== 20 ||
            r.geometryVersion !== "converter-shapes-v1" || !Number.isFinite(r.baselinePx) || r.baselinePx < 0 || r.baselinePx > 20 ||
            !Array.isArray(r.palette) || r.palette.length !== 16 || r.palette.some((color, i) => typeof color !== "string" || color.toLowerCase() !== palette[i])) fail("INVALID_RENDERING", "Unsupported rendering profile");
    }
    async function render(state) {
        const requested = ++revision;
        state = structuredClone(state);
        validateState(state, profile); validateRendering(state.rendering);
        // Yield before painting so superseded requests cannot publish stale canvases.
        await Promise.resolve();
        if (requested !== revision) fail("STALE_RENDER", "A newer render superseded this revision");
        const r = state.rendering, width = state.columns * 10, height = state.rows * 20;
        const colors = r.palette.map(hex => [0, 2, 4].map(offset => parseInt(hex.slice(offset, offset + 2), 16)));
        const canvases = [];
        for (let rowStart = 0; rowStart < state.rows; rowStart += 100) {
            const rowCount = Math.min(100, state.rows - rowStart);
            const c = canvas(width, rowCount * 20), ctx = c.getContext("2d");
            const image = ctx.createImageData(width, rowCount * 20);
            for (let y = rowStart; y < rowStart + rowCount; y++) {
                for (let x = 0; x < state.columns; x++) {
                    const owner = y * state.columns + x, cell = state.cells[owner];
                    if (cell.owner !== owner) continue;
                    const entry = profile.lookup(cell.bytes);
                    const glyphWidth = entry.width * 10;
                    const key = `${r.baselinePx}:${glyphWidth}:${entry.unicode}`;
                    let mask = masks.get(key);
                    if (!mask) {
                        mask = geometricMask(entry.unicode, glyphWidth, 20);
                        if (!mask) {
                            if (!font.hasGlyph(entry.unicode)) fail("MISSING_GLYPH", "Pinned face lacks a supported character");
                            const glyph = canvas(glyphWidth, 20), g = glyph.getContext("2d");
                            g.font = `20px "${font.family}"`; g.textBaseline = "alphabetic";
                            g.fillStyle = "#ffffff"; g.fillText(entry.unicode, 0, r.baselinePx);
                            const rgba = g.getImageData(0, 0, glyphWidth, 20).data;
                            mask = Uint8Array.from({length: glyphWidth * 20}, (_, i) => rgba[i * 4 + 3]);
                        }
                        masks.set(key, mask);
                    }
                    for (let gy = 0; gy < 20; gy++) for (let gx = 0; gx < glyphWidth; gx++) {
                        const half = Math.floor(gx / 10), attrs = state.cells[owner + half];
                        const bg = colors[attrs.bg], fg = colors[attrs.fg], alpha = mask[gy * glyphWidth + gx];
                        const pos = (((y - rowStart) * 20 + gy) * width + x * 10 + gx) * 4;
                        for (let channel = 0; channel < 3; channel++) image.data[pos + channel] = Math.round((fg[channel] * alpha + bg[channel] * (255 - alpha)) / 255);
                        image.data[pos + 3] = 255;
                    }
                }
            }
            ctx.putImageData(image, 0, 0); canvases.push(c);
        }
        return {revision: requested, canvases, width, height};
    }
    async function exportPng(state) {
        const result = await render(state);
        const joined = canvas(result.width, result.height), ctx = joined.getContext("2d");
        let y = 0;
        for (const c of result.canvases) { ctx.drawImage(c, 0, y); y += c.height; }
        const blob = await new Promise(resolve => joined.toBlob(resolve, "image/png"));
        if (!blob) fail("PNG_FAILED", "Canvas PNG encoding failed");
        const bytes = new Uint8Array(await blob.arrayBuffer());
        if (result.revision !== revision) fail("STALE_RENDER", "A newer render superseded PNG export");
        return bytes;
    }
    return Object.freeze({render, exportPng});
}
module.exports = {createRenderer};
