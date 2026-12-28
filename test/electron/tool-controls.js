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
    else if (value === "colorize") throw new TypeError("Standalone Colorize is retired; select draw-colorize explicitly");
    else if (value === "draw-colorize") {
        if (!["freehand", "stamp", "draw-colorize"].includes(activeTool(root))) {
            sidebar.querySelector("#big5-tool-draw").click();
            await (idle ? idle() : require("../../app/big5/controller").ready.then(ui => ui.idle()));
        }
        const node = root.querySelector("#big5-draw-colorize");
        assert.ok(node && !node.disabled && !node.closest('[hidden]'), "Visible Draw offers Colorize");
        if (activeTool(root) !== value) node.click();
    }
    else if (["fill", "eyedropper", "line", "rectangle", "ellipse"].includes(value)) sidebar.querySelector(`#big5-tool-${value}`).click();
    else if (["stamp", "freehand"].includes(value)) {
        if (!["stamp", "freehand"].includes(activeTool(root))) {
            sidebar.querySelector("#big5-tool-draw").click();
            await (idle ? idle() : require("../../app/big5/controller").ready.then(ui => ui.idle()));
        }
        // Draw deliberately retired its protective Stamp mode: both clicks and
        // drags now use Freehand overwrite. Strict stampEncoded core tests remain separate.
        assert.equal(activeTool(root), 'freehand', 'Artist Draw uses unified click/drag overwrite');
    } else {
        const family = value.split("-")[0];
        if (!["line", "rectangle", "ellipse"].includes(family) || ![`${family}-character`, `${family}-colorize`].includes(value)) {
            throw new TypeError(`Unsupported tool route: ${value}`);
        }
        const button = sidebar.querySelector(`#big5-tool-${family}`);
        assert.ok(button, `Sidebar offers ${family}`);
        // Same-family context requests must register immediately, including
        // requestOnly calls made while rendering is deliberately held. Compound
        // cross-family requests need the family's context to become effective
        // first; use a bare family ID for a non-waiting gated family switch.
        if (!activeTool(root).startsWith(`${family}-`)) {
            button.click();
            await (idle ? idle() : require("../../app/big5/controller").ready.then(ui => ui.idle()));
        }
        const node = root.querySelector(`#big5-${family}-colorize`);
        assert.ok(node && !node.closest('[hidden]'), `Visible ${family} mode offers ${value}`);
        if (activeTool(root) !== value) node.click();
    }
    if (!requestOnly) await (idle ? idle() : require("../../app/big5/controller").ready.then(ui => ui.idle()));
}

async function setEyedropperReveal(ui, enabled) {
    assert.equal((await ui.localDrawing("editor", {action: "showSettings"})).ok, true);
    const settings = document.getElementById("big5-settings-modal");
    const toggle = settings.querySelector("[data-settings-reveal-sampled-glyph]");
    const waitFor = async condition => {
        const deadline = Date.now() + 2000;
        while (!condition() && Date.now() < deadline) await new Promise(requestAnimationFrame);
        assert.ok(condition(), "Settings operation finished");
    };
    if (toggle.checked !== enabled) toggle.click();
    await waitFor(() => !toggle.disabled && toggle.checked === enabled);
    settings.querySelector("[data-settings-close]").click();
    await waitFor(() => !settings.isConnected);
    return true;
}

function setEyedropperRevealInWindow(win, enabled) {
    const controller = JSON.stringify(require.resolve("../../app/big5/controller"));
    return win.webContents.executeJavaScript(
        `require(${controller}).ready.then(ui => require(${JSON.stringify(__filename)}).setEyedropperReveal(ui, ${enabled}))`);
}

module.exports = {selectTool, activeTool, setEyedropperReveal, setEyedropperRevealInWindow};
