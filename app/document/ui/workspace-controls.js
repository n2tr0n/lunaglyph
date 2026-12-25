function createWorkspaceControls({webContents, elements, onZoom = () => {}, document = globalThis.document}) {
    function setZoom(value) {
        const percentage = Math.max(50, Math.min(300, value));
        const factor = percentage / 100;
        webContents.zoomFactor = factor;
        const element = elements.zoom;
        element.textContent = `${percentage}%`;
        element.classList.remove("fade"); element.remove(); document.body.appendChild(element); element.classList.add("fade");
        onZoom(factor);
    }
    const current = () => Math.round(webContents.zoomFactor * 10) * 10;
    return {zoomIn: () => setZoom(current() + 10), zoomOut: () => setZoom(current() - 10), actualSize: () => setZoom(100)};
}

function bindWorkspaceZoom({document, viewport, canHandle = () => true, onCommand}) {
    let lastCommand = -Infinity;
    const editable = target => target?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"]');
    const wheel = event => {
        if (!event.ctrlKey || !event.deltaY ||
            !viewport.contains(event.target) || editable(event.target) || !canHandle()) return;
        event.preventDefault();
        const now = performance.now();
        if (now - lastCommand < 50) return;
        lastCommand = now;
        onCommand(event.deltaY < 0 ? "zoomIn" : "zoomOut");
    };
    const middle = event => {
        if (event.button !== 1 || !canHandle()) return;
        event.preventDefault();
        onCommand("actualSize");
    };
    document.addEventListener("wheel", wheel, {passive: false});
    viewport.addEventListener("mousedown", middle);
    return () => {
        document.removeEventListener("wheel", wheel);
        viewport.removeEventListener("mousedown", middle);
    };
}
module.exports = {createWorkspaceControls, bindWorkspaceZoom};
