"use strict";
function createHalfBlockShapeView({layer, statusRoot, columns}) {
    const root = document.createElement('canvas'), status = document.createElement('span');
    root.id = 'big5-half-block-shape-marks'; Object.assign(root.style, {position: 'absolute', left: '0', top: '0', pointerEvents: 'none'});
    status.id = 'big5-half-block-shape-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    layer.append(root); statusRoot.append(status);
    let disposed = false;
    function clear() { root.hidden = true; status.textContent = ''; }
    clear();
    function show({outcomes, summary, color, isCurrent}) {
        clear(); if (disposed || !isCurrent()) return;
        root.width = columns * 10; root.height = Math.max(1, ...outcomes.map(o => o.target.hy + 1)) * 10;
        const ctx = root.getContext('2d');
        for (const o of outcomes) {
            if (!['approximate', 'refused'].includes(o.status)) continue;
            const x = o.target.x * 10, y = o.target.hy * 10;
            ctx.strokeStyle = o.status === 'refused' ? '#ff5252' : '#ffc04d'; ctx.lineWidth = 1;
            ctx.strokeRect(x + .5, y + .5, 9, 9);
            ctx.beginPath(); ctx.moveTo(x + 1, y + 9); ctx.lineTo(x + 9, y + 1);
            if (o.status === 'refused') { ctx.moveTo(x + 1, y + 1); ctx.lineTo(x + 9, y + 9); }
            ctx.stroke();
        }
        const reasons = [...new Set(outcomes.filter(o => o.status === 'refused').map(o => o.reason))];
        const labels = {PROTECTED_CONTENT: 'protected text or unsupported shape', PAIR_EDGE: 'no complete pair at edge', NOT_REPRESENTABLE: 'cannot preserve artwork in both Blink phases', BLOCK_UNAVAILABLE: 'active resources lack half/full blocks'};
        const messages = [];
        if (summary.approximated) messages.push(`${summary.approximated} quarter(s) approximated ${color} → ${color - 8}`);
        if (summary.skipped) messages.push(`${summary.skipped} quarter(s) skipped: ${reasons.map(r => labels[r] || 'unavailable representation').join('; ')}`);
        status.textContent = messages.length ? `Half Block shape: ${messages.join('; ')}.` : 'Half Block shape: exact.';
        root.hidden = false;
    }
    return {show, clear, idle: () => Promise.resolve(), dispose() { if (disposed) return; clear(); disposed = true; root.remove(); status.remove(); }};
}
module.exports = {createHalfBlockShapeView};
