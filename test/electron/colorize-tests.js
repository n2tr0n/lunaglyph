const assert = require("node:assert/strict"), {ipcRenderer} = require("electron");
const {openChooser} = require("./chooser-controls");
const context = s => ({state: s.state, cursor: s.cursor, selection: s.selection, rectangle: s.rectangle});
async function environment() {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const event = async (type, x, y = 0, held = false, idle = true, extra = {}) => {
        const s = ui.session.snapshot(), rect = document.getElementById("canvas_container").getBoundingClientRect();
        await ipcRenderer.invoke("colorize_test_pointer", {type, x: Math.round(rect.left + (x + .5) * rect.width / s.state.columns),
            y: Math.round(rect.top + (y + .5) * rect.height / s.state.rows), button: "left", clickCount: 1, ...(held ? {modifiers: ["leftButtonDown"]} : {}), ...extra});
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); if (idle) await ui.idle();
    };
    const tool = (value = "draw-colorize", options) => require("./tool-controls").selectTool(value, options);
    const channels = (fg, bg) => require('./draw-controls').setColorizeChannels(fg, bg);
    const pixels = () => [...document.querySelectorAll("#ice_color_container canvas")].flatMap(c => [...c.getContext("2d").getImageData(0, 0, c.width, c.height).data]);
    const pngCheck = async () => {
        const png = await ok({type: "exportPng"}), UPNG = require("upng-js"), image = UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset, png.bytes.byteOffset + png.bytes.byteLength));
        const s = ui.session.snapshot().state; assert.equal(image.width, s.columns * 10); assert.equal(image.height, s.rows * 20);
        assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])], pixels()); return png.bytes;
    };
    return {ui, ok, event, tool, channels, pixels, pngCheck};
}
async function interactions() {
    const env = await environment(), {ui, ok, event, tool, channels, pixels} = env;
    assert.equal(require("./tool-controls").activeTool(), "select");
    assert.equal(document.getElementById("big5-draw-paint-fg").getAttribute('aria-pressed'), 'true');
    assert.equal(document.getElementById("big5-draw-paint-bg").getAttribute('aria-pressed'), 'false');
    assert.equal(document.getElementById("big5-colorize-channels"), null);
    await tool(); assert.equal(document.getElementById("big5-draw-controls").hidden, false);
    await ok({type: "setTypingColors", fg: 6, bg: 3});
    await ok({type: "place", x: 2, y: 0, bytes: [162, 98], attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 2}]});
    for (const [fg, bg] of [[true, false], [false, true], [true, true]]) {
        await channels(fg, bg); await ui.idle(); const before = context(ui.session.snapshot()), want = structuredClone(before), oldPixels = pixels();
        if (fg) want.state.cells[3].fg = 6; if (bg) want.state.cells[3].bg = 3;
        await event("mouseDown", 3); assert.deepEqual(context(ui.session.snapshot()), want); assert.notDeepEqual(pixels(), oldPixels, "Half pixels change while held");
        await event("mouseMove", 3, 0, true); await event("mouseUp", 3);
        await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before); await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), want);
        await ok({type: "undo"});
    }
    const noOp = context(ui.session.snapshot()); await channels(false, false); await ui.idle();
    assert.equal(ui.session.snapshot().canRedo, true);
    await event("mouseDown", 3); await event("mouseMove", 7, 0, true); await event("mouseUp", 7);
    assert.deepEqual(context(ui.session.snapshot()), noOp); assert.equal(ui.session.snapshot().canRedo, true); assert.equal(ui.session.snapshot().freehand, null);
    await channels(true, false); await ui.idle();
    const before = context(ui.session.snapshot()), want = structuredClone(before);
    for (const [x, y] of [[60,1],[59,1],[58,2],[57,2],[56,3]]) want.state.cells[y*80+x].fg = 6;
    await event("mouseDown", 60, 1); await event("mouseMove", 56, 3, true); await event("mouseUp", 56, 3);
    assert.deepEqual(context(ui.session.snapshot()), want, "Trusted reverse diagonal follows literal physical path"); await ok({type: "undo"});
    const shift = context(ui.session.snapshot()), shiftWant = structuredClone(shift); shiftWant.state.cells[3].fg = 6;
    await event("mouseDown", 3, 0, false, true, {modifiers: ["shift"]}); await event("mouseUp", 3);
    assert.deepEqual(context(ui.session.snapshot()), shiftWant, "Shift never clears bytes or other-half attributes"); await ok({type: "undo"});
    for (const extra of [{button: "right"}, {modifiers: ["alt"]}, {modifiers: ["control"]}, {modifiers: ["meta"]}]) {
        const before = context(ui.session.snapshot()); await event("mouseDown", 3, 0, false, true, extra); await event("mouseUp", 3, 0, false, true, extra);
        assert.deepEqual(context(ui.session.snapshot()), before);
    }
    await queuedAndFailure(env);
    await guardsAndInterruptions(env);
    await isolatedInputAndPanel(env);
    console.log("PASS: Colorize production defaults/channels/continuation/held pixels/no-op Redo/reverse diagonal/Shift/primary only");
}
async function queuedAndFailure({ui, ok, event, tool, channels, pixels, pngCheck}) {
    const faults = require("./freehand-faults"), path = require("node:path");
    const file = path.join(require("@electron/remote").app.getPath("userData"), "queued-colorize.ans");
    await tool(); await channels(true, false); await ok({type: "setTypingColors", fg: 6, bg: 3}); await ok({type: "saveAs", destination: file});
    for (const type of ["save", "undo", "open"]) {
        const before = context(ui.session.snapshot()), epoch = ui.session.snapshot().documentEpoch, want = structuredClone(before), gate = faults.gateRender(); faults.takeCommands();
        const y = type === "save" ? 2 : type === "undo" ? 3 : 4;
        for (const [x,row] of [[25,y],[26,y],[27,y],[28,y],[29,y],[29,y+1],[29,y+2]]) want.state.cells[row*80+x].fg = 6;
        await event("mouseDown", 25, y, false, false); await gate.entered;
        await event("mouseMove", 29, y, true, false); await event("mouseMove", 29, y+2, true, false);
        let received; const receipt = new Promise(r => { received = (e, cmd) => { if (cmd.type === type) r(); }; ipcRenderer.on("big5_command", received); });
        await ipcRenderer.invoke("colorize_test_native", {command: type === "open" ? {type, path: file, kind: "ansi"} : {type}, cancelOpen: type === "open"});
        await receipt; ipcRenderer.removeListener("big5_command", received);
        await event("mouseMove", 40, y+2, true, false); gate.release(); await ui.idle();
        assert.equal(faults.takeCommands().filter(c => c === "endColorize").length, 1);
        assert.deepEqual(context(ui.session.snapshot()), type === "undo" ? before : want);
        if (type === "save") await require("./saved-ansi.cjs").assertSavedAnsi(file, want.state, ui.session.activeResources().profile);
        if (type === "open") assert.equal(ui.session.snapshot().documentEpoch, epoch);
        await event("mouseUp", 40, y+2);
    }
    for (const [row, change] of [[8,"channels"],[9,"colours"],[10,"tool"],[11,"chooser"]]) {
        await tool(); await channels(true, false); await ok({type: "setTypingColors", fg: 6, bg: 3});
        faults.takeCommands();
        const before = context(ui.session.snapshot()), want = structuredClone(before), gate = faults.gateRender();
        for (let x = 25; x <= 29; x++) want.state.cells[row*80+x].fg = 6;
        await event("mouseDown", 25, row, false, false); await gate.entered; await event("mouseMove", 29, row, true, false);
        let channelChange;
        if (change === "channels") channelChange = channels(false, true);
        else if (change === "colours") { document.querySelector("#big5-typing-palette [data-typing-color=\"14\"]").click(); }
        else if (change === "tool") void tool("stamp", {requestOnly: true});
        else openChooser(document);
        await event("mouseMove", 40, row, true, false); gate.release(); await channelChange; await ui.idle();
        assert.equal(faults.takeCommands().filter(c => c === 'endColorize').length, 1, 'Control barrier finishes the captured stroke once');
        assert.deepEqual(context(ui.session.snapshot()), want, "Control barriers drain captured old channel settings");
        assert.equal(ui.session.snapshot().freehand, null); await event("mouseUp", 40, row);
        if (change === "chooser") document.querySelector("[data-chooser-cancel]").click();
        await tool(); await ui.idle();
        const fresh = context(ui.session.snapshot()), freshWant = structuredClone(fresh);
        if (change === "channels") freshWant.state.cells[row*80+42].bg = 3;
        else freshWant.state.cells[row*80+42].fg = change === "colours" ? 14 : 6;
        await event("mouseDown", 42, row); await event("mouseUp", 42, row); assert.deepEqual(context(ui.session.snapshot()), freshWant);
    }
    await tool(); await channels(true, false); await ok({type: "setTypingColors", fg: 6, bg: 3});
    const before = context(ui.session.snapshot()); await event("mouseDown", 45, 1);
    const prefix = context(ui.session.snapshot()), prefixPixels = pixels(); faults.failNextRender(); const gate = faults.gateRender();
    await event("mouseMove", 49, 1, true, false); await gate.entered; await event("mouseMove", 55, 1, true, false); gate.release(); await ui.idle(); await event("mouseUp", 55, 1);
    assert.deepEqual(context(ui.session.snapshot()), prefix); assert.equal(ui.session.snapshot().freehand, null); assert.equal(ui.session.snapshot().dirty, true); assert.deepEqual(pixels(), prefixPixels);
    assert.ok(document.getElementById("big5-error").textContent.includes("COLORIZE_FAILED")); await pngCheck();
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before);
    await event("mouseDown", 45, 1); await event("mouseMove", 48, 1, true); await pngCheck(); assert.equal(ui.session.snapshot().freehand, null); await event("mouseUp", 48, 1);
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before);
    console.log("PASS: Colorize gated native Save/Undo/cancelled Open/bent drain/control capture/failure-prefix display+PNG+Undo/live PNG drain");
}
async function guardsAndInterruptions({ui, ok, event, tool, channels}) {
    await tool(); await channels(true, false); await ok({type: "setTypingColors", fg: 6, bg: 3});
    const element = document.getElementById("canvas_container"); let pointerId;
    const remember = e => { pointerId = e.pointerId; }; element.addEventListener("pointerdown", remember);
    for (const [row, reason] of [[1,"outside"],[2,"blur"],[3,"escape"],[4,"cancel"],[5,"capture"]]) {
        const before = context(ui.session.snapshot()); await event("mouseDown", 65, row);
        if (reason === "outside") await event("mouseMove", 80, row, true);
        else if (reason === "blur") window.dispatchEvent(new Event("blur"));
        else if (reason === "escape") await ipcRenderer.invoke("colorize_test_pointer", {type: "keyDown", keyCode: "Escape"});
        else {
            const type = reason === "cancel" ? "pointercancel" : "lostpointercapture";
            element.dispatchEvent(new PointerEvent(type, {pointerId: 99})); await ui.idle(); assert.ok(ui.session.snapshot().freehand);
            element.dispatchEvent(new PointerEvent(type, {pointerId}));
        }
        await ui.idle(); assert.equal(ui.session.snapshot().freehand, null);
        await event("mouseMove", 69, row, true); await event("mouseUp", 69, row);
        const want = structuredClone(before); want.state.cells[row*80+65].fg = 6; assert.deepEqual(context(ui.session.snapshot()), want);
        await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before);
    }
    element.removeEventListener("pointerdown", remember);
    await ok({type: "selectAll"}); const selected = context(ui.session.snapshot());
    await event("mouseDown", 3); await event("mouseUp", 3); assert.deepEqual(context(ui.session.snapshot()), selected); await ok({type: "deselect"});
    // Native stroke IPC must remain rejected, rather than captured as an ordinary command.
    const before = context(ui.session.snapshot()), status = ui.session.snapshot();
    await ipcRenderer.invoke("colorize_test_native", {command: {type: "beginColorize", strokeId: 999, documentEpoch: status.documentEpoch, profileHash: status.state.profileHash, origin: {x: 3,y:0}, paintFg:true,paintBg:true,fg:1,bg:1}});
    await ui.idle(); assert.deepEqual(context(ui.session.snapshot()), before);
    // Replacement outcomes preserve transient choices unless activation succeeds.
    await channels(false,true);await ui.idle();await event("mouseDown",70,6);await event("mouseUp",70,6);
    const retained=context(ui.session.snapshot()),epoch=ui.session.snapshot().documentEpoch;
    const file=require("node:path").join(require("@electron/remote").app.getPath("userData"),"colorize-reopen.ans");
    await ipcRenderer.invoke("colorize_test_native",{command:{type:"open",path:file,kind:"ansi"},cancelOpen:true});await ui.idle();
    assert.deepEqual(context(ui.session.snapshot()),retained);assert.equal(ui.session.snapshot().documentEpoch,epoch);
    const assertRetained=()=>{assert.equal(require("./tool-controls").activeTool(),"draw-colorize");assert.equal(document.getElementById("big5-shape-mode"),null);assert.equal(document.getElementById("big5-draw-paint-fg").getAttribute('aria-pressed'),'false');assert.equal(document.getElementById("big5-draw-paint-bg").getAttribute('aria-pressed'),'true');};
    assertRetained();const failed=await ui.command({type:"open",path:file,kind:"ansi"});assert.equal(failed.ok,false);assert.deepEqual(context(ui.session.snapshot()),retained);assertRetained();
    await ok({type:"saveAs",destination:file});await ok({type:"open",path:file,kind:"ansi",confirm:async()=>"discard"});
    assert.equal(require("./tool-controls").activeTool(),"select");assert.equal(document.getElementById("big5-draw-paint-fg").getAttribute('aria-pressed'),'true');assert.equal(document.getElementById("big5-draw-paint-bg").getAttribute('aria-pressed'),'false');assert.equal(document.getElementById("big5-colorize-channels"),null);
    console.log("PASS: Colorize trusted departure/escape and explicitly simulated blur/cancel/capture guards/native stroke rejection");
}
async function authentic({rawPath, file, expected, continued = false, expectSplit = false}) {
    const {ui, ok, event, tool, channels, pngCheck} = await environment();
    const {assertReopenedAnsi, assertSavedAnsi} = require("./saved-ansi.cjs");
    await ok({type: "open", kind: "ansi", path: expected ? file : rawPath});
    if (expected) assertReopenedAnsi(ui.session.snapshot().state, expected);
    assert.equal(require("./tool-controls").activeTool(), "select"); assert.equal(document.getElementById("big5-draw-paint-fg").getAttribute('aria-pressed'), 'true'); assert.equal(document.getElementById("big5-draw-paint-bg").getAttribute('aria-pressed'), 'false');
    const base = ui.session.snapshot().state;
    const i = base.cells.findIndex((c,i) => c.bytes?.length === 2 && Math.floor(i/base.columns) < 4 && i%base.columns < 65 && (!expectSplit || c.fg !== base.cells[i+1].fg || c.bg !== base.cells[i+1].bg));
    assert.ok(i >= 0, "Authentic visible ordinary/genuine split content");
    if (expectSplit) assert.ok(base.cells[i].fg !== base.cells[i+1].fg || base.cells[i].bg !== base.cells[i+1].bg);
    await tool(); assert.equal(require("./tool-controls").activeTool(), "draw-colorize"); await require('./draw-controls').changeDrawingControl('big5-drawing-split', false); await channels(true, false); await ok({type: "setTypingColors", fg: continued ? 14 : 6, bg: continued ? 5 : 3});
    const before = context(ui.session.snapshot()), want = structuredClone(before), x = i%base.columns, y = Math.floor(i/base.columns);
    want.state.cells[i+1].fg = continued ? 14 : 6;
    await event("mouseDown", x+1,y); await event("mouseUp", x+1,y); assert.deepEqual(context(ui.session.snapshot()), want);
    await ok({type:"undo"}); assert.deepEqual(context(ui.session.snapshot()),before); await ok({type:"redo"}); assert.deepEqual(context(ui.session.snapshot()),want);
    await channels(false,true); await ui.idle(); const bgBefore = context(ui.session.snapshot()); want.state.cells[i].bg = continued ? 5 : 3;
    await event("mouseDown",x,y); await event("mouseUp",x,y); assert.deepEqual(context(ui.session.snapshot()),want);
    await ok({type:"undo"}); assert.deepEqual(context(ui.session.snapshot()),bgBefore); await ok({type:"redo"}); assert.deepEqual(context(ui.session.snapshot()),want);
    for (let k=0;k<base.cells.length;k++) { assert.deepEqual(want.state.cells[k].bytes,base.cells[k].bytes); assert.equal(want.state.cells[k].owner,base.cells[k].owner); }
    await ok(expected ? {type:"save"} : {type:"saveAs",destination:file});
    await assertSavedAnsi(file, want.state, ui.session.activeResources().profile);
    assert.deepEqual(want.state.source,base.source); assert.deepEqual(want.state.rendering,base.rendering);
    const png = await pngCheck(); await ok({type:"selectRectangle",anchor:{x:0,y:0},focus:{x:3,y:1}}); assert.equal(document.getElementById("big5-selection").hidden,false);
    assert.deepEqual(await pngCheck(),png);
    console.log(`PASS: authentic Colorize ${continued ? "continued" : "initial"} physical FG/BG halves/exact bytes/Undo/Redo/save/artwork-only PNG`);
    return want.state;
}
module.exports = {interactions, authentic};

