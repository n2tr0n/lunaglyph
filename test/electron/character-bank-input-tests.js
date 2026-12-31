const assert = require("node:assert/strict");
const {ipcRenderer} = require("electron");
const {createSession} = require("../../app/big5/session");
const {bindInput} = require("../../app/big5/input");
const {profile, rendering} = require("../big5/helpers");

async function run() {
    const p = profile();
    const session = createSession({profile: p, rendering: rendering(), io: {}, renderer: {async render() { return {}; }}});
    const element = document.createElement("div"); element.style.cssText = "width:800px;height:460px"; document.body.appendChild(element);
    let blocked = false;
    const selectedBanks = [];
    const input = bindInput({element, snapshot: session.snapshot, command: session.dispatch,
        artworkInputBlocked: () => blocked, getBankSlot: index => ({bytes: [65 + index], profileHash: p.fingerprint}),
        selectNamedBank: index => selectedBanks.push(index)});
    const key = async (keyCode, modifiers = []) => {
        await ipcRenderer.invoke("bank_test_input", {type: "keyDown", keyCode, modifiers});
        await ipcRenderer.invoke("bank_test_input", {type: "keyUp", keyCode, modifiers});
        await input.idle();
    };
    try {
        input.focus();
        for (let i = 0; i < 12; i++) await key(`F${i + 1}`);
        assert.deepEqual(session.snapshot().state.cells.slice(0, 12).map(c => c.bytes), Array.from({length: 12}, (_, i) => [65 + i]), "Trusted F1–F12 must type exactly one selected byte each");
        assert.equal(session.snapshot().cursor.x, 12);
        const before = session.snapshot();
        for (const modifier of ["shift", "control", "alt", "meta"]) await key("F1", [modifier]);
        await key("F12", ["control"]);
        await key("F2", ["control", "shift"]);
        assert.deepEqual(selectedBanks, [0, 11], "Only Ctrl+F-key selects a named bank");
        assert.deepEqual(session.snapshot(), before, "Modified F-keys do not insert");
        const sink = document.getElementById("big5-text-input");
        const f1 = (type, options) => sink.dispatchEvent(new KeyboardEvent(type, {key: "F1", code: "F1", bubbles: true, cancelable: true, ...options}));
        f1("keydown", {ctrlKey: true});
        f1("keydown", {repeat: true});
        await input.idle();
        assert.deepEqual(session.snapshot(), before, "Releasing Ctrl while F1 repeats must not type the selected glyph");
        f1("keyup");
        assert.deepEqual(selectedBanks, [0, 11, 0]);
        blocked = true;
        await key("F1"); await key("F2", ["control"]); await key("Right"); await key("Return");
        assert.deepEqual(selectedBanks, [0, 11, 0], "A modal blocks switching banks");
        element.dispatchEvent(new MouseEvent("mousedown", {bubbles: true, clientX: 35, clientY: 5, button: 0}));
        await input.idle();
        assert.deepEqual(session.snapshot(), before, "Chooser guard blocks forced artwork focus and pointer/navigation routes");
        blocked = false;
        sink.dispatchEvent(new CompositionEvent("compositionstart", {bubbles: true}));
        await session.dispatch({type: "setTypingColors", fg: 7, bg: 0});
        const composition = session.snapshot(); await key("F1");
        assert.deepEqual(session.snapshot(), composition);
        sink.dispatchEvent(new CompositionEvent("compositionend", {bubbles: true}));
        await key("F1"); assert.deepEqual(session.snapshot(), composition, "Composition quarantine remains active");
        await key("Right"); await session.dispatch({type: "selectAll"});
        const rectangle = session.snapshot(); await key("F1"); assert.deepEqual(session.snapshot(), rectangle);
        await session.dispatch({type: "deselect"});
        const form = document.createElement("input"); document.body.appendChild(form); form.focus();
        const formBefore = session.snapshot(); await key("F1"); assert.deepEqual(session.snapshot(), formBefore); form.remove();
        input.focus();
        const repeatStart = session.snapshot().cursor.x;
        await ipcRenderer.invoke("bank_test_input", {type: "keyDown", keyCode: "F2"});
        await ipcRenderer.invoke("bank_test_input", {type: "keyDown", keyCode: "F2"});
        await ipcRenderer.invoke("bank_test_input", {type: "keyUp", keyCode: "F2"});
        await input.idle();
        assert.equal(session.snapshot().cursor.x, repeatStart + 2, "Held F-key repeat follows ordinary keydown typing, not keyup");
        assert.deepEqual(session.snapshot().state.cells.slice(repeatStart, repeatStart + 2).map(c => c.bytes), [[66], [66]]);
        await session.dispatch({type: "setEditMode", mode: "insert"});
        await session.dispatch({type: "moveCursor", action: {type: "point", x: 0, y: 0}});
        await input.activateBank({bytes: [90], profileHash: p.fingerprint}, true);
        assert.deepEqual(session.snapshot().state.cells.slice(0, 3).map(c => c.bytes), [[90], [66], [67]], "Mouse-bank route overwrites rather than shifting in Insert mode");
        assert.equal(session.snapshot().cursor.x, 1);
        assert.equal(session.snapshot().editMode, "insert", "Bank click does not change keyboard typing mode");
        return "PASS: character-bank input trusted F1–F12, repeat, modifiers, chooser, composition, rectangle and form guards";
    } finally { input.dispose(); element.remove(); }
}
module.exports = {run};
