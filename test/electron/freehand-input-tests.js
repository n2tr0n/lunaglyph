const assert = require("node:assert/strict");
const {ipcRenderer} = require("electron");
const {createSession} = require("../../app/big5/session");
const {bindInput} = require("../../app/big5/input");
const {profile, rendering} = require("../big5/helpers");
async function run() {
    const p = profile(), options = {}, saved = [];
    const currentRendering = rendering();
    const s = createSession({profile: p, rendering: currentRendering, ansiDefaults: {profile: p, rendering: currentRendering},
        io: {async saveAnsi({state, destination}) { saved.push(state); return {path: destination, canonicalPath: require("node:path").resolve(destination), sha256: "0".repeat(64)}; }},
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
        assert.deepEqual(s.snapshot().state.cells[3], {blink: false, owner: 3, bytes: [162, 204], fg: 6, bg: 3}, "Held Freehand paints at physical press before release");
        choice.bytes[0] = 164; choice.bytes[1] = 81; choice.fg = 1;
        await event("mouseMove", 7, true); await input.idle();
        for (const x of [3, 5, 7]) assert.deepEqual(s.snapshot().state.cells[x], {blink: false, owner: x, bytes: [162, 204], fg: 6, bg: 3});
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
        await s.dispatch({type: "save", destination: "/input.ans"});
        for (let x = 3; x <= 10; x++) assert.deepEqual(saved[0].cells[x], {blink: false, owner: x, bytes: [65], fg: 6, bg: 3}, "Blocked termination drains previously admitted bent path");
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
        const saving = (input.freehandBusy() ? input.finishFreehand().then(() => s.dispatch({type: "save", destination: "/rapid.ans"})) : s.dispatch({type: "save", destination: "/rapid.ans"}));
        options.gate = null; releaseRapid(); await saving; await input.idle();
        for (let x = 25; x <= 29; x++) assert.deepEqual(saved.at(-1).cells[x], {blink: false, owner: x, bytes: [65], fg: 6, bg: 3}, "Rapid fresh press cannot steal the pending terminal drain from Save");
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
    await splitRouting();
}
async function splitRouting() {
    const p = profile(), s = createSession({profile: p, rendering: rendering(), io: {}, renderer: {glyphStatus: () => ({available: true}), async render() { return {}; }}});
    const element = document.createElement("div"); element.style.cssText = "position:absolute;left:0;top:0;width:800px;height:460px;z-index:99999"; document.body.appendChild(element);
    let tool = "stamp";
    const drawing = {bytes: [162, 204], profileHash: p.fingerprint, attrs: [{fg: 12, bg: 1}, {fg: 3, bg: 6}]};
    const uniform = {bytes: [162, 204], profileHash: p.fingerprint, fg: 9, bg: 4};
    const input = bindInput({element, snapshot: s.snapshot, command: s.dispatch, getTool: () => tool,
        getDrawingChoice: () => drawing, getStampChoice: () => uniform, getColorizeChoice: () => ({profileHash: p.fingerprint, paintFg: true, paintBg: false, fg: 14, bg: 0})});
    const pointer = (type, x, y = 0) => element.dispatchEvent(new PointerEvent(type, {button: 0, buttons: type === "pointerup" ? 0 : 1, pointerId: 71, pointerType: "mouse", clientX: x * 10 + 5, clientY: y * 20 + 5}));
    try {
        pointer("pointerdown", 3); drawing.attrs[0].fg = 2; drawing.attrs[1].bg = 0; await input.idle(); pointer("pointerup", 3); await input.idle();
        assert.deepEqual(s.snapshot().state.cells.slice(3, 5), [{blink: false, owner: 3, bytes: [162, 204], fg: 12, bg: 1}, {blink: false, owner: 3, bytes: null, fg: 3, bg: 6}], "Stamp captures nested drawing pairs before pointer queue");
        drawing.attrs = [{fg: 12, bg: 1}, {fg: 3, bg: 6}]; tool = "freehand";
        pointer("pointerdown", 7); await input.idle(); drawing.attrs[0].bg = 7;
        element.dispatchEvent(new MouseEvent("mousemove", {buttons: 1, clientX: 115, clientY: 5})); await input.idle();
        const prefix = s.snapshot().state; pointer("pointermove", 11); await input.idle(); assert.deepEqual(s.snapshot().state, prefix);
        pointer("pointerup", 11); await input.idle();
        for (const x of [7, 9, 11]) assert.deepEqual(s.snapshot().state.cells.slice(x, x + 2), [{blink: false, owner: x, bytes: [162, 204], fg: 12, bg: 1}, {blink: false, owner: x, bytes: null, fg: 3, bg: 6}]);
        for (const [row, shape] of [[1, "line-character"], [2, "rectangle-character"], [3, "ellipse-character"]]) {
            tool = shape; pointer("pointerdown", 3, row); pointer("pointermove", 7, row); await input.idle(); pointer("pointerup", 7, row); await input.idle();
            const cells = s.snapshot().state.cells.slice(row * 80, (row + 1) * 80);
            for (let x = 0; x < cells.length; x++) {
                if (cells[x].bytes?.length !== 2) continue;
                assert.deepEqual({fg: cells[x].fg, bg: cells[x].bg}, {fg: 12, bg: 7}, `${shape} left cell at ${x} uses captured drawing attrs`);
                assert.deepEqual(cells[x + 1], {blink: false, owner: cells[x].owner, bytes: null, fg: 3, bg: 6}, `${shape} right cell at ${x + 1} uses captured drawing attrs`);
            }
            assert.deepEqual(s.snapshot().state.cells[row * 80 + 3].bytes, [162, 204]);
        }
        for (const [row, shape] of [[4, "line-character"], [5, "rectangle-character"], [6, "ellipse-character"]]) {
            tool = shape; drawing.attrs = [{fg:12,bg:7},{fg:3,bg:6}];
            pointer("pointerdown",3,row); await input.idle();
            drawing.attrs = [{fg:12,bg:7,blink:false},{fg:3,bg:6,blink:false}];
            pointer("pointermove",7,row); await input.idle(); pointer("pointerup",7,row); await input.idle();
            assert.deepEqual(s.snapshot().state.cells[row*80+3],{owner:row*80+3,bytes:[162,204],fg:12,bg:7,blink:false},`${shape} treats legacy default and explicit false as the same captured brush`);
            const beforeBlinkChange=s.snapshot().state;
            pointer("pointerdown",13,row); await input.idle(); drawing.attrs[0].blink=true;
            pointer("pointermove",17,row); await input.idle(); pointer("pointerup",17,row); await input.idle();
            assert.deepEqual(s.snapshot().state,beforeBlinkChange,`${shape} still retires when actual Blink changes`);
        }
        tool = "draw-colorize"; pointer("pointerdown", 4); await input.idle(); pointer("pointerup", 4); await input.idle();
        assert.deepEqual(s.snapshot().state.cells[4], {blink: false, owner: 3, bytes: null, fg: 14, bg: 6});
        console.log("PASS: split input Stamp receipt capture/Freehand immutable pairs/mouse fallback/dedup/split shape attrs and Colorize isolation");
    } finally { input.dispose(); element.remove(); }
}
module.exports = {run};
