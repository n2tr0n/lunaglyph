const {createNotificationStore} = require('./notification-store');
function createNotificationView({document, store = createNotificationStore(), focusArtwork = () => {}, allowed = () => true}) {
    const root = document.createElement('section'); root.id = 'big5-notifications'; root.setAttribute('aria-label', 'Notifications'); root.tabIndex = -1;
    const heading = document.createElement('div'); heading.textContent = 'Notifications · newest at bottom · 30 seconds (paused while reading) · newest 100 retained';
    const clear = document.createElement('button'); clear.id = 'big5-dismiss-notifications'; clear.textContent = 'Dismiss all';
    const list = document.createElement('div'); list.id = 'big5-notification-list'; list.setAttribute('role', 'log'); list.setAttribute('aria-live', 'polite'); list.setAttribute('aria-relevant', 'additions text'); list.tabIndex = 0;
    // Keep the legacy error-content ID on the actual visible stack, not a mirror.
    const content = document.createElement('div'); content.id = 'big5-error'; content.append(list);
    root.append(heading, clear, content); document.body.append(root);
    const nodes = new Map(); let disposed = false;
    const restoreFocus = () => { if (list.children.length) list.focus(); else if (allowed()) focusArtwork(); };
    clear.onclick = () => { if (allowed()) { store.clear(); restoreFocus(); } };
    const unsubscribe = store.subscribe(entries => {
        const pinned = list.scrollHeight - list.scrollTop - list.clientHeight <= 2;
        const ids = new Set(entries.map(entry => entry.id));
        const viewportTop = list.getBoundingClientRect().top;
        const anchor = pinned ? null : [...list.children].find(node => ids.has(Number(node.dataset.notificationId)) && node.getBoundingClientRect().bottom > viewportTop);
        const anchorTop = anchor?.getBoundingClientRect().top;
        for (const [id, node] of nodes) if (!ids.has(id)) { node.remove(); nodes.delete(id); }
        for (const entry of entries) {
            let node = nodes.get(entry.id);
            if (!node) {
                node = document.createElement('div'); node.dataset.notificationId = entry.id;
                const text = document.createElement('span'), dismiss = document.createElement('button');
                dismiss.textContent = '×'; dismiss.setAttribute('aria-label', 'Dismiss notification');
                dismiss.onclick = () => { if (allowed()) { store.dismiss(entry.id); restoreFocus(); } };
                node.append(text, dismiss); nodes.set(entry.id, node); list.append(node);
            }
            node.dataset.severity = entry.severity;
            const text = `${entry.severity === 'warning' ? 'Warning' : 'Error'}: ${entry.message}`;
            if (node.firstChild.textContent !== text) node.firstChild.textContent = text;
        }
        root.hidden = !entries.length;
        if (pinned) list.scrollTop = list.scrollHeight;
        else if (anchor?.isConnected) list.scrollTop += anchor.getBoundingClientRect().top - anchorTop;
        if (!entries.length) { store.pause('hover', false); store.pause('focus', false); }
    });
    const listeners = [];
    function on(target, type, fn) { target.addEventListener(type, fn); listeners.push(() => target.removeEventListener(type, fn)); }
    on(root, 'mouseenter', () => store.pause('hover', true)); on(root, 'mouseleave', () => store.pause('hover', false));
    on(root, 'focusin', () => store.pause('focus', true));
    on(root, 'focusout', () => queueMicrotask(() => { if (!disposed) store.pause('focus', root.contains(document.activeElement)); }));
    // Local UI keys/paste must not reach artwork handlers. Native menu ingress
    // also sees this region as form focus through the controller's focus guard.
    on(root, 'mousedown', event => { if (!event.target.closest('button')) root.focus({preventScroll: true}); });
    for (const type of ['keydown', 'keyup', 'paste', 'beforeinput', 'pointerdown', 'mousedown']) on(root, type, event => event.stopPropagation());
    return {store, root, dispose() { disposed = true; unsubscribe(); listeners.forEach(remove => remove()); clear.onclick = null;
        for (const node of nodes.values()) node.lastChild.onclick = null; nodes.clear(); root.remove(); store.dispose(); }};
}
module.exports = {createNotificationView};
