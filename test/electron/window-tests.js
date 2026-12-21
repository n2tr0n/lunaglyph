const assert = require("node:assert/strict");
const {ipcMain, dialog} = require("electron");
const path = require("node:path");
async function barrier(win, script) {
    const token = "big5-test-barrier-" + Math.random();
    const done = new Promise(resolve => ipcMain.once(token, resolve));
    await win.webContents.executeJavaScript(`${script}; require('electron').ipcRenderer.send(${JSON.stringify(token)})`);
    await done;
}
async function run({win, scratch}) {
    const foreign = await require("../../app/moebius").new_document_window();
    const originalOpen = dialog.showOpenDialogSync;
    let options;
    try {
        dialog.showOpenDialogSync = (parent, value) => { options = value; return undefined; };
        const menu = require("../../app/menu");
        for (const parent of [foreign, undefined, win]) {
            menu.emit("open", parent);
            assert.deepEqual(options.filters, [
                {name: "Big5 artwork", extensions: ["ans"]},
            ], "Every Open uses the same supported classifier formats");
            assert.deepEqual(options.properties, ["openFile", "multiSelections"]);
        }
    } finally { dialog.showOpenDialogSync = originalOpen; }
    const controller = `require(${JSON.stringify(path.resolve(__dirname, "../../app/big5/controller"))})`;
    await barrier(win, "void 0");
    const zoomBeforeReset = await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>{ui.controls.zoomIn();return require('@electron/remote').getCurrentWebContents().zoomFactor})`);
    assert.ok(zoomBeforeReset > 1, "Zoom In changes the owning document webContents zoom");
    await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.controls.actualSize())`);
    assert.equal(win.webContents.zoomFactor, 1, "Actual Size resets the owning document webContents zoomFactor exactly");
    const oldTitle = win.getTitle();
    await barrier(win, `require('electron').ipcRenderer.send('set_file', {id:${win.id}, file:'forbidden.ans'})`);
    assert.equal(win.getTitle(), oldTitle, "Legacy set_file must not clear Big5 dirty/title");
    await barrier(foreign, `require('electron').ipcRenderer.send('big5_session_status', {id:${win.id},path:null,sourcePath:null,dirty:true,saving:false,canUndo:false,canRedo:false,blocked:false,selectionMode:'unit',hasRectangle:false,previewValid:false,editMode:'overwrite'})`);
    assert.equal(win.getTitle(), oldTitle, "A foreign sender cannot update Big5 state");
    const file = path.join(scratch, "edited.ans");
    const redo = await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'redo'})).then(result=>({ok:result.ok, canvas:result.render?.canvases[0] instanceof HTMLCanvasElement}))`);
    assert.deepEqual(redo, {ok: true, canvas: true});
    await barrier(win, "void 0"); assert.match(win.getTitle(), /^\* /);
    await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'saveAs',destination:${JSON.stringify(file)}}))`);
    await barrier(win, "void 0"); assert.equal(win.getTitle(), "edited.ans — LunaGlyph");
    await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'open',path:'/tmp/opencode/no-such-file.ans',kind:'ansi'}))`);
    await barrier(win, "void 0"); assert.equal(win.getTitle(), "edited.ans — LunaGlyph");
    await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'colors',x:0,y:0,target:'whole',fg:1})).then(result=>result.ok)`);
    // Native accelerator must undo exactly one of two edits; a second renderer
    // route would undo the glyph placement too. Forms must retain native shortcuts.
    await win.webContents.executeJavaScript("document.getElementById('big5-text-input').focus({preventScroll:true})");
    await barrier(win, "void 0");
    win.webContents.sendInputEvent({type: "keyDown", keyCode: "Z", modifiers: ["control"]});
    win.webContents.sendInputEvent({type: "keyUp", keyCode: "Z", modifiers: ["control"]});
    await new Promise(resolve => setTimeout(resolve, 100));
    const snap = await win.webContents.executeJavaScript(`${controller}.ready.then(async ui=>{await ui.idle();return {dirty:ui.session.snapshot().dirty,bytes:ui.session.snapshot().state.cells[0].bytes}})`);
    assert.deepEqual(snap.bytes, [0xa2, 0x62]); assert.equal(snap.dirty, false);
    assert.equal(await win.webContents.executeJavaScript("document.activeElement.id"), "big5-text-input");
    const originalMessage = dialog.showMessageBox, originalSave = dialog.showSaveDialog;
    try {
        await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'colors',x:0,y:0,target:'whole',fg:2})).then(r=>r.ok)`);
        dialog.showMessageBox = async () => ({response: 1});
        win.close();
        await new Promise(resolve => setTimeout(resolve, 100));
        assert.equal(win.isDestroyed(), false, "Canceled close retains the actual window");
        const restored = await win.webContents.executeJavaScript(`${controller}.ready.then(async ui => {
            if (!ui.session.snapshot().dirty) return false;
            const result = await ui.command({type:'undo'});
            return result.ok && !ui.session.snapshot().dirty;
        })`);
        assert.equal(restored, true, "Canceled Close retains the edit; Undo restores the shared window's saved state");
        dialog.showMessageBox = async () => ({response: 0});
        dialog.showSaveDialog = async () => ({canceled: true});
        // Use a second window with the packaged ANSI resources to exercise
        // cancellation, write failure, and retry on the first Save from Close.
        const other = await require("../../app/moebius").new_document_window({backend: "big5", configPath: path.resolve("app/big5/data/private-slots-default-config.json")});
        await other.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'place',x:0,y:0,bytes:[65]})).then(r=>r.ok)`);
        other.close(); await new Promise(resolve => setTimeout(resolve, 100)); assert.equal(other.isDestroyed(), false);
        dialog.showSaveDialog = async () => ({canceled: false, filePath: path.join(scratch, "missing", "fail.ans")});
        other.close(); await new Promise(resolve => setTimeout(resolve, 100)); assert.equal(other.isDestroyed(), false);
        await require("./setup-tests").wait(other, `
            [...document.querySelectorAll('#big5-notification-list [data-severity="error"]')]
                .some(notice => /ENOENT/.test(notice.textContent))`);
        const destination = path.join(scratch, "closed.ans");
        dialog.showSaveDialog = async () => ({canceled: false, filePath: destination});
        const closed = new Promise(resolve => other.once("closed", resolve)); other.close(); await closed;
        const saved = await require("node:fs/promises").readFile(destination);
        assert.deepEqual(saved.subarray(0, 5), Buffer.from("\x1b[0mA"));
    } finally { dialog.showMessageBox = originalMessage; dialog.showSaveDialog = originalSave; }
    foreign.destroy();
    return "PASS: sole supported Open filters, foreign-sender validation, saved/dirty title, failed same-window open, native undo once";
}
module.exports = {run};
