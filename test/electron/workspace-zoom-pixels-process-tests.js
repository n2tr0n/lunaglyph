const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {app, screen} = require("electron");
const UPNG = require("upng-js");

require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const userData = fs.mkdtempSync("/tmp/opencode/workspace-zoom-pixels-");
app.setPath("userData", userData);
const shipped = path.resolve("app/big5/data/default-config.json");
const configPath = path.resolve(process.env.MOEB5_ZOOM_CONFIG || process.env.MOEB5_LOCAL_CONFIG || shipped);
const timer = setTimeout(() => { console.error("Workspace zoom pixel check timed out"); app.exit(1); }, 115000);

function compare(sample, shot, scale, name) {
    const {x, y, width, height, rgba} = sample;
    // Layout can center an element between device pixels. Check the pixels at
    // Chromium's snapped origin, not whether its pre-paint DOM rect is integral.
    const originX = Math.round(x * scale), originY = Math.round(y * scale);
    assert.ok(originX >= 0 && originY >= 0 &&
        originX + width * scale <= shot.width && originY + height * scale <= shot.height, `${name}: not clipped`);
    const source = Buffer.from(rgba, "base64");
    assert.equal(source.length, width * height * 4);
    for (let sy = 0; sy < height * scale; sy++) for (let sx = 0; sx < width * scale; sx++) {
        const from = (Math.floor(sy / scale) * width + Math.floor(sx / scale)) * 4;
        const to = ((originY + sy) * shot.width + originX + sx) * 4;
        const expected = source.readUInt32LE(from), actual = shot.pixels.readUInt32LE(to);
        if (actual !== expected) assert.equal(actual, expected, `${name}: RGBA at displayed (${sx}, ${sy})`);
    }
}

