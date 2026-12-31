// Window-local, bounded transient state. No document/session data or persistence.
const NOTIFICATION_DURATION_MS = 30000;

function createNotificationStore({clock = {now: () => performance.now(), setTimeout: (fn, delay) => setTimeout(fn, delay), clearTimeout: id => clearTimeout(id)}} = {}) {
    let entries = [], serial = 0, timer, disposed = false, pausedAt = null;
    const pauses = new Set(), listeners = new Set();
    const snapshot = () => entries.map(({deadline, ...entry}) => ({...entry}));
    function schedule() {
        if (timer !== undefined) clock.clearTimeout(timer);
        timer = undefined;
        if (!disposed && !pauses.size && entries.length) timer = clock.setTimeout(() => {
            timer = undefined; entries = entries.filter(entry => entry.deadline > clock.now()); publish();
        }, Math.max(0, Math.min(...entries.map(entry => entry.deadline)) - clock.now()));
    }
    // Display observers must never falsify an artwork command's result. A
    // failed renderer observer is isolated from both edits and other observers.
    function deliver(listener) { try { listener(snapshot()); } catch {} }
    function publish() { schedule(); for (const listener of listeners) deliver(listener); }
    return {snapshot, push({message, severity = 'error', key} = {}) {
        if (disposed || !message) return null;
        message = String(message); if (message.length > 16384) message = message.slice(0, 16360) + '… [message truncated]';
        const existing = key === undefined ? null : entries.find(entry => entry.key === key);
        if (existing) { existing.message = message; existing.severity = severity; publish(); return existing.id; }
        const id = ++serial;
        entries.push({id, key, severity: severity === 'warning' ? 'warning' : 'error', message,
            deadline: (pausedAt ?? clock.now()) + NOTIFICATION_DURATION_MS});
        // Overflow policy: retain newest 100 entries, evict oldest (never extend life).
        if (entries.length > 100) entries.shift();
        publish(); return id;
    }, dismiss(id) { if (!disposed) { entries = entries.filter(entry => entry.id !== id); publish(); } },
    clear() { if (!disposed) { entries = []; publish(); } },
    pause(reason, active) {
        if (disposed) return;
        const wasPaused = pauses.size > 0;
        if (active) pauses.add(reason); else pauses.delete(reason);
        if (!wasPaused && pauses.size) pausedAt = clock.now();
        if (wasPaused && !pauses.size) { const delta = clock.now() - pausedAt; entries.forEach(entry => { entry.deadline += delta; }); pausedAt = null; }
        schedule();
    }, subscribe(listener) { if (disposed) return () => {}; listeners.add(listener); deliver(listener); return () => listeners.delete(listener); },
    dispose() { disposed = true; entries = []; listeners.clear(); pauses.clear(); if (timer !== undefined) clock.clearTimeout(timer); timer = undefined; }};
}
module.exports = {createNotificationStore, NOTIFICATION_DURATION_MS};
