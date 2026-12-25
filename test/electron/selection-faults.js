"use strict";
// Test-only preload instrumentation at the actual controller/session boundary.
// Successful calls still use the real destination renderer/session/history.
let remaining = null, commands = [], installed = false, afterPosition = null;
let openGate = null, beforeCommand = null, afterCommand = null;
let clipboardWriteGate = null, rejectedCommand = null;
function install() {
    if (installed) return;
    installed = true;
    const module = require("../../app/big5/session"), create = module.createSession;
    const bundles = new WeakMap();
    function wrap(bundle) {
        if (!bundle) return bundle;
        if (!bundles.has(bundle)) {
            const original = bundle.renderer;
            function checkRender() {
                if (remaining !== null) {
                    if (remaining === 0) {
                        remaining = null;
                        throw Object.assign(new Error("Injected floating preview render failure"), {code: "INJECTED_PREVIEW_RENDER"});
                    }
                    remaining--;
                }
            }
            const renderer = Object.freeze({...original, async render(state) {
                checkRender();
                return original.render(state);
            }, async renderBlockPreview(base, changes) {
                checkRender();
                return original.renderBlockPreview(base, changes);
            }});
            bundles.set(bundle, Object.freeze({...bundle, renderer}));
        }
        return bundles.get(bundle);
    }
    module.createSession = options => {
        const original = options.io || require("../../app/big5/ansi-io").createAnsiIO();
        const io = {...original, async openAnsi(...args) {
            if (openGate) { const gate = openGate; openGate = null; gate.started(); await gate.released; }
            return original.openAnsi(...args);
        }};
        const clipboard = {...options.clipboard, async write(...args) {
            if (clipboardWriteGate) {
                const gate = clipboardWriteGate; clipboardWriteGate = null;
                gate.started(); await gate.released;
            }
            return options.clipboard.write(...args);
        }};
        const session = create({...options, io, clipboard, defaultBundle: wrap(options.defaultBundle)});
        return Object.freeze({...session, async dispatch(command, expectedPreview) {
            commands.push(command.type);
            if (beforeCommand?.type === command.type) {
                const hook = beforeCommand; beforeCommand = null; await hook.callback();
            }
            if (rejectedCommand === command.type) {
                rejectedCommand = null;
                return {ok: false, changed: false, error: {code: "SESSION_BUSY", message: "Test rejection before session dispatch"}};
            }
            return session.dispatch(command, expectedPreview).then(async result => {
                if (command.type === "positionPreview" && afterPosition) {
                    const callback = afterPosition; afterPosition = null;
                    await callback(result);
                }
                if (afterCommand?.type === command.type) {
                    const hook = afterCommand; afterCommand = null; await hook.callback(result);
                }
                return result;
            });
        }});
    };
}
module.exports = {install, failRenderAfter(count) {
    if (!installed || !Number.isSafeInteger(count) || count < 0) throw Error("Invalid fault setup");
    remaining = count;
}, afterNextPosition(callback) {
    if (!installed || typeof callback !== "function" || afterPosition) throw Error("Invalid position gate setup");
    afterPosition = callback;
}, beforeNextCommand(type, callback) {
    if (beforeCommand) throw Error("Before-command gate already armed"); beforeCommand = {type, callback};
}, afterNextCommand(type, callback) {
    if (afterCommand) throw Error("After-command gate already armed"); afterCommand = {type, callback};
}, rejectNextCommand(type) {
    if (rejectedCommand) throw Error("Command rejection already armed"); rejectedCommand = type;
}, gateNextClipboardWrite() {
    if (clipboardWriteGate) throw Error("Clipboard write gate already armed");
    let started, release;
    const entered = new Promise(resolve => { started = resolve; }), released = new Promise(resolve => { release = resolve; });
    clipboardWriteGate = {started, released}; return {entered, release};
}, gateNextOpen() {
    if (openGate) throw Error("Open gate already armed");
    let started, release;
    const entered = new Promise(resolve => { started = resolve; }), released = new Promise(resolve => { release = resolve; });
    openGate = {started, released}; return {entered, release};
}, takeCommands() { const result = commands; commands = []; return result; }, pendingFault: () => remaining};
