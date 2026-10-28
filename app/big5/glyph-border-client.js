const {dataRecord} = require("./bank-preferences");
const {captureGlyphBorders} = require("./glyph-border-settings");

function createGlyphBorderClient({read, write, onChanged, publish}) {
    if ([read, write, onChanged, publish].some(fn => typeof fn !== "function")) throw TypeError("Invalid glyph border client dependencies");
    let current = null, disposed = false, initial, pending = null;
    const snapshot = () => current ? {revision: current.revision, settings: {...current.settings}} : null;
    const failure = (code, message) => ({ok: false, error: {code, message}});
    function capture(value) {
        const record = dataRecord(value, ["revision", "settings"]);
        if (!Number.isSafeInteger(record.revision) || record.revision < 0) throw Error("Invalid settings revision");
        return {revision: record.revision, settings: captureGlyphBorders(record.settings)};
    }
    function accept(value) {
        const next = capture(value);
        if (disposed || (current && next.revision < current.revision)) return;
        if (current && next.revision === current.revision) {
            // Equal revision must describe exactly the same committed settings.
            if (next.settings.visible !== current.settings.visible || next.settings.color !== current.settings.color) return;
            return;
        }
        current = next;
        try { publish(snapshot()); } catch { /* View failure cannot turn a durable commit into a save failure. */ }
    }
    const removeListener = onChanged(value => {
        if (!disposed) { try { accept(value); } catch { /* Untrusted publications cannot alter committed state. */ } }
    });
    async function response(task) {
        try {
            const result = await task;
            if (result?.snapshot) {
                const value = capture(result.snapshot);
                if (!disposed) accept(value);
                return {...result, snapshot: value};
            }
            if (result?.ok) throw Error("Missing committed settings snapshot");
            return result || failure("GLYPH_BORDER_INVALID", "Invalid settings response");
        } catch (error) { return failure(error.code || "GLYPH_BORDER_SAVE_FAILED", error.message); }
    }
    function start() {
        if (initial) return initial;
        if (disposed) return Promise.resolve(failure("UNAUTHORIZED", "Settings client disposed"));
        try { initial = response(read()); } catch (error) { initial = response(Promise.reject(error)); }
        return initial;
    }
    function apply(value, expectedRevision) {
        if (disposed) return Promise.resolve(failure("UNAUTHORIZED", "Settings client disposed"));
        if (pending) return Promise.resolve(failure("GLYPH_BORDER_PENDING", "Wait for the pending settings write"));
        let settings;
        try {
            settings = captureGlyphBorders(value);
            if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) throw Error("Invalid expected revision");
        } catch (error) { return Promise.resolve(failure("GLYPH_BORDER_INVALID", error.message)); }
        // Reserve before invoking an injected transport, including synchronous failures.
        let finish;
        pending = new Promise(resolve => { finish = resolve; });
        let task;
        try { task = write({settings, expectedRevision}); } catch (error) { task = Promise.reject(error); }
        return response(task).finally(() => { pending = null; finish(); });
    }
    return Object.freeze({start, snapshot, apply, idle: async () => { await initial; await pending; },
        dispose() { if (!disposed) { disposed = true; removeListener(); } }});
}
module.exports = {createGlyphBorderClient};
