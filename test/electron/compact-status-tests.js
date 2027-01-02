const assert = require('node:assert/strict');
const {ipcRenderer} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const {firstAnsiGridDifference} = require('../ansi-grid.cjs');
const {selectTool} = require('./tool-controls');
const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
exports.run = async ({scratch}) => {
    const ui = await require('../../app/big5/controller').ready; await ui.idle();
    const $ = id => document.getElementById(id), snap = () => ui.session.snapshot();
    const ok = async command => { const result = await ui.command(command); assert.equal(result.ok, true, JSON.stringify(result)); await ui.idle(); return result; };
    // Catches missing/misplaced status, false Saved on new documents and retained help text.
    const strip = $('big5-selection-status'); assert.ok(strip, 'read-only selection belongs in the bottom status strip');
    const save = $('big5-save-status'); assert.ok(save); assert.equal(save.textContent, 'Unsaved');
    assert.equal((await ui.handleCommand({type: 'save'})).canceled, true);
    assert.equal(save.textContent, 'Unsaved'); assert.equal(snap().savePath, null, 'canceled initial native Save is not an editable checkpoint');
    assert.ok($('statusbar').contains(strip)); assert.ok($('statusbar').contains(save));
    const graphic = $('big5-selection-graphic');
    assert.equal(graphic.getAttribute('role'), 'img'); assert.equal(graphic.querySelector('button, input'), null);
    assert.equal(graphic.tabIndex, -1);
    const label = text => { assert.equal(graphic.getAttribute('aria-label'), text); assert.equal(graphic.title, text); };
    label('Single-cell character');
    for (const tool of ['select', 'stamp', 'freehand', 'draw-colorize', 'fill', 'eyedropper', 'line-character', 'rectangle-character', 'ellipse-character']) {
        const before = snap(); await selectTool(tool);
        assert.equal($('big5-mode-guidance'), null, `${tool}: no obsolete instructions`);
        assert.equal($('big5-info').textContent, '', `${tool}: no ordinary Big5/half/save text mirror`);
        assert.equal($('big5-info').hidden, true); assert.deepEqual(snap(), before);
    }
    await selectTool('select');
    const layout = async () => {
        await frames(); const bar = $('statusbar').getBoundingClientRect();
        assert.equal(getComputedStyle(document.documentElement).getPropertyValue('--statusbar-height').trim(), '22px');
        // Chromium quantizes CSS-pixel bounds to device subpixels at browser zoom.
        assert.ok(Math.abs(bar.height - 22) < .1, '22px status height at zoom');
        const nodes = [strip, $('mid_info'), save, $('right_info')];
        let right = 0;
        for (const node of nodes) { const r = node.getBoundingClientRect(); assert.ok(r.left >= right && r.right <= innerWidth, node.id + ' horizontal bounds'); assert.ok(r.top >= bar.top && r.bottom <= bar.bottom, node.id + ' vertical bounds'); right = r.right; }
        const graphicBounds = graphic.getBoundingClientRect(), stripBounds = strip.getBoundingClientRect();
        assert.ok(graphicBounds.left >= stripBounds.left && graphicBounds.right <= stripBounds.right + .1, 'selection graphic remains inside its information group');
        for (const id of ['font_name', 'cursor_position', 'insert_mode']) { const r = $(id).getBoundingClientRect(), parent = $('right_info').getBoundingClientRect(); const milli = n => Math.round(n * 1000); assert.ok(milli(r.left) >= milli(parent.left) && milli(r.right) <= milli(parent.right), JSON.stringify({id, r, parent})); }
        for (const id of ['dimensions', 'cursor_position', 'insert_mode', 'big5-save-status']) {
            const node = $(id); if (!node.textContent) continue;
            const range = document.createRange(); range.selectNodeContents(node);
            const text = range.getBoundingClientRect(), box = node.getBoundingClientRect();
            assert.ok(text.left >= box.left - .1 && text.right <= box.right + .1, id + ' text remains fully visible');
        }
    };
    await layout(); await ipcRenderer.invoke('compact-status-resize', {width: 800, height: 700});
    const statusColor = (dark, expected) => {
        document.body.classList.toggle('dark', dark);
        const color = getComputedStyle($('big5-save-status')).color;
        for (const id of ['dimensions', 'cursor_position']) assert.equal(color, getComputedStyle($(id)).color, `${dark ? 'dark' : 'light'} save status matches ${id}`);
        if (expected) assert.equal(color, expected);
    };
    const separator = id => {
        const node = $(id), style = getComputedStyle(node), range = document.createRange();
        range.selectNodeContents(node); const text = range.getBoundingClientRect(), box = node.getBoundingClientRect();
        return {style, gap: text.left - box.left, text, box};
    };
    for (const dark of [false, true]) {
        statusColor(dark);
        assert.equal(separator('big5-selection-status').style.borderLeftWidth, '0px', 'Selection has no leading separator');
        assert.equal(separator('big5-selection-status').style.boxShadow, 'none', 'Selection has no trailing separator');
        for (const id of ['dimensions', 'big5-save-status', 'font_name', 'cursor_position', 'insert_mode']) {
            const {style, gap} = separator(id), hasContent = Boolean($(id).textContent);
            assert.equal(style.borderLeftWidth === '1px', hasContent, `${id} leading separator follows text presence`);
            assert.equal(style.boxShadow, 'none', `${id} has no trailing inset separator`);
            if (hasContent) { assert.ok(Math.abs(gap - 9) < .2, `${id} leading border and padding leave 8px before text, got ${gap}`); assert.equal(style.textAlign, 'left', `${id} text begins consistently after separator`); }
        }
    }
    await ok({type: 'setEditMode', mode: 'insert'});
    const insertPosition = () => {
        const slot = $('insert_mode').getBoundingClientRect();
        const cursor = $('cursor_position').getBoundingClientRect();
        assert.ok(slot.width > 0 && Math.abs(slot.right - cursor.left) < .1, 'Insert slot sits immediately before the cursor readout');
        return [slot.left, cursor.left];
    };
    const checkStationaryInsert = async () => {
        assert.equal($('insert_mode').textContent, 'Ins');
        const initial = insertPosition();
        const row = $('cursor_y'), column = $('cursor_x');
        const original = [row.textContent, column.textContent];
        // Exercise the layout up to the supported grid limits without resizing artwork.
        try {
            for (const [line, col] of [['9', '9'], ['10', '10'], ['99', '79'], ['300', '80']]) {
                row.textContent = line;
                column.textContent = col;
                assert.deepEqual(insertPosition(), initial, 'Coordinate digit changes leave both fields in place');
                await layout();
            }
        } finally {
            [row.textContent, column.textContent] = original;
        }
        await ok({type: 'setEditMode', mode: 'overwrite'});
        assert.equal($('insert_mode').textContent, '');
        assert.deepEqual(insertPosition(), initial, 'Overwrite leaves the Insert slot and cursor readout in place');
        await ok({type: 'setEditMode', mode: 'insert'});
    };
    for (const dark of [false, true]) {
        document.body.classList.toggle('dark', dark); await layout();
        await checkStationaryInsert();
        for (let step = 1; step <= 5; step++) {
            ui.controls.zoomIn(); await layout();
            await checkStationaryInsert();
            for (const id of ['dimensions', 'big5-save-status', 'font_name', 'cursor_position', 'insert_mode']) {
                if (!$(id).textContent) continue;
                const {style, gap} = separator(id);
                // Chromium quantizes the one-pixel border at browser zoom;
                // measure clearance from its resolved inner edge, not the box.
                assert.ok(parseFloat(style.borderLeftWidth) > 0);
                assert.ok(Math.abs(gap - parseFloat(style.borderLeftWidth) - 8) < .2, `${id}: uniform 8px text clearance at zoom step ${step}`);
            }
        }
        ui.controls.actualSize();
    }
    await ok({type: 'setEditMode', mode: 'overwrite'});
    console.log('PASS all tool modes / readonly bottom placement / 800px dark and zoom bounds');
    await ok({type: 'place', x: 6, y: 0, bytes: [0xa4, 0x40]});
    await ok({type: 'select', x: 6, y: 0, half: 0});
    const mouse = async (type, x, y) => {
        const r = $('canvas_container').getBoundingClientRect(), s = snap().state;
        await ipcRenderer.invoke('compact-status-input', {method: 'Input.dispatchMouseEvent', params: {type, x: r.left + (x + .5) * r.width / s.columns, y: r.top + (y + .5) * r.height / s.rows, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1}});
        await ui.idle(); await frames();
    };
    const click = async (x, y = 0) => { await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); };
    await click(6); label('Two-cell character');
    assert.equal(graphic.getBoundingClientRect().width, 18); assert.equal(graphic.getBoundingClientRect().height, 18);
    const outline = () => getComputedStyle(graphic, '::after');
    const cyanPixels = async (expected, samples = []) => {
        await frames(); const r = graphic.getBoundingClientRect();
        const image = await ipcRenderer.invoke('compact-status-capture', {x: Math.round(r.x), y: Math.round(r.y), width: 18, height: 18});
        assert.deepEqual(image.size, {width: 18, height: 18});
        assert.equal(image.bitmap.filter((_, i, a) => i % 4 === 0 && a[i] === 255 && a[i + 1] === 232 && a[i + 2] === 176 && a[i + 3] === 255).length, expected, 'real Chromium status graphic cyan outline pixels');
        for (const {x, y, rgb} of samples) {
            const offset = (y * 18 + x) * 4;
            const actual = [image.bitmap[offset + 2], image.bitmap[offset + 1], image.bitmap[offset]];
            assert.deepEqual(actual, rgb, `graphic interior pixel ${x},${y}: ${actual}`);
        }
    };
    assert.equal(outline().borderWidth, '2px'); assert.equal(outline().borderColor, 'rgb(176, 232, 255)'); assert.equal(outline().width, '18px'); assert.equal(outline().left, '0px');
    await cyanPixels(128, [{x: 4, y: 8, rgb: [98, 103, 109]}, {x: 13, y: 8, rgb: [98, 103, 109]}]);
    await click(7); label('Two-cell character'); assert.equal(snap().selection.half, 0, 'existing pointer cursor snapping remains unchanged');
    await ok({type: 'select', x: 7, y: 0}); label('Two-cell character'); assert.equal(outline().left, '0px');
    await cyanPixels(128, [{x: 4, y: 8, rgb: [98, 103, 109]}, {x: 13, y: 8, rgb: [98, 103, 109]}]);
    await click(0); label('Single-cell character'); assert.equal(graphic.getBoundingClientRect().width, 18);
    assert.equal(outline().width, '9px'); await cyanPixels(92, [{x: 4, y: 8, rgb: [98, 103, 109]}, {x: 13, y: 8, rgb: [22, 24, 28]}]);
    // Cursor is elsewhere: rectangle must use its actual whole-character footprint.
    await mouse('mousePressed', 7, 0); await mouse('mouseMoved', 6, 0); label('Two-cell character');
    await mouse('mouseReleased', 6, 0); label('Two-cell character'); assert.equal(outline().width, '18px');
    await cyanPixels(128, [{x: 4, y: 8, rgb: [98, 103, 109]}, {x: 13, y: 8, rgb: [98, 103, 109]}]);
    await click(0); label('Single-cell character');
    assert.equal(outline().width, '9px'); await cyanPixels(92, [{x: 4, y: 8, rgb: [98, 103, 109]}, {x: 13, y: 8, rgb: [22, 24, 28]}]);
    await ok({type: 'selectRectangle', anchor: {x: 7, y: 0}, focus: {x: 7, y: 0}});
    const selected = snap(); assert.equal(selected.selection.x, 0); label('Two-cell character');
    await ok({type: 'beginCopyBlock'}); assert.match(graphic.getAttribute('aria-label'), /copy preview/i); assert.equal(graphic.dataset.kind, 'preview');
    assert.equal(graphic.getBoundingClientRect().width, 18, 'preview keeps its established 18px width');
    await ok({type: 'positionPreview', x: snap().state.columns, y: 0}); assert.equal(snap().preview.valid, false);
    assert.match(graphic.title, /No whole character fits.*reposition or cancel/); assert.match($('big5-selection-detail').textContent, /no fit/i);
    assert.equal($('big5-place-preview'), null); assert.equal($('big5-cancel-preview'), null);
    const noFit = snap(), refusedPlacement = await ui.command({type: 'placePreview'});
    assert.equal(refusedPlacement.ok, false, 'A preview with no fitting whole character cannot be placed');
    assert.equal(refusedPlacement.error.code, 'NO_FITTING_CONTENT'); assert.deepEqual(snap(), noFit);
    ui.controls.zoomIn(); await layout();
    { const r = $('big5-selection-detail').getBoundingClientRect(), parent = strip.getBoundingClientRect(); assert.ok(r.right <= parent.right, 'preview detail stays inside the compact strip'); }
    ui.controls.actualSize();
    await ok({type: 'cancelPreview'}); label('Two-cell character'); assert.deepEqual(snap().state, selected.state);
    await ok({type: 'copySelection'}); await ok({type: 'beginPaste'}); assert.equal(graphic.dataset.kind, 'preview'); await ok({type: 'cancelPreview'}); label('Two-cell character');
    await ok({type: 'beginMoveBlock'}); assert.equal(graphic.dataset.kind, 'preview'); await ok({type: 'positionPreview', x: 10, y: 0}); await ok({type: 'placePreview'});
    label('Two-cell character'); await ok({type: 'undo'}); assert.deepEqual(snap().state, selected.state); label('Two-cell character'); await ok({type: 'redo'}); label('Two-cell character'); await ok({type: 'undo'});
    await ok({type: 'selectRectangle', anchor: {x: 5, y: 0}, focus: {x: 7, y: 1}});
    assert.equal(graphic.dataset.kind, 'range'); assert.match(graphic.getAttribute('aria-label'), /3 × 2 cell range/); assert.equal(outline().display, 'none');
    await ok({type: 'selectRectangle', anchor: {x: 7, y: 0}, focus: {x: 7, y: 1}});
    assert.deepEqual(snap().rectangle.footprint.mask, [true, true, false, true]); assert.equal(graphic.dataset.kind, 'range'); assert.equal(graphic.getAttribute('aria-label'), '2 × 2 cell range');
    await ok({type: 'deselect'}); await ok({type: 'place', x: 8, y: 0, bytes: [0xa4, 0x40]});
    await ok({type: 'selectRectangle', anchor: {x: 6, y: 0}, focus: {x: 9, y: 0}});
    assert.equal(graphic.dataset.kind, 'range'); assert.equal(graphic.getAttribute('aria-label'), '4 × 1 cell range', 'two adjacent Big5 characters count their four physical cells');
    assert.ok(Math.abs(graphic.getBoundingClientRect().width - 36) < .1, 'two adjacent Big5 glyphs produce a four-cell pictogram');
    await ok({type: 'selectRectangle', anchor: {x: 0, y: 0}, focus: {x: 1, y: 0}}); assert.equal(graphic.dataset.kind, 'range', 'two independent ASCII cells are not one Whole glyph');
    await ok({type: 'selectRectangle', anchor: {x: 0, y: 0}, focus: {x: 0, y: 0}}); label('Single-cell character');
    await mouse('mouseMoved', 0, 2); await mouse('mousePressed', 0, 2);
    for (const [column, width] of [[1, 18], [2, 27], [3, 36], [4, 45], [7, 45]]) {
        await mouse('mouseMoved', column, 2);
        assert.equal(graphic.dataset.kind, 'range'); assert.ok(Math.abs(graphic.getBoundingClientRect().width - width) < .1, `${column + 1} physical ASCII cells show ${width}px range pictogram`);
        assert.equal($('big5-selection-detail').textContent, `${column + 1} × 1`, 'detail reports uncapped physical-cell dimensions');
        assert.equal(graphic.getAttribute('aria-label'), `${column + 1} × 1 cell range`, 'accessible label reports uncapped physical-cell dimensions');
    }
    for (const [column, width] of [[2, 27], [1, 18]]) {
        await mouse('mouseMoved', column, 2);
        assert.ok(Math.abs(graphic.getBoundingClientRect().width - width) < .1, 'range pictogram shrinks during reverse drag');
        assert.equal($('big5-selection-detail').textContent, `${column + 1} × 1`);
    }
    await mouse('mouseMoved', 7, 2); await mouse('mouseReleased', 7, 2);
    assert.equal($('big5-selection-detail').textContent, '8 × 1');
    {
        const r = graphic.getBoundingClientRect();
        const image = await ipcRenderer.invoke('compact-status-capture', {x: Math.round(r.x), y: Math.round(r.y), width: 45, height: 18});
        assert.deepEqual(image.size, {width: 45, height: 18});
        for (let cell = 0; cell < 5; cell++) for (const [localX, rgb] of [[4, [98, 103, 109]], [8, [133, 139, 146]]]) {
            const offset = (8 * 45 + cell * 9 + localX) * 4;
            assert.deepEqual([image.bitmap[offset + 2], image.bitmap[offset + 1], image.bitmap[offset]], rgb, `range cell ${cell + 1} has its own 9px segment`);
        }
    }
    for (const dark of [false, true]) {
        document.body.classList.toggle('dark', dark); await layout();
        for (let step = 1; step <= 5; step++) { ui.controls.zoomIn(); await layout(); }
        ui.controls.actualSize();
    }
    await ok({type: 'selectRectangle', anchor: {x: 0, y: 0}, focus: {x: 0, y: 0}});
    assert.equal(graphic.getBoundingClientRect().width, 18, 'return to character pictogram clears range width');
    console.log('PASS character width independent of half focus / ASCII selected plus dark neighbor / two-cell solid graphic / physical-cell ranges / copy-paste-move-cancel Undo Redo');
    await ok({type: 'deselect'});
    const file = path.join(scratch, 'status.ans');
    assert.equal(fs.existsSync(file), false);
    await ok({type: 'saveAs'}); assert.equal(save.textContent, 'Saved');
    assert.equal(snap().savePath, file); assert.equal(snap().dirty, false);
    const saved = snap().state;
    await ok({type: 'place', x: 0, y: 0, bytes: [65]}); assert.equal(save.textContent, 'Unsaved');
    await ok({type: 'undo'}); assert.equal(save.textContent, 'Saved'); assert.deepEqual(snap().state, saved);
    await ok({type: 'redo'}); assert.equal(save.textContent, 'Unsaved');
    const pendingSave = snap(), oldBytes = fs.readFileSync(file);
    const missing = path.join(scratch, 'missing', 'fail.ans');
    const failedSave = await ui.command({type: 'saveAs', destination: missing});
    assert.equal(failedSave.ok, false); assert.equal(failedSave.error.code, 'ENOENT');
    assert.equal(fs.existsSync(missing), false); assert.deepEqual(snap(), pendingSave);
    assert.equal(save.textContent, 'Unsaved');
    assert.equal((await ui.handleCommand({type: 'saveAs'})).canceled, true);
    assert.equal(save.textContent, 'Unsaved'); assert.deepEqual(snap(), pendingSave);
    assert.deepEqual(fs.readFileSync(file), oldBytes);
    // Hold the atomic rename in the real in-place ANSI Save.
    const promises = require('node:fs/promises'), original = promises.rename;
    let entered, release; const reached = new Promise(resolve => { entered = resolve; }), gate = new Promise(resolve => { release = resolve; });
    promises.rename = async (from, to) => {
        if (to === file) { entered(); await gate; }
        return original(from, to);
    };
    try {
        await ipcRenderer.invoke('compact-status-native-save');
        await reached;
        assert.equal(save.textContent, 'Saving…'); assert.equal(snap().saving, true);
        assert.deepEqual(fs.readFileSync(file), oldBytes, 'backing file remains unchanged during Saving');
    } finally {
        release();
        try { await ui.idle(); } finally { promises.rename = original; }
    }
    assert.equal(save.textContent, 'Saved'); assert.equal(snap().dirty, false);
    assert.notDeepEqual(fs.readFileSync(file), oldBytes);
    await ok({type: 'place', x: 1, y: 0, bytes: [66]}); const beforePng = snap();
    const png = await ok({type: 'exportPng'}); assert.ok(png.bytes.length > 8); assert.equal(save.textContent, 'Unsaved'); assert.deepEqual(snap().state, beforePng.state);
    await ok({type: 'save'}); const finalState = snap().state;
    await ok({type: 'open', path: file, kind: 'ansi'});
    assert.equal(save.textContent, 'Saved'); assert.equal(snap().savePath, file);
    assert.equal(snap().dirty, false); assert.equal(snap().canUndo, false);
    const reopened = snap().state;
    assert.deepEqual([reopened.columns, reopened.rows], [finalState.columns, finalState.rows]);
    assert.equal(firstAnsiGridDifference(finalState.cells, reopened.cells, finalState.columns), -1, 'in-place Save reopens with the same ANSI grid');
    assert.deepEqual(reopened.rendering, finalState.rendering);
    await ok({type: 'place', x: 2, y: 0, bytes: [67]}); assert.equal(save.textContent, 'Unsaved'); await ok({type: 'undo'}); assert.equal(save.textContent, 'Saved');
    const source = path.resolve('.local-corpus/intake/ANS/503.ans');
    const originalBytes = fs.readFileSync(source);
    await ok({type: 'open', path: source, kind: 'ansi'});
    assert.equal(save.textContent, 'Saved'); assert.equal(snap().savePath, source);
    const authentic = snap().state, copy = path.join(scratch, 'authentic.ans');
    await ok({type: 'saveAs'});
    assert.equal(save.textContent, 'Saved'); assert.equal(snap().savePath, copy);
    assert.deepEqual(snap().state, authentic);
    assert.deepEqual(fs.readFileSync(source), originalBytes);
    await ok({type: 'open', path: copy, kind: 'ansi'});
    assert.deepEqual([snap().state.columns, snap().state.rows], [authentic.columns, authentic.rows]);
    assert.equal(firstAnsiGridDifference(authentic.cells, snap().state.cells, authentic.columns), -1, 'authentic ANSI copy reopens with the same grid');
    console.log('PASS initial Unsaved / opened ANSI and editable checkpoints / failure cancellation actual Saving / PNG / reopen continued editing');
    await ok({type: 'open', path: file, kind: 'ansi'});
    assert.equal($('big5-selection-status'), strip); assert.equal(document.querySelectorAll('#big5-selection-status').length, 1);
    assert.equal($('big5-save-status'), save); assert.equal(document.querySelectorAll('#big5-save-status').length, 1);
    await ok({type: 'place', x: 3, y: 0, bytes: [68]});
    const beforeConflict = snap(), goodBytes = fs.readFileSync(file), external = Buffer.from('External ANSI edit');
    fs.writeFileSync(file, external);
    try {
        const saving = ui.handleCommand({type: 'save'});
        const dialog = await Promise.race([
            saving.then(() => null),
            (async () => {
                while (!$('big5-save-conflict')?.open) await frames();
                return $('big5-save-conflict');
            })()
        ]);
        assert.ok(dialog, 'Save opens the overwrite dialog');
        assert.match(dialog.textContent, new RegExp(`“${path.basename(file)}” changed since you last opened, or saved it\\.`));
        assert.equal(document.activeElement.textContent, 'Cancel');
        dialog.querySelector('button[value=cancel]').click();
        assert.equal((await saving).canceled, true);
        assert.deepEqual(fs.readFileSync(file), external);
        assert.deepEqual(snap(), beforeConflict);
        assert.equal(save.textContent, 'Unsaved');
    } finally { fs.writeFileSync(file, goodBytes); }
    assert.equal((await ui.handleCommand({type: 'close'})).closed, false);
    await ui.idle();
    assert.equal(strip.isConnected, true); assert.equal(save.textContent, 'Unsaved');
    assert.deepEqual(snap(), beforeConflict);
    console.log('PASS single window-owned status strip across ANSI activations / canceled Overwrite / canceled Close');
    return 'PASS compact status production';
};
