const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {app, BrowserWindow} = require("electron");
const JSON5 = require("json5");

async function run({stage, configPath}) {
    app.setAppPath(path.resolve(__dirname, "../.."));
    const index = name => process.argv.indexOf(name);
    const userData = index("--user-data") >= 0 ? process.argv[index("--user-data") + 1] : fs.mkdtempSync("/tmp/opencode/bank-production-");
    const phase = index("--phase") >= 0 ? process.argv[index("--phase") + 1] : "write";
    app.setPath("userData", userData);
    const preferencesFile = path.join(userData, "preferences.json");
    if (!fs.existsSync(preferencesFile)) fs.writeFileSync(preferencesFile, JSON.stringify({bank_test_sentinel: {unchanged: 17}, big5_default_config_path: "/sentinel/config"}), {flag: "wx"});
    const watchdog = setTimeout(() => { console.error("Production bank timeout; STOP, no retry"); app.exit(1); }, 120000);
    try {
        await app.whenReady();
        const main = require("../../app/moebius");
        const controller = `require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready`;
        const win = await main.new_document_window({backend: "big5", configPath: path.resolve(configPath)});
        const js = source => win.webContents.executeJavaScript(source);
        const idle = () => js(`${controller}.then(ui=>ui.idle())`);
        await idle(); win.focus();
        const profileHash = await js(`${controller}.then(ui=>ui.session.activeResources().profile.fingerprint)`);
        if (stage === "authentic") {
            const results = await require("./character-bank-authentic-tests").run({main, keeper: win, configPath: path.resolve(configPath), scratch: userData});
            console.log(results);
        } else {
            const select = (group, page) => js(`(async()=>{const ui=await ${controller};const root=document.getElementById('big5-bank-host');const group=root.querySelector('[data-bank-group]');group.value=${JSON.stringify(group)};group.dispatchEvent(new Event('change',{bubbles:true}));const page=root.querySelector('[data-bank-page-input]');page.value=${JSON.stringify(String(page))};page.dispatchEvent(new Event('change',{bubbles:true}));await ui.idle();return true})()`);
            if (phase === "write") {
                await select("ascii", 3); await select("all", 1600);
                const other = await main.new_document_window({backend: "big5", configPath: path.resolve(configPath)});
                await other.webContents.executeJavaScript(`${controller}.then(ui=>ui.idle())`);
                assert.equal(await other.webContents.executeJavaScript("document.querySelector('[data-bank-group]').value"), "all");
                assert.equal(await other.webContents.executeJavaScript("document.querySelector('[data-bank-page-input]').value"), "1600");
                const asyncFs = require("node:fs/promises"), originalWrite = asyncFs.writeFile;
                let releaseWrite, enteredWrite;
                const writeGate = new Promise(resolve => { releaseWrite = resolve; });
                const writeReached = new Promise(resolve => { enteredWrite = resolve; });
                let gated = false;
                asyncFs.writeFile = async (file, ...args) => {
                    if (!gated && String(file).startsWith(preferencesFile + ".") && String(file).endsWith(".tmp")) { gated = true; enteredWrite(); await writeGate; }
                    return originalWrite(file, ...args);
                };
                try {
                    await other.webContents.executeJavaScript("(()=>{const page=document.querySelector('[data-bank-page-input]');for(const value of ['2','1599']){page.value=value;page.dispatchEvent(new Event('change',{bubbles:true}));}return true})()");
                    await writeReached;
                    const closed = new Promise(resolve => other.once("closed", resolve));
                    const closingState = other.webContents.executeJavaScript(`${controller}.then(ui=>new Promise(resolve=>{const check=()=>ui.session.snapshot().closed?resolve(true):setTimeout(check,0);check()}))`).catch(() => false);
                    other.close();
                    await Promise.race([closed, closingState]);
                    releaseWrite(); await closed;
                    const saved = JSON5.parse(fs.readFileSync(preferencesFile, "utf8"));
                    assert.equal(saved.big5_character_banks.profiles[profileHash].pages.all, 1598, "Successful close must drain both rapid navigation writes, without pre-close ui.idle()");
                } finally { releaseWrite(); asyncFs.writeFile = originalWrite; }
                console.log("PASS: character-bank immediate Close drains gated rapid navigation");
                console.log("PASS: character-bank persistence second-window reconstruction");
                // Production input with exact selected aliases, not Unicode conversion.
                await select("all", 1);
                await js(`${controller}.then(async ui=>{
                    const assert=require('node:assert/strict');
                    await ui.command({type:'setEditMode',mode:'insert'});
                    await ui.command({type:'setTypingColors',fg:12,bg:3});
                    const before=ui.session.snapshot();
                    const glyph=document.querySelector('[data-glyph][data-key="21"]');
                    glyph.click(); await ui.idle();
                    assert.ok(document.querySelector('[data-glyph][data-key="21"]').classList.contains('chosen'));
                    assert.deepEqual(ui.session.snapshot().state.cells[0],{owner:0,bytes:[33],fg:12,bg:3});
                    assert.equal(ui.session.snapshot().cursor.x,1);
                    assert.equal(ui.session.snapshot().editMode,'insert');
                    assert.equal(document.activeElement.id,'big5-text-input');
                    const after=ui.session.snapshot();
                    await ui.command({type:'undo'}); assert.deepEqual(ui.session.snapshot().state,before.state);
                    assert.deepEqual(ui.session.snapshot().cursor,before.cursor);
                    await ui.command({type:'redo'}); assert.deepEqual(ui.session.snapshot().state,after.state);
                    await ui.command({type:'undo'});
                    await ui.command({type:'setEditMode',mode:'overwrite'});
                    return true;
                })`);
                await select("blocks", 1);
                await js(`${controller}.then(async ui=>{
                    const assert=require('node:assert/strict');
                    const before=ui.session.snapshot();
                    document.querySelector('[data-bank-slot="0"] [data-glyph]').click(); await ui.idle();
                    assert.deepEqual(ui.session.snapshot().state.cells.slice(0,2).map(c=>[c.bytes,c.fg,c.bg]),[[[162,98],12,3],[null,12,3]]);
                    assert.equal(ui.session.snapshot().cursor.x,2);
                    await ui.command({type:'undo'}); assert.deepEqual(ui.session.snapshot().state,before.state);
                    assert.deepEqual(ui.session.snapshot().cursor,before.cursor);
                    return true;
                })`);
                const stampPoint = await js(`${controller}.then(async ui=>{
                    const tool=document.getElementById('big5-tool-mode');tool.value='stamp';tool.dispatchEvent(new Event('change',{bubbles:true}));await ui.idle();
                    const r=document.getElementById('canvas_container').getBoundingClientRect(),s=ui.session.snapshot().state;
                    return {x:Math.round(r.left+10.5*r.width/s.columns),y:Math.round(r.top+.5*r.height/s.rows)};
                })`);
                for (const type of ["mouseDown", "mouseUp"]) {
                    win.webContents.sendInputEvent({type, ...stampPoint, button: "left", clickCount: 1});
                    await js("void 0"); await idle();
                }
                await js(`${controller}.then(async ui=>{
                    const assert=require('node:assert/strict');
                    assert.deepEqual(ui.session.snapshot().state.cells.slice(10,12).map(c=>[c.bytes,c.fg,c.bg]),[[[162,98],12,3],[null,12,3]],'Bank click also updates the retained drawing brush');
                    await ui.command({type:'undo'});
                    const tool=document.getElementById('big5-tool-mode');tool.value='select';tool.dispatchEvent(new Event('change',{bubbles:true}));await ui.idle();
                    return true;
                })`);
                await select("all", 1);
                console.log("PASS: character-bank production ASCII/Big5 clicks select/highlight, type colours, advance by width, restore focus and Undo/Redo");
                await js(`${controller}.then(ui=>{document.getElementById('big5-text-input').focus()})`);
                for (let i = 1; i <= 12; i++) {
                    win.webContents.sendInputEvent({type: "keyDown", keyCode: `F${i}`});
                    win.webContents.sendInputEvent({type: "keyUp", keyCode: `F${i}`});
                    await js("void 0"); await idle();
                }
                assert.deepEqual(await js(`${controller}.then(ui=>ui.session.snapshot().state.cells.slice(0,12).map(c=>c.bytes))`), Array.from({length: 12}, (_, i) => [32 + i]));
                assert.equal(await js(`${controller}.then(ui=>ui.session.snapshot().cursor.x)`), 12);
                console.log("PASS: character-bank production trusted F1–F12 exactly-once");
                await select("all", 1600);
                await js(`${controller}.then(async ui=>{const state=ui.session.snapshot().state;const renderer=ui.session.activeResources().renderer;const bytes=await renderer.exportPng(state);await Promise.all([renderer.exportPng(state),...Array.from({length:12},()=>renderer.renderGlyph({bytes:[65],rendering:state.rendering,attrs:[{fg:7,bg:0}]}))]);const after=await renderer.exportPng(state);require('node:assert/strict').deepEqual(after,bytes);return true})`);
                console.log("PASS: character-bank production preview/export race");
            } else {
                assert.equal(await js("document.querySelector('[data-bank-group]').value"), "all");
                assert.equal(await js("document.querySelector('[data-bank-page-input]').value"), "1600");
                await js("(()=>{const group=document.querySelector('[data-bank-group]');group.value='ascii';group.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
                assert.equal(await js("document.querySelector('[data-bank-page-input]').value"), "3");
                await idle();
                console.log("PASS: character-bank actual process restart navigation");
            }
            const disk = JSON5.parse(fs.readFileSync(preferencesFile, "utf8"));
            assert.deepEqual(disk.bank_test_sentinel, {unchanged: 17}); assert.equal(disk.big5_default_config_path, "/sentinel/config");
            assert.equal(disk.big5_character_banks.profiles[profileHash].pages.all, 1599);
            console.log(`PASS: character-bank persistence ${phase} sentinel/config/category pages`);
        }
        clearTimeout(watchdog);
        for (const owned of BrowserWindow.getAllWindows()) owned.destroy();
        app.quit();
    } catch (error) { console.error(error); clearTimeout(watchdog); app.exit(1); }
}
module.exports = {run};
