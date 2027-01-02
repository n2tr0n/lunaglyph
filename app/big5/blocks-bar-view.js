"use strict";
function createBlocksBarView({root, onMode, onEdge, onStep, onPath}) {
    root.className = "big5-drawing-bar";
    const group = (label, parent = root) => {
        const node = document.createElement("div");
        node.className = "big5-draw-segments";
        node.setAttribute("role", "group");
        node.setAttribute("aria-label", label);
        parent.append(node);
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
    const modes = document.createElement("div");
    modes.className = "big5-blocks-modes";
    modes.setAttribute("role", "group");
    modes.setAttribute("aria-label", "Blocks mode");
    root.append(modes);
    const orientation = group("Stair step orientation", modes);
    const triangles = group("Triangle mode", modes);
    const modeButtons = [["auto", "Auto"], ["h", "Horizontal"], ["v", "Vertical"], ["horizontal-triangles", "Triangles"]]
        .map(([id, label]) => [id, button(id === "horizontal-triangles" ? triangles : orientation, id, label, () => onMode(id))]);
    modeButtons[0][1].title = "Choose Horizontal or Vertical from the start of the drag.";
    const paths = group("Blocks path");
    const pathButtons = [["freehand", "Freehand"], ["line", "Line"], ["curve", "Curve"]]
        .map(([id, text]) => [id, button(paths, id, text, () => onPath(id))]);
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
    label.append(checkbox, "Half-width Steps");
    root.append(label);
    return {update({mode, activeEdges, step, path, allowed, available}) {
        for (const [id, node] of modeButtons) {
            node.disabled = !allowed || !available[id];
            node.setAttribute("aria-pressed", String(mode === id));
        }
        for (const [id, node] of edgeButtons) {
            const vertical = id === "left" || id === "right";
            node.hidden = mode !== "auto" && vertical !== (mode === "v");
            node.disabled = !allowed;
            node.setAttribute("aria-pressed", String(activeEdges.includes(id)));
        }
        for (const [id, node] of pathButtons) {
            node.disabled = !allowed;
            node.setAttribute("aria-pressed", String(path === id));
        }
        const supportsStep = mode !== "v";
        checkbox.checked = supportsStep && step;
        checkbox.disabled = !allowed || !supportsStep;
        label.title = mode === "auto" ? "Applies when Auto chooses Horizontal." :
            supportsStep ? "" : "Available in the horizontal modes.";
    }};
}

module.exports = {createBlocksBarView};
