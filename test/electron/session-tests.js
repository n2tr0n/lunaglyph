const assert = require("node:assert/strict");
async function run() {
    const forbidden = Object.keys(require.cache).filter(file => /app\/document\/(doc\.js|palette\.js|input\/keyboard\.js|tools\/|ui\/ui\.js)/.test(file));
    assert.deepEqual(forbidden, [], "Experimental bootstrap must not load SBCS modules");
    const controller = require("../../app/big5/controller");
    const ui = await controller.ready;
    assert.equal(document.body.dataset.backend, "big5");
    assert.notEqual(getComputedStyle(document.getElementById("sidebar")).display, "none");
    assert.equal(document.getElementById("sidebar").getBoundingClientRect().width, 48);
    for (const node of document.querySelectorAll("#sidebar > :not(#big5-typing-palette):not(#big5-toolbox)")) assert.equal(getComputedStyle(node).display, "none", "unreviewed legacy sidebar controls remain hidden");
    assert.notEqual(getComputedStyle(document.getElementById("big5-toolbox")).display, "none", "Reviewed Big5 toolbox is available");
    assert.equal(document.getElementById("big5-picker"), null, "Obsolete top glyph row is absent");
    assert.ok(document.getElementById("big5-bank-host"), "Functional character bank remains available");
    for (const id of ["big5-stamp", "big5-replace", "big5-stamp-character"]) assert.equal(document.getElementById(id), null, `${id} is not part of the artist-facing panel`);
    for (const id of ["big5-copy", "big5-cut", "big5-paste", "big5-select-all", "big5-clear"]) assert.equal(document.getElementById(id), null, `${id} is not part of the artist-facing panel`);
    for (const id of ["big5-copy-block", "big5-move-block"]) assert.equal(document.getElementById(id), null, `${id} moved to Selection menu`);
    for (const id of ["big5-place-preview", "big5-cancel-preview", "big5-block-controls"]) assert.equal(document.getElementById(id), null, `${id} placement UI is absent`);
    const before = ui.session.snapshot().state;
    const {ipcRenderer} = require("electron");
    for (const channel of ["mirror", "change_font", "get_save_data", "copy", "paste", "insert_row", "new_document", "set_custom_block", "save", "backup"]) {
        ipcRenderer.emit(channel, {}, {code: 1, data: []});
    }
    for (const key of ["F1", "Delete", "a"]) document.dispatchEvent(new KeyboardEvent("keydown", {key, bubbles: true}));
    document.getElementById("canvas_container").dispatchEvent(new MouseEvent("mousedown", {button: 0, altKey: true, bubbles: true}));
    assert.deepEqual(ui.session.snapshot().state, before);
    await require('./tool-controls').selectTool('draw-colorize');
    await require('./draw-controls').changeDrawingControl('big5-drawing-split', true);
    await require('./draw-controls').changeDrawingControl('big5-drawing-right-fg', 9);
    assert.deepEqual(ui.session.snapshot().state, before, "Controls alone must not edit");
    await ui.command({type: "place", x: 0, y: 0, bytes: [0xa2, 0x62], attrs: [{fg: 9, bg: 0}, {fg: 9, bg: 0}]});
    await ui.idle();
    assert.equal(ui.session.snapshot().dirty, true);
    assert.deepEqual(ui.session.snapshot().state.cells[0].bytes, [0xa2, 0x62]);
    await require('./tool-controls').selectTool('select');
    await require('./chooser-controls').chooseCollection('all');
    const form = document.querySelector('[data-bank-page-input]');
    assert.ok(form && !form.disabled && form.getClientRects().length, 'Real enabled visible bank form owns editing focus');
    form.focus(); assert.equal(document.activeElement, form);
    form.dispatchEvent(new KeyboardEvent("keydown", {key: "z", ctrlKey: true, bubbles: true}));
    await ui.idle(); assert.equal(ui.session.snapshot().dirty, true);
    const artwork = document.getElementById('canvas_container'), artworkRect = artwork.getBoundingClientRect();
    artwork.dispatchEvent(new MouseEvent('mousedown', {button:0,clientX:artworkRect.left+5,clientY:artworkRect.top+10,bubbles:true}));
    await ui.idle(); assert.equal(document.activeElement, document.getElementById('big5-text-input'));
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {key: "z", ctrlKey: true, bubbles: true}));
    await ui.idle(); assert.equal(ui.session.snapshot().dirty, false);
    const result = await ui.command({type: "open", path: "/tmp/opencode/not-an-ansi-file.ans", kind: "ansi"});
    assert.equal(result.ok, false); assert.equal(ui.session.snapshot().dirty, false);
    assert.deepEqual(Object.keys(require.cache).filter(file => /app\/document\/(doc\.js|palette\.js|input\/keyboard\.js|tools\/|ui\/ui\.js)/.test(file)), []);
    const container = document.getElementById("canvas_container");
    const {cellFromPointer} = require("../../app/big5/input");
    for (const factor of [0.5, 1, 1.5, 2]) {
        require("@electron/remote").getCurrentWebContents().zoomFactor = factor;
        const rect = container.getBoundingClientRect();
        const point = {clientX: rect.left + rect.width * 1.5 / 80, clientY: rect.top + rect.height * 0.5 / 23};
        assert.deepEqual(cellFromPointer(point, container, ui.session.snapshot().state), {x: 1, y: 0});
        container.dispatchEvent(new MouseEvent("mousedown", {button: 0, ...point, bubbles: true}));
        await ui.idle(); assert.equal(ui.session.snapshot().selection.x, 1);
        assert.equal(document.activeElement, document.getElementById("big5-text-input"), "Canvas click must return shortcuts from panel forms to owned artwork input");
    }
    ui.controls.actualSize();
    const fs = require("node:fs/promises"), path = require("node:path");
    const temp = await fs.mkdtemp("/tmp/opencode/moeb5-import-error-");
    try {
        const source = path.join(temp, "malformed.ans"); await fs.writeFile(source, Buffer.from([32, 32, 32, 0x7f]));
        const beforeError = ui.session.snapshot().state;
        const failure = await ui.command({type: "open", path: source, kind: "ansi"});
        assert.equal(failure.error.offset, 3);
        assert.match(document.getElementById("big5-error").textContent, /byte offset 3/);
        assert.deepEqual(ui.session.snapshot().state, beforeError);
    } finally { await fs.rm(temp, {recursive: true, force: true}); }
    return "PASS: real-page bootstrap isolation, disabled legacy routes, functional character bank, form shortcuts, undo and failed open";
}
module.exports = {run};
