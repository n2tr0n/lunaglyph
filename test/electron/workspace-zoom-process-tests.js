const assert = require("node:assert/strict");
const {app} = require("electron");
const {createWorkspaceControls, bindWorkspaceZoom} = require("../../app/document/ui/workspace-controls");

try {
function target() {
    const listeners = new Map();
    return {
        addEventListener(type, listener) { listeners.set(type, listener); },
        removeEventListener(type, listener) { listeners.delete(type); },
        fire(type, event) { return listeners.get(type)?.(event); }
    };
}
const viewport = target(), doc = target(), commands = [];
viewport.contains = () => true;
const node = {tagName: "DIV", closest: () => null};
const guard = {editable: false, blocked: false};
const dispose = bindWorkspaceZoom({document: doc, viewport, canHandle: () => !guard.editable && !guard.blocked,
    onCommand: command => commands.push(command)});
const wheel = (deltaY, deltaX = 0, targetNode = node) => {
    let prevented = false;
    doc.fire("wheel", {target: targetNode, ctrlKey: true, metaKey: false, deltaY, deltaX,
        preventDefault() { prevented = true; }});
    return prevented;
};
let plainPrevented = false;
doc.fire("wheel", {target: node, ctrlKey: false, metaKey: false, deltaY: 20, deltaX: 0,
    preventDefault() { plainPrevented = true; }});
assert.equal(plainPrevented, false, "ordinary scrolling remains native");
viewport.contains = targetNode => targetNode === node;
assert.equal(wheel(1, 0, {tagName: "DIV", closest: () => null}), false, "Ctrl+wheel outside the workspace is native");
viewport.contains = () => true;
assert.equal(wheel(1), true, "valid Ctrl+wheel is consumed");
assert.deepEqual(commands, ["zoomOut"]);
assert.equal(wheel(1), true, "throttled Ctrl+wheel is still consumed");
assert.equal(commands.length, 1);
assert.equal(wheel(0, 1), false, "horizontal-only Ctrl+wheel remains native");
assert.equal(wheel(1, 0, {tagName: "INPUT", closest: selector => selector.includes("input") ? {} : null}), false, "editable target is not hijacked");
guard.blocked = true;
assert.equal(wheel(1), false, "blocked modal input is not hijacked");
guard.blocked = false;
let middlePrevented = false;
viewport.fire("mousedown", {button: 1, preventDefault() { middlePrevented = true; }});
assert.equal(middlePrevented, true);
assert.deepEqual(commands, ["zoomOut", "actualSize"]);
dispose();

const classes = {remove() {}, add() {}};
const element = {textContent: "", classList: classes, remove() {}};
const contents = {zoomFactor: 1};
const controls = createWorkspaceControls({webContents: contents, elements: {zoom: element}, document: {body: {appendChild() {}}}});
controls.zoomIn();
assert.equal(contents.zoomFactor, 1.1);
assert.equal(element.textContent, "110%");
controls.zoomIn();
assert.equal(element.textContent, "120%");
contents.zoomFactor = 2;
controls.zoomOut();
assert.equal(element.textContent, "190%", "A zoom step starts from the current window factor");
controls.actualSize();
assert.equal(element.textContent, "100%");
for (let i = 0; i < 25; i++) controls.zoomOut();
assert.equal(contents.zoomFactor, 0.5);
assert.equal(element.textContent, "50%");
for (let i = 0; i < 40; i++) controls.zoomIn();
assert.equal(contents.zoomFactor, 3);
assert.equal(element.textContent, "300%");
console.log("PASS: workspace zoom gesture and percentage regressions");
app.exit(0);
} catch (error) {
    console.error(error);
    app.exit(1);
}
