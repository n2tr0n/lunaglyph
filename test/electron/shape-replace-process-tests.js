const assert = require("node:assert/strict"), path = require("node:path"), fs = require("node:fs");
const {app} = require("electron"); require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const args = process.argv.slice(2), family = args[1];
assert.ok(args.length === 2 && args[0] === "--family" && ["line", "rectangle", "ellipse"].includes(family));
const dir = fs.mkdtempSync("/tmp/opencode/shape-replace-input-"); app.setPath("userData", path.join(dir, "user"));
const watchdog = setTimeout(() => { console.error("Shape Replace timeout"); app.exit(1); }, 115000);
const ctx = s => ({state: s.state, cursor: s.cursor, selection: s.selection, rectangle: s.rectangle});
app.whenReady().then(async () => {
    const config = path.resolve(process.env.MOEB5_LOCAL_CONFIG), declared = JSON.parse(fs.readFileSync(config));
    const win = await require("../../app/moebius").new_document_window({backend: "big5", configPath: config});
    const d = await require("./half-block-driver").createDriver(win), {js, idle, state, status, command, click, pointer, stroke, colors} = d;
    await idle(); win.show(); win.focus();
    const initial = await state();
    assert.equal(initial.profileHash, declared.profileHash);
    assert.equal(initial.rendering.fontHash, "fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2");
    assert.equal(initial.rendering.faceIndex, 0); assert.equal(initial.rendering.cellWidth, 10); assert.equal(initial.rendering.cellHeight, 20);
    assert.equal(initial.rendering.runtimeFingerprint, "linux-electron-45.8.2-chrome-156.0.8078.159-software");
    console.log("PASS shape Replace resource identity", family, config, initial.profileHash);
    const mode = () => js("document.getElementById('big5-panel').dataset.activeTool");
    const choose = async hex => { await click(`#big5-${family}-glyph`); await js(`require(${JSON.stringify(path.resolve("test/electron/chooser-controls.js"))}).commitCollection('all',document,${JSON.stringify(hex)})`); await idle(); };
    await click(`#big5-tool-${family}`);
    assert.equal(await js(`document.getElementById('big5-${family}-replace').disabled`), false, "shape Replace is enabled");
    const unchanged = await status();
    await click(`#big5-${family}-colorize`); await click(`#big5-${family}-split`);
    await click(`#big5-${family}-right-fg`); await click('[data-draw-color="14"]');
    await click(`#big5-${family}-paint-bg`);
    await click(`#big5-${family}-replace`);
    assert.equal(await mode(), `${family}-replace`);
    assert.equal(await js(`document.getElementById('big5-tool-${family}').getAttribute('aria-pressed')`), "true");
    assert.deepEqual(await js(`['split','right-fg','right-bg','paint-fg','paint-bg'].map(id=>document.getElementById('big5-${family}-'+id).disabled)`), [true, true, true, true, true]);
    assert.deepEqual(await status(), unchanged, "mode/settings selection alone never edits");
    await choose("a2a8"); assert.equal(await mode(), `${family}-replace`, "glyph chooser preserves active Replace");
    await command({type: "place", x: 2, y: 1, bytes: [0xa2, 0xa8], attrs: [{fg: 9, bg: 1, blink: true}, {fg: 1, bg: 1, blink: false}]});
    await colors(12, 1); const before = await status();
    await pointer("mousePressed", 3, 2); await idle();
    assert.deepEqual(await status(), before, "held preview is not artwork/history");
    await pointer("mouseMoved", 7, 2); await idle();
    await pointer("mouseMoved", 3, 2); await pointer("mouseReleased", 3, 2); await idle();
    const want = structuredClone(before.state); want.cells[83].fg = 12; want.cells[83].bg = 4;
    assert.deepEqual(await state(), want, "only continuation changes, including after shrinking");
    const after = ctx(await status()); await command({type: "undo"}); assert.deepEqual(ctx(await status()), ctx(before));
    await command({type: "redo"}); assert.deepEqual(ctx(await status()), after);
    const feedback = await js(`${d.controller}.then(ui=>ui.session.snapshot().inputFeedback)`);
    assert.deepEqual(feedback.at(-1).diagnostics, [{code: "REPLACE_DARKENED", cells: 1, convertedPairs: 0}]);
    await command({type: "undo"}); await colors(12, 4); const noop = await status(); await stroke([3, 2]); assert.deepEqual(await status(), noop);
    await colors(2, 9); await stroke([3, 2]); assert.deepEqual(await status(), noop, "bright9 does not match dark1 plus Blink");
    await colors(12, 1); await stroke([3, 2], [3, 2], "right"); assert.deepEqual(await status(), noop, "no right-button replacement");
    // Literal physical-cell geometry, independent of selected glyph width.
    const cases = family === "line" ? [
        ["outline", [10, 4], [12, 4], [170, 171, 172]],
        ["outline", [12, 8], [10, 4], [170, 251, 332]]
    ] : family === "rectangle" ? [
        ["outline", [10, 4], [12, 8], [170, 171, 172, 250, 252, 330, 331, 332]],
        ["filled", [12, 8], [10, 4], [170, 171, 172, 250, 251, 252, 330, 331, 332]]
    ] : [
        ["outline", [12, 6], [14, 8], [171, 172, 173, 250, 254, 331, 332, 333]],
        ["filled", [12, 6], [10, 4], [171, 172, 173, 250, 251, 252, 253, 254, 331, 332, 333]]
    ];
    for (const hex of ["41", "a2a8"]) {
        await choose(hex); assert.equal(await mode(), `${family}-replace`); await colors(2, 0);
        for (const [style, a, b, indices] of cases) {
            if (family !== "line" && await js(`document.getElementById('big5-tool-${family}').dataset.style`) !== style) {
                const pos = await js(`(()=>{const r=document.getElementById('big5-tool-${family}').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};})()`);
                await d.mouse("mousePressed", pos, "right"); await d.mouse("mouseReleased", pos, "right"); await idle();
            }
            assert.equal(await mode(), `${family}-replace`, "style change retains Replace");
            const base = await status(), expected = structuredClone(base.state);
            for (const i of indices) expected.cells[i].bg = 2;
            await stroke(a, b); assert.deepEqual(await state(), expected, `literal ${style}/${hex} shape`);
            await command({type: "undo"}); assert.deepEqual(ctx(await status()), ctx(base));
        }
    }
    // One physical space can become an encoded pair without recolouring helper.
    await colors(12, 0); const conversion = await status(); await stroke([20, 4]);
    const converted = structuredClone(conversion.state);
    converted.cells[180] = {owner: 180, bytes: [0xa2, 0x69], fg: 12, bg: 4, blink: false};
    converted.cells[181] = {owner: 180, bytes: null, fg: 0, bg: 0, blink: false};
    assert.deepEqual(await state(), converted);
    const helperPixels = await js(`(()=>{const cs=['ice_color_container','blink_off_container'].map(id=>document.querySelector('#'+id+' canvas'));return cs.map(c=>[...c.getContext('2d').getImageData(210,40,10,20).data]);})()`);
    for (const pixels of helperPixels) assert.deepEqual(pixels, Array.from({length: 200}, () => [0, 0, 0, 255]).flat());
    await command({type: "undo"}); assert.deepEqual(ctx(await status()), ctx(conversion));
    // Primary capture, mouse fallback and wrong-button release retain one gesture.
    await colors(2, 0); const fallback = await status();
    await pointer("mousePressed", 22, 4); await idle();
    await js("(()=>{const n=document.getElementById('canvas_container'),r=n.getBoundingClientRect();n.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,buttons:1,clientX:r.left+235,clientY:r.top+45}));return true;})()"); await idle();
    await pointer("mouseReleased", 23, 4, "right", 1); await pointer("mouseMoved", 23, 4); await pointer("mouseReleased", 23, 4); await idle();
    assert.equal((await state()).cells[183].bg, 2);
    await command({type: "undo"}); assert.deepEqual(ctx(await status()), ctx(fallback));
    // Real raster scheduling gates test retirement before stale work can publish.
    const gate = `(()=>{const original=Promise.resolve;let release;const promise=new Promise(r=>release=r);window.__shapeReplaceGate={entered:false,release};Promise.resolve=function(value){if(new Error().stack.includes('/app/big5/renderer.js')){Promise.resolve=original;window.__shapeReplaceGate.entered=true;return promise;}return original.call(Promise,value);};return true;})()`;
    const enter = () => js("(async()=>{for(let i=0;i<100;i++){if(window.__shapeReplaceGate.entered)return true;await new Promise(r=>setTimeout(r,10));}throw Error('shape Replace gate not entered');})()");
    for (const action of ["mode", "roundtrip", "palette", "chooser", "geometry", "save", "release-save", "blur", "capture", ...(family === "line" ? [] : ["style"])]) {
        if (await mode() !== `${family}-replace`) await click(`#big5-${family}-replace`);
        await colors(12, 0); const base = await status();
        if (action === "capture") await js("(()=>{const n=document.getElementById('canvas_container');window.__captureTrace=[];for(const type of ['gotpointercapture','lostpointercapture'])n.addEventListener(type,e=>window.__captureTrace.push([e.type,e.isTrusted]),{once:true});n.addEventListener('pointerdown',e=>window.__shapePointer=e.pointerId,{once:true});return true;})()");
        await js(gate); await pointer("mousePressed", 24, 4); await enter();
        if (action === "release-save") await pointer("mouseReleased", 24, 4);
        if (action === "mode" || action === "roundtrip" || action === "chooser") {
            const selector = `#big5-${family}-${action === "mode" ? "colorize" : "glyph"}`;
            const selected = action === "roundtrip" ? `#big5-${family}-replace` : selector;
            const pos = await js(`(()=>{const r=document.querySelector(${JSON.stringify(selected)}).getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};})()`);
            await d.mouse("mousePressed", pos); await d.mouse("mouseReleased", pos);
            if (action === "roundtrip") { await d.mouse("mousePressed", pos); await d.mouse("mouseReleased", pos); }
        } else if (action === "style") {
            const pos = await js(`(()=>{const r=document.getElementById('big5-tool-${family}').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};})()`);
            await d.mouse("mousePressed", pos, "right"); await d.mouse("mouseReleased", pos, "right");
        } else if (action === "geometry") await js("document.getElementById('canvas_container').style.transform='translateX(10px)';true");
        else if (action === "blur") await js("window.dispatchEvent(new Event('blur'));true");
        else if (action === "capture") {
            await pointer("mouseMoved", 24, 4); // Apply pending native capture before releasing it.
            await js("(()=>{const n=document.getElementById('canvas_container');if(!n.hasPointerCapture(window.__shapePointer))throw Error('shape capture not held');n.releasePointerCapture(window.__shapePointer);return true;})()");
            await pointer("mouseMoved", 25, 4); // Deliver pending capture loss before raster resumes.
            assert.deepEqual(await js("window.__captureTrace"), [["gotpointercapture", true], ["lostpointercapture", true]]);
        }
        else await js(`${d.controller}.then(ui=>{window.__shapeReplaceAction=ui.command(${JSON.stringify(action === "palette" ? {type: "setTypingColors", fg: 6, bg: 0} : {type: "saveAs", destination: path.join(dir, "race.mb5")})});return true;})`);
        if (action === "geometry") await pointer("mouseMoved", 25, 4);
        await js("window.__shapeReplaceGate.release();true"); await idle();
        if (action === "chooser") await click("[data-chooser-cancel]");
        if (action === "geometry") await js("document.getElementById('canvas_container').style.transform='';true");
        await pointer("mouseMoved", 25, 4); await pointer("mouseReleased", 25, 4); await idle();
        assert.deepEqual(ctx(await status()), ctx(base), `${action} discards candidate rather than Draw prefix commit`);
    }
    await click(`#big5-${family}-replace`); // Return to Character.
    await click(`#big5-${family}-colorize`);
    assert.equal(await js(`document.getElementById('big5-${family}-split').getAttribute('aria-pressed')`), "true");
    assert.equal(await js(`document.getElementById('big5-${family}-right-fg').dataset.colorIndex`), "14");
    assert.equal(await js(`document.getElementById('big5-${family}-paint-bg').getAttribute('aria-pressed')`), "true");
    await click(`#big5-${family}-replace`);
    await require("./tool-controls").setEyedropperRevealInWindow(win, false);
    await click("#big5-tool-eyedropper"); await stroke([3, 2]); assert.equal(await mode(), `${family}-replace`);
    console.log("SHAPE_REPLACE_COMPLETE", family, initial.profileHash);
    win.destroy(); clearTimeout(watchdog); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
