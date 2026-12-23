"use strict";

// Each owner has its own canvas nodes. Render artifacts can be reused by the
// workspace and floating selection without moving nodes between the two.
function createViewportBands(render, mount) {
    const mounted = new Map();
    const bandHeight = render.bandRows * 20;
    const update = (top, bottom) => {
        const first = Math.floor(Math.max(0, top) / bandHeight) * bandHeight;
        const end = Math.min(bottom, render.height);
        for (const [offset, canvases] of mounted) {
            if (end <= first || offset < first || offset >= end) {
                for (const canvas of canvases) {
                    canvas.remove();
                    canvas.width = 0; // Release the raster even before DOM GC.
                }
                mounted.delete(offset);
            }
        }
        for (let offset = first; offset < end; offset += bandHeight) {
            if (!mounted.has(offset)) mounted.set(offset, mount(render.paintBand(offset / 20), offset));
        }
    };
    update.at = offset => mounted.get(offset);
    return update;
}

function mountBandCanvas(canvas, layer, offset) {
    Object.assign(canvas.style, {position: "absolute", top: `${offset}px`, left: "0px"});
    layer.append(canvas);
    return canvas;
}

module.exports = {createViewportBands, mountBandCanvas};
