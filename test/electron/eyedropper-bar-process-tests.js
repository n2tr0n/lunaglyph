const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const {app} = require('electron');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
app.setPath('userData', fs.mkdtempSync('/tmp/opencode/eyedropper-bar-'));
const watchdog = setTimeout(() => { console.error('Eyedropper bar timeout; STOP and diagnose'); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const win = await require('../../app/moebius').new_document_window({backend: 'big5', configPath: path.resolve('app/big5/data/default-config.json')});
    win.focus();
    const js = async source => {
        // Preserve renderer exception details instead of Electron's generic
        // "Script failed to execute" rejection; this does not change the app.
        new (require('node:vm').Script)(source);
        return win.webContents.executeJavaScript(source);
    };
    const controller = `require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready`;
    const frame = () => js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
    await js(`${controller}.then(ui=>ui.idle())`);
    const setTool = async tool => { await js(`require(${JSON.stringify(path.resolve('test/electron/tool-controls.js'))}).selectTool(${JSON.stringify(tool)})`); await js(`${controller}.then(ui=>ui.idle())`); await frame(); };
    const readout = () => js(`(()=>{
        const root=document.getElementById('big5-panel'), bar=document.getElementById('big5-eyedropper-readout');
        if(!bar || bar.hidden || getComputedStyle(bar).display==='none' || !bar.getClientRects().length) return null;
        const fields=[...bar.children].map(group=>{
            const marker=getComputedStyle(group,'::after'), rect=group.getBoundingClientRect().toJSON();
            const left=rect.left+rect.width/2-parseFloat(marker.width)/2;
            const top=rect.bottom-parseFloat(marker.bottom)-parseFloat(marker.height);
            return {text:group.innerText,title:group.title,aria:group.getAttribute('aria-label'),rect,
                marker:{content:marker.content,color:marker.backgroundColor,width:marker.width,height:marker.height,
                    rect:{left,right:left+parseFloat(marker.width),top,bottom:top+parseFloat(marker.height)}},
                wellChildCount:group.lastElementChild.children.length,
                parts:[...group.children].map(n=>({text:n.textContent,rect:n.getBoundingClientRect().toJSON(),font:getComputedStyle(n).fontFamily,size:getComputedStyle(n).fontSize,color:getComputedStyle(n).color,background:getComputedStyle(n).backgroundColor,border:getComputedStyle(n).borderColor}))};
        });
        const controls=[...document.querySelectorAll('#big5-panel button,#big5-panel select,#big5-panel input')].filter(n=>n.getClientRects().length && getComputedStyle(n).display!=='none');
        const bank=document.getElementById('big5-bank-host');
        return {rootTool:root.dataset.activeTool,bar:bar.getBoundingClientRect().toJSON(),fields,toolbar:document.getElementById('toolbar').getBoundingClientRect().toJSON(),viewport:document.getElementById('viewport').getBoundingClientRect().toJSON(),status:document.getElementById('statusbar').getBoundingClientRect().toJSON(),declared:parseFloat(getComputedStyle(document.body).getPropertyValue('--toolbar-height')),bank:getComputedStyle(bank).display,bankRowVisible:!!bank.querySelector('.big5-bank-strip')?.getClientRects().length,colors:getComputedStyle(document.getElementById('big5-colors')).display,fill:getComputedStyle(document.getElementById('big5-fill-hover')).display,toolbox:controls.length};
    })()`);
    try {
        await setTool('eyedropper');
        const before = await js(`${controller}.then(ui=>ui.session.snapshot())`);
        const verify = async (dark, width, zoom, wrapped) => {
            await js(`document.body.classList.toggle('dark',${dark})`);
            win.webContents.setZoomFactor(zoom); win.setContentSize(width, 900); await frame();
            const details = await readout();
            const message = JSON.stringify({dark,width,zoom,details});
            assert.ok(details, 'Eyedropper presents its three unavailable readouts: '+message);
            assert.equal(details.rootTool, 'eyedropper', message);
            assert.equal(details.fields.length, 3, 'only Code, Foreground and Background groups are shown: '+message);
            assert.deepEqual(details.fields.map(f=>f.text.replace(/\s+/g,' ').trim().replace(/: /g,': ')), ['Code: —','Foreground: —','Background: —'], 'readout values remain honestly unavailable: '+message);
            assert.equal(details.bank, 'none', 'character-bank row is hidden without removing its host: '+message);
            assert.equal(details.bankRowVisible,false,'the direct bank row itself does not leak into the toolbar: '+message);
            assert.equal(details.colors, 'none', 'legacy colour controls do not leak into the Eyedropper bar: '+message);
            assert.equal(details.toolbox, 0, 'no unrelated panel controls leak into the toolbar: '+message);
            for (const field of details.fields) {
                assert.ok(/pending|not yet|unavailable/i.test(`${field.title} ${field.aria}`), 'read-only field explains pending integration: '+message);
                assert.ok(field.rect.width>0 && field.parts.every(p=>p.font.includes('MoeB5ius Bank Numerals') && p.size==='12px'), 'captions and values use 12px Roboto theme typography: '+message);
                assert.equal(field.parts[0].color,field.parts[1].color,'caption and value use matching theme ink: '+message);
                assert.equal(field.marker.content,'""','readout has a decorative marker: '+message);
                assert.equal(field.marker.color,dark?'rgb(221, 183, 92)':'rgb(169, 121, 18)','each group has the actual theme marker: '+message);
                assert.deepEqual([field.marker.width,field.marker.height],['8px','2px'],'each group marker is a short 8×2 underline: '+message);
                assert.ok(field.marker.rect.left>=field.rect.left-.1&&field.marker.rect.right<=field.rect.right+.1&&field.marker.rect.top>=field.rect.top-.1&&field.marker.rect.bottom<=field.rect.bottom+.1,'underline remains vertically contained within its field: '+message);
                assert.ok(field.rect.left>=details.bar.left-.1 && field.rect.right<=details.bar.right+.1, 'whole field stays in toolbar: '+message);
                const well=field.parts.at(-1).rect;
                assert.equal(Math.round(well.width),22,'preview/color well is 22px wide: '+message);
                assert.equal(Math.round(well.height),22,'preview/color well is 22px high: '+message);
            }
            assert.ok(/encoded bytes.*hexadecimal.*no prefix/i.test(details.fields[0].title),'Code tooltip explains encoded-byte hexadecimal with no prefix and pending wiring: '+message);
            for (const [i,gap] of [[0,48],[1,24]]) if (Math.round(details.fields[i].rect.top)===Math.round(details.fields[i+1].rect.top))
                assert.ok(Math.abs(details.fields[i+1].rect.left-details.fields[i].rect.right-gap)<.2,'same-row readout groups use the approved 48px/24px spacing: '+message);
            for (const field of details.fields) assert.ok(Math.abs(field.parts[1].rect.left-field.parts[0].rect.right-6)<.2 && Math.abs(field.parts[2].rect.left-field.parts[1].rect.right-6)<.2 && field.parts.every(p=>p.rect.left>=field.rect.left-.1&&p.rect.right<=field.rect.right+.1&&p.rect.top>=field.rect.top-.1&&p.rect.bottom<=field.rect.bottom+.1),'each group keeps 6px internal gaps and contains its children: '+message);
            if (wrapped) assert.ok(details.toolbar.height>58 && new Set(details.fields.map(f=>Math.round(f.rect.top))).size>1, 'wrapped Eyedropper fields expand the toolbar over multiple rows: '+message);
            else assert.equal(details.toolbar.height,58,'wide Eyedropper toolbar matches the other compact toolbars: '+message);
            assert.equal(await js(`document.getElementById('big5-panel').scrollWidth>document.getElementById('big5-panel').clientWidth`), false, 'bar does not horizontally overflow: '+message);
            assert.ok(Math.abs(details.declared-details.toolbar.height)<=1 && Math.abs(details.viewport.top-details.toolbar.bottom)<=1 && Math.abs(details.viewport.bottom-details.status.top)<=1, 'toolbar sizing keeps artwork between toolbar and statusbar: '+message);
            console.log(`PASS: Eyedropper ${dark?'dark':'light'} width ${width} zoom ${zoom}; fields and toolbar geometry`);
        };
        await verify(false,1548,1,false);
        await verify(false,800,1.5,true);
        await verify(true,1548,1,false);
        // Trusted native pointer movement must not make the presentation claim to sample.
        const rect=await js(`document.getElementById('canvas_container').getBoundingClientRect().toJSON()`);
        for (const [x,y] of [[rect.x+30,rect.y+30],[rect.x+120,rect.y+80]]) {
            win.webContents.sendInputEvent({type:'mouseMove',x:Math.round(x),y:Math.round(y)});
            await frame();
        }
        const afterHover=await readout();
        assert.deepEqual(afterHover.fields.map(f=>f.text.replace(/\s+/g,' ').trim()),['Code: —','Foreground: —','Background: —'],'hover does not populate any unavailable readout');
        assert.equal(afterHover.fields[0].parts.at(-1).background,'rgb(0, 0, 0)','glyph well remains an empty preview surface');
        assert.ok(afterHover.fields.slice(1).every(f=>f.parts.at(-1).background==='rgba(0, 0, 0, 0)'),'hover does not paint either colour well');
        assert.ok(afterHover.fields.every(f=>f.wellChildCount===0),'hover does not insert a glyph preview or other sample content');
        assert.deepEqual(await js(`${controller}.then(ui=>ui.session.snapshot())`),before,'hovering leaves the complete editable session snapshot unchanged');
        for (const tool of ['fill','freehand','select','eyedropper']) {
            await setTool(tool);
            if (tool==='eyedropper') assert.ok(await readout(),'Eyedropper readout returns after tool switches');
            else assert.equal(await readout(),null,'Eyedropper-only presentation is hidden from '+tool);
        }
        await win.webContents.setZoomFactor(1);
        win.setContentSize(1548,900);
        const paritySnapshot=await js(`${controller}.then(ui=>ui.session.snapshot())`);
        const layouts=[];
        for (const [tool,barSelector] of [['fill','#big5-fill-hover'],['eyedropper','#big5-eyedropper-readout'],['line-character','#big5-panel'],['rectangle-character','#big5-panel']]) {
            await setTool(tool);
            layouts.push(await js(`(()=>{const toolbar=document.getElementById('toolbar').getBoundingClientRect(),viewport=document.getElementById('viewport').getBoundingClientRect(),bar=document.querySelector(${JSON.stringify(barSelector)}),r=bar.getBoundingClientRect(),center=(toolbar.top+toolbar.bottom)/2,leaves=[...bar.querySelectorAll('*')].filter(n=>n.getClientRects().length&&![...n.children].some(c=>c.getClientRects().length)).map(n=>({tag:n.tagName,id:n.id,center:(n.getBoundingClientRect().top+n.getBoundingClientRect().bottom)/2}));return {tool:${JSON.stringify(tool)},height:toolbar.height,bottom:toolbar.bottom,viewportTop:viewport.top,barCenter:(r.top+r.bottom)/2,toolbarCenter:center,leaves,visible:!!bar.getClientRects().length}})()`));
        }
        for(const layout of layouts){
            assert.ok(layout.visible,`${layout.tool} toolbar content is visible`);
            assert.equal(layout.height,58,`${layout.tool} toolbar uses the shared 58px compact height`);
            assert.ok(Math.abs(layout.bottom-layouts[0].bottom)<.1&&Math.abs(layout.viewportTop-layouts[0].viewportTop)<.1,`${layout.tool} keeps toolbar bottom and artwork top aligned: ${JSON.stringify(layout)}`);
            assert.ok(Math.abs(layout.barCenter-layout.toolbarCenter)<1,`${layout.tool} toolbar contents remain vertically centered: ${JSON.stringify(layout)}`);
            if(['fill','eyedropper'].includes(layout.tool)) assert.ok(layout.leaves.length&&layout.leaves.every(part=>Math.abs(part.center-layout.toolbarCenter)<1),`${layout.tool} fields and wells remain vertically centred: ${JSON.stringify(layout)}`);
        }
        assert.deepEqual(await js(`${controller}.then(ui=>ui.session.snapshot())`),paritySnapshot,'switching compact toolbar tools leaves the full editable session snapshot unchanged');
        console.log('PASS: Eyedropper placeholder presentation is isolated across tool switches and pointer hover');
    } finally { win.destroy(); clearTimeout(watchdog); app.quit(); }
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
