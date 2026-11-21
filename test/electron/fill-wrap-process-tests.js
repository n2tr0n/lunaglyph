const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const {app} = require('electron');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
app.setPath('userData', fs.mkdtempSync('/tmp/opencode/fill-wrap-user-'));
const watchdog = setTimeout(() => { console.error('Fill wrap timeout; STOP and diagnose'); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const win = await require('../../app/moebius').new_document_window({backend: 'big5', configPath: path.resolve('app/big5/data/default-config.json')});
    const controller = `require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready`;
    const js = source => win.webContents.executeJavaScript(source);
    const frame = () => js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))');
    await js(`${controller}.then(ui=>ui.idle())`);
    await js(`require(${JSON.stringify(path.resolve('test/electron/tool-controls.js'))}).selectTool('fill')`);
    await js(`${controller}.then(ui=>ui.idle())`);
    const before = await js(`${controller}.then(ui=>ui.session.snapshot())`);
    // Catches a wrapped toolbar whose actual height never reaches viewport sizing,
    // leaving lower artwork behind the fixed status strip at supported window/zoom.
    for (const dark of [false, true]) {
        await js(`document.body.classList.toggle('dark',${dark});true`);
        for (const [width, zoom, wrapped] of [[1548, 1, false], [800, 1.5, true], [1548, 1, false]]) {
            win.webContents.setZoomFactor(zoom); win.setContentSize(width, 900); await frame();
            const layout = await js(`(()=>{
                const rect=id=>document.getElementById(id).getBoundingClientRect().toJSON();
                const fields=[...document.querySelectorAll('#big5-fill-hover > label')].map(label=>({rect:label.getBoundingClientRect().toJSON(),parts:[...label.children].map(n=>n.getBoundingClientRect().toJSON())}));
                const panel=document.getElementById('big5-panel');
                return {toolbar:rect('toolbar'),viewport:rect('viewport'),status:rect('statusbar'),fields,
                    overflow:panel.scrollWidth>panel.clientWidth,declared:parseFloat(getComputedStyle(document.body).getPropertyValue('--toolbar-height'))};
            })()`);
            const message = JSON.stringify({dark,width,zoom,layout});
            if (wrapped) {
                assert.ok(layout.toolbar.height > 58, 'genuinely wrapped toolbar grows: '+message);
                assert.ok(new Set(layout.fields.map(f=>Math.round(f.rect.top))).size > 1, 'fields occupy multiple rows: '+message);
            } else assert.equal(layout.toolbar.height, 58, 'wide toolbar uses the shared compact height: '+message);
            assert.equal(layout.overflow, false, message);
            assert.ok(Math.abs(layout.declared-layout.toolbar.height)<=1, 'viewport height input follows actual toolbar: '+message);
            assert.ok(Math.abs(layout.viewport.top-layout.toolbar.bottom)<=1, 'artwork starts directly below toolbar: '+message);
            assert.ok(Math.abs(layout.viewport.bottom-layout.status.top)<=1, 'viewport ends above fixed status without clipping or gap: '+message);
            for (const {rect,parts} of layout.fields) {
                assert.ok(rect.left>=layout.toolbar.left-.1&&rect.right<=layout.toolbar.right+.1&&rect.top>=layout.toolbar.top-.1&&rect.bottom<=layout.toolbar.bottom+.1, 'whole field remains in toolbar: '+message);
                for (const part of parts) assert.ok(part.left>=rect.left-.1&&part.right<=rect.right+.1&&part.top>=rect.top-.1&&part.bottom<=rect.bottom+.1, 'caption/value/preview remain together: '+message);
            }
            console.log(`PASS: Fill ${dark?'dark':'light'} width ${width} zoom ${zoom}: toolbar ${layout.toolbar.width}x${layout.toolbar.height}; viewport/status geometry and whole fields`);
        }
    }
    assert.deepEqual(await js(`${controller}.then(ui=>ui.session.snapshot())`), before, 'layout and theme changes leave entire session unchanged');
    win.destroy(); clearTimeout(watchdog); app.quit();
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
