const assert = require("node:assert/strict");

function activeTool(root = document.getElementById("big5-panel")) {
    return root.dataset.activeTool;
}

// requestOnly is intentional for tests holding the production rendering gate.
async function selectTool(value, {root = document.getElementById("big5-panel"), toolboxRoot, requestOnly = false, idle} = {}) {
    if (!toolboxRoot) {
        assert.equal(root, document.getElementById("big5-panel"), "Isolated panels must supply their explicit public toolbox root");
        toolboxRoot = document.getElementById("big5-toolbox");
    }
    const sidebar = toolboxRoot;
    if (value === "select") sidebar.querySelector("#big5-tool-select").click();
    else if (["colorize", "fill", "eyedropper"].includes(value)) sidebar.querySelector(`#big5-tool-${value}`).click();
    else if (["stamp", "freehand"].includes(value)) {
        if (!["stamp", "freehand"].includes(activeTool(root))) {
            sidebar.querySelector("#big5-tool-draw").click();
            await (idle ? idle() : require("../../app/big5/controller").ready.then(ui => ui.idle()));
        }
        const mode = root.querySelector("#big5-draw-mode");
        mode.value = value; mode.dispatchEvent(new Event("change", {bubbles: true}));
    } else {
        const node = root.querySelector("#big5-tool-mode");
        assert.ok([...node.options].some(option => option.value === value), `Visible Other tools offers ${value}`);
        node.value = value; node.dispatchEvent(new Event("change", {bubbles: true}));
    }
    if (!requestOnly) await (idle ? idle() : require("../../app/big5/controller").ready.then(ui => ui.idle()));
}

module.exports = {selectTool, activeTool};
