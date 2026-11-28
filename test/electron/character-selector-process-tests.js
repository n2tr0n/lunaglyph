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
    win.webContents.debugger.attach("1.3");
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
    const assertFullwidthUnusedArea = async (label, capturePixel = true) => {
        await change("[data-script-filter]", "fullwidth");
        await wait("document.querySelectorAll('[data-grid-entry]').length === 84", "Full-width Latin & digits has 84 entries");
        const paint = await js(`(() => {
            const chooser=document.querySelector("[data-chooser]"), grid=chooser.querySelector(".big5-character-grid");
            const style=getComputedStyle(grid), entry=getComputedStyle(grid.querySelector("[data-grid-entry]"));
            const oldScrollTop=grid.scrollTop; grid.scrollTop=grid.scrollHeight;
            const r=grid.getBoundingClientRect(), rowCount=style.gridTemplateRows.split(" ").length;
            const chooserBackground=getComputedStyle(chooser).backgroundColor;
            const sample={x:Math.floor(r.left+18),y:Math.floor(r.top+(rowCount-1)*37+18-grid.scrollTop)};
            return {count:grid.querySelectorAll("[data-grid-entry]").length, gridBackground:style.backgroundColor,
                chooserRgb:(chooserBackground.match(/[0-9]+/g)||[]).slice(0,3).map(Number),
                separatorPaint:entry.boxShadow,
                oldScrollTop, rows:rowCount, columns:style.gridTemplateColumns.split(" ").length, height:style.height,
                viewportWidth:innerWidth, sample};
        })()`);
        assert.equal(paint.count, 84, `${label}: Full-width Latin & digits retains its 84 interactive entries`);
        assert.equal(paint.gridBackground, "rgba(0, 0, 0, 0)", `${label}: unused grid area does not paint an opaque separator background`);
        const expectedColumns = paint.viewportWidth <= 490 ? 6 : paint.viewportWidth <= 650 ? 8 : 12;
        assert.equal(paint.columns, expectedColumns, `${label}: responsive grid column count remains unchanged`);
        assert.equal(paint.rows, expectedColumns === 6 ? 16 : expectedColumns === 8 ? 12 : 8,
            `${label}: fixed responsive grid row count remains unchanged`);
        assert.match(paint.separatorPaint, /rgb\(70, 75, 84\) 1px 0px 0px 0px/,
            `${label}: occupied cells retain thin vertical separators`);
        assert.match(paint.separatorPaint, /rgb\(70, 75, 84\) 0px 1px 0px 0px/,
            `${label}: occupied cells retain thin horizontal separators`);
        try {
            if (capturePixel) {
                const pixel = await win.webContents.capturePage({x:paint.sample.x,y:paint.sample.y,width:1,height:1});
                const rgba = [...pixel.toBitmap()];
                assert.deepEqual([rgba[2],rgba[1],rgba[0]], paint.chooserRgb,
                    `${label}: screenshot pixel in the unused final row matches chooser background`);
            }
        } finally {
            await js(`document.querySelector(".big5-character-grid").scrollTop=${paint.oldScrollTop}`);
        }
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
        await js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:"nearest",inline:"nearest"}); true`);
        const point = await rect(selector);
        const buttonName = button === "left" ? "left" : button;
        for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
            await win.webContents.debugger.sendCommand("Input.dispatchMouseEvent", {
                type, ...point, button: type === "mouseMoved" ? "none" : buttonName,
                buttons: type === "mousePressed" ? 1 : 0, clickCount: type === "mouseMoved" ? 0 : 1, pointerType: "mouse"
            });
        }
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
    await open();
    const pageInput = "[data-grid-page-input]";
    try {
        for (const zoom of [1, 1.25]) {
            win.webContents.setZoomFactor(zoom);
            await frame();
            const sizing = await js(`(() => {
                const box = document.querySelector('[data-grid-page-input]');
                const row = box.parentElement;
                const style = getComputedStyle(box), ctx = document.createElement('canvas').getContext('2d');
                ctx.font = style.font;
                const widestDigit = Math.max(...Array.from('0123456789', digit => ctx.measureText(digit).width));
                const inner = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
                return {inner, required: 3 * widestDigit, fourDigits: 4 * widestDigit, rowWidth: row.clientWidth, rowScroll: row.scrollWidth};
            })()`);
            assert.ok(sizing.inner >= sizing.required - 1 && sizing.inner < sizing.fourDigits,
                `The box fits three digits without reserving a fourth at ${zoom}×: ${JSON.stringify(sizing)}`);
            assert.ok(sizing.rowScroll <= sizing.rowWidth + 1, `The adjacent paging controls fit at ${zoom}×`);
        }
        await change("[data-bank-group]", "all");
        await change("[data-script-filter]", "all");
        await change(pageInput, "101");
        assert.equal(await js(`document.querySelector('${pageInput}').value`), "101", "A valid three-digit page can be entered");
        await change(pageInput, "99999");
        assert.equal(await js(`document.querySelector('${pageInput}').value`), "101", "Out-of-range input still restores the current page");
    } finally {
        win.webContents.setZoomFactor(1);
    }
    await open(); await ascii();
    assert.equal(await js("document.querySelector('[data-grid-hint]').textContent"), "Left-click: Set active row · Right-click: Add/remove favorite");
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

    for (const [width, height, zoom, columns, rows] of [[1280, 1100, 1, 12, 8], [800, 1400, 1.25, 8, 12], [800, 1600, 1.7, 6, 16]]) {
        win.setContentSize(width, height); win.webContents.setZoomFactor(zoom); await settle();
        await change("[data-bank-group]", "all"); await change("[data-script-filter]", "all");
        const expectedHeight = rows * 36 + (rows - 1) + 2;
        const full = await js(`(() => {
            const grid=document.querySelector(".big5-character-grid"),r=grid.getBoundingClientRect();
            return {width:innerWidth,height:r.height,columns:getComputedStyle(grid).gridTemplateColumns.split(" ").length,count:document.querySelectorAll("[data-grid-entry]").length,
                text:document.querySelector("[data-grid-counts]").textContent,total:document.querySelector("[data-grid-page-label]").textContent};
        })()`);
        assert.equal(full.columns, columns, `responsive grid uses ${columns} columns at effective ${full.width}px (${width}px window/${zoom} zoom)`);
        assert.ok(Math.abs(full.height - expectedHeight) < 1, `full 96-entry result reserves ${rows} rows at effective ${full.width}px (${width}px window/${zoom} zoom): ${full.height}`);
        assert.equal(full.count, 96);
        assert.match(full.text, /^\d+ characters, \d+ pages?$/);
        assert.match(full.total, /^\/\d+$/);

        await change("[data-script-filter]", "ascii");
        const short = await js(`(() => {
            const grid=document.querySelector(".big5-character-grid");
            return {height:grid.getBoundingClientRect().height,count:document.querySelectorAll("[data-grid-entry]").length,text:document.querySelector("[data-grid-counts]").textContent};
        })()`);
        assert.ok(Math.abs(short.height - expectedHeight) < 1, `short result retains ${rows} reserved rows at effective ${full.width}px`);
        assert.equal(short.count, 95);
        assert.equal(short.text, "95 characters, 1 page");

        await change("[data-bank-group]", "personal:favourites");
        const empty = await js(`(() => {
            const grid=document.querySelector(".big5-character-grid");
            return {height:grid.getBoundingClientRect().height,count:document.querySelectorAll("[data-grid-entry]").length,
                text:document.querySelector("[data-grid-counts]").textContent,total:document.querySelector("[data-grid-page-label]").textContent};
        })()`);
        assert.ok(Math.abs(empty.height - expectedHeight) < 1, `empty result retains ${rows} reserved rows at effective ${full.width}px`);
        assert.equal(empty.count, 0);
        assert.equal(empty.text, "0 characters, 0 pages");
        assert.equal(empty.total, "/0");
    }
    win.setContentSize(1280, 900); win.webContents.setZoomFactor(1); await settle();
    await change("[data-bank-group]", "all"); await change("[data-script-filter]", "ascii");

    // A real left click commits only the brush/navigation choice and immediately closes.
    await pointer(glyph);
    await wait("document.querySelector('[data-chooser]').hidden", "Left-click chooses immediately");
    assert.deepEqual(await snapshot(), unchanged, "Choosing a character never types it");
    assert.equal(await js("document.querySelector('[data-glyph].chosen')?.dataset.key"), "41");

    // Hiragana choices activate the matching row of the category.
    await open();
    await change("[data-bank-group]", "all");
    await change("[data-script-filter]", "hiragana");
    const hiragana = await js(`(() => {
        const entries=[...document.querySelectorAll("[data-grid-entry]")];
        return {count:Number(document.querySelector("[data-grid-counts]").textContent.match(/^\\d+/)[0]),
            keys:entries.map(entry=>entry.dataset.key)};
    })()`);
    if (hiragana.count) {
        assert.equal(hiragana.count, 88, "Shipped UAO profile exposes 88 Hiragana identities");
        const finalEntry = `[data-grid-entry][data-key="${hiragana.keys.at(-1)}"]`;
        const finalRowKeys = hiragana.keys.slice(-4);
        assert.deepEqual(finalRowKeys, ["c77a", "c8b1", "c8b2", "c8b3"], "Final Hiragana row retains the four expected Big5 byte identities in chooser order");
        const finalBytes = finalRowKeys.map(key => Buffer.from(key, "hex"));
        await pointer(finalEntry);
        assert.equal(await js("document.querySelector('[data-chooser]').hidden"), true);
        assert.equal(await js("document.querySelector('[data-bank-page-label]').textContent"), "Bank 8 / 8");
        assert.equal(await js("document.querySelector('[data-glyph].chosen')?.dataset.key"), hiragana.keys.at(-1));
        assert.deepEqual(await snapshot(), unchanged, "Selecting Hiragana changes the brush only, not artwork/history");
        const finalRow = await js(`(() => [...document.querySelectorAll("[data-bank-slot]")].map(slot =>
            slot.querySelector("[data-glyph]")?.dataset.key || null))()`);
        assert.deepEqual(finalRow, [...finalRowKeys, null, null, null, null, null, null, null, null]);
        assert.ok(finalBytes.every(bytes => bytes.length === 2), "Final Hiragana row retains the exact two-byte encodings");

        await click('[data-bank-slot="0"] [data-slot-label]');
        assert.equal(await js("document.querySelector('[data-script-filter]').value"), "hiragana",
            "Reopening from the Hiragana row preserves its Type");
        await click("[data-chooser-cancel]");
        assert.equal(await js("document.querySelector('[data-bank-page-label]').textContent"), "Bank 8 / 8",
            "Cancel restores the active Hiragana row and page");
        await click("[data-bank-next]");
        assert.equal(await js("document.querySelector('[data-bank-page-label]').textContent"), "Bank 1 / 8",
            "Hiragana bank navigation wraps using the Hiragana row count");
        await change("[data-bank-page-input]", "8");
        assert.equal(await js("document.querySelector('[data-bank-page-label]').textContent"), "Bank 8 / 8",
            "Hiragana bank page accepts direct page selection");
        await click("[data-bank-previous]");
        assert.equal(await js("document.querySelector('[data-bank-page-label]').textContent"), "Bank 7 / 8");
    } else {
        assert.equal(configPath, path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json"),
            "Only the intentionally empty local profile-v1 has no Hiragana entries");
        assert.equal(await js("document.querySelector('[data-grid-counts]').textContent"), "0 characters, 0 pages");
        await click("[data-chooser-cancel]");
    }

    await open();
    await change("[data-bank-group]", "all");
    await change("[data-script-filter]", "katakana");
    const katakanaRow = await js("[...document.querySelectorAll('[data-grid-entry]')].slice(0,12).map(tile=>tile.dataset.key)");
    if (katakanaRow.length) {
        await pointer(`[data-grid-entry][data-key="${katakanaRow[0]}"]`);
        assert.equal(await js("document.querySelector('[data-glyph].chosen')?.dataset.key"), katakanaRow[0]);
        assert.deepEqual(await js("[...document.querySelectorAll('[data-glyph]')].map(tile=>tile.dataset.key)"), katakanaRow,
            "Katakana choices take the strip to the matching Katakana row");
    } else await click("[data-chooser-cancel]");

    for (const [width, height] of [[1280, 900], [800, 700]]) {
        win.setContentSize(width, height);
        for (const dark of [true, false]) {
            await js(`document.body.classList.toggle("dark",${dark}); true`);
            for (const zoom of [1, 1.5]) {
                win.webContents.setZoomFactor(zoom); await settle();
                await open(); await ascii(); await hover(glyph);
                await wait("!!document.querySelector('[data-entry-preview] canvas')", "Layout preview renders");
                await assertFullwidthUnusedArea(`${width}px/${zoom}/${dark ? "dark" : "light"}`, zoom === 1);
                await change("[data-script-filter]", "ascii");
                const geometry = await js(`(() => {
                    const chooser=document.querySelector("[data-chooser]"), r=chooser.getBoundingClientRect();
                    const grid=document.querySelector(".big5-character-grid");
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
                        return {selector:s,visible:box.width>0&&box.height>0,hit:node===hit||node.contains(hit),contrast,fg:style.color,bg:style.backgroundColor};
                    });
                    return {bounds,controls,dialog:r.toJSON(),grid:{height:grid.clientHeight,scrollHeight:grid.scrollHeight},viewport:{width:innerWidth,height:innerHeight}};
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
                    assert.ok(control.contrast >= 3, `${control.selector} has readable themed text contrast: ${control.contrast} (${control.fg} on ${control.bg})`);
                }
                assert.ok(geometry.dialog.left >= 0 && geometry.dialog.right <= geometry.viewport.width);
                assert.ok(geometry.dialog.top >= 0 && geometry.dialog.bottom <= geometry.viewport.height);
                if (width === 800 && height === 700 && zoom === 1.5) {
                    assert.ok(geometry.grid.scrollHeight > geometry.grid.height, "viewport-capped multirow grid retains internal scrolling");
                    assert.ok(await js(`(() => {
                        const grid=document.querySelector(".big5-character-grid"); grid.scrollTop=grid.scrollHeight;
                        return grid.scrollTop>0 && grid.scrollTop+grid.clientHeight>=grid.scrollHeight;
                    })()`), "capped grid can scroll through its full row set");
                }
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
    await js("document.querySelector('[data-personal-name]').value='X'.repeat(64); true");
    await click("[data-personal-create]");
    await click('[data-personal-slot-select="2"]');
    await click("[data-personal-choose]");
    await ascii();
    assert.equal(await js("document.querySelector('[data-grid-hint]').textContent"), "Left-click: Assign to slot · Right-click: Add/remove favorite");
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
    for (const [width, height] of [[1280, 900], [800, 700], [480, 1100]]) {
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
                    const nameField=manager.querySelector("[data-personal-name-field]").getBoundingClientRect();
                    const sidebarButtons=[...manager.querySelectorAll("[data-personal-navigation] button")].map(node=>{
                        const box=node.getBoundingClientRect(),style=getComputedStyle(node);
                        return {left:box.left,right:box.right,marginLeft:style.marginLeft,marginRight:style.marginRight};
                    });
                    const canvases=[...manager.querySelectorAll("canvas")].map(c=>({width:c.width,height:c.height,cssWidth:c.getBoundingClientRect().width,cssHeight:c.getBoundingClientRect().height}));
                    return {controls,sidebar:{left:nameField.left,right:nameField.right,buttons:sidebarButtons},canvases,dialog:r.toJSON(),viewport:{width:innerWidth,height:innerHeight}};
                })()`);
                for (const control of layout.controls) {
                    assert.equal(control.visible, true, `Manager ${control.selector} is visible`);
                    assert.equal(control.hit, true, `Manager ${control.selector} is reachable at ${width}px/${zoom}/${dark}`);
                }
                assert.ok(layout.sidebar.buttons.length > 0, "Manager sidebar buttons exist");
                for (const button of layout.sidebar.buttons) {
                    assert.ok(Math.abs(button.left-layout.sidebar.left)<0.5 && Math.abs(button.right-layout.sidebar.right)<0.5,
                        `Sidebar button edges align with name field at ${width}px/${zoom}/${dark}: ${JSON.stringify({button,field:layout.sidebar})}`);
                    assert.equal(button.marginLeft, "0px", "Sidebar button has no horizontal left margin");
                    assert.equal(button.marginRight, "0px", "Sidebar button has no horizontal right margin");
                }
                if (width === 480 && zoom === 1.5 && dark) {
                    const nameLayout = await js(`(() => {
                        const nav=document.querySelector("[data-personal-navigation]"), button=document.querySelector("[data-personal-banks] button"),
                            heading=document.querySelector("[data-personal-editor-header] h3"),r=button.getBoundingClientRect(),
                            hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
                        return {navWidth:nav.clientWidth,navScroll:nav.scrollWidth,buttonWidth:button.clientWidth,buttonScroll:button.scrollWidth,
                            buttonHit:button===hit||button.contains(hit),headingWidth:heading.clientWidth,headingScroll:heading.scrollWidth,text:heading.textContent};
                    })()`);
                    assert.equal(nameLayout.text, "X".repeat(64));
                    assert.ok(nameLayout.navScroll <= nameLayout.navWidth, "unbroken collection name does not overflow manager navigation");
                    assert.ok(nameLayout.buttonScroll <= nameLayout.buttonWidth, "unbroken collection name wraps within its sidebar button");
                    assert.ok(nameLayout.buttonHit, "long-name sidebar collection remains hit-testable");
                    assert.ok(nameLayout.headingScroll <= nameLayout.headingWidth, "unbroken collection name wraps within editor heading");
                    const actionGroups = await js(`(() => {
                        const actions=document.querySelector("[data-personal-collection-actions]"),
                            move=actions.querySelector("[data-personal-move-actions]"),
                            choose=document.querySelector("[data-personal-choose]");
                        return {
                            labels:[...actions.querySelectorAll(":scope > button")].map(button=>button.textContent),
                            moveLabels:move?[...move.querySelectorAll("button")].map(button=>button.textContent):[],
                            separated:!!move && move.previousElementSibling?.dataset.personalRename!==undefined && move.nextElementSibling?.dataset.personalDelete!==undefined,
                            confirmationUnderHeader:document.querySelector("[data-personal-delete-confirmation]").parentElement===document.querySelector("[data-personal-editor]"),
                            slot:choose.textContent,
                            slotLabel:choose.getAttribute("aria-label")
                        };
                    })()`);
                    assert.deepEqual(actionGroups.labels, ["Rename", "Delete"]);
                    assert.deepEqual(actionGroups.moveLabels, ["Up", "Down"]);
                    assert.equal(actionGroups.separated, true);
                    assert.equal(actionGroups.confirmationUnderHeader, true);
                    assert.match(actionGroups.slot, /^(Choose|Replace)$/);
                    assert.doesNotMatch(actionGroups.slot, /F\d/);
                    assert.match(actionGroups.slotLabel, /F\d/);
                    await pointer("[data-personal-delete]");
                    const confirmation = await js(`(() => {
                        const section=document.querySelector("[data-personal-delete-confirmation]"),r=section.getBoundingClientRect();
                        return {visible:!section.hidden,text:section.textContent,buttons:[...section.querySelectorAll("button")].map(button=>{
                            button.scrollIntoView({block:"nearest"});
                            const b=button.getBoundingClientRect(),hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
                            return {label:button.textContent,visible:b.width>0&&b.height>0,hit:button===hit||button.contains(hit)};
                        }),rect:r.toJSON()};
                    })()`);
                    assert.equal(confirmation.visible, true);
                    assert.ok(confirmation.text.includes("X".repeat(64)), "inline confirmation retains the complete long name");
                    assert.deepEqual(confirmation.buttons.map(button => button.label), ["Cancel", "Delete"]);
                    assert.ok(confirmation.buttons.every(button => button.visible && button.hit), `long-name confirmation actions remain reachable: ${JSON.stringify(confirmation.buttons)}`);
                    assert.equal(await js("document.activeElement.matches('[data-personal-cancel-delete]')"), true, "Cancel receives default focus");
                    await pointer("[data-personal-cancel-delete]");
                    assert.equal(await js("document.querySelector('[data-personal-delete-confirmation]').hidden"), true, "safe Cancel retires the inline confirmation");
                    assert.equal(await js("document.querySelector('[data-personal-select-bank]').textContent"), "X".repeat(64), "Cancel does not mutate the named bank");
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
    const disposableBankId = await js(`document.querySelector('[data-personal-select-bank][aria-pressed="true"]').dataset.personalSelectBank`);
    await pointer("[data-personal-delete]");
    await pointer("[data-personal-confirm-delete]");
    await wait(`!document.querySelector('[data-personal-select-bank="${disposableBankId}"]')`, "trusted Delete removes the disposable named bank");
    win.webContents.setZoomFactor(1); win.setContentSize(1280, 900);
    await js(`document.querySelector("[data-personal-name]").value="Post-delete fixture"; true`);
    await click("[data-personal-create]");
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
    clearTimeout(watchdog); win.webContents.debugger.detach(); win.destroy(); app.quit();
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