app.whenReady().then(async () => {
    const main = require("../../app/moebius");
    const local = configPath !== shipped;
    const source = local ? path.resolve(".local-corpus/intake/ANS/503.ans") : null;
    const win = await main.new_document_window({backend: "big5", configPath});
    win.setContentSize(1240, 880);
    win.webContents.debugger.attach("1.3");
    const js = script => win.webContents.executeJavaScript(script);
    const controller = `require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready`;
    const command = type => js(`${controller}.then(ui => ui.handleCommand({type:${JSON.stringify(type)}}))`);
    const settle = async () => {
        await js(`${controller}.then(ui => ui.idle())`);
        await js("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))");
    };
    const screenshot = async scale => {
        await js("Promise.all(document.getElementById('zoom').getAnimations().map(animation => animation.finished)).then(() => true)");
        assert.equal(screen.getDisplayMatching(win.getBounds()).scaleFactor, 1, "Fixture requires a 1× physical display");
        assert.equal(await js("devicePixelRatio"), scale);
        const {data} = await win.webContents.debugger.sendCommand("Page.captureScreenshot", {format: "png", fromSurface: true});
        const bytes = Buffer.from(data, "base64");
        fs.writeFileSync(path.join(userData, `${scale}x.png`), bytes);
        const image = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
        assert.deepEqual([image.width, image.height], win.getContentSize(), "Screenshot contains unscaled device pixels");
        return {width: image.width, height: image.height, pixels: Buffer.from(UPNG.toRGBA8(image)[0])};
    };

    if (source) {
        const opened = await js(`${controller}.then(async ui => {
            const result = await ui.command({type:"open",kind:"ansi",path:${JSON.stringify(source)}});
            return {ok:result.ok,error:result.error,hasBlink:result.render?.hasBlink};
        })`);
        assert.equal(opened.ok, true, JSON.stringify(opened.error));
        assert.equal(opened.hasBlink, false, "Use stable authentic artwork for channel-for-channel sampling");

        const snapshot = () => js(`${controller}.then(ui => {
            const {state,cursor,selectionMode,rectangle,dirty,canUndo,canRedo} = ui.session.snapshot();
            return {state,cursor,selectionMode,rectangle,dirty,canUndo,canRedo};
        })`);
        const unchanged = await snapshot();
        const sendMouse = async (id, params) => {
            const {x,y} = await js(`(() => {
                const r = document.getElementById(${JSON.stringify(id)}).getBoundingClientRect();
                return {x: Math.round(r.left + 30), y: Math.round(r.top + 15)};
            })()`);
            await win.webContents.debugger.sendCommand("Input.dispatchMouseEvent", {x,y,pointerType:"mouse", ...params});
            await settle();
        };
        const wheel = deltaY => sendMouse("viewport", {type:"mouseWheel",modifiers:2,deltaX:0,deltaY});
        const expectZoom = async percent => {
            assert.ok(Math.abs(win.webContents.zoomFactor - percent / 100) < 1e-10, `Window zoom at ${percent}%`);
            assert.equal(await js("document.getElementById('zoom').textContent"), `${percent}%`);
        };
        const middle = async id => {
            await sendMouse(id, {type:"mousePressed",button:"middle",buttons:4,clickCount:1});
            await sendMouse(id, {type:"mouseReleased",button:"middle",buttons:0,clickCount:1});
        };
        await settle();
        await wheel(-120);
        await expectZoom(110);
        await new Promise(resolve => setTimeout(resolve, 55)); // Independent gesture, outside the 50 ms throttle.
        await wheel(-120);
        await expectZoom(120);
        await middle("toolbar");
        await expectZoom(120);
        await middle("viewport");
        await expectZoom(100);
        await wheel(120);
        await expectZoom(90);
        win.webContents.sendInputEvent({type:"keyDown",keyCode:"0",modifiers:["control"]});
        win.webContents.sendInputEvent({type:"keyUp",keyCode:"0",modifiers:["control"]});
        await settle();
        await expectZoom(100);
        assert.deepEqual(await snapshot(), unchanged, "Trusted zoom gestures preserve artwork, cursor, selection and history");
        await sendMouse("canvas_container", {type:"mousePressed",button:"left",buttons:1,clickCount:1});
        assert.equal(await js("document.getElementById('canvas_container').hasPointerCapture(1)"), true, "Real held selection owns the pointer");
        await wheel(-120);
        await expectZoom(100);
        await sendMouse("canvas_container", {type:"mouseReleased",button:"left",buttons:0,clickCount:1});
        await command("zoomIn");
        await settle();
        await expectZoom(110);
        const field = "[data-bank-page-input]";
        await js(`document.querySelector(${JSON.stringify(field)}).focus(); true`);
        assert.equal(await js(`document.activeElement.matches(${JSON.stringify(field)})`), true);
        await wheel(-120);
        await middle("viewport");
        await expectZoom(110);
        await js(`require(${JSON.stringify(path.resolve("test/electron/chooser-controls.js"))}).openChooserReady().then(() => true)`);
        await wheel(-120);
        await expectZoom(110);
        await js(`document.querySelector('[data-chooser-cancel]').click(); true`);
        await settle();
        const after = await snapshot();
        delete unchanged.cursor; delete after.cursor; // The explicit left click moved the cursor, not a zoom gesture.
        assert.deepEqual(after, unchanged, "Zoom protection does not edit the document or history");
        console.log("Trusted Ctrl+wheel, middle click, and Actual Size shortcut preserve artwork/cursor/history");
    }
    await command("actualSize");
    await settle();
    const before = await screenshot(1);
    if (source) {
        const sample = await js(`(() => {
            const canvas = document.querySelector('#ice_color_container canvas');
            const rect = canvas.getBoundingClientRect();
            const viewport = document.getElementById('viewport').getBoundingClientRect();
            const x = Math.max(0, Math.ceil(viewport.left - rect.left)) + 24;
            const y = Math.max(0, Math.ceil(viewport.top - rect.top)) + 24;
            const width = Math.min(canvas.width, Math.floor(viewport.right - rect.left) - 24) - x;
            const height = Math.min(canvas.height, Math.floor(viewport.bottom - rect.top) - 24) - y;
            const data = canvas.getContext('2d').getImageData(x,y,width,height).data;
            return {x:rect.left+x,y:rect.top+y,width,height,rgba:Buffer.from(data).toString('base64'),
                uniform:data.every((value,index) => value === data[index%4]),
                canvasSize:[canvas.width,canvas.height], displaySize:[rect.width,rect.height]};
        })()`);
        assert.deepEqual(sample.displaySize, sample.canvasSize, "Actual Size gives native artwork dimensions");
        assert.ok(sample.width >= 100 && sample.height >= 100 && !sample.uniform, "Authentic interior has visible pixel detail");
        compare(sample, before, 1, "authentic artwork at 100%");
        console.log(`Authentic artwork 100%: exact RGBA over ${sample.width}×${sample.height} pixels`);
    }

    async function checkGlyphStrip(shot, scale) {
        const samples = await js(`Array.from(document.querySelectorAll('.big5-bank-slots [data-glyph] canvas')).flatMap(canvas => {
            const {left:x,top:y,width:w,height:h} = canvas.getBoundingClientRect();
            if (!w || !h || x < 0 || y < 0 || x+w > innerWidth || y+h > innerHeight) return [];
            const {width,height} = canvas;
            const data = canvas.getContext('2d').getImageData(0,0,width,height).data;
            return [{x,y,w,h,width,height,rgba:Buffer.from(data).toString('base64'), key:canvas.parentElement.dataset.key,
                uniform:data.every((value,index) => value === data[index%4])}];
        })`);
        assert.ok(samples.some(sample => !sample.uniform), "At least one visible glyph must have pixel detail");
        for (const sample of samples) {
            assert.ok(sample.width === 10 || sample.width === 20);
            assert.deepEqual([sample.w, sample.h], [sample.width, 20], "Glyphs use native CSS dimensions");
            assert.equal(sample.height, 20);
            compare(sample, shot, scale, `F-key glyph ${sample.key} at ${scale * 100}%`);
        }
        console.log(`Top glyph bar ${scale * 100}%: ${samples.length} canvases match exact ${scale}×${scale} pixel replication`);
    }
    await checkGlyphStrip(before, 1);
    for (let i = 0; i < 10; i++) await command("zoomIn");
    await settle();
    assert.ok(Math.abs(win.webContents.zoomFactor - 2) < 1e-10);
    await checkGlyphStrip(await screenshot(2), 2);
    if (source) {
        const {x,y,maxScroll,start} = await js(`(() => {
            const viewport = document.getElementById('viewport');
            const r = viewport.getBoundingClientRect();
            return {x:Math.round(r.left+30),y:Math.round(r.top+20),maxScroll:viewport.scrollHeight-viewport.clientHeight,start:viewport.scrollTop};
        })()`);
        assert.ok(maxScroll > start, "Authentic viewport can scroll farther at 200%");
        await win.webContents.debugger.sendCommand("Input.dispatchMouseEvent", {type:"mouseWheel",x,y,deltaX:0,deltaY:120});
        const deadline = Date.now() + 1000;
        while (!await js(`document.getElementById('viewport').scrollTop > ${start}`)) {
            assert.ok(Date.now() < deadline, "Plain trusted wheel still scrolls");
            await settle();
        }
        assert.ok(Math.abs(win.webContents.zoomFactor - 2) < 1e-10, "Plain wheel does not zoom");
    }
    console.log(JSON.stringify({configPath, source, userData, display: process.env.DISPLAY}));
    clearTimeout(timer);
    app.exit(0);
}).catch(error => {
    console.error(error.stack || error, {configPath, userData});
    clearTimeout(timer);
    app.exit(1);
});
