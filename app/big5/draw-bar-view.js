// Draw presentation only: supported glyph/split choices use the existing stroke route.
function createDrawBarView({root, palette, renderGlyph, rendering, isAllowed, onGlyph, onSplit, onRight, onPopupState, focusArtwork, onFeedback = () => {}, family = 'draw', onColorize, onChannel, onBlink, onHalfBlock, onReplace, onBrushSize}) {
    const shape = family !== 'draw', name = family[0].toUpperCase() + family.slice(1), prefix = `big5-${family}`;
    root.classList.add('big5-drawing-bar');
    let disposed = false, generation = 0, key = null, popup = null;
    const work = new Set(), pending = [];
    const make = (tag, id, text, parent = root) => { const node = document.createElement(tag); if (id) node.id = id; if (text) node.textContent = text; parent.append(node); return node; };
    const group = () => { const node = make('div'); node.className = 'big5-draw-segments'; return node; };
    const button = (id, text, parent) => { const node = make('button', id, text, parent); node.type = 'button'; return node; };
    const deferred = (id, text, parent, reason) => { const node = button(id, text, parent); node.className = 'big5-draw-pending'; node.title = `${text}: ${reason}; not available in ${name} yet.`; pending.push(node); return node; };
    const separator = () => { const node = make('span'); node.className = 'big5-draw-separator'; node.setAttribute('aria-hidden', 'true'); };
    const first = group();
    const halfBlockButton = button(`${prefix}-half-block`, 'Half Block', first);
    halfBlockButton.title = 'Half Block: left paints foreground; right paints background on 10×10 halves';
    halfBlockButton.onclick = () => { if (!halfBlockButton.disabled && isAllowed()) onHalfBlock(); };
    const glyph = button(`${prefix}-glyph`, '', first); glyph.title = 'Choose drawing character'; glyph.setAttribute('aria-label', 'Choose drawing character');
    const well = make('span', `${prefix}-glyph-preview`, null, glyph); well.className = 'big5-drawing-glyph-preview';
    const blinkButton = button(`${prefix}-blink`, 'Blink', first);
    blinkButton.title = 'Blink: left drag applies; right drag removes on physical cells';
    blinkButton.onclick = () => { if (!blinkButton.disabled && isAllowed()) onBlink(); };
    const replaceButton = button(`${prefix}-replace`, 'Replace', first);
    replaceButton.title = 'Replace: sidebar background is the exact colour to find; foreground is its replacement. Targets physical cells, not whole characters. Safe block conversion keeps brights where possible; otherwise only necessary parts darken. Never adds Blink.';
    replaceButton.onclick = () => { if (!replaceButton.disabled && isAllowed()) onReplace(); };
    separator(); const colorize = group();
    const colorizeButton = button(`${prefix}-colorize`, 'Colorize', colorize);
    const channelButtons = {};
    for (const channel of ['fg', 'bg']) {
        const node = button(`${prefix}-paint-${channel}`, `${channel}.`, colorize);
        node.classList.add('big5-draw-inactive'); channelButtons[channel] = node;
        node.title = `Paint ${channel === 'fg' ? 'foreground' : 'background'}${shape ? ' on whole touched characters' : ''}`; node.onclick = () => { if (!node.disabled && isAllowed()) onChannel(channel); };
    }
    colorizeButton.title = shape ? `Colorize: paint whole touched characters; drag to paint a ${family}` : 'Colorize existing artwork without changing characters; Split color targets both existing halves';
    colorizeButton.onclick = () => { if (!colorizeButton.disabled && isAllowed()) onColorize(); };
    separator(); const splitGroup = group();
    const split = button(shape ? `${prefix}-split` : 'big5-drawing-split', 'Split color', splitGroup); split.title = 'Split color: sidebar foreground/background on the left; independent colours on the right';
    const right = make('span', shape ? `${prefix}-pairs` : 'big5-drawing-pairs', null, splitGroup); right.className = 'big5-drawing-pairs'; make('span', null, 'Right:', right);
    const swatches = {};
    for (const channel of ['fg', 'bg']) {
        const label = make('label', null, `${channel}.`, right);
        const node = button(shape ? `${prefix}-right-${channel}` : `big5-drawing-right-${channel}`, '', label); node.classList.add('big5-draw-swatch'); swatches[channel] = node;
        node.onclick = () => { if (!node.disabled && isAllowed()) openPalette(channel, node); };
    }
    let brushNumber, smallerBrush, largerBrush;
    if (!shape) {
        const size = make('div', 'big5-draw-brush-size');
        size.setAttribute('role', 'group'); size.setAttribute('aria-label', 'Brush width');
        smallerBrush = button('big5-draw-brush-smaller', '‹', size);
        brushNumber = make('span', 'big5-draw-brush-number', '1', size);
        brushNumber.setAttribute('role', 'status'); brushNumber.setAttribute('aria-live', 'polite');
        largerBrush = button('big5-draw-brush-larger', '›', size);
        for (const [node, delta, label] of [[smallerBrush, -1, 'Decrease brush width'], [largerBrush, 1, 'Increase brush width']]) {
            node.setAttribute('aria-label', label); node.title = label;
            node.onclick = () => { if (!node.disabled && isAllowed()) onBrushSize?.(delta); };
        }
    }
    function closePalette(focus = false) {
        if (!popup) return;
        popup.querySelectorAll('button').forEach(node => { node.onclick = null; });
        popup.remove(); popup = null;
        document.removeEventListener('keydown', keyboard, true); document.removeEventListener('focusin', focusPopup, true);
        onPopupState(false); if (focus && !disposed) focusArtwork();
    }
    function focusPopup(event) { if (popup && !popup.contains(event.target)) popup.querySelector('button:not([disabled])')?.focus(); }
    function keyboard(event) {
        if (!popup) return;
        event.stopPropagation();
        if (event.key === 'Escape') { event.preventDefault(); closePalette(true); }
        if (event.key === 'Tab') {
            const buttons = [...popup.querySelectorAll('button:not([disabled])')], index = buttons.indexOf(document.activeElement);
            event.preventDefault(); buttons[(index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
        }
    }
    function openPalette(channel, anchor) {
        closePalette();
        popup = make('section', 'big5-draw-palette'); popup.dataset.channel = channel; popup.setAttribute('role', 'dialog'); popup.setAttribute('aria-label', `Right ${channel === 'fg' ? 'foreground' : 'background'} palette`);
        const order = [0,4,2,6,1,5,3,7,8,12,10,14,9,13,11,15];
        order.forEach((index, position) => {
            const node = button(null, '', popup); node.dataset.drawColor = String(index); node.style.backgroundColor = `#${palette[index]}`;
            node.style.gridColumn = position < 8 ? '1' : '2'; node.style.gridRow = String(position % 8 + 1);
            node.title = `Right ${channel === 'fg' ? 'foreground' : 'background'} ${index}${channel === 'bg' && index > 7 ? ' (dark BG + Blink for characters/BG Colorize)' : ''}`;
            node.setAttribute('aria-label', node.title);
            node.onclick = () => { if (!node.disabled && isAllowed()) { closePalette(); onRight(channel, index); } };
        });
        const cancel = button(null, 'Cancel', popup); cancel.style.gridColumn = '1 / -1'; cancel.style.gridRow = '9'; cancel.onclick = () => closePalette(true);
        const rect = anchor.getBoundingClientRect(); popup.style.left = `${Math.max(0, Math.min(rect.left, innerWidth - 100))}px`; popup.style.top = `${rect.bottom + 4}px`;
        document.addEventListener('keydown', keyboard, true); document.addEventListener('focusin', focusPopup, true);
        onPopupState(true); popup.querySelector('button:not([disabled])').focus();
    }
    glyph.onclick = () => { if (!glyph.disabled && isAllowed()) onGlyph(); };
    split.onclick = () => { if (!split.disabled && isAllowed()) onSplit(); };
    return {
        popupOpen: () => !!popup,
        update({entry, attrs, split: enabled, right: colors, disabled, active, colorize: coloring = false, blink: blinking = false, replace: replacing = false, halfBlock = false, halfBlockAvailable = false, paintFg = true, paintBg = false, brushSize = 1, brushSizeAvailable = false}) {
            if (disposed) return;
            if (!active || disabled) closePalette();
            if (brushNumber) {
                brushNumber.textContent = String(brushSize);
                brushNumber.setAttribute('aria-label', `Brush width ${brushSize}`);
                smallerBrush.disabled = disabled || !!popup || !active || !brushSizeAvailable || brushSize <= 1;
                largerBrush.disabled = disabled || !!popup || !active || !brushSizeAvailable || brushSize >= 9;
            }
            glyph.disabled = split.disabled = disabled || !!popup;
            glyph.disabled ||= halfBlock;
            split.disabled ||= blinking || halfBlock || replacing;
            pending.forEach(node => { node.disabled = true; });
            replaceButton.disabled = disabled || !!popup; replaceButton.setAttribute('aria-pressed', String(replacing));
            {
                halfBlockButton.disabled = disabled || !!popup || !halfBlockAvailable;
                halfBlockButton.title = halfBlockAvailable ? 'Half Block: left paints foreground; right paints background on 10×10 halves' : 'Half Block unavailable: the active profile lacks supported two-cell half/full blocks.';
                halfBlockButton.setAttribute('aria-pressed', String(halfBlock));
            }
            blinkButton.disabled = disabled || !!popup; blinkButton.setAttribute('aria-pressed', String(blinking));
            colorizeButton.disabled = disabled || !!popup;
            colorizeButton.setAttribute('aria-pressed', String(coloring));
            for (const channel of ['fg', 'bg']) {
                const node = channelButtons[channel]; node.disabled = disabled || !!popup || !coloring;
                node.classList.toggle('big5-draw-inactive', !coloring);
                node.setAttribute('aria-pressed', String(channel === 'fg' ? paintFg : paintBg));
            }
            split.setAttribute('aria-pressed', String(enabled));
            for (const channel of ['fg','bg']) {
                const node = swatches[channel], index = colors[channel];
                node.disabled = disabled || !!popup || blinking || halfBlock || replacing || !enabled || (!coloring && entry?.width !== 2);
                node.style.backgroundColor = `#${palette[index]}`; node.dataset.colorIndex = String(index);
                node.title = `Right ${channel === 'fg' ? 'foreground' : 'background'} ${index}${!coloring && entry?.width === 1 ? ' (unused for a one-cell character)' : !enabled ? ' (Split color is off)' : ''}`;
                node.setAttribute('aria-label', node.title);
            }
            const nextKey = active && entry && JSON.stringify([entry.bytes, attrs]);
            if (key === nextKey) return;
            key = nextKey; const token = ++generation; well.replaceChildren();
            well.removeAttribute('data-preview-state'); well.removeAttribute('role'); well.removeAttribute('aria-label');
            glyph.title = 'Choose drawing character'; glyph.removeAttribute('aria-invalid');
            const label = entry ? `Choose drawing character · bytes ${Buffer.from(entry.bytes).toString('hex').toUpperCase()}` : 'Choose drawing character';
            glyph.setAttribute('aria-label', label);
            if (!nextKey) return;
            const request = {bytes: [...entry.bytes], attrs: attrs.map(require('./colour-selection').previewColours), rendering};
            const task = Promise.resolve().then(() => renderGlyph(request)).then(result => {
                if (!disposed && token === generation) well.replaceChildren(result.canvas);
            }).catch(() => {
                if (disposed || token !== generation) return;
                const message = 'Drawing glyph preview unavailable; artwork editing remains available.';
                well.replaceChildren(); well.dataset.previewState = 'unavailable';
                well.setAttribute('role', 'img'); well.setAttribute('aria-label', 'Drawing glyph preview unavailable');
                glyph.title = `${message} Choose drawing character.`;
                glyph.setAttribute('aria-label', `${label} · preview unavailable; drawing remains available`);
                glyph.setAttribute('aria-invalid', 'true');
                onFeedback(message);
            }).finally(() => work.delete(task));
            work.add(task);
        },
        idle: async () => { while (work.size) await Promise.all([...work]); },
        dispose() { disposed = true; generation++; closePalette(); root.querySelectorAll('button').forEach(node => { node.onclick = null; }); root.replaceChildren(); }
    };
}
module.exports = {createDrawBarView};
