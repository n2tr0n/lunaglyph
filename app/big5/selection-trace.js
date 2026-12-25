"use strict";
// A display/input observer only. Never retains a status, event or document object.
function createSelectionTrace({enabled, element, owner = window, documentTarget = element.ownerDocument, outline, eligible,
    emit, now = () => performance.now(), requestFrame = cb => requestAnimationFrame(cb),
    cancelFrame = id => cancelAnimationFrame(id), observe = callback => {
        const observer = new MutationObserver(callback);
        observer.observe(outline, {attributes: true, attributeFilter: ["style", "hidden", "data-mode"]});
        return () => observer.disconnect();
    }}) {
    let active = false, consumed = false, ending = false, pointer, epoch, start, frame, disconnect, endTimer;
    const routeKinds = ["window-pointermove", "document-pointermove", "window-mousemove", "document-mousemove", "mousemove"];
    const countKinds = ["pointerdown", "pointermove", "pointerup", "pointercancel", "gotpointercapture", "lostpointercapture",
        "window-pointermove", "document-pointermove", "window-mousemove", "document-mousemove", "mousemove", "publication", "outline", "frame", "end"];
    const counts = Object.fromEntries(countKinds.map(kind => [kind, 0]));
    let samples = [], observed = 0, dropped = 0, nonFrameSamples = 0, routeSamples = 0, frameSamples = 0, lastFrameTime, lastFrameGeometry;
    const safe = fn => (...args) => { try { return fn(...args); } catch { /* Diagnostics cannot fail editing. */ } };
    function record(kind, geometry = {}, terminal = false) {
        if (!active) return;
        observed = Math.min(1000000000, observed + 1);
        counts[kind] = Math.min(1000000000, counts[kind] + 1);
        const sample = {kind, t: Math.max(0, now() - start), x: 0, y: 0, width: 0, height: 0, target: "none",
            visible: false, mode: "unit", trusted: false, captured: false, ...geometry};
        let retain = false;
        if (kind === "end") retain = true;
        else if (terminal) retain = samples.filter(s => s.kind === "pointerup" || s.kind === "pointercancel").length < 1;
        else if (kind === "frame") {
            const state = [sample.x, sample.y, sample.width, sample.height, sample.visible, sample.mode];
            const changed = !lastFrameGeometry || state.some((value, i) => value !== lastFrameGeometry[i]);
            retain = frameSamples < 32 && (frameSamples === 0 || changed || sample.t - lastFrameTime >= 250);
            if (retain) { frameSamples++; lastFrameTime = sample.t; lastFrameGeometry = state; }
        } else if (routeKinds.includes(kind)) {
            retain = routeSamples < 32;
            if (retain) routeSamples++;
        } else retain = nonFrameSamples < 192;
        if (retain) {
            samples.push(sample);
            if (!terminal && kind !== "end" && kind !== "frame" && !routeKinds.includes(kind)) nonFrameSamples++;
        }
        else dropped = Math.min(1000000000, dropped + 1);
    }
    function outlineGeometry() {
        const r = outline.getBoundingClientRect();
        return {x: r.x, y: r.y, width: r.width, height: r.height, visible: !outline.hidden,
            mode: ["unit", "rectangle", "preview"].includes(outline.dataset?.mode) ? outline.dataset.mode : "unit"};
    }
    const listeners = [];
    function cleanup() {
        clearTimeout(endTimer); endTimer = undefined;
        if (frame !== undefined) cancelFrame(frame);
        frame = undefined; disconnect?.(); disconnect = undefined;
        for (const [target, type, listener] of listeners) target.removeEventListener(type, listener, true);
        listeners.length = 0;
    }
    function finish(reason) {
        if (!active) return;
        record("end", {}, true); active = false; ending = false; cleanup();
        const report = {version: 1, reason, samples, observed, dropped, truncated: dropped > 0, counts};
        samples = []; safe(emit)(report);
    }
    const tick = safe(() => {
        frame = undefined;
        if (!active || ending) return;
        record("frame", outlineGeometry());
        frame = requestFrame(tick);
    });
    const event = safe(e => {
        if (e.type === "pointerdown") {
            if (consumed || e.button !== 0 || e.isPrimary === false || e.altKey || e.ctrlKey || e.metaKey || !eligible(e)) return;
            consumed = true; active = true; pointer = e.pointerId; start = now();
            record("pointerdown", {x: e.clientX, y: e.clientY, trusted: e.isTrusted});
            disconnect = observe(safe(() => { if (active) record("outline", outlineGeometry()); }));
            frame = requestFrame(tick); return;
        }
        if (!active || e.pointerId !== pointer) return;
        const terminal = e.type === "pointerup" || e.type === "pointercancel";
        if (terminal && ending) return;
        record(e.type, {x: e.clientX || 0, y: e.clientY || 0, trusted: e.isTrusted,
            target: e.type === "pointermove" ? "artwork" : "none",
            captured: e.type === "gotpointercapture"}, terminal);
        if (terminal && !ending) {
            ending = true;
            // Chromium dispatches implicit lostpointercapture after the pointerup
            // microtask checkpoint. Defer only reporting, never input commands.
            const reason = e.type === "pointerup" ? "release" : "cancel";
            endTimer = setTimeout(safe(() => finish(reason)), 0);
        } else if (e.type === "lostpointercapture" && !ending) finish("capture-loss");
    });
    const route = kind => safe(e => {
        if (!active || ending) return;
        if (kind.endsWith("pointermove") && e.pointerId !== pointer) return;
        if (kind.endsWith("mousemove") && !(e.buttons & 1)) return;
        const target = e.target === element || element.contains?.(e.target) ? "artwork" : "other";
        record(kind, {x: e.clientX || 0, y: e.clientY || 0, trusted: e.isTrusted, target});
    });
    function listen(target, type, listener) { target.addEventListener(type, listener, true); listeners.push([target, type, listener]); }
    if (enabled) {
        for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel", "gotpointercapture", "lostpointercapture"]) listen(element, type, event);
        if (documentTarget) {
            for (const [target, prefix] of [[owner, "window"], [documentTarget, "document"]]) {
                listen(target, "pointermove", route(`${prefix}-pointermove`));
                listen(target, "mousemove", route(`${prefix}-mousemove`));
            }
        }
        listen(element, "mousemove", route("mousemove"));
        listen(owner, "blur", safe(() => finish("blur")));
    }
    const dispose = safe(() => { finish("dispose"); consumed = true; cleanup(); });
    return {publication: safe(status => {
        // Session publishes successful close before controller sends close-ready.
        // Finish synchronously while main still owns a live authorized document.
        if (status.closed) { dispose(); return; }
        if (!enabled || consumed && !active) return;
        if (epoch !== undefined && status.documentEpoch !== epoch) {
            epoch = status.documentEpoch; finish("activation"); return;
        }
        epoch = status.documentEpoch;
        if (!active) return;
        let b = status.rectangle?.bounds;
        if (!b) {
            const unit = require("./model").unitAt(status.state, status.cursor.x, status.cursor.y);
            b = {x: unit.x, y: unit.y, columns: unit.width, rows: 1};
        }
        record("publication", {x: b.x * 10, y: b.y * 20, width: b.columns * 10, height: b.rows * 20,
            mode: status.selectionMode});
    }), dispose};
}
module.exports = {createSelectionTrace};
