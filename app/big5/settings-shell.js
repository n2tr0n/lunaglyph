const {createGlyphBorderPicker} = require('./glyph-border-picker');
const {DEFAULT_GLYPH_BORDERS} = require('./glyph-border-settings');

function createSettingsShell({document, client, canOpen, onModalState, focusArtwork, renderSample}) {
    let root, panel, pickerHost, picker, settingsPending = false, resetConfirming = false, opening = false, disposed = false, previousFocus, work = Promise.resolve(), openingTask, closingTask;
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
        if (!disposed && !result?.ok) failure('Could not read preferences. Open Settings again to retry.');
    });
    const controls = () => root ? [...root.querySelectorAll('input,select,button')].filter(node => !node.disabled && node.getClientRects().length) : [];
    const revealSampledGlyph = () => client.snapshot()?.settings.revealSampledGlyph !== false;
    const closeFavoritesOnBankSelect = () => client.snapshot()?.settings.closeFavoritesOnBankSelect !== false;
    const allowBlockOverwrite = () => {
        const snapshot = client.snapshot();
        return !!snapshot && snapshot.settings.allowBlockOverwrite !== false;
    };
    const isDefaultSettings = settings => settings?.visible === DEFAULT_GLYPH_BORDERS.visible &&
        settings?.color === DEFAULT_GLYPH_BORDERS.color && !settings.theme &&
        settings.revealSampledGlyph !== false && settings.closeFavoritesOnBankSelect !== false && settings.allowBlockOverwrite !== false;
    const focusResetAction = () => {
        const reset = panel?.querySelector('[data-settings-reset]');
        (reset && !reset.disabled ? reset : panel?.querySelector('input:not(:disabled)') || root)?.focus({preventScroll: true});
    };
    function updatePanel() {
        if (!panel) return;
        const snapshot = client.snapshot();
        if (snapshot) {
            panel.querySelector('[data-settings-theme]').value = snapshot.settings.theme ?? 'system';
            panel.querySelector('[data-settings-borders]').checked = snapshot.settings.visible;
            panel.querySelector('[data-settings-reveal-sampled-glyph]').checked = revealSampledGlyph();
            panel.querySelector('[data-settings-close-favorites-on-bank-select]').checked = closeFavoritesOnBankSelect();
            panel.querySelector('[data-settings-block-overwrite]').checked = allowBlockOverwrite();
            panel.querySelector('#big5-settings-block-overwrite-help').textContent = allowBlockOverwrite() ?
                'Strokes can replace text and glyphs that get in the way.' : 'Strokes skip text and glyphs they cannot reshape.';
            const swatch = panel.querySelector('[data-settings-swatch]');
            swatch.style.backgroundColor = snapshot.settings.color;
            swatch.setAttribute('aria-label', `Current border color ${snapshot.settings.color}`);
        }
        const reset = panel.querySelector('[data-settings-reset]');
        for (const node of panel.querySelectorAll('input,select,button')) {
            node.disabled = settingsPending || !!closingTask ||
                (resetConfirming && !node.closest('[data-settings-confirm]')) ||
                (node === reset && isDefaultSettings(snapshot?.settings));
        }
    }
    function publish(snapshot) {
        document.documentElement.style.setProperty('--big5-glyph-guide-color', snapshot.settings.color);
        document.documentElement.style.setProperty('--big5-glyph-guide-width', snapshot.settings.visible ? '1px' : '0px');
        document.documentElement.dataset.big5GlyphGuides = String(snapshot.settings.visible);
        updatePanel();
        picker?.update(snapshot);
    }
    async function closeDialog() {
        if (opening || settingsPending || picker?.isPending()) return false;
        if (!root) return true;
        const result = await onModalState(false);
        if (!result?.ok) { failure(result?.error?.message || 'Could not close settings'); return false; }
        picker?.dispose(); picker = null; root.remove(); root = panel = pickerHost = null; resetConfirming = false;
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
            if (panel && !picker && !settingsPending) {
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
    function cancelReset() {
        if (!resetConfirming || settingsPending || closingTask) return;
        resetConfirming = false;
        panel.querySelector('[data-settings-confirm]')?.remove();
        const content = panel.querySelector('[data-settings-content]');
        content.hidden = false; content.inert = false;
        updatePanel();
        focusResetAction();
    }
    function confirmReset() {
        if (!root || resetConfirming || settingsPending || closingTask || picker || disposed) return;
        const snapshot = client.snapshot();
        if (!snapshot || isDefaultSettings(snapshot.settings)) return;
        resetConfirming = true;
        const confirmation = document.createElement('div');
        confirmation.dataset.settingsConfirm = '';
        confirmation.className = 'big5-settings-confirmation';
        confirmation.setAttribute('role', 'group');
        confirmation.setAttribute('aria-labelledby', 'big5-settings-reset-prompt');
        confirmation.innerHTML = `<h1 id="big5-settings-reset-prompt" data-settings-reset-prompt>Restore default settings?</h1>
            <div class="big5-settings-confirm-actions"><button type="button" data-settings-cancel>Cancel</button><button type="button" data-settings-reset-confirm>Reset</button></div>`;
        panel.append(confirmation);
        const content = panel.querySelector('[data-settings-content]');
        content.hidden = true; content.inert = true;
        updatePanel();
        confirmation.querySelector('[data-settings-cancel]').addEventListener('click', cancelReset);
        confirmation.querySelector('[data-settings-reset-confirm]').addEventListener('click', async () => {
            if (!resetConfirming || settingsPending || closingTask) return;
            settingsPending = true; updatePanel();
            root.focus({preventScroll: true});
            let message = '';
            work = (async () => {
                await client.start();
                const result = await client.apply({...DEFAULT_GLYPH_BORDERS}, snapshot.revision);
                if (!result.ok) message = result.error?.message || 'Could not save settings';
            })().catch(error => { message = error.message || 'Could not save settings'; })
                .finally(() => {
                    settingsPending = false; resetConfirming = false;
                    panel?.querySelector('[data-settings-confirm]')?.remove();
                    if (!disposed) {
                        const content = panel.querySelector('[data-settings-content]');
                        content.hidden = false; content.inert = false;
                        failure(message);
                        updatePanel(); focusResetAction();
                    }
                });
        });
        confirmation.querySelector('[data-settings-cancel]').focus();
    }
    function chooseColor() {
        if (!root || picker || settingsPending || closingTask || disposed) return;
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
            if (!client.snapshot()) { failure('Could not read preferences. Open Settings again to retry.'); return false; }
            const result = await onModalState(true);
            if (!result?.ok) { failure(result?.error?.message || 'Could not open settings'); return false; }
            previousFocus = document.activeElement;
            root = document.createElement('div'); root.id = 'big5-settings-modal';
            root.tabIndex = -1;
            root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Settings');
            panel = document.createElement('div'); panel.className = 'big5-settings-panel';
            panel.innerHTML = `<div data-settings-content><header><h1>Settings</h1></header>
                <section aria-labelledby="big5-settings-display"><h2 class="gbp-eyebrow" id="big5-settings-display">DISPLAY</h2>
                <label class="big5-settings-toggle"><input type="checkbox" data-settings-borders>Show glyph preview borders</label>
                <div class="big5-settings-color-row"><span>Border color</span><span data-settings-swatch role="img"></span><button type="button" data-settings-color>Choose border color…</button></div></section>
                <section aria-labelledby="big5-settings-tools"><h2 class="gbp-eyebrow" id="big5-settings-tools">TOOLS</h2>
                <label class="big5-settings-toggle"><input type="checkbox" data-settings-reveal-sampled-glyph aria-describedby="big5-settings-reveal-help">Eyedropper: Show glyph in bank</label>
                <p id="big5-settings-reveal-help">Switches to Select/Text and highlights the glyph you click.</p>
                 <label class="big5-settings-toggle"><input type="checkbox" data-settings-close-favorites-on-bank-select>Close Favorites Manager after selecting a bank</label>
                 <label class="big5-settings-toggle"><input type="checkbox" data-settings-block-overwrite aria-describedby="big5-settings-block-overwrite-help">Allow Half Block and Blocks to overwrite artwork</label>
                 <p id="big5-settings-block-overwrite-help"></p></section>
                <section aria-labelledby="big5-settings-appearance"><h2 class="gbp-eyebrow" id="big5-settings-appearance">APPEARANCE</h2>
                <label class="big5-settings-toggle">Theme <select data-settings-theme>
                    <option value="system">Follow OS theme</option><option value="light">Light</option><option value="dark">Dark</option>
                </select></label></section>
                <p data-settings-error role="status" aria-live="polite"></p><footer><button type="button" data-settings-reset>Reset to defaults</button><button type="button" data-settings-close>Close</button></footer></div>`;
            root.append(panel); document.body.append(root);
            for (const node of document.body.children) if (node !== root && node !== feedback && node instanceof document.defaultView.HTMLElement) {
                inert.set(node, node.inert); node.inert = true;
            }
            panel.querySelector('[data-settings-borders]').addEventListener('change', event => setVisible(event.target.checked));
            panel.querySelector('[data-settings-reveal-sampled-glyph]').addEventListener('change', event => setBoolean('revealSampledGlyph', event.target.checked));
            panel.querySelector('[data-settings-close-favorites-on-bank-select]').addEventListener('change', event => setBoolean('closeFavoritesOnBankSelect', event.target.checked));
            panel.querySelector('[data-settings-block-overwrite]').addEventListener('change', event => setBoolean('allowBlockOverwrite', event.target.checked));
            panel.querySelector('[data-settings-theme]').addEventListener('change', event => setPreference('theme', event.target.value));
            panel.querySelector('[data-settings-color]').addEventListener('click', chooseColor);
            panel.querySelector('[data-settings-close]').addEventListener('click', close);
            panel.querySelector('[data-settings-reset]').addEventListener('click', confirmReset);
            updatePanel();
            root.addEventListener('keydown', event => {
                if (event.key === 'Escape' && !picker) { event.preventDefault(); event.stopPropagation(); if (resetConfirming) cancelReset(); else close(); return; }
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
    const setVisible = visible => setBoolean('visible', visible);
    const setBoolean = (key, checked) => typeof checked === 'boolean' ? setPreference(key, checked) : Promise.resolve(false);
    function setPreference(key, value) {
        if (disposed || opening || closingTask || settingsPending || resetConfirming || picker) return Promise.resolve(false);
        const restoreFocus = panel?.contains(document.activeElement) ? document.activeElement : null;
        settingsPending = true; updatePanel(); failure('');
        if (restoreFocus) root.focus({preventScroll: true});
        work = (async () => {
            await client.start();
            const current = client.snapshot();
            if (!current || disposed || picker) return false;
            const result = await client.apply({...current.settings, [key]: value}, current.revision);
            if (!result.ok) failure(result.error?.message || 'Could not save settings');
            return result.ok;
        })().catch(error => { if (!disposed) failure(error.message || 'Could not save settings'); return false; })
            .finally(() => {
                settingsPending = false;
                if (!disposed) {
                    updatePanel();
                    if (restoreFocus?.isConnected && !restoreFocus.disabled && root?.contains(restoreFocus) &&
                        (document.activeElement === root || document.activeElement === document.body)) restoreFocus.focus({preventScroll: true});
                }
            });
        return work;
    }
    return {open, close, setVisible, publish, revealSampledGlyph, closeFavoritesOnBankSelect, allowBlockOverwrite, isOpen: () => !!root || opening,
        isPending: () => opening || settingsPending || resetConfirming || !!picker?.isPending(),
        setSampleRenderer(fn) { renderSample = fn; picker?.setSampleRenderer(fn); },
        idle: async () => { await openingTask; await work; await picker?.idle(); await client.idle(); await closingTask; },
        dispose() { disposed = true; picker?.dispose(); root?.remove(); feedback.remove(); style.remove();
            for (const [node, value] of inert) node.inert = value;
            for (const name of ['click', 'pointerdown', 'mousedown', 'drop']) document.removeEventListener(name, blockOutside, true);
            client.dispose(); }};
}
module.exports = {createSettingsShell};
