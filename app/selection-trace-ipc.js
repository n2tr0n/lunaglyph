"use strict";
const kinds = ["pointerdown", "pointermove", "pointerup", "pointercancel", "gotpointercapture", "lostpointercapture", "window-pointermove", "document-pointermove", "window-mousemove", "document-mousemove", "mousemove", "publication", "outline", "frame", "end"];
const routeKinds = ["window-pointermove", "document-pointermove", "window-mousemove", "document-mousemove", "mousemove"];
const reasons = ["release", "cancel", "capture-loss", "activation", "dispose", "blur"];
function keys(value, expected) {
    return value !== null && typeof value === "object" && !Array.isArray(value) &&
        Object.keys(value).length === expected.length && expected.every(key => Object.hasOwn(value, key));
}
function validReport(report) {
    if (!keys(report, ["version", "reason", "samples", "observed", "dropped", "truncated", "counts"]) || report.version !== 1 || !reasons.includes(report.reason) ||
        !Array.isArray(report.samples) || report.samples.length < 2 || report.samples.length > 258 ||
        ![report.observed, report.dropped].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 1000000000) ||
        typeof report.truncated !== "boolean" || report.truncated !== (report.dropped > 0) || report.observed !== report.samples.length + report.dropped ||
        !keys(report.counts, kinds) || !kinds.every(kind => Number.isSafeInteger(report.counts[kind]) && report.counts[kind] >= 0 && report.counts[kind] <= 1000000000) ||
        kinds.reduce((sum, kind) => sum + report.counts[kind], 0) !== report.observed) return false;
    // Named array properties survive IPC cloning but disappear in JSON output.
    // Reject them on the received DTO, and reject holes, before reading samples.
    if (Reflect.ownKeys(report.samples).length !== report.samples.length + 1) return false;
    for (let i = 0; i < report.samples.length; i++) if (!Object.hasOwn(report.samples, i)) return false;
    let last = 0;
    for (const sample of report.samples) {
        if (!keys(sample, ["kind", "t", "x", "y", "width", "height", "target", "visible", "mode", "trusted", "captured"]) ||
            !kinds.includes(sample.kind) || !["unit", "rectangle", "preview"].includes(sample.mode) ||
            !["none", "artwork", "other"].includes(sample.target) ||
            ((routeKinds.includes(sample.kind) || sample.kind === "pointermove") !== (sample.target !== "none")) ||
            !["visible", "trusted", "captured"].every(key => typeof sample[key] === "boolean") ||
            !Number.isFinite(sample.t) || sample.t < last || sample.t > 1000000000000 ||
            ![sample.x, sample.y, sample.width, sample.height].every(n => Number.isFinite(n) && Math.abs(n) <= 10000000) ||
            sample.width < 0 || sample.height < 0) return false;
        last = sample.t;
    }
    return report.samples[0].kind === "pointerdown" && report.samples.at(-1).kind === "end";
}
function writeTerminal(text) {
    const stream = process.stdout;
    const failed = () => {};
    // Catch asynchronous EPIPE as well as synchronous write failures. Remove
    // the scoped listener after a successful write, not before error emission.
    stream.once("error", failed);
    try {
        stream.write(text, error => { if (!error) stream.removeListener("error", failed); });
    } catch { stream.removeListener("error", failed); }
}
function registerSelectionTraceIPC({ipcMain, getDocument, write = writeTerminal}) {
    const reported = new WeakSet();
    ipcMain.on("big5_selection_trace", (event, payload) => {
        try {
            if (!keys(payload, ["id", "report"]) || !Number.isSafeInteger(payload.id) || payload.id < 1) return;
            const doc = getDocument(payload.id);
            // Unlike legacy channels this diagnostic requires a real main-frame sender.
            if (!doc || doc.backend !== "big5" || !doc.diagnoseSelection || doc.destroyed || doc.win.isDestroyed() ||
                doc.win.webContents !== event.sender || !event.senderFrame || event.senderFrame !== event.sender.mainFrame || reported.has(doc)) return;
            if (!validReport(payload.report)) return;
            const json = JSON.stringify(payload.report);
            if (Buffer.byteLength(json, "utf8") > 65536) return;
            reported.add(doc);
            write(`=== SELECTION TIMING START ===\n${json}\n=== SELECTION TIMING END ===\n`);
        } catch { /* Malformed IPC and logging failures never affect commands. */ }
    });
}
module.exports = {registerSelectionTraceIPC};
