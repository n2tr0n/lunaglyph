"use strict";
const {createViewportBands, mountBandCanvas} = require("./viewport-bands");
function selectionContour({x, y, columns, rows, mask}, bounds) {
    const boxRight = bounds.x + bounds.columns, shapeRight = x + columns;
    const extendsLeft = x < bounds.x, extendsRight = shapeRight > boxRight;
    if (!extendsLeft && !extendsRight) return null;

    // An extended drag footprint covers the entire requested box, plus at
    // most one cell per side on each row. Equal bounds need no contour.
    const left = [], right = [];
    for (let row = 0; row < rows; row++) {
        left.push((extendsLeft && mask[row * columns] ? x : bounds.x) * 10);
        right.push((extendsRight && mask[(row + 1) * columns - 1] ? shapeRight : boxRight) * 10);
    }
    const commands = [`M${left[0]},${y * 20}`, `H${right[0]}`];
    for (let row = 1; row < rows; row++) {
        if (right[row] !== right[row - 1]) commands.push(`V${(y + row) * 20}`, `H${right[row]}`);
    }
    commands.push(`V${(y + rows) * 20}`, `H${left[rows - 1]}`);
    for (let row = rows - 1; row > 0; row--) {
        if (left[row] !== left[row - 1]) commands.push(`V${(y + row) * 20}`, `H${left[row - 1]}`);
    }
    return commands.join("") + "Z";
}

