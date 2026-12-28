'use strict';

const {hexToHsl, hslToHex, normalizeHex, DEFAULT_GLYPH_BORDERS} = require('./glyph-border-settings');

function createGlyphBorderPicker({root, snapshot, apply, onApplied = () => {}, onCancel = () => {}, renderSample} = {}) {
    if (!root || !snapshot || typeof apply !== 'function') throw new TypeError('Picker requires root, snapshot and apply');
    const copySnapshot = value => ({revision: value.revision, settings: {...value.settings}});
    let current = copySnapshot(snapshot), baseRevision, base;
    let color, rawHex, hsl, fieldX, visible;
    let pending = false, disposed = false, closed = false, conflict = false, failure = false;
    let pendingPromise = Promise.resolve(), sampleGeneration = 0, pointer = null;
    const listeners = new root.ownerDocument.defaultView.AbortController();
    root.classList.add('glyph-border-picker');
    root.innerHTML = `<header><div class="gbp-eyebrow">DISPLAY</div><h1>Choose border color</h1><p>Choose the colour used for glyph guides.</p></header>
      <section class="gbp-picker"><div class="gbp-field" role="img" aria-label="Hue and saturation colour field; keyboard controls follow"><i></i></div>
      <div class="gbp-controls"><label>Hue <output></output><input type="range" min="0" max="359" aria-label="Hue"></label>
      <label>Saturation <output></output><input type="range" min="0" max="100" aria-label="Saturation"></label>
      <label>Brightness <output></output><input type="range" min="0" max="100" aria-label="Brightness"></label>
      <label class="gbp-hex">Hex colour<input type="text" maxlength="7" spellcheck="false" autocomplete="off"></label></div></section>
      <section class="gbp-preview"><div class="gbp-chip"></div><div class="gbp-native-sample">Glyph preview unavailable</div></section>
      <p class="gbp-conflict" role="status" aria-live="polite" hidden></p><button class="gbp-reload" type="button" hidden>Reload current settings</button>
      <footer><button class="gbp-reset" type="button">Reset to default</button><span></span><button class="gbp-cancel" type="button">Cancel</button><button class="gbp-apply" type="button">Apply</button></footer>`;
    const $ = selector => root.querySelector(selector);
    const inputs = [...root.querySelectorAll('input[type=range]')];
    const hex = $('input[type=text]'), field = $('.gbp-field'), marker = field.querySelector('i');
    const applyButton = $('.gbp-apply'), status = $('.gbp-conflict'), reload = $('.gbp-reload'), native = $('.gbp-native-sample');
    const controls = [...root.querySelectorAll('input,button')];
    const active = () => !disposed && !closed;
    const editable = () => active() && !pending;
    const listen = (node, name, handler) => node.addEventListener(name, handler, {signal: listeners.signal});
    const draftState = () => ({color, rawHex, visible, ...hsl, fieldX});
    // Compare raw text and unquantized HSL against the captured base, never against
    // mutable incoming authority. Conflict is sticky until explicit Reload/success.
    const dirty = () => Object.entries(draftState()).some(([key, value]) => value !== base[key]);
    const validHex = () => { try { normalizeHex(rawHex); return true; } catch (_) { return false; } };
    const settings = () => ({...current.settings, visible, color});
    function adopt(next) {
        baseRevision = next.revision; color = next.settings.color; visible = next.settings.visible;
        rawHex = color; hsl = hexToHsl(color); fieldX = hsl.h / 360; base = draftState(); conflict = failure = false;
    }
    function feedback() {
        status.hidden = !conflict && !failure;
        status.textContent = conflict ? 'Glyph borders changed in another window. Reload current settings to continue.' :
            failure ? 'Could not apply glyph borders. Your draft is unchanged. Try again.' : '';
        reload.hidden = !conflict;
    }
    function drawSample() {
        const generation = ++sampleGeneration;
        native.replaceChildren(); native.textContent = 'Glyph preview unavailable';
        if (typeof renderSample !== 'function') return;
        const renderer = renderSample, captured = settings();
        // Renderer supplies only native glyph pixels; this view owns CSS guides.
        Promise.resolve().then(() => {
            if (active() && generation === sampleGeneration) return renderer({settings: {...captured}});
        }).then(result => {
            if (!active() || generation !== sampleGeneration) return;
            const canvas = result && (result.canvas || result);
            if (!(canvas instanceof root.ownerDocument.defaultView.HTMLCanvasElement)) return;
            canvas.style.outline = captured.visible ? `1px solid ${captured.color}` : 'none';
            canvas.style.outlineOffset = '0px';
            native.replaceChildren(canvas);
        }).catch(() => { /* Unavailable text is already visible; never use a fallback font. */ });
    }
    function redraw({sample = true} = {}) {
        if (!active()) return;
        hex.value = rawHex;
        const values = [Math.floor(hsl.h), Math.round(hsl.s * 100), Math.round(hsl.l * 100)];
        inputs.forEach((input, index) => {
            input.value = String(values[index]);
            input.previousElementSibling.textContent = `${values[index]}${index === 0 ? '°' : '%'}`;
            input.setAttribute('aria-valuetext', `${values[index]}${index === 0 ? ' degrees' : '%'}`);
        });
        marker.style.left = `${fieldX * 100}%`;
        marker.style.top = `${(1 - hsl.s) * 100}%`;
        inputs[2].style.setProperty('--gbp-midpoint', hslToHex({...hsl, l: .5}));
        inputs[2].style.setProperty('--gbp-thumb', color);
        $('.gbp-chip').style.backgroundColor = color;
        controls.forEach(control => { control.disabled = pending; });
        applyButton.disabled = pending || !validHex();
        field.setAttribute('aria-disabled', String(pending));
        feedback(); if (sample) drawSample();
    }
    function setColor(next, nextHsl, nextX = nextHsl.h / 360) {
        if (!editable()) return;
        color = next; hsl = nextHsl; fieldX = nextX; rawHex = color; failure = false; redraw();
    }
    function updateDraftFromField(event) {
        const rect = field.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        const s = 1 - Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
        const next = {h: x === 1 ? 0 : x * 360, s, l: hsl.l};
        setColor(hslToHex(next), next, x);
    }
    function endPointer(event) {
        if (pointer === null || (event && event.pointerId !== pointer)) return;
        const previous = pointer; pointer = null;
        if (field.hasPointerCapture(previous)) field.releasePointerCapture(previous);
    }
    listen(field, 'pointerdown', event => {
        if (!editable() || pointer !== null || !event.isPrimary || event.button !== 0) return;
        event.preventDefault(); pointer = event.pointerId; field.setPointerCapture(pointer); updateDraftFromField(event);
    });
    listen(field, 'pointermove', event => { if (editable() && pointer !== null && event.pointerId === pointer) updateDraftFromField(event); });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(field, name, endPointer);
    inputs.forEach((input, index) => listen(input, 'input', () => {
        if (!editable()) return;
        const next = {...hsl, [index === 0 ? 'h' : index === 1 ? 's' : 'l']: Number(input.value) / (index === 0 ? 1 : 100)};
        setColor(hslToHex(next), next, index === 0 ? next.h / 360 : fieldX);
    }));
    listen(hex, 'input', () => {
        if (!editable()) return;
        rawHex = hex.value; failure = false;
        try {
            color = normalizeHex(rawHex);
            const next = hexToHsl(color, hsl.h);
            if (next.l === 0 || next.l === 1) next.s = hsl.s;
            if (next.h !== hsl.h) fieldX = next.h / 360;
            hsl = next;
        } catch (_) { /* Preserve incomplete/invalid input beside the canonical draft. */ }
        redraw();
    });
    listen($('.gbp-reset'), 'click', () => setColor(DEFAULT_GLYPH_BORDERS.color, hexToHsl(DEFAULT_GLYPH_BORDERS.color, hsl.h)));
    function cancel() { if (editable()) { endPointer(); onCancel(); } }
    listen($('.gbp-cancel'), 'click', cancel);
    listen(root, 'keydown', event => { if (event.key === 'Escape' && active()) { event.preventDefault(); event.stopPropagation(); cancel(); } });
    function update(next) {
        if (!active() || !next || next.revision <= current.revision) return;
        const preserve = dirty() || conflict || pending;
        current = copySnapshot(next);
        if (preserve) { conflict = true; feedback(); }
        else { adopt(current); redraw(); }
    }
    listen(reload, 'click', () => { if (editable()) { endPointer(); adopt(current); redraw(); } });
    listen(applyButton, 'click', () => {
        if (!editable() || !validHex()) return;
        const submitted = settings(), revision = baseRevision;
        pending = true; failure = false; endPointer(); redraw({sample: false});
        pendingPromise = Promise.resolve().then(() => apply(submitted, revision)).then(result => {
            if (!active()) return;
            if (result && result.ok) {
                const committed = copySnapshot(result.snapshot);
                if (committed.revision > current.revision) current = copySnapshot(committed);
                adopt(committed); closed = true; sampleGeneration++; listeners.abort(); root.replaceChildren(); onApplied(committed);
            } else {
                if (result && result.snapshot) update(result.snapshot);
                failure = true;
            }
        }).catch(() => { if (active()) failure = true; }).finally(() => {
            pending = false; if (active()) redraw({sample: false});
        });
    });
    adopt(current); redraw();
    return {
        update,
        setSampleRenderer(fn) { if (active()) { renderSample = fn; drawSample(); } },
        snapshot() { return {...copySnapshot(current), draft: {color, rawHex, visible, baseRevision, dirty: dirty(), pending, conflict}}; },
        isPending() { return pending; }, cancel, idle() { return pendingPromise; },
        dispose() { if (disposed) return; endPointer(); disposed = true; sampleGeneration++; listeners.abort(); root.replaceChildren(); }
    };
}

module.exports = {createGlyphBorderPicker};
