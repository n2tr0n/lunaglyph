const tools = new Set([
    "select", "stamp", "freehand", "draw-colorize", "draw-blink", "colorize", "fill", "eyedropper",
    "line-character", "line-colorize", "rectangle-character", "rectangle-colorize",
    "ellipse-character", "ellipse-colorize"
]);

function createToolState() {
    let tool = "select", drawMode = "freehand";
    function snapshot() {
        return Object.freeze({tool, drawMode});
    }
    function selectTool(nextTool) {
        if (!tools.has(nextTool)) throw new TypeError(`Invalid tool: ${String(nextTool)}`);
        tool = nextTool;
        if (nextTool === "stamp" || nextTool === "freehand") drawMode = nextTool;
        return snapshot();
    }
    return {snapshot, selectTool,
        selectDraw() {
            tool = drawMode;
            return snapshot();
        },
        reset() {
            tool = "select"; drawMode = "freehand";
            return snapshot();
        }
    };
}
module.exports = {createToolState};