// Display only: these destination-rendered canvases never enter project/PNG I/O.
function createPreview({layer, outline, showArtwork, viewport}) {
    const floating = document.createElement("div"); floating.id = "big5-floating-preview";
    const spills = document.createElement("div"); spills.id = "big5-preview-spill";
    const svg = name => document.createElementNS("http://www.w3.org/2000/svg", name);
    const contour = svg("svg"), defs = svg("defs"), clip = svg("clipPath"), clipPath = svg("path"), underlay = svg("path"), path = svg("path");
    contour.id = "big5-selection-contour";
    contour.setAttribute("aria-hidden", "true");
    clip.id = "big5-selection-contour-clip";
    clip.append(clipPath); defs.append(clip);
    for (const stroke of [underlay, path]) stroke.setAttribute("clip-path", `url(#${clip.id})`);
    contour.append(defs, underlay, path);
    layer.append(floating, spills, contour);
    let committed = null, displayed = null, paintedPreview = null, refreshBands = null;
    function install(render) { if (render !== displayed) { displayed = render; showArtwork(render); } }
    function update(status) {
        if (status.freehand?.render) committed = status.freehand.render;
        if (status.halfBlock?.render) committed = status.halfBlock.render;
        const preview = status.preview;
        floating.hidden = !preview; spills.hidden = !preview;
        if (preview) {
            if (preview === paintedPreview) return;
            paintedPreview = preview;
            refreshBands?.(0, 0);
            refreshBands = null;
            // Only the floating preview should be visible in this mode.
            contour.setAttribute("hidden", "");
            const {position, block, display} = preview;
            install(display.candidateRender || committed);
            Object.assign(floating.style, {left: `${(position.x - block.reference.x) * 10}px`, top: `${(position.y - block.reference.y) * 20}px`, width: `${block.columns * 10}px`, height: `${block.rows * 20}px`});
            floating.dataset.valid = String(preview.valid);
            const originX = position.x - block.reference.x, originY = position.y - block.reference.y;
            const placed = display.placed;
            function maskCanvas(canvas, phase, rowOffset) {
                if (phase) canvas.dataset.blinkPhase = phase;
                const ctx = canvas.getContext("2d");
                for (let y = 0; y < canvas.height / 20; y++) for (let x = 0; x < block.columns; x++) {
                    // The planner alone decides complete-unit clipping/occupancy.
                    const px = originX + x - (placed?.x || 0), py = originY + rowOffset + y - (placed?.y || 0);
                    if (!placed || px < 0 || py < 0 || px >= placed.columns || py >= placed.rows || !placed.mask[py * placed.columns + px]) {
                        ctx.clearRect(x * 10, y * 20, 10, 20);
                    }
                }
                return canvas;
            }
            function maskedCanvases(sources, phase) {
                let rowOffset = 0;
                return sources.map(source => {
                    const canvas = document.createElement("canvas");
                    canvas.width = source.width; canvas.height = source.height;
                    canvas.getContext("2d").drawImage(source, 0, 0);
                    maskCanvas(canvas, phase, rowOffset);
                    rowOffset += source.height / 20;
                    return canvas;
                });
            }
            const {blockRender} = display;
            const {canvases, hiddenCanvases} = blockRender;
            if (status.display?.smoothAnsiArt) {
                // The destination already includes the floating cells. An
                // isolated raster would cover their joins with the neighbors.
                floating.replaceChildren();
            } else if (blockRender.paintBand) {
                floating.replaceChildren();
                const update = createViewportBands(blockRender, ({visible, hidden}, offset) => {
                    const mounted = [mountBandCanvas(maskCanvas(visible, hidden ? "visible" : null, offset / 20), floating, offset)];
                    if (hidden) mounted.push(mountBandCanvas(maskCanvas(hidden, "hidden", offset / 20), floating, offset));
                    return mounted;
                });
                refreshBands = (top, bottom) => {
                    if (bottom <= top) update(0, 0);
                    else update(top - originY * 20, bottom - originY * 20);
                };
                const top = viewport?.scrollTop ?? 0;
                refreshBands(top, top + (viewport?.clientHeight ?? 0));
            } else {
                floating.replaceChildren(...maskedCanvases(canvases, hiddenCanvases ? "visible" : null),
                    ...maskedCanvases(hiddenCanvases ?? [], "hidden"));
            }
            spills.replaceChildren(...display.spill.map(({x, y}) => {
                const cell = document.createElement("div"); cell.dataset.x = x; cell.dataset.y = y;
                Object.assign(cell.style, {left: `${x * 10}px`, top: `${y * 20}px`}); return cell;
            }));
            outline.hidden = true;
        } else {
            paintedPreview = null;
            refreshBands = null;
            install(status.line?.render || committed);
            const unit = require("./model").unitAt(status.state, status.cursor.x, status.cursor.y);
            const bounds = status.rectangle?.bounds || {x: unit.x, y: unit.y, columns: unit.width, rows: 1};
            Object.assign(outline.style, {left: `${bounds.x * 10}px`, top: `${bounds.y * 20}px`, width: `${bounds.columns * 10}px`, height: `${bounds.rows * 20}px`});
            outline.dataset.mode = status.selectionMode;
            outline.hidden = !!status.blockedReasons.length || status.closed;
            const shape = status.rectangle?.footprint;
            const rectangleMode = status.selectionMode === "rectangle";
            const rectanglePath = `M${bounds.x * 10},${bounds.y * 20}h${bounds.columns * 10}v${bounds.rows * 20}h-${bounds.columns * 10}Z`;
            const contourData = rectangleMode && !outline.hidden
                ? (shape && selectionContour(shape, bounds) || rectanglePath)
                : null;
            outline.dataset.contour = String(contourData !== null);
            if (contourData) {
                clipPath.setAttribute("d", contourData);
                path.setAttribute("d", contourData);
                underlay.setAttribute("d", contourData);
                contour.removeAttribute("hidden");
            } else {
                contour.setAttribute("hidden", "");
            }
            floating.replaceChildren(); spills.replaceChildren();
        }
    }
    return {update, refreshViewport(top, bottom) { refreshBands?.(top, bottom); },
        showStairPath(render) { install(render || committed); },
        committedArtwork() { return committed; },
        setBlinkPhase(visible) { floating.dataset.phase = visible ? "visible" : "hidden"; },
        commit(render, status) { committed = render; update(status); }, dispose() { floating.remove(); spills.remove(); contour.remove(); }};
}
module.exports = {createPreview};
