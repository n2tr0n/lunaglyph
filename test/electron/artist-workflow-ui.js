const assert = require("node:assert/strict");
const {ipcRenderer} = require("electron");
const {openChooserReady, selectCollection, chooseCollection} = require("./chooser-controls");

async function environment() {
    const ui = await require("../../app/big5/controller").ready;
    await ui.idle();
    const $ = selector => document.querySelector(selector);
    const idle = () => ui.idle();
    const ok = async command => {
        const result = await ui.command(command);
        assert.equal(result.ok, true, JSON.stringify(result));
        return result;
    };
    const click = selector => {
        const node = $(selector); assert.ok(node, selector); assert.equal(node.disabled, false, selector); node.click();
    };
    const change = async (selector, value) => {
        if (selector.startsWith('#big5-drawing-')) return require('./draw-controls').changeDrawingControl(selector, value, {idle});
        if (selector === "[data-bank-group]") { await chooseCollection(value); await idle(); return; }
        const node = $(selector); assert.ok(node, selector); assert.equal(node.disabled, false, selector);
        if (node.type === "checkbox") node.checked = value; else node.value = String(value);
        node.dispatchEvent(new Event("change", {bubbles: true})); await idle();
    };
    const choose = async hex => {
        await openChooserReady(); selectCollection("all"); await idle();
        const index = ui.session.activeResources().profile.entries().findIndex(e => Buffer.from(e.bytes).toString("hex") === hex);
        assert.ok(index >= 0, hex);
        await change("[data-grid-page-input]", Math.floor(index / 96) + 1);
        click(`[data-grid-entry][data-key="${hex}"]`); await idle();
    };
    const pointer = async (type, x, y, held = false) => {
        const state = ui.session.snapshot().state, rect = $("#canvas_container").getBoundingClientRect();
        await ipcRenderer.invoke("artist_workflow_input", {type, x: Math.round(rect.left + (x + .5) * rect.width / state.columns),
            y: Math.round(rect.top + (y + .5) * rect.height / state.rows), button: "left", clickCount: 1,
            ...(held ? {modifiers: ["leftButtonDown"]} : {})});
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); await idle();
    };
    const key = async keyCode => {
        $("#big5-text-input").focus();
        for (const type of ["keyDown", "keyUp"]) await ipcRenderer.invoke("artist_workflow_input", {type, keyCode});
        await idle();
    };
    return {ui, $, ok, change, click, choose, tool: require("./tool-controls").selectTool, pointer, key, idle};
}
module.exports = {environment};
