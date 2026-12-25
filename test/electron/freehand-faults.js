"use strict";
// Test-only boundary instrumentation; successful rendering, I/O and history stay real.
let installed = false, renderGate = null, failure = false, commands = [];
let glyphGate = null, glyphFailure = false;
let sampleRequests = 0;
function install() {
    if (installed) return;
    installed = true;
    const module = require("../../app/big5/session"), create = module.createSession, bundles = new WeakMap();
    function wrap(bundle) {
        if (!bundle) return bundle;
        if (!bundles.has(bundle)) {
            const original = bundle.renderer;
            const renderer = Object.freeze({...original, async renderGlyph(request) {
                if (glyphGate) { const gate = glyphGate; glyphGate = null; gate.enter(); await gate.wait; if (gate.error) throw gate.error; }
                if (glyphFailure) { glyphFailure = false; throw Error("Injected glyph preview failure"); }
                return original.renderGlyph(request);
            }, async render(...args) {
                if (renderGate) { const gate = renderGate; renderGate = null; gate.enter(); await gate.wait; }
                if (failure) { failure = false; throw Object.assign(Error("Injected freehand render failure"), {code: "INJECTED_FREEHAND_RENDER"}); }
                return original.render(...args);
            }});
            bundles.set(bundle, Object.freeze({...bundle, renderer}));
        }
        return bundles.get(bundle);
    }
    module.createSession = options => {
        const session = create({...options, defaultBundle: wrap(options.defaultBundle), resolveBundle: async state => wrap(await options.resolveBundle(state))});
        return Object.freeze({...session, dispatch(command) { commands.push(command.type); return session.dispatch(command); },
            sampleArtwork(request, accept) { sampleRequests++; return session.sampleArtwork(request, accept); }});
    };
}
function gateRender() {
    if (renderGate) throw Error("Render gate already armed");
    let enter, release;
    const entered = new Promise(r => { enter = r; }), wait = new Promise(r => { release = r; });
    renderGate = {enter, wait}; return {entered, release};
}
function gateGlyph() {
    if (glyphGate) throw Error("Glyph gate already armed");
    let enter, release;
    const entered = new Promise(r => { enter = r; }), wait = new Promise(r => { release = r; });
    const gate = glyphGate = {enter, wait}; return {entered, release(error) { gate.error = error; release(); }};
}
module.exports = {install, gateRender, gateGlyph, sampleCount: () => sampleRequests, failNextGlyph() { glyphFailure = true; }, failNextRender() { failure = true; }, takeCommands() { const result = commands; commands = []; return result; }};
