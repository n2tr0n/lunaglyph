const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const {app, dialog} = require('electron');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
app.setPath('userData', fs.mkdtempSync('/tmp/opencode/eyedropper-startup-'));
const watchdog = setTimeout(() => { console.error('Eyedropper startup timeout; STOP and diagnose'); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const configPath = path.resolve(process.env.MOEB5_LOCAL_CONFIG);
    const win = await require('../../app/moebius').new_document_window({backend: 'big5', configPath: path.join(app.getPath('userData'), 'missing-config.json')});
    const original = dialog.showOpenDialog;
    let chosen = 0;
    dialog.showOpenDialog = async (owner, options) => {
        assert.equal(owner, win);
        assert.equal(options.title, 'Choose Big5 local configuration');
        chosen++;
        return {canceled: false, filePaths: [configPath]};
    };
    try {
        // Catches stale setup-chooser admission: neither trusted artwork input
        // nor focus changes may be required to enable the freshly mounted tools.
        const result = await win.webContents.executeJavaScript(`(async()=>{
            const assert=require('node:assert/strict'), $=id=>document.getElementById(id);
            const choose=$('big5-setup-choose');
            assert.ok(choose&&!choose.disabled&&!$('big5-setup').hidden,'invalid initial configuration offers recovery');
            assert.ok($('big5-setup-error').textContent,'initial resource load really failed');
            const events=[],observe=e=>events.push(e.type);
            for(const name of ['focusin','focusout','pointerdown','mousedown'])document.addEventListener(name,observe);
            choose.click();
            const ui=await require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready;
            for(const name of ['focusin','focusout','pointerdown','mousedown'])document.removeEventListener(name,observe);
            assert.deepEqual(events,[],'no focus or artwork event repaired startup admission');
            const tools=[...$('big5-toolbox').querySelectorAll('button')];
            assert.ok(tools.length>0&&tools.every(button=>!button.disabled),'toolbox is immediately enabled after native configuration chooser activation');
            assert.equal($('big5-setup').hidden,true);
            assert.equal($('big5-setup-choose').disabled,false,'setup attempt has left its finally block');
             $('big5-tool-eyedropper').click();
             await ui.idle();
             assert.equal($('big5-panel').dataset.activeTool,'eyedropper','newly activated toolbox admits Eyedropper');
             const fillCursor=getComputedStyle($('viewport')).cursor;
             assert.match(fillCursor,/crosshair\\.png.*1dppx.*crosshair_2x\\.png.*2dppx\\) 15 15, crosshair/,'Fill viewport plus uses both resolutions and its 15,15 hotspot');
             assert.equal(getComputedStyle($('canvas_container')).cursor,fillCursor,'Eyedropper reuses the actual Fill/viewport plus cursor');
            return {profileHash:ui.session.snapshot().state.profileHash};
        })()`);
        assert.equal(chosen, 1, 'production setup used the native chooser exactly once');
        assert.equal(result.profileHash, JSON.parse(fs.readFileSync(configPath)).profileHash);
        console.log('PASS: invalid initial config → native chooser activation enables toolbox before any focus/artwork event → Eyedropper cursor');
    } finally { dialog.showOpenDialog = original; win.destroy(); clearTimeout(watchdog); app.quit(); }
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
