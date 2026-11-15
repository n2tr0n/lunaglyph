function createToolboxView({root, onSelect, onDraw, onTool, onShapeStyle}) {
    const icons = {select: "select", draw: "brush", fill: "fill", eyedropper: "sample", line: "line", rectangle: "rectangle_outline", ellipse: "ellipse_outline"};
    const buttons = [["select", "Select/Text", onSelect], ["draw", "Draw", onDraw], ["fill", "Fill", () => onTool("fill")], ["eyedropper", "Eyedropper", () => onTool("eyedropper")], ...[["line", "Line"], ["rectangle", "Rectangle"], ["ellipse", "Ellipse"]].map(([id, label]) => [id, label, () => onTool(id)])].map(([id, label, action]) => {
        const button = document.createElement("button");
        button.id = `big5-tool-${id}`; button.type = "button";
        button.title = label; button.setAttribute("aria-label", label);
        const icon = document.createElement("img");
        icon.src = `../img/${icons[id]}.png`; icon.alt = ""; icon.setAttribute("aria-hidden", "true");
        button.appendChild(icon);
        button.onclick = () => { if (!button.disabled) action(); };
        if (["rectangle", "ellipse"].includes(id)) button.oncontextmenu = event => {
            event.preventDefault();
            if (!button.disabled) onShapeStyle(id);
        };
        root.appendChild(button); return button;
    });
    return {update({tool, disabled, drawDisabled, busy, shapeStyles}) {
        root.setAttribute("aria-busy", String(busy));
        buttons.forEach(button => { button.disabled = disabled || (button.id === "big5-tool-draw" && drawDisabled); });
        buttons[0].setAttribute("aria-pressed", String(tool === "select"));
        buttons[1].setAttribute("aria-pressed", String(["stamp", "freehand", "draw-colorize", "draw-blink", "draw-replace"].includes(tool)));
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
module.exports = {createToolboxView};
