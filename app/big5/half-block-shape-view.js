"use strict";
function createHalfBlockShapeView({layer, statusRoot, columns, viewport}) {
    const root = document.createElement('canvas'), status = document.createElement('span');
    root.id = 'big5-half-block-shape-marks'; Object.assign(root.style, {position: 'absolute', left: '0', top: '0', pointerEvents: 'none'});
    status.id = 'big5-half-block-shape-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    layer.append(root); statusRoot.append(status);
    let disposed = false, marks = new Map(), paintedRange = "";
    function hide() {
        root.width = 0;
        root.hidden = true;
        root.style.display = "none";
    }
    function clear() {
        hide();
        paintedRange = "";
        marks = new Map();
        status.textContent = "";
    }
    clear();
    function refreshViewport(top = viewport.scrollTop, bottom = top + viewport.clientHeight) {
        if (disposed || !marks.size) return;
        const first = Math.max(0, Math.floor(top / 10)), end = Math.max(first, Math.ceil(bottom / 10));
        const range = `${first}:${end}`;
        if (range === paintedRange) return;
        paintedRange = range;
        let firstMarked = end, lastMarked = first - 1;
        for (let hy = first; hy < end; hy++) if (marks.has(hy)) {
            firstMarked = Math.min(firstMarked, hy);
            lastMarked = hy;
        }
        if (lastMarked < firstMarked) { hide(); return; }
        root.style.top = `${firstMarked * 10}px`;
        root.width = columns * 10;
        root.height = (lastMarked - firstMarked + 1) * 10;
        const ctx = root.getContext("2d");
        for (let hy = firstMarked; hy <= lastMarked; hy++) for (const mark of marks.get(hy) ?? []) {
            const x = mark.target.x * 10, y = (hy - firstMarked) * 10, refused = mark.status === "refused";
            ctx.strokeStyle = refused ? "#ff5252" : "#ffc04d";
            ctx.strokeRect(x + .5, y + .5, 9, 9);
            ctx.beginPath(); ctx.moveTo(x + 1, y + 9); ctx.lineTo(x + 9, y + 1);
            if (refused) { ctx.moveTo(x + 1, y + 1); ctx.lineTo(x + 9, y + 9); }
            ctx.stroke();
        }
        root.hidden = false;
        root.style.display = "block";
    }
    function show({outcomes, summary, color, isCurrent}) {
        clear(); if (disposed || !isCurrent()) return;
        const reasons = new Set();
        for (const o of outcomes) {
            if (!['approximate', 'refused'].includes(o.status)) continue;
            const {hy} = o.target;
            if (!marks.has(hy)) marks.set(hy, []);
            marks.get(hy).push(o);
            if (o.status === "refused") reasons.add(o.reason);
        }
        const labels = {PROTECTED_CONTENT: 'protected text or unsupported shape', PAIR_EDGE: 'no complete pair at edge',
            PAIR_CONFLICT: 'overlaps another replacement in this shape', NOT_REPRESENTABLE: 'cannot preserve artwork in both Blink phases', BLOCK_UNAVAILABLE: 'active resources lack half/full blocks'};
        const messages = [];
        if (summary.approximated) messages.push(`${summary.approximated} quarter(s) approximated ${color} → ${color - 8}`);
        if (summary.skipped) messages.push(`${summary.skipped} quarter(s) skipped: ${[...reasons].map(r => labels[r] || 'unavailable representation').join('; ')}`);
        status.textContent = messages.length ? `Half Block shape: ${messages.join('; ')}.` : 'Half Block shape: exact.';
        refreshViewport();
    }
    return {show, clear, refreshViewport, idle: () => Promise.resolve(), dispose() { if (disposed) return; clear(); disposed = true; root.remove(); status.remove(); }};
}
module.exports = {createHalfBlockShapeView};
