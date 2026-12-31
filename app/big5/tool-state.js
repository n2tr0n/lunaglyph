const tools = new Set([
    "select", "stamp", "freehand", "draw-colorize", "draw-blink", "draw-half-block", "draw-replace", "fill", "eyedropper",
    "blocks-auto", "blocks-h", "blocks-v", "blocks-horizontal-triangles",
    "line-character", "line-colorize", "line-blink", "rectangle-character", "rectangle-colorize", "rectangle-blink",
    "ellipse-character", "ellipse-colorize", "ellipse-blink", "line-half-block", "rectangle-half-block", "ellipse-half-block",
    "line-replace", "rectangle-replace", "ellipse-replace"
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
