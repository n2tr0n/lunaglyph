const assert = require('node:assert/strict');
const {ipcRenderer} = require('electron');
const input = request => ipcRenderer.invoke('settings_test_input', request);
const tick = () => new Promise(resolve => setTimeout(resolve, 10));
const wait = async fn => { const until = Date.now() + 4000; while (!fn()) { assert.ok(Date.now() < until, 'bounded renderer condition'); await tick(); } };
const modal = () => document.getElementById('big5-settings-modal');
const menu = id => input({kind: 'menu', id});
const key = async (key, modifiers = 0) => {
    const windowsVirtualKeyCode = {Tab: 9, Escape: 27, ArrowRight: 39}[key] || key.toUpperCase().charCodeAt(0);
    const code = key === ' ' ? 'Space' : key.length === 1 ? `Key${key.toUpperCase()}` : key;
    for (const type of ['keyDown', 'keyUp']) await input({kind: 'key', params: {type, key, code, windowsVirtualKeyCode, modifiers}});
};
const ready = () => require('../../app/big5/controller').ready;
const themeControl = () => modal().querySelector('[data-settings-theme]');
exports.themeState = () => ({
    choice: themeControl()?.value,
    toolbar: getComputedStyle(document.getElementById('toolbar')).backgroundColor,
    panel: getComputedStyle(modal().querySelector('.big5-settings-panel')).backgroundColor
});
exports.chooseTheme = async theme => {
    const control = themeControl();
    control.focus();
    control.value = theme;
    control.dispatchEvent(new Event('change', {bubbles: true}));
    await wait(() => !control.disabled && control.value === theme);
    assert.equal(document.activeElement, control);
};
exports.checkThemeScheme = theme => wait(() => matchMedia(`(prefers-color-scheme: ${theme})`).matches &&
    document.body.classList.contains('dark') === (theme === 'dark'));