// Isolated component guard/cancellation coverage; not production native lifecycle proof.
async function isolatedInputAndPanel({ui}) {
    const {createSession} = require("../../app/big5/session"), {bindInput} = require("../../app/big5/input");
    const {profile, rendering} = require("../big5/helpers"), p = profile(), options = {}, saved = [];
    const s = createSession({profile:p,rendering:rendering(),ansiDefaults:{},io:{async saveAnsi({state,destination}){saved.push(state);return {path:destination,canonicalPath:destination};}},
        renderer:{glyphStatus(){throw Error("No Colorize brush glyph lookup");},async render(){if(options.gate){options.started();await options.gate;}return {};}}});
    const element = document.createElement("div"); element.style.cssText="position:absolute;left:0;top:0;width:800px;height:460px;z-index:99999"; document.body.appendChild(element);
    let blocked=false, tool="draw-colorize"; const choice={profileHash:p.fingerprint,paintFg:true,paintBg:false,fg:6,bg:3};
    const commands=[];
    const input=bindInput({element,snapshot:s.snapshot,command:cmd=>{commands.push(cmd.type);return s.dispatch(cmd);},getTool:()=>tool,getColorizeChoice:()=>choice,artworkInputBlocked:()=>blocked});
    const event=async(type,x,held=false)=>{await ipcRenderer.invoke("colorize_test_pointer",{type,x:x*10+5,y:5,button:"left",clickCount:1,...(held?{modifiers:["leftButtonDown"]}:{})});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));};
    try {
        await s.dispatch({type:"place",x:20,y:0,bytes:[66]});await s.dispatch({type:"undo"});
        for(const paintFg of [false,true]){
            choice.paintFg=paintFg;choice.paintBg=false;const base=context(s.snapshot());commands.length=0;
            element.dispatchEvent(new MouseEvent("mousedown",{button:0,buttons:1,clientX:35,clientY:5}));await input.idle();
            assert.deepEqual(context(s.snapshot()),base,"Legacy mousedown must not select in Colorize");
            assert.equal(s.snapshot().dirty,false);assert.equal(s.snapshot().canRedo,true);assert.equal(s.snapshot().freehand,null);assert.deepEqual(commands,[]);
        }
        const before=context(s.snapshot());await event("mouseDown",3);await input.idle();choice.fg=1;choice.paintFg=false;choice.paintBg=true;
        await event("mouseMove",7,true);await input.idle();await event("mouseUp",7);await input.idle();
        const want=structuredClone(before);for(let x=3;x<=7;x++)want.state.cells[x].fg=6;assert.deepEqual(context(s.snapshot()),want);await s.dispatch({type:"undo"});
        Object.assign(choice,{paintFg:true,paintBg:false,fg:6});
        let release;options.gate=new Promise(r=>{release=r;});const reached=new Promise(r=>{options.started=r;});
        await event("mouseDown",25);await reached;await event("mouseMove",29,true);await event("mouseUp",29);await event("mouseDown",35);
        const saving=input.finishFreehand().then(()=>s.dispatch({type:"saveAs",destination:"/rapid.ans"}));options.gate=null;release();
        const result=await saving;assert.equal(result.ok,true,JSON.stringify(result));await input.idle();await event("mouseUp",35);
        const rapid=structuredClone(before.state);for(let x=25;x<=29;x++)rapid.cells[x].fg=6;assert.deepEqual(saved.at(-1),rapid,"Rapid press cannot steal terminal drain");
        const rect=element.getBoundingClientRect();const simulated=(type,id,x,buttons=1)=>element.dispatchEvent(new PointerEvent(type,{button:0,buttons,pointerId:id,pointerType:"mouse",clientX:rect.left+x*10+5,clientY:rect.top+25}));
        simulated("pointerdown",17,40);await input.idle();element.dispatchEvent(new MouseEvent("mousemove",{buttons:1,clientX:rect.left+435,clientY:rect.top+25}));await input.idle();
        const fallback=context(s.snapshot());simulated("pointermove",17,43);await input.idle();assert.deepEqual(context(s.snapshot()),fallback);
        for(let x=40;x<=43;x++)assert.equal(s.snapshot().state.cells[80+x].fg,6);
        simulated("lostpointercapture",99,43);await input.idle();assert.ok(s.snapshot().freehand);simulated("lostpointercapture",17,43);await input.idle();assert.equal(s.snapshot().freehand,null);
        const base=context(s.snapshot());blocked=true;await event("mouseDown",50);await event("mouseUp",50);await input.idle();assert.deepEqual(context(s.snapshot()),base);blocked=false;
        input.focus();[...document.querySelectorAll("#big5-text-input")].at(-1).dispatchEvent(new CompositionEvent("compositionstart"));await input.idle();
        await event("mouseDown",50);await event("mouseUp",50);await input.idle();assert.deepEqual(context(s.snapshot()),base);
        input.dispose();simulated("pointerdown",18,55);await input.idle();assert.deepEqual(context(s.snapshot()),base);
    } finally {input.dispose();element.remove();}
    const {createPanel}=require("../../app/big5/panel"), bundle=ui.session.activeResources();
    const panel=createPanel({profile:bundle.profile,rendering:bundle.rendering,renderer:{...bundle.renderer,glyphStatus:()=>({available:false,reason:"MISSING_GLYPH"})},command:()=>Promise.resolve({ok:true})});
    const root=[...document.querySelectorAll("#big5-panel")].at(-1), status=ui.session.snapshot(); panel.update(status);
    assert.equal(panel.getStampChoice(),null);assert.deepEqual(panel.getColorizeChoice(),{profileHash:bundle.profile.fingerprint,paintFg:true,paintBg:false,fg:status.typingColors.fg,bg:status.typingColors.bg});
    await require("./tool-controls").selectTool("draw-colorize", {root, toolboxRoot: [...document.querySelectorAll("#big5-toolbox")].at(-1), idle: () => panel.idle()});
    assert.equal(panel.getTool(), "draw-colorize");
    await require('./draw-controls').setColorizeChannels(false,true,{root,idle:()=>panel.idle()});
    panel.update({...status,documentEpoch:status.documentEpoch+1});assert.equal(panel.getTool(),"select");
    assert.equal(root.querySelector("#big5-draw-paint-fg").getAttribute('aria-pressed'),'true');assert.equal(root.querySelector("#big5-draw-paint-bg").getAttribute('aria-pressed'),'false');assert.equal(root.querySelector("#big5-colorize-channels"),null);
    assert.equal((await ui.command({type:"selectRectangle",anchor:{x:0,y:0},focus:{x:3,y:1}})).ok,true);
    panel.update(ui.session.snapshot());assert.equal(panel.getColorizeChoice(),null);
    assert.equal((await ui.command({type:"beginCopyBlock"})).ok,true);
    panel.update(ui.session.snapshot());assert.equal(panel.getColorizeChoice(),null);
    assert.equal((await ui.command({type:"cancelPreview"})).ok,true);await ui.command({type:"deselect"});
    for(const next of [{...status,closed:true},{...status,blockedReasons:["missing"]}]){panel.update(next);assert.equal(panel.getColorizeChoice(),null);}
    panel.update(status);panel.dispose();assert.equal(panel.getColorizeChoice(),null);
    console.log("PASS: isolated Colorize frozen settings/rapid drain/simulated fallback+duplicate/capture/quarantine/disposal and panel no-glyph guards");
}
