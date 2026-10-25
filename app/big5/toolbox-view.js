function createToolboxView({root, onSelect, onDraw, onTool}) {
    const buttons = [["select", "Select/Text", onSelect], ["draw", "Draw", onDraw], ["colorize", "Colorize", () => onTool("colorize")], ["fill", "Fill", () => onTool("fill")], ["eyedropper", "Eyedropper", () => onTool("eyedropper")]].map(([id, label, action]) => {
        const button = document.createElement("button");
        button.id = `big5-tool-${id}`; button.type = "button";
        button.textContent = label; button.title = label; button.setAttribute("aria-label", label);
        button.onclick = () => { if (!button.disabled) action(); };
        root.appendChild(button); return button;
    });
    return {update({tool, disabled, drawDisabled, busy}) {
        root.setAttribute("aria-busy", String(busy));
        buttons.forEach(button => { button.disabled = disabled || (button.id === "big5-tool-draw" && drawDisabled); });
        buttons[0].setAttribute("aria-pressed", String(tool === "select"));
        buttons[1].setAttribute("aria-pressed", String(["stamp", "freehand"].includes(tool)));
        for (const id of ["colorize", "fill", "eyedropper"]) root.querySelector(`#big5-tool-${id}`).setAttribute("aria-pressed", String(tool === id));
    }, dispose() {
        for (const button of buttons) button.onclick = null;
        root.remove();
    }};
}
module.exports = {createToolboxView};
