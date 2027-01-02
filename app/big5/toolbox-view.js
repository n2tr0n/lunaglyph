const TOOLBOX_TOOLS = [["select", "Select/Text"], ["draw", "Draw"], ["blocks", "Blocks"], ["fill", "Fill"], ["eyedropper", "Eyedropper"],
    ["line", "Line"], ["rectangle", "Rectangle"], ["ellipse", "Ellipse"]];

function createToolboxView({root, onTool, onShapeStyle}) {
    const icons = {select: "select.png", draw: "brush.png", blocks: "blocks.svg", fill: "fill.png", eyedropper: "sample.png",
        line: "line.png", rectangle: "rectangle_outline.png", ellipse: "ellipse_outline.png"};
    const buttons = TOOLBOX_TOOLS.map(([id, label]) => {
        const button = document.createElement("button");
        button.id = `big5-tool-${id}`; button.type = "button";
        button.title = label; button.setAttribute("aria-label", label);
        const icon = document.createElement("img");
        icon.src = `../img/${icons[id]}`; icon.alt = ""; icon.setAttribute("aria-hidden", "true");
        button.appendChild(icon);
        button.onclick = () => { if (!button.disabled) onTool(id); };
        if (["rectangle", "ellipse"].includes(id)) button.oncontextmenu = event => {
            event.preventDefault();
            if (!button.disabled) onShapeStyle(id);
        };
        root.appendChild(button); return button;
    });
    return {update({tool, disabled, drawDisabled, blocksDisabled, busy, shapeStyles}) {
        root.setAttribute("aria-busy", String(busy));
        buttons.forEach(button => { button.disabled = disabled || (drawDisabled && ["big5-tool-draw", "big5-tool-blocks"].includes(button.id)); });
        if (blocksDisabled) buttons[2].disabled = true;
        buttons[0].setAttribute("aria-pressed", String(tool === "select"));
        buttons[1].setAttribute("aria-pressed", String(["stamp", "freehand", "draw-colorize", "draw-blink", "draw-replace"].includes(tool)));
        buttons[2].setAttribute("aria-pressed", String(tool.startsWith("blocks-")));
        for (const id of ["fill", "eyedropper"]) root.querySelector(`#big5-tool-${id}`).setAttribute("aria-pressed", String(tool === id));
        for (const id of ["line", "rectangle", "ellipse"]) root.querySelector(`#big5-tool-${id}`).setAttribute("aria-pressed", String(tool.startsWith(`${id}-`)));
        for (const id of ["rectangle", "ellipse"]) {
            const button = root.querySelector(`#big5-tool-${id}`), style = shapeStyles[id];
            button.dataset.style = style;
            button.querySelector("img").src = `../img/${id}_${style}.png`;
            button.title = `${id === "rectangle" ? "Rectangle" : "Ellipse"} · ${style === "outline" ? "Outline" : "Filled"} · Right-click to toggle Outline/Filled`;
            button.setAttribute("aria-label", button.title);
        }
    }, dispose() {
        for (const button of buttons) button.onclick = button.oncontextmenu = null;
        root.remove();
    }};
}
module.exports = {createToolboxView, TOOLBOX_TOOLS};
