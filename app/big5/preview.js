"use strict";
// Display only: these destination-rendered canvases never enter project/PNG I/O.
function createPreview({layer, outline, showArtwork}) {
    const floating = document.createElement("div"); floating.id = "big5-floating-preview";
    const spills = document.createElement("div"); spills.id = "big5-preview-spill";
    const extensions = document.createElement("div"); extensions.id = "big5-selection-extensions";
    layer.append(floating, spills, extensions);
    let committed = null, displayed = null;
    function install(render) { if (render !== displayed) { displayed = render; showArtwork(render); } }
    function update(status) {
        if (status.freehand?.render) committed = status.freehand.render;
        if (status.halfBlock?.render) committed = status.halfBlock.render;
        const preview = status.preview;
        floating.hidden = !preview; spills.hidden = !preview;
        extensions.hidden = !!preview || !status.rectangle || !!status.blockedReasons.length || status.closed;
        extensions.replaceChildren();
        if (preview) {
            const {position, block, display} = preview;
            install(display.candidateRender || committed);
            Object.assign(floating.style, {left: `${(position.x - block.reference.x) * 10}px`, top: `${(position.y - block.reference.y) * 20}px`, width: `${block.columns * 10}px`, height: `${block.rows * 20}px`});
            floating.dataset.valid = String(preview.valid);
            const originX = position.x - block.reference.x, originY = position.y - block.reference.y;
            const placed = display.placed;
            let rowOffset = 0;
            floating.replaceChildren(...display.blockRender.canvases.map(source => {
                const canvas = document.createElement("canvas"); canvas.width = source.width; canvas.height = source.height;
                const ctx = canvas.getContext("2d"); ctx.drawImage(source, 0, 0);
                const rows = source.height / 20;
                for (let y = 0; y < rows; y++) for (let x = 0; x < block.columns; x++) {
                    // The planner alone decides complete-unit clipping/occupancy.
                    // Map the rendered source cell into its actual placed footprint;
                    // holes and both halves of omitted units must be transparent.
                    const px = originX + x - (placed?.x || 0), py = originY + rowOffset + y - (placed?.y || 0);
                    const occupied = placed && px >= 0 && py >= 0 && px < placed.columns && py < placed.rows && placed.mask[py * placed.columns + px];
                    if (!occupied) ctx.clearRect(x * 10, y * 20, 10, 20);
                }
                rowOffset += rows; return canvas;
            }));
            spills.replaceChildren(...display.spill.map(({x, y}) => {
                const cell = document.createElement("div"); cell.dataset.x = x; cell.dataset.y = y;
                Object.assign(cell.style, {left: `${x * 10}px`, top: `${y * 20}px`}); return cell;
            }));
            outline.hidden = true;
        } else {
            install(status.line?.render || committed);
            const unit = require("./model").unitAt(status.state, status.cursor.x, status.cursor.y);
            const bounds = status.rectangle?.bounds || {x: unit.x, y: unit.y, columns: unit.width, rows: 1};
            Object.assign(outline.style, {left: `${bounds.x * 10}px`, top: `${bounds.y * 20}px`, width: `${bounds.columns * 10}px`, height: `${bounds.rows * 20}px`});
            outline.dataset.mode = status.selectionMode;
            outline.hidden = !!status.blockedReasons.length || status.closed;
            if (status.rectangle?.footprint) {
                const shape = status.rectangle.footprint;
                for (let y = 0; y < shape.rows; y++) for (let x = 0; x < shape.columns; x++) {
                    const px = shape.x + x;
                    if (!shape.mask[y * shape.columns + x] || (px >= bounds.x && px < bounds.x + bounds.columns)) continue;
                    const cell = document.createElement("div"); cell.dataset.x = px; cell.dataset.y = shape.y + y;
                    Object.assign(cell.style, {left: `${px * 10}px`, top: `${(shape.y + y) * 20}px`}); extensions.append(cell);
                }
            }
            floating.replaceChildren(); spills.replaceChildren();
        }
    }
    return {update, commit(render, status) { committed = render; update(status); }, dispose() { floating.remove(); spills.remove(); extensions.remove(); }};
}
module.exports = {createPreview};
