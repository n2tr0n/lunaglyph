const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {app} = require("electron");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const evidence = fs.mkdtempSync("/tmp/opencode/character-selector-native-");
app.setPath("userData", evidence);
const configPath = path.resolve(process.env.MOEB5_SELECTOR_CONFIG || process.env.MOEB5_LOCAL_CONFIG || "app/big5/data/default-config.json");
const watchdog = setTimeout(() => { console.error("Character selector timeout; STOP, no retry"); app.exit(1); }, 115000);

app.whenReady().then(async () => {
    const main = require("../../app/moebius");
    const win = await main.new_document_window({backend: "big5", configPath});
    win.setContentSize(1280, 900);
    const controller = `require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready`;
    const helpers = JSON.stringify(path.resolve("test/electron/chooser-controls.js"));
    const js = source => win.webContents.executeJavaScript(source);
    const idle = () => js(`${controller}.then(ui => ui.idle())`);
    const frame = () => js("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))");
    const settle = async () => { await idle(); await frame(); };
    const wait = async (expression, message) => {
        const deadline = Date.now() + 2500;
        while (!await js(expression)) {
            assert.ok(Date.now() < deadline, message);
            await frame();
        }
    };
    const click = async selector => {
        assert.equal(await js(`(() => {
            const node = document.querySelector(${JSON.stringify(selector)});
            if (!node || node.disabled || node.closest("[hidden]")) return false;
            node.click(); return true;
        })()`), true, `Reachable control ${selector}`);
        await settle();
    };
    const change = async (selector, value) => {
        assert.equal(await js(`(() => {
            const node = document.querySelector(${JSON.stringify(selector)});
            if (!node || node.disabled || node.closest("[hidden]")) return false;
            node.value = ${JSON.stringify(value)};
            if (node.value !== ${JSON.stringify(value)}) return false;
            node.dispatchEvent(new Event("change", {bubbles:true})); return true;
        })()`), true, `Available dropdown value ${selector}=${value}`);
        await settle();
    };
    const snapshot = () => js(`${controller}.then(ui => {
        const s = ui.session.snapshot();
        return {state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle,
            typingColors:s.typingColors,dirty:s.dirty,canUndo:s.canUndo,canRedo:s.canRedo};
    })`);
    const open = async () => {
        await js(`require(${helpers}).openChooserReady().then(() => true)`);
        await settle();
    };
    const ascii = async () => {
        await change("[data-bank-group]", "all");
        await change("[data-script-filter]", "ascii");
        await wait("!!document.querySelector('[data-grid-entry][data-key=\"41\"] canvas')", "ASCII glyph renders");
    };
    const rect = selector => js(`(() => {
        const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
        return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};
    })()`);
    const hover = async selector => {
        const point = await rect(selector);
        win.webContents.sendInputEvent({type: "mouseMove", ...point});
        await settle();
    };
    const pointer = async (selector, button = "left") => {
        const point = await rect(selector);
        win.focus();
        win.webContents.sendInputEvent({type: "mouseMove", ...point});
        win.webContents.sendInputEvent({type: "mouseDown", ...point, button, clickCount: 1});
        win.webContents.sendInputEvent({type: "mouseUp", ...point, button, clickCount: 1});
        await settle();
    };
    const contextKey = async selector => {
        await js(`document.querySelector(${JSON.stringify(selector)}).focus(); true`);
        win.webContents.sendInputEvent({type: "keyDown", keyCode: "F10", modifiers: ["shift"]});
        win.webContents.sendInputEvent({type: "keyUp", keyCode: "F10", modifiers: ["shift"]});
        await settle();
    };
    const canvasPixels = selector => js(`(() => {
        const canvas = document.querySelector(${JSON.stringify(selector)});
        return {width:canvas.width,height:canvas.height,
            pixels:[...canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data]};
    })()`);
    const favourite = key => js(`document.querySelector('[data-grid-entry][data-key="${key}"]')?.dataset.favourite === "true"`);
    const capture = async name => fs.writeFileSync(path.join(evidence, name), (await win.webContents.capturePage()).toPNG());
    const displayedPixels = async selector => {
        const bounds = await js(`(() => {
            const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
            return {x:r.left,y:r.top,width:r.width,height:r.height};
        })()`);
        assert.ok(Object.values(bounds).every(Number.isInteger), "Native canvas edges align to whole CSS pixels at 100%");
        const image = await win.webContents.capturePage(bounds);
        assert.deepEqual(image.getSize(), {width: bounds.width, height: bounds.height}, "Headless capture uses the expected 1× display");
        return image.toBitmap();
    };

    await settle();
    assert.equal((await js(`${controller}.then(ui=>ui.command({type:"setTypingColors",fg:6,bg:3}))`)).ok, true);
    await settle();
    const unchanged = await snapshot();
    await open(); await ascii();
    const glyph = '[data-grid-entry][data-key="41"]';
    await hover(glyph);
    await wait("!!document.querySelector('[data-entry-preview] canvas')", "Native hover preview renders");
    assert.match(await js("document.querySelector('[data-entry-details]').textContent"), /41/);
    const pixelsBefore = await canvasPixels(`${glyph} canvas`);
    assert.deepEqual([pixelsBefore.width, pixelsBefore.height], [10, 20]);
    const previewBefore = await canvasPixels("[data-entry-preview] canvas");
    assert.deepEqual(previewBefore, pixelsBefore, "Native preview uses the same exact renderer pixels, including nonblack attributes");
    const displayBefore = await displayedPixels(`${glyph} canvas`);
    await js(`globalThis.selectorTrustedContext = [];
        document.addEventListener("contextmenu", event => {
            if (event.target.closest("[data-grid-entry]")) selectorTrustedContext.push(event.isTrusted);
        }, true); true`);
    await pointer(glyph, "right");
    await wait(`document.querySelector('${glyph}')?.dataset.favourite === "true"`, "Trusted right-click adds favourite");
    assert.deepEqual(await js("selectorTrustedContext"), [true], "Favourite method receives a real trusted contextmenu");
    assert.equal(await js("document.querySelector('[data-chooser]').hidden"), false);
    assert.deepEqual(await snapshot(), unchanged, "Right-click does not type, change brush colours or touch artwork/history");
    await hover(glyph);
    await wait("document.querySelector('[data-entry-preview]')?.dataset.favourite === 'true' && !!document.querySelector('[data-entry-preview] canvas')", "Favourite preview follows hovered glyph");
    assert.deepEqual(await canvasPixels(`${glyph} canvas`), pixelsBefore, "Favourite inversion never mutates stored glyph pixels");
    assert.deepEqual(await canvasPixels("[data-entry-preview] canvas"), previewBefore, "Preview inversion is presentation-only");
    const displayAfter = await displayedPixels(`${glyph} canvas`);
    assert.equal(displayAfter.length, displayBefore.length);
    for (let i = 0; i < displayBefore.length; i++) {
        if (i % 4 === 3) assert.equal(displayAfter[i], displayBefore[i], "Inversion preserves displayed opacity");
        else assert.ok(Math.abs(displayAfter[i] - (255 - displayBefore[i])) <= 1, "Captured favourite pixels invert channels without resampling");
    }
    assert.equal(await js(`(() => {
        const node=document.querySelector(${JSON.stringify(glyph)});
        return [node,...node.querySelectorAll("*")].some(n=>getComputedStyle(n).filter.includes("invert"));
    })()`), true, "Favourite status is visibly inverted, not only a data flag");
    await contextKey(glyph);
    await wait(`document.querySelector('${glyph}')?.dataset.favourite === "false"`, "Keyboard equivalent removes favourite");
    assert.equal(await favourite("41"), false);
    assert.deepEqual(await snapshot(), unchanged);

    // A real left click commits only the brush/navigation choice and immediately closes.
    await pointer(glyph);
    await wait("document.querySelector('[data-chooser]').hidden", "Left-click chooses immediately");
    assert.deepEqual(await snapshot(), unchanged, "Choosing a character never types it");
    assert.equal(await js("document.querySelector('[data-glyph].chosen')?.dataset.key"), "41");

    for (const [width, height] of [[1280, 900], [800, 700]]) {
        win.setContentSize(width, height);
        for (const dark of [true, false]) {
            await js(`document.body.classList.toggle("dark",${dark}); true`);
            for (const zoom of [1, 1.5]) {
                win.webContents.setZoomFactor(zoom); await settle();
                await open(); await ascii(); await hover(glyph);
                await wait("!!document.querySelector('[data-entry-preview] canvas')", "Layout preview renders");
                const geometry = await js(`(() => {
                    const chooser=document.querySelector("[data-chooser]"), r=chooser.getBoundingClientRect();
                    const canvases=[...chooser.querySelectorAll("[data-grid-entry] canvas, [data-entry-preview] canvas")];
                    const bounds=canvases.map(c=>({width:c.width,height:c.height,rect:c.getBoundingClientRect().toJSON()}));
                    const selectors=["[data-bank-group]","[data-script-filter]","#big5-personal-manage","[data-chooser-cancel]"];
                    const rgb=s=>s.match(/[\\d.]+/g).map(Number);
                    const luminance=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
                    const controls=selectors.map(s=>{
                        const node=document.querySelector(s), box=node.getBoundingClientRect();
                        node.scrollIntoView({block:"nearest",inline:"nearest"});
                        const hitBox=node.getBoundingClientRect(), hit=document.elementFromPoint(hitBox.left+hitBox.width/2,hitBox.top+hitBox.height/2);
                        const style=getComputedStyle(node), fg=rgb(style.color), own=rgb(style.backgroundColor), base=rgb(getComputedStyle(chooser).backgroundColor);
                        const bg=own.slice(0,3).map((v,i)=>v*(own[3]??1)+base[i]*(1-(own[3]??1)));
                        const a=luminance(fg),b=luminance(bg),contrast=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
                        return {selector:s,visible:box.width>0&&box.height>0,hit:node===hit||node.contains(hit),contrast};
                    });
                    return {bounds,controls,dialog:r.toJSON(),viewport:{width:innerWidth,height:innerHeight}};
                })()`);
                assert.ok(geometry.bounds.length > 1);
                for (const item of geometry.bounds) {
                    assert.ok(item.width === 10 || item.width === 20);
                    assert.equal(item.height, 20);
                    assert.equal(item.rect.width, item.width, "Native canvas CSS width is not scaled");
                    assert.equal(item.rect.height, 20, "Native canvas CSS height is not scaled");
                }
                for (const control of geometry.controls) {
                    assert.equal(control.visible, true, control.selector);
                    assert.equal(control.hit, true, `${control.selector} remains hit-testable at ${width}px/${zoom}/${dark}`);
                    assert.ok(control.contrast >= 3, `${control.selector} has readable themed text contrast: ${control.contrast}`);
                }
                assert.ok(geometry.dialog.left >= 0 && geometry.dialog.right <= geometry.viewport.width);
                assert.ok(geometry.dialog.top >= 0 && geometry.dialog.bottom <= geometry.viewport.height);
                await click("[data-chooser-cancel]");
            }
        }
    }
    win.webContents.setZoomFactor(1); win.setContentSize(1280, 900);
    await js("document.body.classList.add('dark'); true"); await settle();
    await open(); await ascii(); await hover(glyph); await capture("selector-native.png");
    await click("#big5-personal-manage");
    assert.equal(await js("document.querySelector('[data-chooser]').hidden"), true);
    assert.equal((await js(`${controller}.then(ui=>ui.command({type:"commitText",text:"x"}))`)).ok, false, "Manager blocks artwork input");
    await js("document.querySelector('[data-personal-name]').value='Native preview bank'; true");
    await click("[data-personal-create]");
    await click('[data-personal-slot-select="2"]');
    await click("[data-personal-choose]");
    await ascii();
    await pointer(glyph);
    await wait("document.querySelector('[data-chooser]').hidden", "Assignment closes without extra confirmation");
    assert.equal(await js("document.getElementById('big5-personal-manager').hidden"), false);
    await wait("!!document.querySelector('[data-personal-slot-value=\"2\"] canvas')", "Manager native slot preview renders");
    const slots = await js(`[...document.querySelectorAll("[data-personal-slot-select]")].map(n => {
        const r=n.getBoundingClientRect(), hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        return {hit:n===hit||n.contains(hit),slot:n.dataset.personalSlotSelect};
    })`);
    assert.equal(slots.length, 12);
    assert.ok(slots.every(s => s.hit), "All twelve manager slot targets are reachable");
    assert.deepEqual(await snapshot(), unchanged, "Manager assignment preserves full artwork/history and colours");
    for (const [width, height] of [[1280, 900], [800, 700]]) {
        win.setContentSize(width, height);
        for (const dark of [true, false]) {
            await js(`document.body.classList.toggle("dark",${dark}); true`);
            for (const zoom of [1, 1.5]) {
                win.webContents.setZoomFactor(zoom); await settle();
                const layout = await js(`(() => {
                    const manager=document.getElementById("big5-personal-manager");
                    const r=manager.getBoundingClientRect();
                    const selectors=["[data-personal-name]","[data-personal-create]","[data-personal-rename]","[data-personal-delete]","[data-personal-choose]","[data-personal-clear]","[data-personal-close]"];
                    const controls=selectors.map(s=>{
                        const node=manager.querySelector(s);
                        node.scrollIntoView({block:"nearest",inline:"nearest"});
                        const box=node.getBoundingClientRect(),hit=document.elementFromPoint(box.left+box.width/2,box.top+box.height/2);
                        return {selector:s,visible:box.width>0&&box.height>0,hit:node===hit||node.contains(hit)};
                    });
                    const canvases=[...manager.querySelectorAll("canvas")].map(c=>({width:c.width,height:c.height,cssWidth:c.getBoundingClientRect().width,cssHeight:c.getBoundingClientRect().height}));
                    return {controls,canvases,dialog:r.toJSON(),viewport:{width:innerWidth,height:innerHeight}};
                })()`);
                for (const control of layout.controls) {
                    assert.equal(control.visible, true, `Manager ${control.selector} is visible`);
                    assert.equal(control.hit, true, `Manager ${control.selector} is reachable at ${width}px/${zoom}/${dark}`);
                }
                assert.ok(layout.canvases.length > 0);
                for (const canvas of layout.canvases) {
                    assert.equal(canvas.cssWidth, canvas.width);
                    assert.equal(canvas.cssHeight, canvas.height);
                    assert.equal(canvas.height, 20);
                }
                assert.ok(layout.dialog.left >= 0 && layout.dialog.right <= layout.viewport.width);
                assert.ok(layout.dialog.top >= 0 && layout.dialog.bottom <= layout.viewport.height);
            }
        }
    }
    win.webContents.setZoomFactor(1); win.setContentSize(1280, 900);
    await js("document.body.classList.add('dark'); true"); await settle();
    await capture("manager-native.png");
    await click("[data-personal-choose]");
    await js("document.querySelector('[data-chooser]').focus(); true");
    win.webContents.sendInputEvent({type: "keyDown", keyCode: "Escape"});
    win.webContents.sendInputEvent({type: "keyUp", keyCode: "Escape"}); await settle();
    assert.equal(await js("document.querySelector('[data-chooser]').hidden"), true);
    assert.equal(await js("document.getElementById('big5-personal-manager').hidden"), false, "Escape closes nested selector only");
    await click("[data-personal-close]");
    for (const tool of ["freehand", "line", "rectangle", "ellipse", "fill", "eyedropper", "select"]) {
        await js(`require(${JSON.stringify(path.resolve("test/electron/tool-controls.js"))}).selectTool(${JSON.stringify(tool)}, {idle:()=>${controller}.then(ui=>ui.idle())})`);
        await settle(); await open();
        assert.equal(await js("document.getElementById('big5-personal-manage').hidden"), false, `${tool} retains management access`);
        await click("[data-chooser-cancel]");
    }
    assert.deepEqual(await snapshot(), unchanged, "All picker entry points preserve artwork/history");
    console.log(`PASS: character selector native glyphs, trusted favourites, immediate choose/assignment, modal ownership, themes/zoom/reachability and all tool entries; config=${configPath}; artifacts=${evidence}`);
    clearTimeout(watchdog); win.destroy(); app.quit();
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
