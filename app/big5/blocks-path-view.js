"use strict";
const {pixel} = require("./stair-step-path");

function createBlocksPathView({layer, toolbar, getContext, previewPath, showArtwork}) {
    const ns = "http://www.w3.org/2000/svg";
    const guide = document.createElementNS(ns, "svg"), arms = document.createElementNS(ns, "path");
    const handle = document.createElementNS(ns, "circle");
    guide.id = "big5-blocks-curve-guide";
    guide.setAttribute("aria-hidden", "true");
    handle.setAttribute("class", "big5-curve-handle");
    handle.setAttribute("r", "5");
    const endpoints = [document.createElementNS(ns, "circle"), document.createElementNS(ns, "circle")];
    for (const endpoint of endpoints) {
        endpoint.setAttribute("class", "big5-curve-endpoint");
        endpoint.setAttribute("r", "2");
    }
    guide.append(arms, ...endpoints, handle);
    layer.append(guide);
    const hint = document.createElement("span");
    hint.id = "big5-blocks-curve-hint";
    hint.setAttribute("role", "status");
    const curveHint = "Drag the handle · Click away to keep · Esc to cancel";
    toolbar.append(hint);
    let generation = 0, queued = null, pending = null, shown = false, last = null;
    const samePoint = (a, b) => a === b || !!a && !!b && a.x === b.x && a.hy === b.hy &&
        a.pixelX === b.pixelX && a.pixelY === b.pixelY;
    function decorate(request, state) {
        hint.hidden = !request?.adjusting;
        hint.textContent = request?.adjusting ? curveHint : "";
        guide.style.display = request?.handle ? "block" : "none";
        if (!request?.handle) return;
        const a = pixel(request.origin), b = pixel(request.handle), c = pixel(request.endpoint);
        guide.setAttribute("width", state.columns * 10);
        guide.setAttribute("height", state.rows * 20);
        arms.setAttribute("d", `M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}`);
        for (const [index, point] of [a, c].entries()) {
            endpoints[index].setAttribute("cx", point.x);
            endpoints[index].setAttribute("cy", point.y);
        }
        handle.setAttribute("cx", b.x);
        handle.setAttribute("cy", b.y);
    }
    async function paint({request, context, version}) {
        const current = () => generation === version && request.allowed();
        const preview = await previewPath(request, context.baseRender, current);
        if (!preview || !current()) return;
        shown = !!preview.render;
        showArtwork(preview.render);
        if (preview.skipped) {
            const text = preview.skipped === 1 ? "1 tile skipped" : `${preview.skipped} tiles skipped`;
            hint.textContent = request.adjusting ? `${curveHint} · ${text}` : text;
            hint.hidden = false;
        }
    }
    function show(request) {
        if (last?.origin === request.origin && last.adjusting === request.adjusting &&
            samePoint(last.endpoint, request.endpoint) && samePoint(last.bend, request.bend)) return;
        const context = getContext();
        if (!context) return;
        last = request;
        decorate(request, context.state);
        queued = {request, context, version: ++generation};
        if (pending) return;
        pending = Promise.resolve().then(async () => {
            while (queued) {
                const work = queued;
                queued = null;
                if (work.request.allowed()) await paint(work).catch(() => {
                    if (work.version === generation) showArtwork(null);
                });
            }
        }).finally(() => { pending = null; });
    }
    function clear() {
        generation++; queued = null; last = null;
        decorate(null);
        if (shown) { shown = false; showArtwork(null); }
    }
    clear();
    return {show, clear, idle: () => pending, dispose() { clear(); guide.remove(); hint.remove(); }};
}

module.exports = {createBlocksPathView};