exports.themeArtwork = async () => {
    await closePanel();
    const ui = await ready();
    const {bytes} = await ui.command({type: 'exportPng'});
    await openPanel();
    return require('node:crypto').createHash('sha256').update(Uint8Array.from(bytes)).digest('hex');
};
exports.resetTheme = async () => {
    modal().querySelector('[data-settings-reset]').click();
    modal().querySelector('[data-settings-reset-confirm]').click();
    await wait(() => !themeControl().disabled && themeControl().value === 'system');
};
async function displayControls() {
    const ui = await ready();
    const item = id => input({kind: 'menuState', id});
    assert.equal((await item('artwork_display')).submenu, true);
    assert.equal((await item('ptt_style')).checked, false, 'the preset starts unchecked');
    assert.equal((await item('smooth_ansi_art')).checked, false);
    assert.equal((await item('smooth_artwork_text')).checked, true);
    const folder = require('node:fs').mkdtempSync('/tmp/opencode/lunaglyph-display-');
    const file = `${folder}/original.ans`;
    const original = Buffer.from([0x5f, 0x20, 0xa2, 0x62, 0xa2, 0x65, 0xa2, 0x68]);
    const fs = require('node:fs');
    fs.writeFileSync(file, original);
    assert.equal((await ui.command({type: 'open', kind: 'ansi', path: file})).ok, true);
    const baseline = `${folder}/before.ans`;
    assert.equal((await ui.command({type: 'saveAs', destination: baseline})).ok, true);
    const before = ui.session.snapshot();
    const beforePng = (await ui.command({type: 'exportPng'})).bytes;
    const menuChecked = async (id, checked) => {
        const until = Date.now() + 4000;
        while ((await item(id)).checked !== checked) {
            assert.ok(Date.now() < until, `${id} did not become ${checked}`);
            await tick();
        }
    };
    await menu('ptt_style');
    await menuChecked('smooth_ansi_art', true);
    assert.equal((await item('ptt_style')).checked, true);
    await input({kind: 'menu', id: 'smooth_artwork_text', checked: true});
    await menuChecked('smooth_artwork_text', false);
    assert.equal((await item('ptt_style')).checked, false);
    assert.equal((await item('smooth_ansi_art')).checked, true, 'text toggle is independent');
    const after = ui.session.snapshot();
    assert.equal(after.state, before.state);
    assert.equal(after.dirty, false);
    assert.equal(after.canUndo, before.canUndo);
    const pngBytes = (await ui.command({type: 'exportPng'})).bytes;
    assert.notDeepEqual(pngBytes, beforePng);
    const png = require('upng-js').decode(Uint8Array.from(pngBytes).buffer);
    const canvas = document.querySelector('#ice_color_container canvas');
    assert.deepEqual(new Uint8Array(require('upng-js').toRGBA8(png)[0]),
        new Uint8Array(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data));
    const saved = `${folder}/after.ans`;
    assert.equal((await ui.command({type: 'saveAs', destination: saved})).ok, true);
    assert.deepEqual(fs.readFileSync(saved), fs.readFileSync(baseline));
    assert.deepEqual(fs.readFileSync(file), original);
    const pendingOpen = await ui.session.prepareOpen(file, 'ansi');
    await menu('ptt_style');
    await menuChecked('smooth_artwork_text', true);
    assert.equal((await item('smooth_ansi_art')).checked, true);
    await assert.rejects(ui.session.activate(pendingOpen), {code: 'INVALID_LIFECYCLE'});
    assert.equal(ui.session.snapshot().savePath, saved);
    assert.equal((await ui.command({type: 'selectRectangle', anchor: {x: 2, y: 0}, focus: {x: 3, y: 0}})).ok, true);
    assert.equal((await ui.command({type: 'beginCopyBlock'})).ok, true);
    assert.equal((await ui.command({type: 'positionPreview', x: 8, y: 0})).ok, true);
    assert.equal(document.querySelector('#big5-floating-preview').hidden, false, 'keep the placement outline');
    assert.equal(document.querySelector('#big5-floating-preview canvas'), null, 'the destination render owns the visible smoothed pixels');
    const artwork = () => {
        const canvas = document.querySelector('#ice_color_container canvas');
        return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    };
    const candidatePixels = artwork();
    const pixel = (12 * document.querySelector('#ice_color_container canvas').width + 80) * 4;
    assert.deepEqual(Array.from(candidatePixels.slice(pixel, pixel + 4)), [192, 192, 192, 255]);
    assert.equal((await ui.command({type: 'placePreview'})).ok, true);
    assert.deepEqual(artwork(), candidatePixels);
    await input({kind: 'menu', id: 'ptt_style', checked: true});
    const display = ui.session.snapshot().display;
    await ui.idle();
    assert.equal(ui.session.snapshot().display, display, 'selecting an active preset leaves both options on');
    assert.equal((await item('ptt_style')).checked, true, 'selecting an active preset keeps its checkmark');
    await input({kind: 'menu', id: 'smooth_ansi_art', checked: true});
    await menuChecked('smooth_ansi_art', false);
    assert.equal((await item('ptt_style')).checked, false);
    await input({kind: 'menu', id: 'smooth_ansi_art', checked: false});
    await menuChecked('smooth_ansi_art', true);
    assert.equal((await item('ptt_style')).checked, true, 'independent toggles can match the preset');
    console.log('PASS: native Display controls, canvas/PNG parity, clean history and identical ANSI saves');
}
async function panelToggleFocus({failure}) {
    await ready();
    const artwork = document.getElementById('big5-text-input'); artwork.focus();
    await openPanel();
    const checkbox = modal().querySelector('input[type=checkbox]'), before = checkbox.checked;
    checkbox.focus(); await key(' ');
    await wait(() => !checkbox.disabled && (failure ? modal().querySelector('[data-settings-error]').textContent : checkbox.checked !== before));
    assert.equal(checkbox.checked, failure ? before : !before, 'checkbox reconciles durable success/failure');
    assert.equal(document.activeElement, checkbox, 'checkbox focus returns after persistence without manual refocus');
    await key('Escape'); await wait(() => !modal());
    assert.equal(document.activeElement, artwork, 'Escape after checkbox persistence returns to artwork focus');
    return `PASS: trusted checkbox Space and ${failure ? 'failed' : 'successful'} persistence retain focus; Escape closes Settings`;
}
async function panelFlow() {
    const item = await input({kind: 'menuState', id: 'settings'});
    assert.ok(item, 'Edit offers Settings… as a real native action');
    assert.equal(item.label, 'Settings…'); assert.equal(item.submenu, false, 'Settings is not a cascade');
    assert.equal(await input({kind: 'menuState', id: 'glyph_border_visibility'}), null, 'no obsolete native checkbox');
    await menu('settings'); await wait(modal);
    assert.equal(modal().getAttribute('aria-label'), 'Settings');
    const panel = modal().querySelector('.big5-settings-panel'); assert.ok(panel);
    assert.equal(panel.querySelector('h1').textContent, 'Settings');
    assert.equal(panel.querySelector('.gbp-eyebrow').textContent, 'DISPLAY');
    const checkbox = panel.querySelector('input[type=checkbox]');
    assert.equal(checkbox.labels[0].textContent.trim(), 'Show glyph preview borders');
    const choose = panel.querySelector('[data-settings-color]'), row = choose.parentElement;
    assert.equal(choose.textContent, 'Choose border color…'); assert.match(row.textContent, /Border color/);
    assert.ok(row.getBoundingClientRect().left > checkbox.labels[0].getBoundingClientRect().left, 'colour row is indented');
    assert.ok(panel.querySelector('[data-settings-swatch]').getBoundingClientRect().width > 0);
    const before = rootGuideState();
    choose.click(); await wait(() => modal().querySelector('.gbp-hex'));
    assert.equal(modal().getAttribute('aria-label'), 'Choose border color');
    assert.equal(panel.getClientRects().length, 0, 'parent is not interactive while picker is shown');
    const fields = [...modal().querySelectorAll('input,button')].filter(n => !n.disabled && n.getClientRects().length);
    fields[0].focus(); await key('Tab', 8); assert.equal(document.activeElement, fields.at(-1));
    await key('Tab'); assert.equal(document.activeElement, fields[0]);
    await key('Escape'); await wait(() => modal()?.getAttribute('aria-label') === 'Settings');
    assert.equal(document.activeElement, choose, 'picker Escape restores parent Choose focus');
    assert.deepEqual(rootGuideState(), before, 'Cancel does not publish draft');
    choose.click(); await wait(() => modal().querySelector('.gbp-hex'));
    const hex = modal().querySelector('input[type=text]'); hex.value = '#3579bd'; hex.dispatchEvent(new Event('input', {bubbles: true}));
    await apply(); await wait(() => modal()?.getAttribute('aria-label') === 'Settings');
    assert.equal(document.activeElement, choose, 'Apply returns to Settings, not artwork');
    assert.equal(getComputedStyle(panel.querySelector('[data-settings-swatch]')).backgroundColor, 'rgb(53, 121, 189)');
    checkbox.click(); await wait(() => !checkbox.disabled);
    assert.equal(choose.disabled, false, 'colour remains available when borders are hidden');
    choose.click(); await wait(() => modal().querySelector('.gbp-hex'));
    const cancelledHex = modal().querySelector('input[type=text]'); cancelledHex.value = '#abcdef'; cancelledHex.dispatchEvent(new Event('input', {bubbles: true}));
    modal().querySelector('.gbp-cancel').click(); await wait(() => modal()?.getAttribute('aria-label') === 'Settings');
    assert.equal(document.activeElement, choose);
    assert.equal(getComputedStyle(panel.querySelector('[data-settings-swatch]')).backgroundColor, 'rgb(53, 121, 189)', 'Cancel preserves committed parent swatch');
    const parentFields = [...panel.querySelectorAll('input,button')].filter(n => !n.disabled && n.getClientRects().length);
    parentFields[0].focus(); await key('Tab', 8); assert.equal(document.activeElement, parentFields.at(-1));
    await key('Tab'); assert.equal(document.activeElement, parentFields[0]);
    await key('Escape'); await wait(() => !modal());
    return 'PASS: Settings panel native action, indentation/swatch, child Apply/Cancel/Escape hierarchy, visible-only Tab trap and parent Escape';
}
async function resetFlow() {
    await openPanel();
    const root = modal(), panel = root.querySelector('.big5-settings-panel');
    const reset = panel.querySelector('[data-settings-reset]');
    assert.ok(reset, 'Settings exposes a panel Reset to defaults action');
    const close = panel.querySelector('[data-settings-close]');
    const resetRect = reset.getBoundingClientRect(), closeRect = close.getBoundingClientRect();
    assert.equal(resetRect.top + resetRect.height / 2, closeRect.top + closeRect.height / 2,
        'Reset and Close share a footer row');
    assert.ok(resetRect.right <= closeRect.left, 'Reset does not overlap Close and stays on the left');
    const checkbox = panel.querySelector('input[type=checkbox]');
    assert.equal(reset.disabled, true, 'reset is disabled at defaults');
    const ui = await ready(), artworkBefore = structuredClone(ui.session.snapshot());
    const reveal = panel.querySelector('[data-settings-reveal-sampled-glyph]');
    assert.ok(reveal?.checked, 'eyedropper reveal defaults on');
    const closeFavorites = panel.querySelector('[data-settings-close-favorites-on-bank-select]');
    assert.ok(closeFavorites?.checked, 'closing Favorites Manager defaults on');
    const overwrite = panel.querySelector('[data-settings-block-overwrite]');
    assert.ok(overwrite?.checked, 'block overwrite defaults on');
    overwrite.click(); await wait(() => !overwrite.disabled && !overwrite.checked);
    assert.equal(reset.disabled, false, 'the overwrite toggle alone enables Reset');
    closeFavorites.click(); await wait(() => !closeFavorites.disabled && !closeFavorites.checked);
    assert.equal(reset.disabled, false, 'the Favorites toggle alone enables Reset');
    await input({kind: 'rejectNextSettingsWrite'});
    reveal.focus(); reveal.click();
    await wait(() => !reveal.disabled && !!panel.querySelector('[data-settings-error]').textContent);
    assert.equal(reveal.checked, true, 'failed save restores the committed toggle');
    assert.equal(document.activeElement, reveal);
    reveal.click(); await wait(() => !reveal.disabled && !reveal.checked);
    assert.equal(reset.disabled, false, 'the toggle alone enables Reset');
    checkbox.click(); await wait(() => !checkbox.disabled && checkbox.checked);
    panel.querySelector('[data-settings-color]').click();
    await wait(() => !!modal().querySelector('.gbp-hex'));
    const hex = modal().querySelector('input[type=text]');
    hex.value = '#345678'; hex.dispatchEvent(new Event('input', {bubbles: true}));
    await apply(); await wait(() => panelVisible());
    assert.equal(getComputedStyle(panel.querySelector('[data-settings-swatch]')).backgroundColor, 'rgb(52, 86, 120)');
    const customAuthority = await input({kind: 'settingsAuthority'});
    assert.deepEqual(customAuthority.snapshot.settings, {version: 1, visible: true, color: '#345678', revealSampledGlyph: false, closeFavoritesOnBankSelect: false, allowBlockOverwrite: false});
    assert.deepEqual(customAuthority.preferences.big5_glyph_borders, customAuthority.snapshot.settings, 'custom values are on disk');
    const before = require('../../app/big5/glyph-border-settings').DEFAULT_GLYPH_BORDERS;
    const panelRect = panel.getBoundingClientRect();
    reset.focus(); reset.click();
    await wait(() => !!panel.querySelector('[data-settings-confirm]'));
    const confirmation = panel.querySelector('[data-settings-confirm]');
    assert.equal(confirmation.querySelector('[data-settings-reset-prompt]').textContent, 'Restore default settings?');
    assert.equal(confirmation.querySelectorAll('button').length, 2, 'confirmation contains only Cancel and Reset actions');
    assert.equal(panel.getBoundingClientRect().width, panelRect.width);
    assert.equal(panel.getBoundingClientRect().height, panelRect.height, 'confirmation preserves panel geometry');
    assert.equal(panel.querySelector('[data-settings-content]').hidden, true, 'settings content is hidden during confirmation');
    assert.equal(panel.querySelector('[data-settings-content]').inert, true, 'settings content is inert during confirmation');
    assert.equal(confirmation.getClientRects().length > 0, true, 'confirmation is visible');
    assert.equal(confirmation.querySelector('[data-settings-cancel]').textContent, 'Cancel');
    assert.equal(confirmation.querySelector('[data-settings-reset-confirm]').textContent, 'Reset');
    assert.equal(document.activeElement, confirmation.querySelector('[data-settings-cancel]'), 'Cancel receives default focus');
    await key('Escape');
    await wait(() => !panel.querySelector('[data-settings-confirm]'));
    assert.equal(panel.getBoundingClientRect().height, panelRect.height, 'cancel restores the original panel geometry');
    assert.equal(panel.querySelector('[data-settings-content]').hidden, false);
    assert.equal(panel.querySelector('[data-settings-content]').inert, false);
    assert.equal(document.activeElement, reset, 'Escape cancels and restores Reset focus');
    assert.equal(checkbox.checked, true, 'cancel does not change committed settings');
    assert.deepEqual(await input({kind: 'settingsAuthority'}), customAuthority, 'cancel leaves in-memory and on-disk preferences unchanged');
    reset.click(); await wait(() => !!panel.querySelector('[data-settings-confirm]'));
    await input({kind: 'rejectNextSettingsWrite'});
    panel.querySelector('[data-settings-reset-confirm]').click();
    await wait(() => !checkbox.disabled && !!panel.querySelector('[data-settings-error]').textContent);
    assert.deepEqual((await input({kind: 'settingsAuthority'})).snapshot, customAuthority.snapshot, 'failed Reset retains committed values');
    assert.deepEqual((await input({kind: 'settingsAuthority'})).preferences.big5_glyph_borders, customAuthority.snapshot.settings, 'failed Reset preserves disk values');
    assert.equal(document.activeElement, reset, 'failed Reset restores focus');
    reset.click(); await wait(() => !!panel.querySelector('[data-settings-confirm]'));
    panel.querySelector('[data-settings-reset-confirm]').click();
    await wait(() => !checkbox.disabled);
    assert.equal(checkbox.checked, before.visible);
    assert.equal(reveal.checked, true, 'Reset enables eyedropper reveal again');
    assert.equal(closeFavorites.checked, true, 'Reset enables closing Favorites Manager again');
    assert.equal(getComputedStyle(panel.querySelector('[data-settings-swatch]')).backgroundColor, 'rgb(176, 232, 255)');
    assert.equal(reset.disabled, true);
    assert.equal(panel.querySelector('[data-settings-error]').textContent, '', 'successful retry clears the previous reset error');
    assert.equal(document.activeElement, checkbox, 'successful Reset focuses an enabled fallback when Reset becomes disabled');
    assert.deepEqual((await input({kind: 'settingsAuthority'})).snapshot.settings, before);
    assert.deepEqual(ui.session.snapshot(), artworkBefore, 'reset preserves the open artwork and its history');
    await closePanel();
    const chooser = require('./chooser-controls');
    const activateFavorites = async expectedClosed => {
        await chooser.openChooserReady();
        chooser.openManager();
        const manager = document.querySelector('[data-personal-manager]');
        await wait(() => !manager.hidden && !manager.querySelector('[data-personal-activate]').disabled);
        manager.querySelector('[data-personal-activate]').click();
        assert.equal(manager.hidden, expectedClosed);
        if (expectedClosed) assert.equal(document.activeElement.id, 'big5-text-input');
        else manager.querySelector('[data-personal-close]').click();
        await ui.idle();
    };
    await activateFavorites(true);
    await openPanel();
    const toggle = () => modal().querySelector('[data-settings-close-favorites-on-bank-select]');
    toggle().click(); await wait(() => !toggle().disabled && !toggle().checked);
    await closePanel();
    await activateFavorites(false);
    await openPanel();
    assert.equal(toggle().checked, false, 'reopening Settings retains the disabled choice');
    toggle().click(); await wait(() => !toggle().disabled && toggle().checked);
    await closePanel();
    return 'PASS: shared Settings Reset confirms, cancels without writing, persists scoped defaults, preserves unrelated preferences and open artwork';
}
async function openResetConfirmation() {
    await openPanel();
    const reset = modal().querySelector('[data-settings-reset]');
    assert.equal(reset.disabled, false, 'non-default settings enable Reset');
    reset.click();
    await wait(() => !!modal().querySelector('[data-settings-confirm]'));
}
async function resetConfirmationState() {
    const confirmation = modal()?.querySelector('[data-settings-confirm]');
    assert.ok(confirmation, 'confirmation remains open after another window publishes');
    return {
        cancelDisabled: confirmation.querySelector('[data-settings-cancel]').disabled,
        resetDisabled: confirmation.querySelector('[data-settings-reset-confirm]').disabled,
        snapshot: (await input({kind: 'settingsAuthority'})).snapshot
    };
}
async function confirmStaleReset() {
    const confirmation = modal()?.querySelector('[data-settings-confirm]');
    assert.ok(confirmation, 'stale confirmation remains available for explicit action');
    assert.equal(confirmation.querySelector('[data-settings-cancel]').disabled, false);
    assert.equal(confirmation.querySelector('[data-settings-reset-confirm]').disabled, false);
    confirmation.querySelector('[data-settings-reset-confirm]').click();
    await wait(() => !modal().querySelector('[data-settings-confirm]'));
    assert.match(modal().querySelector('[data-settings-error]').textContent, /conflict|changed|revision/i, 'stale reset announces a conflict');
    return 'PASS: stale Reset cannot overwrite another window commit';
}
const panelVisible = () => modal()?.getAttribute('aria-label') === 'Settings' && !!modal().querySelector('.big5-settings-panel')?.getClientRects().length;
async function openPanel() { if (!modal()) await menu('settings'); await wait(panelVisible); }
async function startupDefault() {
    const guides = await guideState();
    assert.equal(guides.bank.width, '0px', 'missing preferences start with bank glyph guides hidden');
    assert.equal(guides.fill.width, '0px', 'missing preferences start with Fill glyph guides hidden');
    await openPanel();
    assert.equal((await panelState()).checked, false, 'missing preferences start with Settings unchecked');
    await closePanel();
}
async function closePanel() { assert.ok(panelVisible(), 'Settings parent is visible before returning to artwork'); modal().querySelector('[data-settings-close]').click(); await wait(() => !modal()); }
async function openPicker() {
    if (!modal()) await openPanel();
    if (panelVisible()) modal().querySelector('[data-settings-color]').click();
    await wait(() => modal()?.getAttribute('aria-label') === 'Choose border color');
}
async function closedModal() { await wait(panelVisible); assert.ok(panelVisible(), 'picker returns to its Settings parent'); await closePanel(); }
async function togglePanel() {
    await openPanel(); const checkbox = modal().querySelector('input[type=checkbox]');
    checkbox.click();
}
async function panelState() {
    await openPanel(); const checkbox = modal().querySelector('input[type=checkbox]');
    return {checked: checkbox.checked, disabled: checkbox.disabled, color: getComputedStyle(modal().querySelector('[data-settings-swatch]')).backgroundColor,
        error: modal().querySelector('[data-settings-error]').textContent};
}
async function evidenceReady() { await document.fonts.ready; await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); }
async function parentAfterCancel() { modal().querySelector('.gbp-cancel').click(); await wait(panelVisible); assert.ok(panelVisible()); await evidenceReady(); }
async function visibilitySettled() { await wait(() => panelVisible() && !modal().querySelector('input[type=checkbox]').disabled); await closePanel(); }
async function visibilityPending() {
    assert.ok(panelVisible());
    for (const node of modal().querySelectorAll('input,button')) assert.equal(node.disabled, true, 'checkbox persistence freezes parent controls');
    await key('Escape'); assert.ok(panelVisible(), 'pending checkbox refuses Escape');
    await input({kind: 'native', command: {type: 'setGlyphBorderVisibility', visible: false}});
    modal().querySelector('[data-settings-close]').click(); modal().querySelector('[data-settings-color]').click();
    assert.ok(panelVisible(), 'pending checkbox cannot dismiss or enter picker');
}
async function setVisibility(visible) {
    await openPanel(); const checkbox = modal().querySelector('input[type=checkbox]');
    if (checkbox.checked !== visible) checkbox.click();
    await wait(() => !checkbox.disabled && checkbox.checked === visible); await closePanel();
}
async function withoutResources() {
    await wait(panelVisible); await openPicker();
    assert.equal(modal().getAttribute('aria-label'), 'Choose border color');
    assert.equal(modal().querySelector('.glyph-border-picker input[type=checkbox]'), null);
    assert.ok(document.getElementById('big5-setup-choose').isConnected);
    modal().querySelector('.gbp-reset').click();
    assert.equal(modal().querySelector('input[type=text]').value, '#b0e8ff');
    modal().querySelector('.gbp-cancel').click(); await closedModal();
    await openPicker();
    modal().querySelector('.gbp-cancel').click(); await closedModal();
}
async function committed({visible, color}) {
    await wait(() => document.documentElement.style.getPropertyValue('--big5-glyph-guide-color') === color && document.documentElement.dataset.big5GlyphGuides === String(visible));
    const canvas = document.querySelector('.big5-bank-slots [data-glyph] canvas');
    assert.ok(canvas, 'native shared-bank guide');
    assert.equal(getComputedStyle(canvas).outlineWidth, visible ? '1px' : '0px');
    const rgb = color.match(/\w\w/g).map(x => parseInt(x, 16));
    assert.equal(getComputedStyle(canvas).outlineColor, `rgb(${rgb.join(', ')})`);
    const ui = await ready();
    require('./tool-controls').selectTool('fill', {requestOnly: true}); await ui.idle();
    const artwork = document.getElementById('canvas_container').getBoundingClientRect();
    await input({kind: 'mouse', params: {type: 'mouseMoved', x: artwork.left + 15, y: artwork.top + 10, buttons: 0}});
    await ui.idle();
    await wait(() => document.querySelector('#big5-fill-hover-code-preview canvas'));
    const fill = document.querySelector('#big5-fill-hover-code-preview canvas');
    assert.equal(getComputedStyle(fill).outlineWidth, visible ? '1px' : '0px');
    assert.equal(getComputedStyle(fill).outlineColor, `rgb(${rgb.join(', ')})`);
    assert.equal(fill.height, 20); assert.equal(document.getElementById('toolbar').getBoundingClientRect().height, 58);
    assert.equal(document.getElementById('big5-fill-hover-code-preview').getBoundingClientRect().height, 22);
    const swatch = document.querySelector('.big5-fill-preview:not(#big5-fill-hover-code-preview)');
    assert.equal(getComputedStyle(swatch).borderColor, 'rgba(0, 0, 0, 0)', 'Fill colour swatch border is independent of the glyph guide');
}
async function openDraft(color) {
    await openPicker();
    const hex = modal().querySelector('input[type=text]'); hex.value = color; hex.dispatchEvent(new Event('input', {bubbles: true}));
}
async function apply() { modal().querySelector('.gbp-apply').click(); await tick(); }
async function pending() {
    assert.ok(modal());
    assert.equal(modal().querySelector('.gbp-cancel').disabled, true);
    await input({kind: 'native', command: {type: 'setGlyphBorderVisibility', visible: false}});
    await key('Escape'); assert.ok(modal());
}
async function conflict() {
    await wait(() => !modal().querySelector('.gbp-reload').hidden);
    await apply();
    await wait(() => !modal().querySelector('.gbp-apply').disabled);
    assert.ok(modal()); assert.equal(modal().querySelector('input[type=text]').value, '#123456');
    modal().querySelector('.gbp-cancel').click(); await closedModal();
}
async function run() {
    const ui = await ready(); await ui.idle();
    const before = ui.session.snapshot();
    await openPicker();
    const root = modal();
    assert.equal(document.querySelectorAll('#big5-settings-modal[role=dialog]').length, 1);
    assert.equal(root.querySelector('.glyph-border-picker input[type=checkbox]'), null);
    const committedColor = document.documentElement.style.getPropertyValue('--big5-glyph-guide-color');
    const draftHex = root.querySelector('input[type=text]'); draftHex.value = '#ff0000'; draftHex.dispatchEvent(new Event('input', {bubbles: true}));
    root.querySelector('.gbp-reset').click(); assert.equal(draftHex.value, '#b0e8ff');
    assert.equal(document.documentElement.style.getPropertyValue('--big5-glyph-guide-color'), committedColor, 'Reset only changes local draft');
    const resources = ui.session.activeResources();
    if (resources.profile.lookup([0xa2, 0x62]) && resources.renderer.glyphStatus([0xa2, 0x62]).available) {
        await wait(() => root.querySelector('.gbp-native-sample canvas'));
        const canvas = root.querySelector('.gbp-native-sample canvas');
        assert.deepEqual([canvas.width, canvas.height], [20, 20]);
        const reference = await resources.renderer.renderGlyph({bytes: [0xa2, 0x62], attrs: [{fg: 7, bg: 0}, {fg: 7, bg: 0}], rendering: resources.rendering});
        assert.deepEqual([...canvas.getContext('2d').getImageData(0, 0, 20, 20).data], [...reference.canvas.getContext('2d').getImageData(0, 0, 20, 20).data], 'sample uses exact native pinned glyph pixels');
    } else assert.match(root.querySelector('.gbp-native-sample').textContent, /unavailable/);
    await menu('settings'); await tick(); assert.equal(modal(), root, 'repeated menu focuses one modal');
    let trusted = 0; root.addEventListener('keydown', event => { if (event.isTrusted) trusted++; });
    const fields = [...root.querySelectorAll('input,button')].filter(n => n.getClientRects().length && !n.disabled);
    fields[0].focus(); await key('Tab', 8); assert.equal(document.activeElement, fields.at(-1), 'Shift+Tab trap');
    await key('Tab'); assert.equal(document.activeElement, fields[0], 'Tab wrap');
    const hex = root.querySelector('input[type=text]'); hex.focus();
    const clipboard = require('../../app/big5/desktop-clipboard');
    await key('a', 2); assert.deepEqual([hex.selectionStart, hex.selectionEnd], [0, 7], 'Ctrl+A selects actual form text');
    await key('c', 2); assert.equal((await clipboard.read()).text, '#b0e8ff', 'Ctrl+C copies form text');
    await clipboard.writeText('#123456'); await key('v', 2); assert.equal(hex.value, '#123456', 'Ctrl+V pastes into form');
    await key('z', 2); assert.equal(hex.value, '#b0e8ff', 'Ctrl+Z uses native form Undo');
    await input({kind: 'native', command: {type: 'commitText', text: 'x'}});
    await input({kind: 'native', command: {type: 'setEditMode', mode: 'insert'}});
    await input({kind: 'native', command: {type: 'open', path: '/nonexistent/while-modal.ans', kind: 'ansi'}});
    await menu('new_document'); await menu('open');
    await ui.command({type: 'commitText', text: 'x'});
    await ui.handleCommand({type: 'selectAll'});
    await menu('select_all');
    document.querySelector('#big5-panel button')?.click();
    document.getElementById('big5-text-input').focus();
    const compositionEvents = [];
    for (const name of ['compositionstart', 'compositionend', 'keydown']) document.getElementById('big5-text-input').addEventListener(name, e => compositionEvents.push({type: e.type, trusted: e.isTrusted, composing: e.isComposing, key: e.key}));
    await tick(); assert.ok(root.contains(document.activeElement), 'hidden artwork input cannot steal modal focus');
    assert.equal(ui.session.snapshot().state, before.state); assert.equal(ui.session.snapshot().editMode, before.editMode);
    assert.ok(trusted >= 6, 'trusted CDP keys reached production modal');
    await key('Escape'); await closedModal(); await ui.idle();
    assert.equal(ui.session.snapshot().state, before.state, 'no deferred replay after dismissal');
    assert.equal(ui.session.snapshot().documentEpoch, before.documentEpoch);
    assert.equal(ui.session.snapshot().canUndo, before.canUndo);
    const artwork = document.getElementById('canvas_container');
    const rect = artwork.getBoundingClientRect(), x = rect.left + 15, y = rect.top + 10;
    await input({kind: 'mouse', params: {type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1}});
    await menu('settings'); await tick(); assert.equal(modal(), null, 'held selection rejects settings');
    await input({kind: 'mouse', params: {type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1}});
    await ui.idle();
    const settled = ui.session.snapshot();
    await openPicker();
    modal().querySelector('.gbp-cancel').click(); await closedModal();
    assert.deepEqual(ui.session.snapshot().rectangle, settled.rectangle, 'settled selection survives modal');
    await ui.command({type: 'selectAll'}); await ui.command({type: 'beginCopyBlock'});
    const preview = ui.session.snapshot().preview;
    assert.ok(preview);
    await openPicker();
    modal().querySelector('.gbp-cancel').click(); await closedModal();
    assert.deepEqual(ui.session.snapshot().preview, preview, 'settled placement preview survives Settings');
    await ui.command({type: 'cancelPreview'});
    await ui.command({type: 'deselect'});
    const chooseTool = value => require('./tool-controls').selectTool(value, {requestOnly: true});
    for (const tool of ['freehand', 'line-character', 'rectangle-character', 'ellipse-character', 'fill', 'eyedropper']) {
        chooseTool(tool); await ui.idle();
        const bounds = artwork.getBoundingClientRect(), px = bounds.left + 15, py = bounds.top + 10;
        await input({kind: 'mouse', params: {type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1}});
        await ui.idle();
        const held = ui.session.snapshot();
        await menu('settings'); await tick(); assert.equal(modal(), null, `${tool} held gesture rejects Settings`);
        const after = ui.session.snapshot();
        assert.equal(after.state, held.state, `${tool} Settings did not edit artwork`);
        assert.deepEqual(after.freehand, held.freehand, `${tool} Settings did not finish stroke`);
        assert.deepEqual(after.line, held.line, `${tool} Settings did not cancel shape`);
        await input({kind: 'mouse', params: {type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1}});
        await ui.idle();
    }
    chooseTool('select'); await ui.idle();
    document.getElementById('big5-text-input').focus();
    await input({kind: 'composition', text: 'a'});
    await menu('settings'); await tick(); assert.equal(modal(), null, 'composition rejects Settings');
    await input({kind: 'composition', text: ''});
    await input({kind: 'compositionCommit'});
    // Unsupported IME deliberately rejects Chromium's edit; cancellation does
    // not emit compositionend on this pinned build. End the test-owned sequence.
    document.getElementById('big5-text-input').dispatchEvent(new CompositionEvent('compositionend'));
    await key('ArrowRight'); await ui.idle();
    assert.ok(compositionEvents.some(e => e.type === 'compositionstart' && e.trusted), 'trusted Chromium compositionstart observed');
    await openPicker();
    modal().querySelector('.gbp-cancel').click(); await closedModal();
    return 'PASS: trusted focus/Tab/Shift+Tab/Escape/form shortcuts, native/panel/programmatic locks, held selection/freehand/shapes/Fill/sample/composition, settled-selection preservation';
}
async function dirty() { const ui = await ready(); const result = await ui.command({type: 'place', x: 0, y: 0, bytes: [65], fg: 7, bg: 0}); assert.equal(result.ok, true); }
async function closeCancelled() {
    await wait(() => !modal()); const ui = await ready(); await ui.idle();
    assert.equal(ui.session.snapshot().closed, false);
    await openDraft('#abcdef');
    modal().querySelector('.gbp-cancel').click(); await closedModal();
}
async function assertNoModal(reason) { await new Promise(resolve => setTimeout(resolve, 50)); assert.equal(modal(), null, reason); }
async function queuedOpen() {
    await input({kind: 'nativeBurst', commands: [{type: 'open', path: '/nonexistent/queued.ans', kind: 'ansi'}, {type: 'showSettings'}]});
    await assertNoModal('Open queued before resource initialization rejects settings');
}
async function readFeedback() {
    await wait(() => /read|preferences/i.test(document.getElementById('big5-settings-feedback').textContent));
    assert.equal(document.getElementById('big5-setup-choose').disabled, false);
}
async function beginSetup() { document.getElementById('big5-setup-choose').click(); }
function rootGuideState() {
    return {color: document.documentElement.style.getPropertyValue('--big5-glyph-guide-color'), width: document.documentElement.style.getPropertyValue('--big5-glyph-guide-width'), enabled: document.documentElement.dataset.big5GlyphGuides || null};
}
async function rootAuthorityReady() { await wait(() => document.documentElement.dataset.big5GlyphGuides !== undefined); }
async function settingsAdmissionPending() { await new Promise(resolve => setTimeout(resolve, 30)); assert.equal(modal(), null, 'gated admission has not mounted a dialog or accessible checkbox'); assert.equal(document.querySelector('#big5-settings-modal input[type=checkbox]'), null); }
async function settingsAdmissionFailed() { await wait(() => !!document.getElementById('big5-settings-feedback').textContent); assert.equal(modal(), null); await tick(); }
async function readAndCancelDialog() { await wait(panelVisible); await openPicker(); const color = modal().querySelector('input[type=text]').value; modal().querySelector('.gbp-cancel').click(); await closedModal(); return color; }
async function admittedCurrent({visible, color}) {
    await wait(panelVisible);
    assert.equal(modal().querySelector('input[type=checkbox]').checked, visible, 'parent admission uses latest visibility');
    await openPicker();
    assert.equal(modal().querySelector('input[type=text]').value, color, 'modal admission mounts the latest committed colour');
    await wait(() => modal().querySelector('.gbp-native-sample canvas'));
    const style = getComputedStyle(modal().querySelector('.gbp-native-sample canvas'));
    assert.equal(style.outlineStyle, visible ? 'solid' : 'none', 'modal admission mounts the latest committed visibility');
    if (visible) assert.equal(style.outlineWidth, '1px');
    await apply(); await closedModal();
}
async function pendingNativeSettingsDenied(snapshot) {
    const id = require('@electron/remote').getCurrentWindow().id;
    const replies = [await ipcRenderer.invoke('big5_settings_modal', {id, open: true}),
        await ipcRenderer.invoke('big5_settings_write', {id, expectedRevision: snapshot.revision, settings: {...snapshot.settings, visible: !snapshot.settings.visible, color: '#edcba9'}})];
    for (const reply of replies) { assert.equal(reply.ok, false); assert.equal(reply.error.code, 'UNAUTHORIZED'); }
}
async function guideState() {
    const ui = await ready(); await ui.idle();
    require('./tool-controls').selectTool('fill', {requestOnly: true}); await ui.idle();
    const bounds = document.getElementById('canvas_container').getBoundingClientRect();
    await input({kind: 'mouse', params: {type: 'mouseMoved', x: bounds.left + 15, y: bounds.top + 10, buttons: 0}});
    await ui.idle(); await wait(() => document.querySelector('#big5-fill-hover-code-preview canvas'));
    const guide = selector => { const canvas = document.querySelector(selector); assert.ok(canvas); const style = getComputedStyle(canvas); return {color: style.outlineColor, width: style.outlineWidth}; };
    return {bank: guide('.big5-bank-slots [data-glyph] canvas'), fill: guide('#big5-fill-hover-code-preview canvas')};
}
// Catch accidental routing of presentation settings through document/history,
// ANSI serialization or artwork export, including authentic split attributes.
async function restartEditing() {
    const ui = await ready();
    const before = structuredClone(ui.session.snapshot().state);
    const ok = async command => { const result = await ui.command(command); assert.equal(result.ok, true, JSON.stringify(result)); };
    await ok({type: 'place', x: 0, y: 0, bytes: [65], fg: 12, bg: 3});
    const edited = structuredClone(ui.session.snapshot().state);
    assert.notDeepEqual(edited, before);
    await ok({type: 'undo'}); assert.deepEqual(ui.session.snapshot().state, before);
    await ok({type: 'redo'}); assert.deepEqual(ui.session.snapshot().state, edited);
    await ok({type: 'undo'}); assert.deepEqual(ui.session.snapshot().state, before);
}
async function authenticSettings({id, rawPath, file, expected}) {
    const ui = await ready(), fs = require('node:fs');
    const ok = async command => { const result = await ui.command(command); assert.equal(result.ok, true, JSON.stringify(result)); return result; };
    const {assertAnsiGrid} = require('../ansi-grid.cjs');
    const {importAnsi} = require('../../app/big5/import');
    const {profile, rendering} = ui.session.activeResources();
    await ok({type: 'open', kind: 'ansi', path: expected ? file : rawPath});
    if (expected) {
        const reopened = ui.session.snapshot().state;
        assert.deepEqual([reopened.columns, reopened.rows, reopened.rendering], [expected.columns, expected.rows, expected.rendering]);
        assertAnsiGrid(expected.cells, reopened.cells);
    }
    const x = id === 'B5-0021' ? 2 : 11, y = id === 'B5-0021' ? 0 : 1;
    const original = structuredClone(ui.session.snapshot().state);
    const index = y * original.columns + x;
    assert.deepEqual(original.cells[index].bytes, id === 'B5-0021' ? [249, 221] : [162, 171]);
    assert.equal(original.cells[index + 1].owner, index);
    if (!expected) {
        const attrs = [original.cells[index], original.cells[index + 1]].map(({fg, bg}) => ({fg, bg}));
        assert.deepEqual(attrs, id === 'B5-0021' ? [{fg: 8, bg: 0}, {fg: 8, bg: 0}] : [{fg: 15, bg: 0}, {fg: 8, bg: 7}]);
    }
    const attrs = expected ? [{fg: 10, bg: 2}, {fg: 6, bg: 1}] : [{fg: 12, bg: 3}, {fg: 9, bg: 5}];
    const want = structuredClone(original);
    for (let half = 0; half < 2; half++) Object.assign(want.cells[index + half], attrs[half]);
    await ok({type: 'colors', x, y, target: 'split', attrs});
    assert.deepEqual(ui.session.snapshot().state, want);
    await ok({type: 'undo'}); assert.deepEqual(ui.session.snapshot().state, original);
    await ok({type: 'redo'}); assert.deepEqual(ui.session.snapshot().state, want);
    await ok(expected ? {type: 'save'} : {type: 'saveAs', destination: file});
    const savedBytes = fs.readFileSync(file);
    const savedState = importAnsi(savedBytes, profile, rendering);
    assert.deepEqual([savedState.columns, savedState.rows], [want.columns, want.rows]);
    assertAnsiGrid(want.cells, savedState.cells);
    const pixels = () => [...document.querySelectorAll('#ice_color_container canvas')].flatMap(canvas => [...canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data]);
    const png = async () => {
        const result = await ok({type: 'exportPng'}), bytes = Buffer.from(result.bytes), UPNG = require('upng-js');
        const image = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
        assert.equal(image.width, 800); assert.equal(image.height, 460);
        assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])], pixels(), 'artwork-only native PNG pixels');
        return bytes;
    };
    const baselinePng = await png(), baselinePixels = pixels();
    fs.writeFileSync(`${file}.${expected ? 'continued' : 'initial'}.baseline.png`, baselinePng);
    for (const visible of [true, false]) for (const color of ['#b0e8ff', '#13579b']) {
        await guideState();
        const before = structuredClone(ui.session.snapshot());
        await setVisibility(visible);
        await openDraft(color); await apply(); await closedModal(); await committed({visible, color});
        const after = structuredClone(ui.session.snapshot());
        fs.writeFileSync(`${file}.${expected ? 'continued' : 'initial'}.${visible}.${color.slice(1)}.json`, JSON.stringify({before, after}));
        assert.deepEqual(after, before, 'settings preserve entire JSON state, dirty checkpoint and history flags');
        assert.deepEqual(pixels(), baselinePixels);
        const actualPng = await png();
        fs.writeFileSync(`${file}.${expected ? 'continued' : 'initial'}.${visible}.${color.slice(1)}.png`, actualPng);
        assert.deepEqual(actualPng, baselinePng, 'settings preserve exact PNG bytes as well as decoded pixels');
        const copy = `${file}.${expected ? 'continued' : 'initial'}.${visible}.${color.slice(1)}.ans`;
        await require('../../app/big5/ansi-io').createAnsiIO().saveAnsi({
            state: after.state, defaults: {profile, rendering}, destination: copy
        });
        assert.deepEqual(fs.readFileSync(copy), savedBytes, 'settings preserve exact editable save content');
        await ok({type: 'undo'}); assert.deepEqual(ui.session.snapshot().state, original);
        await ok({type: 'redo'}); assert.deepEqual(ui.session.snapshot().state, want);
        assert.equal(ui.session.snapshot().dirty, false, 'redo returns to saved checkpoint');
    }
    assert.deepEqual(want.source, original.source); assert.deepEqual(want.rendering, original.rendering);
    console.log(`PASS: Settings ${id} ${expected ? 'continued' : 'initial'} four independent visible/hidden default/custom combinations; full snapshot/history/source/split attrs/save bytes/native PNG pixels+bytes`);
    return want;
}
Object.assign(exports, {displayControls, startupDefault, panelToggleFocus, resetFlow, openResetConfirmation, resetConfirmationState, confirmStaleReset, evidenceReady, parentAfterCancel, openPanel, closePanel, togglePanel, panelState, visibilitySettled, visibilityPending, setVisibility, panelFlow, authenticSettings, restartEditing, run, dirty, closeCancelled, assertNoModal, queuedOpen, readFeedback, beginSetup, rootGuideState, rootAuthorityReady, settingsAdmissionPending, settingsAdmissionFailed, readAndCancelDialog, admittedCurrent, pendingNativeSettingsDenied, guideState, ready: async () => { const ui = await ready(); await ui.idle(); return {profileHash: ui.session.snapshot().state.profileHash, rendering: ui.session.snapshot().state.rendering}; }, withoutResources, committed, openDraft, conflict, apply, pending, closedModal});
