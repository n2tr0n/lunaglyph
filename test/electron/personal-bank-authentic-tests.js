const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const {environment} = require('./personal-bank-workflow');
const context = s => ({state: s.state, cursor: s.cursor, selection: s.selection, rectangle: s.rectangle});
async function exercise({rawPath, file, id, expected, calibration = false}) {
    const {ui, $, click, change, idle, ok, manage, assign, choose, event} = await environment();
    await ok({type: 'open', kind: expected ? 'project' : 'ansi', path: expected ? file : rawPath}); await idle();
    const base = ui.session.snapshot().state;
    if (expected) { assert.deepEqual(base, expected); assert.equal(ui.session.snapshot().canUndo, false); }
    const bytes = [162, 98], key = 'a262';
    const customOption = [...document.querySelectorAll('[data-bank-group] option')].find(n => n.textContent === id && n.value.startsWith("personal:bank:"));
    let bankId = customOption?.value.slice("personal:bank:".length);
    if (!bankId) {
        const untouched = context(ui.session.snapshot());
        await manage(); $('[data-personal-name]').value = id; click('[data-personal-create]'); await idle();
        bankId = [...document.querySelectorAll('[data-personal-select-bank]')].find(n => n.textContent === id).dataset.personalSelectBank;
        click(`[data-personal-select-bank="${bankId}"]`); await assign(0, key); await assign(2, '41'); click('[data-personal-close]');
        assert.deepEqual(context(ui.session.snapshot()), untouched);
    }
    await require('./chooser-controls').chooseCollection(`personal:bank:${bankId}`); await idle();
    const index = base.cells.findIndex((cell, i) => cell.bytes?.length === 2 && i % base.columns < base.columns - 4);
    assert.ok(index >= 0); const x = index % base.columns, y = Math.floor(index / base.columns);
    const fg = expected ? 9 : 6, bg = expected ? 4 : 3;
    await ok({type: 'moveCursor', action: {type: 'point', x, y}}); await ok({type: 'setTypingColors', fg, bg});
    const before = context(ui.session.snapshot());
    $('#big5-text-input').focus();
    await require('electron').ipcRenderer.invoke('personal_bank_input', {type: 'keyDown', keyCode: 'F1'});
    await require('electron').ipcRenderer.invoke('personal_bank_input', {type: 'keyUp', keyCode: 'F1'}); await idle();
    const typed = structuredClone(base); typed.cells[index] = {blink: false, owner: index, bytes, fg, bg}; typed.cells[index + 1] = {blink: false, owner: index, bytes: null, fg, bg};
    // Test-only sensitivity calibration changes the independent expected bytes, never product behaviour or originals.
    if (calibration) typed.cells[index].bytes = [164, 64];
    assert.deepEqual(ui.session.snapshot().state, typed, 'Authentic personal F1 exact encoded unit and both Typing attributes');
    const afterType = context(ui.session.snapshot()); await ok({type: 'undo'}); assert.deepEqual(context(ui.session.snapshot()), before); await ok({type: 'redo'}); assert.deepEqual(context(ui.session.snapshot()), afterType);
    click('[data-bank-slot="0"] [data-slot-label]'); await choose(key); await require("./tool-controls").selectTool("stamp"); await require('./draw-controls').changeDrawingControl('big5-drawing-split', true);
    for (const [suffix, value] of [['left-fg', 12], ['left-bg', 1], ['right-fg', 3], ['right-bg', 6]]) await require('./draw-controls').changeDrawingControl('big5-drawing-' + suffix, value);
    await idle();
    const space = typed.cells.findIndex((cell, i) => i % typed.columns < typed.columns - 2 && cell.bytes?.[0] === 32 && cell.bytes.length === 1 && typed.cells[i + 1].bytes?.length === 1 && typed.cells[i + 1].bytes[0] === 32);
    assert.ok(space >= 0); const sx = space % typed.columns, sy = Math.floor(space / typed.columns), stampBefore = context(ui.session.snapshot());
    await event('mouseDown', sx, sy); await event('mouseUp', sx, sy);
    const stamped = structuredClone(typed); stamped.cells[space] = {blink: false, owner: space, bytes, fg: 12, bg: 1}; stamped.cells[space + 1] = {blink: false, owner: space, bytes: null, fg: 3, bg: 6};
    assert.deepEqual(ui.session.snapshot().state, stamped, 'Authentic personal brush Split Stamp independent full-state oracle');
    const stampAfter = context(ui.session.snapshot()); await ok({type: 'undo'}); assert.deepEqual(context(ui.session.snapshot()), stampBefore); await ok({type: 'redo'}); assert.deepEqual(context(ui.session.snapshot()), stampAfter);
    await require("./tool-controls").selectTool("freehand"); await idle();
    // Overwrite the same two-cell unit deliberately; the half colours change as one history group.
    await require('./draw-controls').changeDrawingControl('big5-drawing-right-bg', 2); await idle(); const freeBefore = context(ui.session.snapshot());
    await event('mouseDown', sx, sy); await event('mouseUp', sx, sy);
    const drawn = structuredClone(stamped); drawn.cells[space + 1].bg = 2;
    assert.deepEqual(ui.session.snapshot().state, drawn, 'Authentic personal Split Freehand exact half attributes');
    const freeAfter = context(ui.session.snapshot()); await ok({type: 'undo'}); assert.deepEqual(context(ui.session.snapshot()), freeBefore); await ok({type: 'redo'}); assert.deepEqual(context(ui.session.snapshot()), freeAfter);
    await ok({type: 'saveAs', destination: file});
    const bytes = fs.readFileSync(file);
    const project = JSON.parse(bytes);
    assert.equal(project.format, 'moeB5ius-experiment');
    assert.equal(project.version, 2);
    assert.deepEqual(require("../../app/big5/project").decodeProject(bytes).state, drawn);
    assert.equal(JSON.stringify(project).includes('personal_character_banks'), false);
    const png = await ok({type: 'exportPng'}), UPNG = require('upng-js');
    const image = UPNG.decode(Uint8Array.from(png.bytes).buffer), pixels = [...document.querySelectorAll('#ice_color_container canvas')].flatMap(c => [...c.getContext('2d').getImageData(0, 0, c.width, c.height).data]);
    assert.equal(image.width, drawn.columns * 10); assert.equal(image.height, drawn.rows * 20); assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])], pixels);
    await require("./tool-controls").selectTool("select"); await ok({type: 'selectRectangle', anchor: {x: 0, y: 0}, focus: {x: 3, y: 1}}); assert.equal($('#big5-selection').hidden, false);
    await manage(); click('[data-personal-choose]');
    assert.deepEqual((await ok({type: 'exportPng'})).bytes, png.bytes, 'PNG excludes visible selection, manager and nested chooser');
    click('[data-chooser-cancel]'); click('[data-personal-close]');
    console.log(`PASS: personal authentic ${id} ${expected ? 'continued' : 'initial'} exact F1/Typing/Split Draw clicks/full-context Undo+Redo/.mb5/clean PNG`);
    return drawn;
}
async function reopen({file, expected}) {
    const {ui, ok, idle} = await environment(); await ok({type: 'open', kind: 'project', path: file}); await idle();
    assert.deepEqual(ui.session.snapshot().state, expected); assert.equal(ui.session.snapshot().canUndo, false); assert.equal(ui.session.snapshot().dirty, false);
    return true;
}
async function run({create, close, keeper, controller, userData}) {
    const manifest = JSON.parse(fs.readFileSync('.local-corpus/intake-manifest.json'));
    const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    const modulePath = path.resolve(__filename);
    for (const id of ['B5-0021', 'B5-0012']) {
        const record = manifest.files.find(r => r.sample_id === id); assert.ok(record, `Mandatory authentic fixture ${id}`);
        const rawPath = path.resolve('.local-corpus/intake', record.relative_path), file = path.join(userData, `${id}.mb5`);
        assert.equal(hash(rawPath), record.sha256_before);
        const first = await create(); first.focus();
        const initial = await first.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).exercise(${JSON.stringify({rawPath, file, id, calibration: process.argv.includes('--calibrate-output')})})`); await close(first);
        const second = await create(); second.focus();
        const continued = await second.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).exercise(${JSON.stringify({file, id, expected: initial})})`); await close(second);
        const last = await create(); await last.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).reopen(${JSON.stringify({file, expected: continued})})`); await close(last);
        assert.equal(hash(rawPath), record.sha256_before); console.log(`PASS: personal ${id} two genuine save/Close/reopen cycles; original SHA256 ${record.sha256_before}`);
    }
}
module.exports = {run, exercise, reopen};
