const assert = require("node:assert/strict");
const {ipcRenderer} = require("electron");
const {createSession} = require("../../app/big5/session");
const {bindInput} = require("../../app/big5/input");
const {profile, rendering} = require("../big5/helpers");
async function run() {
    const p = profile(), s = createSession({profile: p, rendering: rendering(), io: {}, renderer: {glyphStatus: () => ({available: true}), async render() { return {}; }}});
    const element = document.createElement("div"); element.style.cssText = "position:absolute;left:0;top:0;width:800px;height:460px"; document.body.appendChild(element);
    let tool = "stamp", blocked = false;
    const choice = {bytes: [162, 204], profileHash: p.fingerprint, fg: 6, bg: 3};
    const input = bindInput({element, snapshot: s.snapshot, command: s.dispatch, getTool: () => tool, getStampChoice: () => choice, artworkInputBlocked: () => blocked});
    const click = async x => { for (const type of ["mouseDown", "mouseUp"]) { await ipcRenderer.invoke("stamp_test_pointer", {type, x: x * 10 + 5, y: 5, button: "left", clickCount: 1}); await input.idle(); } };
    try {
        const before = s.snapshot();
        await ipcRenderer.invoke("stamp_test_pointer", {type: "mouseDown", x: 105, y: 5, button: "left", clickCount: 1});
        choice.bytes[0] = 161; choice.fg = 1; choice.bg = 0;
        await input.idle();
        await ipcRenderer.invoke("stamp_test_pointer", {type: "mouseUp", x: 105, y: 5, button: "left", clickCount: 1}); await input.idle();
        assert.deepEqual(s.snapshot().state.cells[10], {blink: false, owner: 10, bytes: [162, 204], fg: 6, bg: 3}, "Trusted pointer Stamp must preserve captured alias and colours instead of moving cursor");
        assert.deepEqual(s.snapshot().cursor, before.cursor);
        await s.dispatch({type: "undo"}); assert.deepEqual(s.snapshot().state, before.state);
        blocked = true; await click(20); assert.deepEqual(s.snapshot().state, before.state);
        blocked = false; tool = "select"; await click(20); assert.equal(s.snapshot().cursor.x, 20);
        console.log("PASS: isolated real input stamp alias/receipt/default/blocked");
    } finally { input.dispose(); element.remove(); }
}
module.exports = {run};
