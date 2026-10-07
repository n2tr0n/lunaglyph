const assert = require("node:assert/strict");
async function run({legacy, win}) {
    await legacy.webContents.executeJavaScript(`require('electron').ipcRenderer.sendSync('get_canvas_size', {id:${legacy.id}, columns:80, rows:25})`);
    const resize = legacy.getChildWindows()[0]; assert.ok(resize);
    await resize.webContents.executeJavaScript("document.getElementById('cancel').click()");
    await new Promise(resolve => setTimeout(resolve, 100));
    assert.equal(resize.isDestroyed(), true, "Registered resize modal must dismiss via its parent ID");
    await legacy.webContents.executeJavaScript(`require('electron').ipcRenderer.sendSync('fkey_prefs', {id:${legacy.id},num:-1,fkey_index:0,current:219,bitmask:require('../../app/document/doc').font.bitmask,font_height:16})`);
    const picker = legacy.getChildWindows()[0]; assert.ok(picker);
    await legacy.webContents.executeJavaScript("globalThis.__modalCode=null; require('electron').ipcRenderer.once('set_custom_block',(e,code)=>{globalThis.__modalCode=code}); true");
    await picker.webContents.executeJavaScript(`require('electron').ipcRenderer.send('set_fkey',{id:${legacy.id},num:-1,fkey_index:0,code:220})`);
    await new Promise(resolve => setTimeout(resolve, 100));
    assert.equal(await legacy.webContents.executeJavaScript("globalThis.__modalCode"), 220);
    const title = win.getTitle();
    await picker.webContents.executeJavaScript(`require('electron').ipcRenderer.send('set_file',{id:${win.id},file:'forged.ans'})`);
    await new Promise(resolve => setTimeout(resolve, 50)); assert.equal(win.getTitle(), title);
    await picker.webContents.executeJavaScript("document.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true}))");
    await new Promise(resolve => setTimeout(resolve, 100)); assert.equal(picker.isDestroyed(), true);
    return "PASS: registered legacy resize/fkey modals retain parent-channel permissions; foreign target rejected";
}
module.exports = {run};
