"use strict";

function createDrawingGridView({element, cellWidth, cellHeight}) {
    const {ownerDocument} = element;
    let preset = null, width = 0, height = 0;

    function render() {
        const lines = ownerDocument.createDocumentFragment();
        function appendLine(x1, y1, x2, y2) {
            const line = ownerDocument.createElementNS("http://www.w3.org/2000/svg", "line");
            line.setAttribute("x1", x1);
            line.setAttribute("y1", y1);
            line.setAttribute("x2", x2);
            line.setAttribute("y2", y2);
            lines.append(line);
        }

        if (preset) {
            const columnInterval = preset.columns * cellWidth;
            const rowInterval = preset.rows * cellHeight;
            for (let x = columnInterval; x < width; x += columnInterval) appendLine(x, 0, x, height);
            for (let y = rowInterval; y < height; y += rowInterval) appendLine(0, y, width, y);
        }
        element.replaceChildren(lines);
        element.classList.toggle("hidden", !preset);
    }

    return {
        setPreset(value) {
            if (value === preset) return;
            preset = value;
            render();
        },
        setArtworkSize(nextWidth, nextHeight) {
            if (width === nextWidth && height === nextHeight) return;
            width = nextWidth; height = nextHeight;
            if (preset) render();
        }
    };
}

module.exports = {createDrawingGridView};
