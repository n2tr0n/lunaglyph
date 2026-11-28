const {createGlyphBorderPicker} = require('./glyph-border-picker');

function createSettingsShell({document, client, canOpen, onModalState, focusArtwork, renderSample}) {
    let root, panel, pickerHost, picker, visibilityPending = false, opening = false, disposed = false, previousFocus, work = Promise.resolve(), openingTask, closingTask;
    const inert = new Map();
    const blockOutside = event => {
        if (root && !root.contains(event.target)) { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    for (const name of ['click', 'pointerdown', 'mousedown', 'drop']) document.addEventListener(name, blockOutside, true);
    const style = document.createElement('link');
    style.rel = 'stylesheet'; style.href = '../css/big5-settings.css'; document.head.append(style);
    const feedback = document.createElement('div'); feedback.id = 'big5-settings-feedback';
    feedback.setAttribute('role', 'status'); document.body.append(feedback);
    const failure = message => { feedback.textContent = message; if (panel) panel.querySelector('[data-settings-error]').textContent = message; };
    client.start().then(result => {
        if (!disposed && !result?.ok) failure('Could not read glyph border preferences. Open Settings again to retry.');
    });
    const controls = () => root ? [...root.querySelectorAll('input,button')].filter(node => !node.disabled && node.getClientRects().length) : [];
    function updatePanel() {
        if (!panel) return;
        const snapshot = client.snapshot();
        if (snapshot) {
            panel.querySelector('input').checked = snapshot.settings.visible;
            const swatch = panel.querySelector('[data-settings-swatch]');
            swatch.style.backgroundColor = snapshot.settings.color;
            swatch.setAttribute('aria-label', `Current border color ${snapshot.settings.color}`);
        }
        for (const node of panel.querySelectorAll('input,button')) node.disabled = visibilityPending || !!closingTask;
    }
    function publish(snapshot) {
        document.documentElement.style.setProperty('--big5-glyph-guide-color', snapshot.settings.color);
        document.documentElement.style.setProperty('--big5-glyph-guide-width', snapshot.settings.visible ? '1px' : '0px');
        document.documentElement.dataset.big5GlyphGuides = String(snapshot.settings.visible);
        updatePanel();
        picker?.update(snapshot);
    }
    async function closeDialog() {
        if (opening || visibilityPending || picker?.isPending()) return false;
        if (!root) return true;
        const result = await onModalState(false);
        if (!result?.ok) { failure(result?.error?.message || 'Could not close settings'); return false; }
        picker?.dispose(); picker = null; root.remove(); root = panel = pickerHost = null;
        for (const [node, value] of inert) node.inert = value;
        inert.clear();
        if (previousFocus?.isConnected) previousFocus.focus({preventScroll: true}); else focusArtwork();
        return true;
    }
    function close() {
        if (!closingTask) {
            const focused = panel?.contains(document.activeElement) ? document.activeElement : null;
            closingTask = closeDialog().catch(error => { failure(error.message); return false; }).finally(() => {
                closingTask = null;
                updatePanel();
                if (panel?.contains(focused)) focused.focus();
            });
            if (panel && !picker && !visibilityPending) {
                updatePanel();
                root.focus({preventScroll: true});
            }
        }
        return closingTask;
    }
    function returnToPanel() {
        if (!root || disposed || picker?.isPending()) return;
        picker?.dispose(); picker = null; pickerHost?.remove(); pickerHost = null;
        panel.hidden = false; panel.inert = false;
        root.setAttribute('aria-label', 'Settings'); updatePanel();
        panel.querySelector('[data-settings-color]').focus();
    }
    function chooseColor() {
        if (!root || picker || visibilityPending || closingTask || disposed) return;
        const snapshot = client.snapshot();
        if (!snapshot) return;
        panel.hidden = true; panel.inert = true;
        root.setAttribute('aria-label', 'Choose border color');
        pickerHost = document.createElement('div'); root.append(pickerHost);
        picker = createGlyphBorderPicker({root: pickerHost, snapshot, apply: client.apply,
            onCancel: returnToPanel,
            onApplied: () => queueMicrotask(async () => { await picker?.idle(); returnToPanel(); }), renderSample});
        controls()[0]?.focus();
    }
    async function openDialog() {
        if (disposed) return false;
        if (root) { controls()[0]?.focus(); return true; }
        if (opening || !canOpen()) return false;
        opening = true;
        try {
            await client.start();
            if (disposed || !canOpen()) return false;
            if (!client.snapshot()) { failure('Could not read glyph borders. Open Settings again to retry.'); return false; }
            const result = await onModalState(true);
            if (!result?.ok) { failure(result?.error?.message || 'Could not open settings'); return false; }
            previousFocus = document.activeElement;
            root = document.createElement('div'); root.id = 'big5-settings-modal';
            root.tabIndex = -1;
            root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Settings');
            panel = document.createElement('div'); panel.className = 'big5-settings-panel';
            panel.innerHTML = `<h1>Settings</h1><section><div class="gbp-eyebrow">DISPLAY</div>
                <label class="big5-settings-toggle"><input type="checkbox">Show glyph preview borders</label>
                <div class="big5-settings-color-row"><span>Border color</span><span data-settings-swatch role="img"></span><button type="button" data-settings-color>Choose border color…</button></div></section>
                <p data-settings-error role="status" aria-live="polite"></p><footer><button type="button" data-settings-close>Close</button></footer>`;
            root.append(panel); document.body.append(root);
            for (const node of document.body.children) if (node !== root && node !== feedback && node instanceof document.defaultView.HTMLElement) {
                inert.set(node, node.inert); node.inert = true;
            }
            panel.querySelector('input').addEventListener('change', event => setVisible(event.target.checked));
            panel.querySelector('[data-settings-color]').addEventListener('click', chooseColor);
            panel.querySelector('[data-settings-close]').addEventListener('click', close);
            updatePanel();
            root.addEventListener('keydown', event => {
                if (event.key === 'Escape' && !picker) { event.preventDefault(); event.stopPropagation(); close(); return; }
                if (event.key !== 'Tab') return;
                const visible = controls();
                if (!visible.length) { event.preventDefault(); return; }
                const index = visible.indexOf(document.activeElement);
                if (event.shiftKey && index <= 0) { event.preventDefault(); visible.at(-1).focus(); }
                else if (!event.shiftKey && (index < 0 || index === visible.length - 1)) { event.preventDefault(); visible[0].focus(); }
            });
            root.addEventListener('focusout', () => queueMicrotask(() => {
                if (root && !controls().includes(document.activeElement)) controls()[0]?.focus();
            }));
            panel.querySelector('input').focus(); failure(''); return true;
        } finally { opening = false; }
    }
    function open() {
        if (!openingTask) openingTask = openDialog().catch(error => { failure(error.message); return false; }).finally(() => { openingTask = null; });
        return openingTask;
    }
    function setVisible(visible) {
        if (typeof visible !== 'boolean' || disposed || opening || closingTask || visibilityPending || picker) return Promise.resolve(false);
        const captured = visible;
        const restoreFocus = panel?.contains(document.activeElement) ? document.activeElement : null;
        visibilityPending = true; updatePanel(); failure('');
        if (restoreFocus) root.focus({preventScroll: true});
        work = (async () => {
            await client.start();
            const current = client.snapshot();
            if (!current || disposed || picker) return false;
            const result = await client.apply({...current.settings, visible: captured}, current.revision);
            if (!result.ok) failure(result.error?.message || 'Could not save glyph borders');
            return result.ok;
        })().catch(error => { if (!disposed) failure(error.message || 'Could not save glyph borders'); return false; })
            .finally(() => {
                visibilityPending = false;
                if (!disposed) {
                    updatePanel();
                    if (restoreFocus?.isConnected && !restoreFocus.disabled && root?.contains(restoreFocus) &&
                        (document.activeElement === root || document.activeElement === document.body)) restoreFocus.focus({preventScroll: true});
                }
            });
        return work;
    }
    return {open, close, setVisible, publish, isOpen: () => !!root || opening,
        isPending: () => opening || visibilityPending || !!picker?.isPending(),
        setSampleRenderer(fn) { renderSample = fn; picker?.setSampleRenderer(fn); },
        idle: async () => { await openingTask; await work; await picker?.idle(); await client.idle(); await closingTask; },
        dispose() { disposed = true; picker?.dispose(); root?.remove(); feedback.remove(); style.remove();
            for (const [node, value] of inert) node.inert = value;
            for (const name of ['click', 'pointerdown', 'mousedown', 'drop']) document.removeEventListener(name, blockOutside, true);
            client.dispose(); }};
}
module.exports = {createSettingsShell};
