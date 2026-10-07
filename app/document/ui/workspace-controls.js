function createWorkspaceControls({webContents, elements, onZoom = () => {}}) {
    function setZoom(factor) {
        webContents.zoomFactor = factor;
        const element = elements.zoom;
        element.textContent = `${Math.ceil(factor * 10) * 10}%`;
        element.classList.remove("fade"); element.remove(); document.body.appendChild(element); element.classList.add("fade");
        onZoom(factor);
    }
    const current = () => parseFloat(webContents.zoomFactor.toFixed(1));
    return {zoomIn: () => setZoom(Math.min(current() + 0.1, 3)), zoomOut: () => setZoom(Math.max(current() - 0.1, 0.5)), actualSize: () => setZoom(1)};
}
module.exports = {createWorkspaceControls};
