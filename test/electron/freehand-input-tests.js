const assert = require("node:assert/strict");
const {ipcRenderer} = require("electron");
const {createSession} = require("../../app/big5/session");
const {bindInput} = require("../../app/big5/input");
const {profile, rendering} = require("../big5/helpers");
async function run() {
    const p = profile(), options = {}, saved = [];
    const s = createSession({profile: p, rendering: rendering(), io: {async save({state, destination}) { saved.push(state); return {savedState: state, path: destination}; }},
        renderer: {glyphStatus: () => ({available: true}), async render() { if (options.gate) { options.started(); await options.gate; } return {}; }}});
    const element = document.createElement("div"); element.style.cssText = "position:absolute;left:0;top:0;width:800px;height:460px;z-index:99999"; document.body.appendChild(element);
    let blocked = false;
    const choice = {bytes: [162, 204], profileHash: p.fingerprint, fg: 6, bg: 3};
    const input = bindInput({element, snapshot: s.snapshot, command: s.dispatch, getTool: () => "freehand", getStampChoice: () => choice, artworkInputBlocked: () => blocked});
    let pointerId;
    const rememberPointer = e => { pointerId = e.pointerId; };
    element.addEventListener("pointerdown", rememberPointer);
    const event = async (type, x, held = false) => {
        await ipcRenderer.invoke("freehand_test_pointer", {type, x: x * 10 + 5, y: 5, button: "left", clickCount: 1, ...(held ? {modifiers: ["leftButtonDown"]} : {})});
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    };
    try {
        const before = s.snapshot().state;
        await event("mouseDown", 3); await input.idle();
        assert.deepEqual(s.snapshot().state.cells[3], {owner: 3, bytes: [162, 204], fg: 6, bg: 3}, "Held Freehand paints at physical press before release");
        choice.bytes[0] = 164; choice.bytes[1] = 81; choice.fg = 1;
        await event("mouseMove", 7, true); await input.idle();
        for (const x of [3, 5, 7]) assert.deepEqual(s.snapshot().state.cells[x], {owner: x, bytes: [162, 204], fg: 6, bg: 3});
        await event("mouseUp", 7); await input.idle();
        await s.dispatch({type: "undo"}); assert.deepEqual(s.snapshot().state, before);
        choice.bytes = [65]; choice.fg = 6;
        let release; options.gate = new Promise(r => { release = r; });
        const reached = new Promise(r => { options.started = r; });
        await event("mouseDown", 3); await reached;
        await event("mouseMove", 10, true); await event("mouseMove", 5, true);
        blocked = true;
        const finishing = input.finishFreehand();
        options.gate = null; release(); await finishing;
        await s.dispatch({type: "save", destination: "/input.mb5"});
        for (let x = 3; x <= 10; x++) assert.deepEqual(saved[0].cells[x], {owner: x, bytes: [65], fg: 6, bg: 3}, "Blocked termination drains previously admitted bent path");
        await event("mouseUp", 5); await input.idle();
        blocked = false;
        await event("mouseDown", 15); await input.idle();
        element.dispatchEvent(new PointerEvent("pointercancel", {pointerId: 99})); await input.idle();
        assert.notEqual(s.snapshot().freehand, null, "Unrelated cancellation cannot finish the owning stroke");
        element.dispatchEvent(new PointerEvent("pointercancel", {pointerId})); await input.idle();
        assert.equal(s.snapshot().freehand, null, "Cancel keeps and finishes the stroke");
        assert.deepEqual(s.snapshot().state.cells[15].bytes, [65]);
        await event("mouseUp", 15);
        let releaseRapid; options.gate = new Promise(r => { releaseRapid = r; });
        const rapidReached = new Promise(r => { options.started = r; });
        await event("mouseDown", 25); await rapidReached;
        await event("mouseMove", 29, true); await event("mouseUp", 29);
        await event("mouseDown", 35);
        const saving = (input.freehandBusy() ? input.finishFreehand().then(() => s.dispatch({type: "save", destination: "/rapid.mb5"})) : s.dispatch({type: "save", destination: "/rapid.mb5"}));
        options.gate = null; releaseRapid(); await saving; await input.idle();
        for (let x = 25; x <= 29; x++) assert.deepEqual(saved.at(-1).cells[x], {owner: x, bytes: [65], fg: 6, bg: 3}, "Rapid fresh press cannot steal the pending terminal drain from Save");
        await event("mouseUp", 35);
        // Explicitly exercise the guarded held-mouse fallback and duplicate route.
        element.dispatchEvent(new PointerEvent("pointerdown", {button: 0, buttons: 1, pointerId: 17, pointerType: "mouse", clientX: 405, clientY: 25})); await input.idle();
        element.dispatchEvent(new MouseEvent("mousemove", {buttons: 1, clientX: 435, clientY: 25})); await input.idle();
        const fallback = s.snapshot().state;
        element.dispatchEvent(new PointerEvent("pointermove", {buttons: 1, pointerId: 17, pointerType: "mouse", clientX: 435, clientY: 25})); await input.idle();
        assert.deepEqual(s.snapshot().state, fallback, "Pointer and held-mouse routes deduplicate anchors");
        for (let x = 40; x <= 43; x++) assert.deepEqual(fallback.cells[80 + x].bytes, [65]);
        element.dispatchEvent(new PointerEvent("lostpointercapture", {pointerId: 99})); await input.idle(); assert.notEqual(s.snapshot().freehand, null);
        element.dispatchEvent(new PointerEvent("lostpointercapture", {pointerId: 17})); await input.idle(); assert.equal(s.snapshot().freehand, null);
        for (const reason of ["escape", "window-blur", "capture-loss"]) {
            const x = reason === "escape" ? 45 : reason === "window-blur" ? 50 : 55;
            await event("mouseDown", x); await input.idle();
            element.dispatchEvent(new PointerEvent("lostpointercapture", {pointerId: 99})); await input.idle();
            assert.notEqual(s.snapshot().freehand, null, "Unrelated/late capture loss does not end a new stroke");
            if (reason === "escape") await ipcRenderer.invoke("freehand_test_pointer", {type: "keyDown", keyCode: "Escape"});
            else if (reason === "window-blur") window.dispatchEvent(new Event("blur"));
            else element.dispatchEvent(new PointerEvent("lostpointercapture", {pointerId}));
            await input.idle(); assert.equal(s.snapshot().freehand, null, `${reason}: keeps and finishes the owning stroke`);
            assert.deepEqual(s.snapshot().state.cells[x].bytes, [65]); await event("mouseUp", x);
        }
        console.log("PASS: freehand trusted live input, frozen alias/colours, sparse path, one Undo, gated bounded drain and blocked termination");
    } finally { element.removeEventListener("pointerdown", rememberPointer); input.dispose(); element.remove(); }
}
module.exports = {run};
