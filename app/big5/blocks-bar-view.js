"use strict";
function createBlocksBarView({root, onMode, onEdge, onStep}) {
    root.className = "big5-drawing-bar";
    const group = label => {
        const node = document.createElement("div");
        node.className = "big5-draw-segments";
        node.setAttribute("role", "group");
        node.setAttribute("aria-label", label);
        root.append(node);
        return node;
    };
    const button = (parent, id, text, action) => {
        const node = document.createElement("button");
        node.id = `big5-blocks-${id}`;
        node.type = "button";
        node.textContent = text;
        node.onclick = action;
        parent.append(node);
        return node;
    };
    const modes = group("Blocks mode");
    const modeButtons = [["h", "Horizontal"], ["v", "Vertical"]]
        .map(([id, label]) => [id, button(modes, id, label, () => onMode(id))]);
    const edges = group("Paint direction");
    const edgeButtons = [["bottom", "↑"], ["top", "↓"], ["left", "→"], ["right", "←"]]
        .map(([edge, arrow]) => {
            const node = button(edges, `edge-${edge}`, arrow, () => onEdge(edge));
            node.title = `Grow from ${edge}`;
            node.setAttribute("aria-label", node.title);
            return [edge, node];
        });
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.id = "big5-blocks-step";
    checkbox.type = "checkbox";
    checkbox.onchange = () => onStep(checkbox.checked);
    label.append(checkbox, "Half Block Step");
    root.append(label);
    return {update({mode, edge, step, allowed, available}) {
        for (const [id, node] of modeButtons) {
            node.disabled = !allowed || !available[id];
            node.setAttribute("aria-pressed", String(mode === id));
        }
        for (const [id, node] of edgeButtons) {
            node.hidden = mode === "v" ? id === "top" || id === "bottom" : id === "left" || id === "right";
            node.disabled = !allowed;
            node.setAttribute("aria-pressed", String(edge === id));
        }
        const supportsStep = mode === "h";
        checkbox.checked = supportsStep && step;
        checkbox.disabled = !allowed || !supportsStep;
        label.title = supportsStep ? "" : "Half Block Step is available in Horizontal mode only.";
    }};
}

module.exports = {createBlocksBarView};
