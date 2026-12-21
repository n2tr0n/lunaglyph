// Temporary, removable visual exerciser. Receives only a queue sink, never commands,
// IPC, resources, clipboard or a session. No saved position or preferences.
const {NOTIFICATION_CATALOG} = require('../../../app/big5/notification-catalog');
function createNotificationTester({document, push, allowed = () => true, focusArtwork = () => {}}) {
    const opener = document.createElement('button'); opener.id = 'big5-test-messages'; opener.textContent = 'Test messages';
    const root = document.createElement('section'); root.id = 'big5-notification-tester'; root.setAttribute('aria-label', 'Temporary notification tester'); root.hidden = true;
    const header = document.createElement('button'); header.type = 'button'; header.className = 'notification-tester-handle';
    header.textContent = 'Temporary · simulated messages · drag here';
    const close = document.createElement('button'); close.textContent = '×'; close.setAttribute('aria-label', 'Close message tester');
    const label = document.createElement('label'); label.textContent = 'Known message type '; const select = document.createElement('select'); select.id = 'big5-test-message-type'; label.append(select);
    const groups = new Map();
    for (const entry of NOTIFICATION_CATALOG) {
        if (!groups.has(entry.group)) { const group = document.createElement('optgroup'); group.label = entry.group; groups.set(entry.group, group); select.append(group); }
        const option = document.createElement('option'); option.value = entry.id; option.textContent = entry.id; groups.get(entry.group).append(option);
    }
    const detail = document.createElement('p'); detail.id = 'big5-test-message-detail';
    const selected = () => NOTIFICATION_CATALOG.find(entry => entry.id === select.value);
    const describe = () => { const e = selected(); detail.textContent = `${e.severity} · ${e.cause} Recovery: ${e.recovery} Source: ${e.sources.join(', ')}. Limit: ${e.limits}`; };
    select.onchange = describe; describe();
    const generate = document.createElement('button'); generate.id = 'big5-test-generate'; generate.textContent = 'Generate';
    const burst = document.createElement('button'); burst.id = 'big5-test-burst'; burst.textContent = 'Generate burst (12)';
    let serial = 0, drag = null;
    function emit(count) { if (!allowed()) return; const entry = selected(); for (let i = 0; i < count; i++) push({severity: entry.severity,
        message: `[SIMULATED #${++serial} · ${entry.id}] ${entry.example}\nCause: ${entry.cause}\nRecovery: ${entry.recovery}`}); }
    generate.onclick = () => emit(1); burst.onclick = () => emit(12);
    opener.onclick = () => { if (allowed()) { root.hidden = false; opener.hidden = true; clampPosition(); select.focus(); } };
    close.onclick = () => { if (!allowed()) return; drag = null; root.hidden = true; opener.hidden = false; opener.focus(); };
    root.append(header, close, label, detail, generate, burst); document.body.append(opener, root);
    const listeners = [];
    function on(target, type, fn) { target.addEventListener(type, fn); listeners.push(() => target.removeEventListener(type, fn)); }
    function clampPosition() {
        if (root.hidden) return;
        const r = root.getBoundingClientRect();
        root.style.left = `${Math.max(0, Math.min(document.documentElement.clientWidth - root.offsetWidth, r.left))}px`;
        root.style.top = `${Math.max(0, Math.min(document.documentElement.clientHeight - root.offsetHeight, r.top))}px`;
    }
    on(document.defaultView, 'resize', clampPosition);
    on(header, 'pointerdown', event => { if (!allowed() || event.button !== 0) return; const r = root.getBoundingClientRect(); drag = {x: event.clientX - r.left, y: event.clientY - r.top}; header.setPointerCapture(event.pointerId); });
    on(header, 'pointermove', event => { if (!drag || !allowed()) return; root.style.left = `${Math.max(0, Math.min(document.documentElement.clientWidth - root.offsetWidth, event.clientX - drag.x))}px`;
        root.style.top = `${Math.max(0, Math.min(document.documentElement.clientHeight - root.offsetHeight, event.clientY - drag.y))}px`; });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on(header, type, () => { drag = null; });
    on(header, 'keydown', event => { if (!allowed() || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return; event.preventDefault(); const r = root.getBoundingClientRect();
        root.style.left = `${Math.max(0, Math.min(document.documentElement.clientWidth - root.offsetWidth, r.left + (event.key === 'ArrowLeft' ? -10 : event.key === 'ArrowRight' ? 10 : 0)))}px`;
        root.style.top = `${Math.max(0, Math.min(document.documentElement.clientHeight - root.offsetHeight, r.top + (event.key === 'ArrowUp' ? -10 : event.key === 'ArrowDown' ? 10 : 0)))}px`; });
    on(root, 'mousedown', event => {
        if (!event.target.closest('button, select')) {
            event.preventDefault();
            select.focus({preventScroll: true});
        }
    });
    for (const region of [root, opener]) for (const type of ['keydown', 'keyup', 'paste', 'beforeinput', 'pointerdown', 'mousedown']) on(region, type, event => event.stopPropagation());
    return {dispose() { listeners.forEach(remove => remove()); drag = null; select.onchange = opener.onclick = close.onclick = generate.onclick = burst.onclick = null; root.remove(); opener.remove(); }};
}
module.exports = {createNotificationTester};
