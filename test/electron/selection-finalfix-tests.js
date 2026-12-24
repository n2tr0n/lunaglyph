"use strict";
const assert = require("node:assert/strict"), path = require("node:path");
const {ipcRenderer} = require("electron"), faults = require("./selection-faults");
const clipboard = require("../../app/big5/desktop-clipboard");
async function run({scratch}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const snap = () => ui.session.snapshot(), sink = document.getElementById("big5-text-input");
    const ok = async command => { const r = await ui.command(command); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const native = action => ipcRenderer.invoke("p2c-native", action);
    const artwork = state => ({...state, source: undefined});
    const file = path.join(scratch, "finalfix-ingress.ans"); await ok({type: "saveAs", destination: file});
    const failures = [], check = (name, actual, expected) => {
        try { assert.deepEqual(actual, expected, name); } catch (error) { failures.push({name, actual, expected}); }
    };
    const reset = async () => { await ok({type: "open", path: file, kind: "ansi", confirm: async () => "discard"}); sink.focus(); await ui.idle(); };
    const originalRead = clipboard.read; let reads = 0;
    clipboard.read = function (...args) { reads++; return originalRead.apply(this, args); };
    try {
        for (const outcome of ["success", "failure", "cancel"]) {
            await reset();
            if (outcome === "cancel") await ok({type: "commitText", text: "A", documentEpoch: snap().documentEpoch});
            const before = snap(), gate = faults.gateNextOpen(); faults.takeCommands(); reads = 0;
            await native({command: {type: "open", path: outcome === "failure" ? file.replace(/\.ans$/, "-absent.ans") : file, kind: "ansi"}, cancelOpen: outcome === "cancel"});
            await gate.entered;
            await clipboard.writeText("old-document paste");
            let received;
            const receipt = new Promise(resolve => { received = (event, command) => { if (command.type === "beginPaste") resolve(); }; ipcRenderer.on("big5_command", received); });
            await native({events: [{type: "keyDown", keyCode: "V", modifiers: ["control"]}, {type: "keyUp", keyCode: "V", modifiers: ["control"]}]});
            await receipt; ipcRenderer.removeListener("big5_command", received);
            gate.release(); await ui.idle();
            const trace = faults.takeCommands();
            console.log("FINALFIX_NATIVE_OPEN:", JSON.stringify({outcome, beforeEpoch: before.documentEpoch, epoch: snap().documentEpoch, reads, trace, preview: snap().preview?.kind || null}));
            check(`${outcome}: no deferred clipboard read`, reads, 0);
            check(`${outcome}: no deferred Paste session dispatch`, trace, ["open"]);
            check(`${outcome}: no old native action creates preview`, snap().preview, null);
            check(`${outcome}: epoch`, snap().documentEpoch, before.documentEpoch + (outcome === "success" ? 1 : 0));
            check(`${outcome}: artwork retained`, artwork(snap().state), artwork(before.state));
            if (outcome !== "success") {
                for (const field of ["cursor", "selection", "rectangle", "dirty", "canUndo", "canRedo"]) check(`${outcome}: ${field}`, snap()[field], before[field]);
            }
            if (snap().preview) await ok({type: "cancelPreview"});
            // Load rejection is transient; a fresh action on the retained/current
            // document must still work after success, failure and cancellation.
            reads = 0; await native({events: [{type: "keyDown", keyCode: "V", modifiers: ["control"]}, {type: "keyUp", keyCode: "V", modifiers: ["control"]}]}); await ui.idle();
            assert.equal(reads, 1); assert.equal(snap().preview.kind, "paste"); await ok({type: "cancelPreview"});
        }
        for (const state of ["form", "composition"]) {
            await reset(); reads = 0; faults.takeCommands();
            const form = document.createElement("textarea"); document.body.appendChild(form);
            if (state === "form") form.focus();
            else sink.dispatchEvent(new CompositionEvent("compositionstart", {bubbles: true}));
            const releaseReceipt = (event, command) => {
                if (command.type !== "beginPaste") return;
                if (state === "form") sink.focus();
                else {
                    sink.dispatchEvent(new CompositionEvent("compositionend", {bubbles: true}));
                    sink.dispatchEvent(new KeyboardEvent("keydown", {key: "a", bubbles: true}));
                }
            };
            ipcRenderer.on("big5_command", releaseReceipt);
            await native({command: {type: "beginPaste"}}); await ui.idle(); ipcRenderer.removeListener("big5_command", releaseReceipt); form.remove();
            check(`${state}: receipt denial survives later focus/quarantine change`, reads, 0);
            check(`${state}: no Paste at delivery`, faults.takeCommands().filter(type => type === "beginPaste"), []);
            if (snap().preview) await ok({type: "cancelPreview"});
        }
        await reset();
        let entered, release;
        const waiting = new Promise(resolve => { entered = resolve; }), released = new Promise(resolve => { release = resolve; });
        const receiptEpoch = snap().documentEpoch; reads = 0; faults.takeCommands();
        faults.afterNextCommand("deselect", async () => { entered(); await released; await ok({type: "open", path: file, kind: "ansi"}); });
        await native({command: {type: "deselect"}}); await waiting;
        let acceptReceipt;
        const accepted = new Promise(resolve => { acceptReceipt = (event, command) => { if (command.type === "beginPaste") resolve(); }; ipcRenderer.on("big5_command", acceptReceipt); });
        await native({events: [{type: "keyDown", keyCode: "V", modifiers: ["control"]}, {type: "keyUp", keyCode: "V", modifiers: ["control"]}]});
        await accepted; ipcRenderer.removeListener("big5_command", acceptReceipt); release(); await ui.idle();
        check("Already received native action cannot cross subsequent direct activation", faults.takeCommands(), ["deselect", "open"]);
        check("Epoch-stamped action reads no clipboard after activation", reads, 0);
        check("Epoch-stamped action publishes no preview", snap().preview, null);
        check("Direct activation increments epoch", snap().documentEpoch, receiptEpoch + 1);
        if (snap().preview) await ok({type: "cancelPreview"});
        await reset();
        const orderedEpoch = snap().documentEpoch, orderedGate = faults.gateNextOpen(); faults.takeCommands();
        await native({command: {type: "open", path: file, kind: "ansi"}}); await orderedGate.entered;
        await native({command: {type: "open", path: file, kind: "ansi"}}); orderedGate.release(); await ui.idle();
        check("Legitimate native Open requests remain ordered", faults.takeCommands(), ["open", "open"]);
        check("Both ordered Opens activate", snap().documentEpoch, orderedEpoch + 2);
        await reset();
        await ok({type: "selectRectangle", anchor: {x: 0, y: 0}, focus: {x: 1, y: 0}});
        const epoch = snap().documentEpoch; faults.takeCommands();
        faults.afterNextCommand("deselect", async result => { assert.equal(result.ok, true); await ok({type: "open", path: file, kind: "ansi"}); });
        sink.dispatchEvent(new KeyboardEvent("keydown", {key: "ArrowRight", bubbles: true})); await ui.idle();
        const arrowTrace = faults.takeCommands();
        console.log("FINALFIX_ARROW_ACTIVATION:", JSON.stringify({trace: arrowTrace, epoch: snap().documentEpoch, cursor: snap().cursor}));
        check("Arrow after deselect activation dispatches no move", arrowTrace, ["deselect", "open"]);
        check("Arrow respects activated epoch", snap().documentEpoch, epoch + 1);
        check("Arrow leaves new-document cursor alone", snap().cursor, {x: 0, y: 0, preferredX: 0});
        await reset(); await ok({type: "selectAll"}); faults.takeCommands();
        const gate = faults.gateNextOpen(); let opening, deselected;
        const observed = new Promise(resolve => { deselected = resolve; });
        faults.beforeNextCommand("deselect", async () => { opening = ui.command({type: "open", path: file, kind: "ansi"}); await gate.entered; });
        faults.afterNextCommand("deselect", result => { assert.equal(result.ok, false); assert.equal(result.error.code, "SESSION_BUSY"); deselected(); });
        sink.dispatchEvent(new KeyboardEvent("keydown", {key: "ArrowRight", bubbles: true}));
        await observed;
        // Queue a microtask barrier behind the actual input continuation, without
        // awaiting UI idle while real Open I/O is intentionally gated.
        await Promise.resolve(); await Promise.resolve();
        gate.release(); await opening; await ui.idle();
        const failedTrace = faults.takeCommands();
        console.log("FINALFIX_ARROW_FAILURE:", JSON.stringify({trace: failedTrace, cursor: snap().cursor}));
        check("Failed real SESSION_BUSY deselect has no follow-up move", failedTrace, ["deselect", "open"]);
        await reset();
    } finally { clipboard.read = originalRead; }
    console.log("FINALFIX_FAILURES:", JSON.stringify(failures));
    assert.deepEqual(failures, [], "Production ingress/input stale-event regressions");
    return "PASS: finalfix native receipt Open success/failure/cancel/focus/IME and Arrow activation/failed-deselect";
}
module.exports = {run};
