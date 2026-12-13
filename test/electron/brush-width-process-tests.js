const assert = require("node:assert/strict"), path = require("node:path"), fs = require("node:fs");
const {app, BrowserWindow} = require("electron");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const dir = fs.mkdtempSync("/tmp/opencode/brush-width-");
app.setPath("userData", path.join(dir, "user"));
const watchdog = setTimeout(() => { console.error("Brush width timeout"); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const Module = require("node:module"), load = Module._load;
    Module._load = function(request, parent, ...args) {
        const result = load.call(this, request, parent, ...args);
        if (request !== "electron" || parent?.filename !== path.resolve("app/window.js")) return result;
        return {...result, BrowserWindow: class extends BrowserWindow {
            constructor(options) { super({...options, webPreferences: {...options.webPreferences, preload: path.resolve(__dirname, "freehand-fault-preload.js")}}); }
        }};
    };
    let main;
    try { main = require("../../app/moebius"); } finally { Module._load = load; }
    const win = await main.new_document_window({backend:"big5",configPath:path.resolve("app/big5/data/default-config.json")});
    win.setContentSize(1548, 950); win.show(); win.focus();
    const d = await require("./half-block-driver").createDriver(win);
    const {js, idle, state, status, command, click, frame, pointer} = d;
    const value = () => js("Number(document.getElementById('big5-draw-brush-number')?.textContent)");
    const change = async delta => { await click(`#big5-draw-brush-${delta > 0 ? "larger" : "smaller"}`); };
    const size = async n => { while (await value() !== n) await change(n > await value() ? 1 : -1); };
    const choose = async key => {
        await click("#big5-draw-glyph");
        await js(`require(${JSON.stringify(path.resolve("test/electron/chooser-controls.js"))}).commitCollection('all',document,${JSON.stringify(key)})`);
        await idle(); await frame();
    };
    const stroke = async (x,y,ex=x,ey=y) => {
        await pointer("mousePressed",x,y*2);
        if (ex!==x || ey!==y) await pointer("mouseMoved",ex,ey*2);
        await pointer("mouseReleased",ex,ey*2); await idle();
    };
    const context = s => ({state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle});
    // Literal target axes are independent of production footprint/path helpers.
    const expectPaint = (before, xs, ys, bytes, attrs=[{fg:6,bg:3,blink:false}]) => {
        const want = structuredClone(context(before));
        for (const y of ys) for (const x of xs) {
            const i = y*want.state.columns+x;
            want.state.cells[i] = {owner:i,bytes:[...bytes],...attrs[0]};
            if (bytes.length===2) want.state.cells[i+1] = {owner:i,bytes:null,...(attrs[1] || attrs[0])};
        }
        return want;
    };
    await idle(); await click("#big5-tool-draw");
    const modeAt=process.argv.indexOf("--mode-family");
    if(modeAt>=0){
        const family=process.argv[modeAt+1];assert.ok(["colorize","replace","blink","half-block"].includes(family));
        await require("./brush-width-mode-checks").run(d,{family});
        win.destroy();clearTimeout(watchdog);app.exit(0);return;
    }
    const safetyAt=process.argv.indexOf("--mode-safety");
    if(safetyAt>=0){
        const family=process.argv[safetyAt+1];assert.ok(["replace","half-block"].includes(family));
        await require("./brush-width-safety-checks").run(d,{family,dir});
        win.destroy();clearTimeout(watchdog);app.exit(0);return;
    }
    assert.equal(await value(), 1, "Draw exposes default brush width one");
    const baseline = await status();
    assert.equal(await js("!!document.querySelector('#big5-draw-brush-size input, #big5-draw-brush-size [contenteditable=true], #big5-draw-brush-size [role=spinbutton]')"),false);
    assert.equal(await js("document.getElementById('big5-draw-brush-smaller').disabled"),true);
    await js("document.getElementById('big5-draw-brush-larger').focus()");
    win.webContents.sendInputEvent({type:"keyDown",keyCode:"Return"});
    win.webContents.sendInputEvent({type:"char",keyCode:"\r"});
    win.webContents.sendInputEvent({type:"keyUp",keyCode:"Return"});
    await frame(); await idle(); assert.equal(await value(),2,"keyboard activates the arrow, not artwork typing");
    await size(9);
    await js("document.getElementById('big5-draw-brush-larger').click()"); await idle();
    assert.equal(await value(),9); assert.equal(await js("document.getElementById('big5-draw-brush-larger').disabled"),true);
    await size(1); await js("document.getElementById('big5-draw-brush-smaller').click()"); await idle(); assert.equal(await value(),1);
    assert.deepEqual(await status(),baseline,"size changes alone leave artwork, context, dirty and history unchanged");
    await size(3);
    for (const mode of ["colorize","replace","blink","half-block"]) {
        await click(`#big5-draw-${mode}`); assert.equal(await value(),3);
        assert.equal(await js("['smaller','larger'].every(k=>!document.getElementById('big5-draw-brush-'+k).disabled)"),true,"all Draw modes share the enabled width selector");
        await click("#big5-tool-draw");
    }
    await click("#big5-tool-select"); await click("#big5-tool-draw"); assert.equal(await value(),3);
    await click("#big5-draw-glyph");
    assert.equal(await js("document.getElementById('big5-draw-brush-larger').disabled"),true,"chooser blocks sizing");
    await js("document.getElementById('big5-draw-brush-larger').click()"); await click("[data-chooser-cancel]"); assert.equal(await value(),3);
    await choose("41"); await command({type:"setTypingColors",fg:6,bg:3});
    for (const [n,x,y,xs,ys] of [
        [2,10,4,[9,10],[3,4]], [3,10,4,[9,10,11],[3,4,5]],
        [9,10,5,[6,7,8,9,10,11,12,13,14],[1,2,3,4,5,6,7,8,9]],
        [3,0,0,[0,1],[0,1]], [3,79,22,[78,79],[21,22]],
        [3,79,0,[78,79],[0,1]], [3,0,22,[0,1],[21,22]]
    ]) {
        await size(n);
        const before = await status(); await stroke(x,y); const after = await status();
        assert.deepEqual(context(after),expectPaint(before,xs,ys,[65]),`ASCII size${n} click and edge footprint`);
        // Leave a redo branch above the painted footprint, then repeat it exactly.
        await command({type:"place",x:60,y:15,bytes:[66],attrs:[{fg:7,bg:0}]});
        const withMarker=await status();
        await command({type:"undo"}); await stroke(x,y);
        assert.deepEqual(context(await status()),context(after),"identical footprint is a no-op");
        assert.equal((await status()).canRedo,true,"no-op footprint retains Redo");
        await command({type:"redo"}); assert.deepEqual(context(await status()),context(withMarker));
        await command({type:"undo"}); await command({type:"undo"});
        assert.deepEqual(context(await status()),context(before));
    }
    await choose("a2cc"); await size(2);
    let before = await status(); await stroke(11,4);
    assert.deepEqual(context(await status()),expectPaint(before,[9,11],[3,4],[162,204]));
    await command({type:"undo"});
    await size(3); await click("#big5-drawing-split");
    await click("#big5-drawing-right-fg"); await click('[data-draw-color="3"]');
    await click("#big5-drawing-right-bg"); await click('[data-draw-color="6"]');
    const splitAttrs=[{fg:6,bg:3,blink:false},{fg:3,bg:6,blink:false}];
    before = await status(); await stroke(11,4,7,4);
    assert.deepEqual(context(await status()),expectPaint(before,[5,7,9,11,13],[3,4,5],[162,204],splitAttrs),"reverse odd-origin Big5 drag tiles whole characters");
    await command({type:"undo"}); assert.deepEqual(context(await status()),context(before));
    await command({type:"redo"}); await command({type:"undo"});
    before = await status(); await stroke(1,0,0,0);
    assert.deepEqual(context(await status()),expectPaint(before,[1,3],[0,1],[162,204],splitAttrs),"left clipping does not rephase pairs");
    await command({type:"undo"});
    before = await status(); await stroke(79,22);
    assert.deepEqual(context(await status()),expectPaint(before,[77],[21,22],[162,204],splitAttrs),"right-edge partial pairs skipped");
    await command({type:"undo"});
    await size(9); before = await status(); await stroke(20,6);
    assert.deepEqual(context(await status()),expectPaint(before,[12,14,16,18,20,22,24,26,28],[2,3,4,5,6,7,8,9,10],[162,204],splitAttrs));
    await command({type:"undo"});
    // Existing whole-owner overwrite cleanup may blank the unbrushed old half.
    await choose("41"); await size(2);
    await command({type:"place",x:8,y:3,bytes:[164,64],attrs:[{fg:9,bg:4},{fg:14,bg:2}]});
    before = await status(); await stroke(10,4);
    const cleanupWant=expectPaint(before,[9,10],[3,4],[65]);
    cleanupWant.state.cells[3*80+8]={owner:3*80+8,bytes:[32],fg:9,bg:4,blink:false};
    assert.deepEqual(context(await status()),cleanupWant); await command({type:"undo"});
    console.log("PASS brush width native selector, bounds, keyboard, mode/chooser guards, literal ASCII/Big5/Split footprints, edges and history");

    // Gate only rendering: real command admission, paths, planners and history stay active.
    await size(3); before = await status();
    await js("window.brushGate=require(" + JSON.stringify(path.resolve("test/electron/freehand-faults.js")) + ").gateRender();void 0");
    await pointer("mousePressed",30,12); await js("window.brushGate.entered");
    await pointer("mouseMoved",35,12); await pointer("mouseReleased",35,12);
    await js("document.getElementById('big5-draw-brush-larger').click()");
    await pointer("mouseMoved",45,12,"left",1);
    await js("window.brushGate.release()"); await idle();
    assert.equal(await value(),4);
    assert.deepEqual(context(await status()),expectPaint(before,[29,30,31,32,33,34,35,36],[5,6,7],[65]),"pending release drains captured size3 even when next size is4");
    await command({type:"undo"}); assert.deepEqual(context(await status()),context(before));
    // Pending arrow intent cannot land after a competing tool intent.
    await size(3);
    await js("window.brushGate=require(" + JSON.stringify(path.resolve("test/electron/freehand-faults.js")) + ").gateRender();void 0");
    await pointer("mousePressed",30,12); await js("window.brushGate.entered");
    await js("document.getElementById('big5-draw-brush-larger').click();document.getElementById('big5-tool-select').click()");
    await js("window.brushGate.release()"); await idle(); await pointer("mouseReleased",30,12); await idle();
    await click("#big5-tool-draw"); assert.equal(await value(),3,"stale arrow cannot override newer tool intent");
    await command({type:"undo"});
    await size(9); before=await status();
    await js("require(" + JSON.stringify(path.resolve("test/electron/freehand-faults.js")) + ").takeCommands();window.brushGate=require(" + JSON.stringify(path.resolve("test/electron/freehand-faults.js")) + ").gateRender();void 0");
    await pointer("mousePressed",10,20); await js("window.brushGate.entered");
    await pointer("mouseMoved",40,20); await pointer("mouseReleased",40,20);
    await js("document.getElementById('big5-draw-brush-smaller').click();window.brushGate.release()");
    await idle();
    assert.equal(await value(),8);
    assert.deepEqual(context(await status()),expectPaint(before,Array.from({length:39},(_,i)=>i+6),[6,7,8,9,10,11,12,13,14],[65]),"large footprint drains multiple batches with original size");
    const trace=await js("require(" + JSON.stringify(path.resolve("test/electron/freehand-faults.js")) + ").takeCommands()");
    assert.ok(trace.filter(t=>t==="extendFreehand").length>=3,"test crosses bounded command batches");
    assert.equal(trace.filter(t=>t==="endFreehand").length,1);
    await command({type:"undo"}); assert.deepEqual(context(await status()),context(before));
    await size(3);
    win.webContents.send("big5_command",{type:"showSettings"}); await frame(); await idle(); await frame();
    assert.equal(await js("!!document.getElementById('big5-settings-modal')"),true);
    assert.equal(await js("document.getElementById('big5-draw-brush-larger').disabled"),true,"settings modal blocks sizing");
    await js("document.getElementById('big5-draw-brush-larger').click()");
    await click("[data-settings-close]"); assert.equal(await value(),3);

    const file=path.join(dir,"width.mb5");
    await command({type:"saveAs",destination:file});
    const original=fs.readFileSync(file,"utf8"), blocked=JSON.parse(original);
    await js("window.brushGate=require(" + JSON.stringify(path.resolve("test/electron/freehand-faults.js")) + ").gateRender();void 0");
    await pointer("mousePressed",30,20); await js("window.brushGate.entered");
    await pointer("mouseMoved",34,20);
    await js(`${d.controller}.then(ui=>{window.widthOpen=ui.command({type:"open",kind:"project",path:${JSON.stringify(file)},confirm:async()=>"discard"});return true})`);
    await pointer("mouseMoved",45,20); await js("window.brushGate.release()"); await js("window.widthOpen.then(r=>r.ok)"); await idle();
    await pointer("mouseReleased",45,20);
    assert.deepEqual(await state(),require("../../app/big5/project").decodeProject(Buffer.from(original)).state,"document replacement cannot receive an old larger-brush tail");
    await click("#big5-tool-draw"); assert.equal(await value(),3);
    blocked.state.rendering.fontHash="1".repeat(64);
    const missing=path.join(dir,"missing-font.mb5"); fs.writeFileSync(missing,JSON.stringify(blocked));
    await js("window.widthOldPanel=document.getElementById('big5-panel');void 0");
    await command({type:"open",kind:"project",path:missing});
    assert.equal(await js("document.getElementById('big5-draw-brush-larger').disabled"),true,"blocked resources disable width controls");
    await command({type:"open",kind:"project",path:file}); await click("#big5-tool-draw");
    assert.equal(await value(),3,"Open/resource replacement preserves window-local width");
    assert.equal(await js("window.widthOldPanel!==document.getElementById('big5-panel')"),true,"test actually recreated panel");
    assert.equal(fs.readFileSync(file,"utf8"),original,"sizing does not rewrite saved artwork");
    const other=await main.new_document_window({backend:"big5",configPath:path.resolve("app/big5/data/default-config.json")});
    await other.webContents.executeJavaScript(`${d.controller}.then(async ui=>{await ui.idle();document.getElementById('big5-tool-draw').click();await ui.idle()})`);
    assert.equal(await other.webContents.executeJavaScript("document.getElementById('big5-draw-brush-number').textContent"),"1","new window does not inherit width");
    other.destroy(); win.focus();
    console.log("PASS brush width captured batches, stale intents, blocked/resource replacement, Open and independent new-window default");

    for (const width of [1200,800,533]) for (const zoom of [1,1.5]) for (const dark of [false,true]) {
        win.webContents.setZoomFactor(zoom); win.setContentSize(Math.round((width+348)*zoom),950);
        await js(`document.body.classList.toggle('dark',${dark})`); await frame(); await frame();
        const layout=await js(`(()=>{
            const bar=document.getElementById('big5-draw-controls'),selector=document.getElementById('big5-draw-brush-size'),panel=document.getElementById('big5-panel');
            const r=selector.getBoundingClientRect(),b=bar.getBoundingClientRect(),t=document.getElementById('toolbar').getBoundingClientRect(),a=document.getElementById('viewport').getBoundingClientRect();
            const children=[...bar.children].map(n=>n.getBoundingClientRect()),others=children.slice(0,-1);
            const rows=[];
            for(const o of [...children].sort((a,b)=>a.top-b.top)){
                const row=rows.find(row=>o.top<row.bottom&&o.bottom>row.top);
                if(row){row.items.push(o);row.top=Math.min(row.top,o.top);row.bottom=Math.max(row.bottom,o.bottom);}
                else rows.push({top:o.top,bottom:o.bottom,items:[o]});
            }
            const rowCenters=rows.map(row=>({left:Math.min(...row.items.map(o=>o.left)),right:Math.max(...row.items.map(o=>o.right))}));
            const sameRow=others.filter(o=>r.top<o.bottom&&r.bottom>o.top);
            const css=getComputedStyle(document.getElementById('big5-draw-brush-number'));
            return {overflow:panel.scrollWidth>panel.clientWidth,right:r.right,barRight:b.right,toolbarRight:t.right,
                overlap:others.some(o=>r.left<o.right&&r.right>o.left&&r.top<o.bottom&&r.bottom>o.top),
                barCenter:(b.left+b.right)/2,rowCenters:rowCenters.map(row=>(row.left+row.right)/2),
                selectorTrailing:sameRow.length===0||r.left>=Math.max(...sameRow.map(o=>o.right))-1,
                selectorGap:sameRow.length>0?r.left-Math.max(...sameRow.map(o=>o.right)):null,
                below:a.top>=t.bottom-1,font:css.fontFamily,fontSize:css.fontSize,color:css.color,
                leftArrow:getComputedStyle(document.getElementById('big5-draw-brush-smaller')).backgroundImage,
                height:t.height,barWidth:b.width,toolbarWidth:t.width};
        })()`);
        assert.equal(layout.overflow,false,JSON.stringify(layout)); assert.equal(layout.overlap,false,JSON.stringify(layout));
         assert.ok(layout.rowCenters.every(center=>Math.abs(center-layout.barCenter)<2),JSON.stringify(layout));
         assert.equal(layout.selectorTrailing,true,JSON.stringify(layout));
         if(layout.selectorGap!==null)assert.ok(Math.abs(layout.selectorGap-8)<2,JSON.stringify(layout));
        assert.ok(layout.right<=layout.toolbarRight,JSON.stringify(layout)); assert.equal(layout.below,true,JSON.stringify(layout));
        assert.match(layout.font,/MoeB5ius Bank Numerals/); assert.equal(layout.fontSize,"18px"); assert.match(layout.leftArrow,/arrow_left.png/);
        if(width===1200)assert.equal(layout.height,58,JSON.stringify(layout));
    }
    win.webContents.setZoomFactor(1); await frame();
    for (const family of ["line","rectangle","ellipse"]) {
        await click(`#big5-tool-${family}`);
        assert.equal(await js(`!!document.querySelector('#big5-${family}-controls #big5-draw-brush-size')`),false);
    }
     console.log("PASS brush width both themes, 1200/800/533 CSS widths, 100/150% zoom, centered compact rows and unchanged shape bars");
    win.destroy(); clearTimeout(watchdog); app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
