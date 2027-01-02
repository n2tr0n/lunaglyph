// Shared fixed-canvas viewport/preview infrastructure, independent of either core.
function createWorkspaceView({elements, onNavigate = () => {}}) {
    const {viewport, preview, view_frame: frame, canvas_container: container} = elements;
    let render, dragging = false;
    const listeners = [];
    let resizeFrame = null;
    const viewportObserver = globalThis.ResizeObserver ? new ResizeObserver(() => {
        // Frame and canvas DOM writes can affect scrollbar layout. Keep those
        // writes out of the observer's current layout notification cycle.
        if (resizeFrame !== null) return;
        resizeFrame = requestAnimationFrame(() => {
            resizeFrame = null;
            updateFrame();
        });
    }) : null;
    function listen(target, event, handler) { target.addEventListener(event, handler, true); listeners.push(() => target.removeEventListener(event, handler, true)); }
    const previewArtworkTop = () => render.preview_collection?.[0]?.offsetTop ?? 0;
    function updateFrame() {
        if (!render) return;
        render.refreshViewport?.(viewport.scrollTop, viewport.scrollTop + viewport.clientHeight);
        if (preview.hidden) return;
        const rect = viewport.getBoundingClientRect(), scale = render.previewScale ?? render.width / 260;
        const width = Math.min(Math.ceil(rect.width / scale), render.width / scale), height = Math.min(Math.ceil(rect.height / scale), render.height / scale);
        const top = previewArtworkTop() + Math.ceil(viewport.scrollTop / scale), left = Math.ceil(viewport.scrollLeft / scale);
        Object.assign(frame.style, {width: `${width}px`, height: `${height}px`, top: `${top}px`, left: `${20 + left}px`});
        if (top < preview.scrollTop) preview.scrollTop = top;
        const previewHeight = preview.getBoundingClientRect().height;
        if (top > previewHeight + preview.scrollTop - height - 2) preview.scrollTop = top - previewHeight + height + 2;
    }
    function navigate(event) {
        if (!render) return;
        const rect = preview.getBoundingClientRect(), view = viewport.getBoundingClientRect(), scale = render.previewScale ?? render.width / 260;
        const x = event.clientX - rect.left - 20 + preview.scrollLeft;
        const y = event.clientY - rect.top + preview.scrollTop - previewArtworkTop();
        viewport.scrollLeft = Math.floor((x - view.width / scale / 2) * scale);
        viewport.scrollTop = Math.floor((y - view.height / scale / 2) * scale);
        updateFrame(); onNavigate();
    }
    function end() { dragging = false; preview.classList.remove("grabbing"); }
    function setPreviewVisible(shown) {
        end();
        preview.hidden = !shown;
        updateFrame();
    }
    listen(viewport, "scroll", updateFrame); listen(window, "resize", updateFrame);
    listen(preview, "mousedown", event => { if (event.button === 0) { dragging = true; navigate(event); preview.classList.add("grabbing"); } });
    listen(preview, "mousemove", event => { if (dragging) navigate(event); });
    listen(preview, "mouseup", end); listen(preview, "mouseout", end);
    function setArtwork(next) {
        frame.classList.add("hidden");
        // Eager artwork also needs a new preview outline when the toolbar
        // or late native layout changes the viewport without a window event.
        if (!render) viewportObserver?.observe(viewport);
        for (const key of ["ice_color_collection", "blink_off_collection", "blink_on_collection", "preview_collection"]) {
            const target = key === "preview_collection" ? preview : elements[key.replace("_collection", "_container")];
            if (!target) continue;
            for (const c of render?.[key] || []) c.remove();
            for (const c of next[key] || []) target.appendChild(c);
        }
        render = next;
        Object.assign(container.style, {width: `${render.width}px`, height: `${render.height}px`});
        frame.classList.remove("hidden"); updateFrame();
    }
    return {setArtwork, setPreviewVisible, updateFrame, dispose() {
        viewportObserver?.disconnect();
        if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
        listeners.forEach(remove => remove());
    }};
}
module.exports = {createWorkspaceView};
