const assert = require("node:assert/strict");
const UPNG = require("upng-js");

async function run(win, {idle, file}) {
    const wc = win.webContents;
    const controller = JSON.stringify(require.resolve("../../app/big5/controller"));
    const inEditor = source => wc.executeJavaScript(`require(${controller}).ready.then(async ui => { ${source} })`);
    const waitFor = async source => {
        for (let attempt = 0; attempt < 100; attempt++) {
            const result = await inEditor(source);
            if (result) return result;
            await new Promise(resolve => setTimeout(resolve, 20));
        }
        const dialog = await inEditor(`const modal = document.getElementById('big5-resize-dialog');
            return {active: document.activeElement.name || document.activeElement.id, error: modal?.querySelector('[role=alert]').textContent};`);
        assert.fail(`Editor did not reach: ${source}; ${JSON.stringify(dialog)}`);
    };
    const snapshot = () => inEditor("return ui.session.snapshot()");
    const dispatch = async command => {
        const result = await inEditor(`const {ok, error, bytes} = await ui.command(${JSON.stringify(command)});
            return {ok, error, bytes: bytes && Uint8Array.from(bytes)};`);
        assert.equal(result.ok, true, JSON.stringify(result.error));
        return result;
    };
    async function png() {
        const {bytes} = await dispatch({type: "exportPng"});
        const data = Uint8Array.from(bytes);
        const decoded = UPNG.decode(data.buffer);
        return {...decoded, pixels: Buffer.from(UPNG.toRGBA8(decoded)[0])};
    }
    const shown = "return !!document.getElementById('big5-resize-dialog')?.open";
    const closed = "return !document.getElementById('big5-resize-dialog')?.open";
    const key = (keyCode, modifiers = []) => {
        for (const type of ["keyDown", "keyUp"]) wc.sendInputEvent({type, keyCode, modifiers});
    };
    const open = async () => {
        key("C", [process.platform === "darwin" ? "meta" : "control", "alt"]);
        await waitFor(shown);
    };
    const fields = "const form = document.getElementById('big5-resize-dialog').querySelector('form');";
    const dimensions = () => inEditor(`${fields} return [form.elements.columns.value, form.elements.rows.value];`);
    const size = (columns, rows) => inEditor(`${fields}
        form.elements.columns.value = ${JSON.stringify(String(columns))};
        form.elements.rows.value = ${JSON.stringify(String(rows))};`);
    const submit = () => inEditor(`${fields} form.requestSubmit();`);
    win.focus();
    await inEditor("ui.focusArtwork()");
    await idle(win);
    const initial = await snapshot();
    await open();
    assert.deepEqual(await dimensions(), [String(initial.state.columns), String(initial.state.rows)]);
    await size(201, 1);
    await submit();
    assert.equal(await inEditor(shown), true);
    assert.ok(await inEditor("return document.querySelector('#big5-resize-dialog [role=alert]').textContent"));
    key("Escape");
    await waitFor(closed);
    assert.deepEqual(await snapshot(), initial);
    await open();
    await submit();
    await waitFor(closed);
    assert.deepEqual(await snapshot(), initial);
    await open();
    await inEditor(`${fields} form.querySelector('button[type=button]').focus();`);
    const enter = {key: "Enter", code: "Enter", windowsVirtualKeyCode: 13};
    wc.debugger.attach("1.3");
    try {
        await wc.debugger.sendCommand("Input.dispatchKeyEvent", {...enter, type: "keyDown", text: "\r"});
        await waitFor(closed);
        await wc.debugger.sendCommand("Input.dispatchKeyEvent", {...enter, type: "rawKeyDown", autoRepeat: true});
        await wc.debugger.sendCommand("Input.dispatchKeyEvent", {...enter, type: "keyUp"});
        await idle(win);
        assert.deepEqual((await snapshot()).cursor, initial.cursor, "Held Enter on Cancel must not move the artwork cursor");
    } finally { wc.debugger.detach(); }

    // The corpus oracle identifies this pair at row 2, columns 74–75.
    const {rows} = initial.state, x = 73, y = 1;
    assert.deepEqual(initial.state.cells[153].bytes, [162, 105]);
    await dispatch({type: "colors", x, y, target: "right", fg: 14, bg: 2});
    const before = await snapshot();
    assert.deepEqual(before.state.cells.slice(153, 155), [
        {owner: 153, bytes: [162, 105], fg: 7, bg: 7, blink: false},
        {owner: 153, bytes: null, fg: 14, bg: 2, blink: false}
    ]);
    const beforePng = await png();
    await open();
    await size(x + 1, rows);
    await inEditor(`${fields} form.elements.rows.focus();`);
    key("Enter");
    await waitFor(closed);
    await idle(win);
    const resized = await snapshot();
    assert.equal(resized.state.columns, x + 1);
    assert.equal(resized.state.rows, rows);
    assert.equal(resized.documentEpoch, initial.documentEpoch);
    assert.deepEqual(resized.state.source, initial.state.source);
    const edge = y * (x + 1) + x;
    assert.deepEqual(resized.state.cells[edge], {owner: edge, bytes: [32], fg: 7, bg: 0, blink: false});
    await dispatch({type: "undo"});
    assert.deepEqual((await snapshot()).state, before.state);
    await dispatch({type: "redo"});
    assert.deepEqual((await snapshot()).state, resized.state);
    const exported = await png();
    assert.deepEqual([exported.width, exported.height], [(x + 1) * 10, rows * 20]);
    for (let row = 0; row < exported.height; row++) {
        const beforeStart = row * beforePng.width * 4;
        const afterStart = row * exported.width * 4;
        assert.deepEqual(exported.pixels.subarray(afterStart, afterStart + 40 * x),
            beforePng.pixels.subarray(beforeStart, beforeStart + 40 * x), `retained pixels at scanline ${row}`);
    }
    const edgePixel = (y * 20 * exported.width + x * 10) * 4;
    assert.deepEqual([...exported.pixels.subarray(edgePixel, edgePixel + 4)], [0, 0, 0, 255]);
    await dispatch({type: "saveAs", destination: file});
    await open(); // The caller closes the document while the modal is open.
    return resized.state;
}

module.exports = {run};
