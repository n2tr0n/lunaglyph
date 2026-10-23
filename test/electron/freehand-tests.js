const assert = require("node:assert/strict");
const {ipcRenderer} = require("electron");
const context = s => ({state: s.state, cursor: s.cursor, selection: s.selection, rectangle: s.rectangle});
async function environment() {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const event = async (type, x, y = 0, held = false, idle = true) => {
        const s = ui.session.snapshot(), rect = document.getElementById("canvas_container").getBoundingClientRect();
        await ipcRenderer.invoke("freehand_test_pointer", {type, x: Math.round(rect.left + (x + .5) * rect.width / s.state.columns),
            y: Math.round(rect.top + (y + .5) * rect.height / s.state.rows), button: "left", clickCount: 1, ...(held ? {modifiers: ["leftButtonDown"]} : {})});
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); if (idle) await ui.idle();
    };
    const tool = () => { const node = document.getElementById("big5-tool-mode"); assert.ok([...node.options].some(o => o.value === "freehand"), "Freehand is offered in the production toolbar"); node.value = "freehand"; node.dispatchEvent(new Event("change", {bubbles: true})); };
    const choose = async bytes => {
        const entries = ui.session.activeResources().profile.entries(), key = Buffer.from(bytes).toString("hex");
        const index = entries.findIndex(e => Buffer.from(e.bytes).toString("hex") === key); assert.ok(index >= 0);
        const group = document.querySelector("[data-bank-group]"); group.value = "all"; group.dispatchEvent(new Event("change", {bubbles: true}));
        document.querySelector("[data-chooser-open]").click();
        const page = document.querySelector("[data-grid-page-input]"); page.value = String(Math.floor(index / 96) + 1); page.dispatchEvent(new Event("change", {bubbles: true}));
        const entry = document.querySelector(`[data-grid-entry][data-key="${key}"]`); assert.ok(entry); assert.equal(entry.disabled, false); entry.click(); await ui.idle();
    };
    const pixels = () => [...document.querySelectorAll("#ice_color_container canvas")].flatMap(c => [...c.getContext("2d").getImageData(0, 0, c.width, c.height).data]);
    return {ui, ok, event, tool, choose, pixels};
}
async function interactions() {
    const {ui, ok, event, tool, choose, pixels} = await environment();
    assert.equal(document.getElementById("big5-tool-mode").value, "select");
    await choose([162, 98]); tool(); await ok({type: "setTypingColors", fg: 6, bg: 3});
    await ok({type: "place", x: 2, y: 0, bytes: [164, 64], attrs: [{fg: 9, bg: 4}, {fg: 14, bg: 2}]});
    const before = context(ui.session.snapshot()), beforePixels = pixels(), want = structuredClone(before);
    want.state.cells[2] = {owner: 2, bytes: [32], fg: 9, bg: 4};
    for (const x of [3, 5, 7]) { want.state.cells[x] = {owner: x, bytes: [162, 98], fg: 6, bg: 3}; want.state.cells[x + 1] = {owner: x, bytes: null, fg: 6, bg: 3}; }
    await event("mouseDown", 3); await event("mouseMove", 7, 0, true);
    assert.deepEqual(context(ui.session.snapshot()), want); assert.equal(ui.session.snapshot().freehand.changed, true);
    assert.notDeepEqual(pixels(), beforePixels, "Artwork pixels paint while held");
    await event("mouseUp", 7); assert.equal(ui.session.snapshot().freehand, null);
    assert.deepEqual(context(ui.session.snapshot()), want);
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before);
    await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), want);
    await event("mouseDown", 79); const noFit = ui.session.snapshot().state;
    await event("mouseMove", 80, 0, true); await event("mouseMove", 75, 0, true); await event("mouseUp", 75);
    assert.deepEqual(ui.session.snapshot().state, noFit, "No edge clamping or held reentry after first departure");
    const feedback = document.getElementById("big5-error"), bounds = feedback.getBoundingClientRect(), panel = document.getElementById("big5-panel").getBoundingClientRect();
    assert.ok(feedback.textContent.includes("FREEHAND_NO_FIT")); assert.ok(bounds.bottom > panel.top && bounds.top < panel.bottom && bounds.top < innerHeight, "No-fit feedback actually visible");
    await event("mouseDown", 15); await ok({type: "saveAs", destination: require("node:path").join(require("@electron/remote").app.getPath("userData"), "interaction.mb5")});
    assert.equal(ui.session.snapshot().freehand, null); assert.equal(ui.session.snapshot().dirty, false);
    await event("mouseUp", 15);
    await event("mouseDown", 21); document.querySelector("#big5-typing-palette [data-typing-color=\"7\"]").focus(); await ui.idle();
    assert.equal(ui.session.snapshot().freehand, null, "Input blur keeps and finishes drawing");
    await event("mouseUp", 21); await ok({type: "undo"});
    await choose([162,98]);tool();const oddBefore=context(ui.session.snapshot());
    await event("mouseDown",1,1);await event("mouseMove",0,1,true);await event("mouseUp",0,1);
    assert.deepEqual(ui.session.snapshot().state.cells[80],oddBefore.state.cells[80],"Odd-origin left no-fit slot is not clamped");
    assert.deepEqual(ui.session.snapshot().state.cells[81].bytes,[162,98]);await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),oddBefore);
    await choose([65]);const diagonalBefore=context(ui.session.snapshot()),diagonalWant=structuredClone(diagonalBefore);
    for(const [x,y] of [[60,1],[59,1],[58,2],[57,2],[56,3]])diagonalWant.state.cells[y*80+x]={owner:y*80+x,bytes:[65],fg:6,bg:3};
    await event("mouseDown",60,1);await event("mouseMove",56,3,true);await event("mouseUp",56,3);
    assert.deepEqual(context(ui.session.snapshot()),diagonalWant,"Trusted reverse diagonal follows literal grid path");await ok({type:"undo"});
    await queuedAndFailure({ui, ok, event, tool, choose, pixels});
    console.log("PASS: production freehand live pixels/overlap/sparse spacing/one Undo/edge departure/visible feedback/save/blur");
}
async function queuedAndFailure({ui, ok, event, tool, choose, pixels}) {
    const faults = require("./freehand-faults"), fs = require("node:fs"), path = require("node:path");
    const file = path.join(require("@electron/remote").app.getPath("userData"), "queued.mb5");
    await choose([65]); tool(); await ok({type: "setTypingColors", fg: 6, bg: 3});
    await ok({type: "saveAs", destination: file});
    for (const type of ["save", "undo", "open"]) {
        const before = context(ui.session.snapshot()), epoch = ui.session.snapshot().documentEpoch, want = structuredClone(before), gate = faults.gateRender(); faults.takeCommands();
        const y = type === "save" ? 2 : type === "undo" ? 3 : 4;
        for (const [x, row] of [[25,y],[26,y],[27,y],[28,y],[29,y],[29,y+1],[29,y+2]]) want.state.cells[row*80+x] = {owner:row*80+x,bytes:[65],fg:6,bg:3};
        await event("mouseDown", 25, y, false, false); await gate.entered;
        await event("mouseMove", 29, y, true, false); await event("mouseMove", 29, y+2, true, false);
        let received;
        const receipt = new Promise(r => { received = (e, cmd) => { if (cmd.type === type) r(); }; ipcRenderer.on("big5_command", received); });
        await ipcRenderer.invoke("freehand_test_native", {command: type === "open" ? {type, path:file,kind:"project"} : {type}, cancelOpen:type === "open"});
        await receipt; ipcRenderer.removeListener("big5_command", received);
        await event("mouseMove", 40, y+2, true, false); gate.release(); await ui.idle();
        const trace = faults.takeCommands(); assert.equal(trace.filter(c=>c === "endFreehand").length,1,"Production native barrier finalizes exactly once");
        assert.deepEqual(context(ui.session.snapshot()), type === "undo" ? before : want,"Production native command retains the admitted bent path or undoes it whole");
        if (type === "save") assert.deepEqual(JSON.parse(fs.readFileSync(file)).state,want.state);
        if (type === "open") assert.equal(ui.session.snapshot().documentEpoch,epoch,"Cancelled replacement keeps epoch and finished stroke");
        await event("mouseUp",40,y+2);
    }
    // Changes while the production pump is blocked finish the old brush before taking effect.
    for (const change of ["colours","tool","chooser"]) {
        const before = context(ui.session.snapshot()), gate = faults.gateRender();
        const row = change === "colours" ? 8 : change === "tool" ? 9 : 10;
        tool(); await event("mouseDown",25,row,false,false); await gate.entered; await event("mouseMove",29,row,true,false);
        if (change === "colours") { document.querySelector("#big5-typing-palette [data-typing-color=\"14\"]").click(); }
        else if (change === "tool") { const node=document.getElementById("big5-tool-mode");node.value="stamp";node.dispatchEvent(new Event("change",{bubbles:true})); }
        else {
            document.querySelector("[data-chooser-open]").click();
            const p=ui.session.activeResources().profile,index=p.entries().findIndex(e=>e.bytes.length===1&&e.bytes[0]===66);
            const page=document.querySelector("[data-grid-page-input]");page.value=String(Math.floor(index/96)+1);page.dispatchEvent(new Event("change",{bubbles:true}));
            document.querySelector('[data-grid-entry][data-key="42"]').click();
        }
        await event("mouseMove",40,row,true,false); gate.release(); await ui.idle();
        const want=structuredClone(before);for(let x=25;x<=29;x++)want.state.cells[row*80+x]={owner:row*80+x,bytes:[65],fg:6,bg:3};
        assert.deepEqual(context(ui.session.snapshot()),want,"Control change drains the old immutable brush, rejects later held movement");
        assert.equal(ui.session.snapshot().freehand,null);await event("mouseUp",40,row);
        await choose([65]);await ok({type:"setTypingColors",fg:6,bg:3});
    }
    // Intermediate stroke publications must not overwrite a still-pending palette pair.
    tool(); const paletteBefore = context(ui.session.snapshot()), firstBatch = faults.gateRender();
    await event("mouseDown", 25, 11, false, false); await firstBatch.entered;
    await event("mouseMove", 29, 11, true, false);
    document.querySelector('#big5-typing-palette [data-typing-color="14"]').click();
    const secondBatch = faults.gateRender(); firstBatch.release(); await secondBatch.entered;
    document.querySelector('#big5-typing-palette [data-typing-color="5"]').dispatchEvent(new MouseEvent("mousedown", {button: 2, bubbles: true}));
    secondBatch.release(); await ui.idle(); await event("mouseUp", 29, 11);
    assert.deepEqual(ui.session.snapshot().typingColors, {fg: 14, bg: 5}, "queued FG survives intermediate stroke publications before BG selection");
    const paletteWant = structuredClone(paletteBefore);
    for (let x = 25; x <= 29; x++) paletteWant.state.cells[11 * 80 + x] = {owner: 11 * 80 + x, bytes: [65], fg: 6, bg: 3};
    assert.deepEqual(context(ui.session.snapshot()), paletteWant, "pending palette changes do not recolour the admitted stroke");
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), paletteBefore);
    await ok({type: "setTypingColors", fg: 6, bg: 3});
    console.log("PASS: palette FG/BG intent survives two gated stroke batches without changing captured stroke/history");
    // A failed artwork batch keeps exactly the successful displayed prefix in state and PNG.
    tool(); const before=context(ui.session.snapshot());
    await event("mouseDown",45,1); const prefix=context(ui.session.snapshot()), prefixPixels=pixels();
    faults.failNextRender(); const failureGate = faults.gateRender();
    await event("mouseMove",49,1,true,false); await failureGate.entered;
    await event("mouseMove",55,1,true,false); failureGate.release(); await ui.idle(); await event("mouseUp",55,1);
    assert.deepEqual(context(ui.session.snapshot()),prefix);assert.equal(ui.session.snapshot().freehand,null);assert.equal(ui.session.snapshot().dirty,true);
    assert.deepEqual(pixels(),prefixPixels,"Failed batch must not restore old artwork or publish failed pixels");
    const png=await ok({type:"exportPng"}),UPNG=require("upng-js"),image=UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset,png.bytes.byteOffset+png.bytes.byteLength));
    assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])],prefixPixels,"Failure-prefix PNG equals retained displayed artwork");
    await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),before,"One Undo restores all of retained failure prefix");
    for (const interruption of ["Escape", "blur"]) {
        const base = context(ui.session.snapshot());
        await event("mouseDown", 60, 1);
        if (interruption === "Escape") await ipcRenderer.invoke("freehand_test_key", "Escape");
        else window.dispatchEvent(new Event("blur"));
        await ui.idle(); assert.equal(ui.session.snapshot().freehand, null); assert.deepEqual(ui.session.snapshot().state.cells[140].bytes, [65]);
        await event("mouseMove", 65, 1, true); await event("mouseUp", 65, 1); await ok({type:"undo"}); assert.deepEqual(context(ui.session.snapshot()),base);
    }
    console.log("PASS: production gated native Save/Undo/cancelled Open/bent drain/control changes/failure-prefix display+PNG+Undo");
}
async function authentic({rawPath, file, expected, continued = false, expectSplit = false}) {
    const {ui, ok, event, tool, choose, pixels} = await environment();
    await ok({type: "open", kind: expected ? "project" : "ansi", path: expected ? file : rawPath});
    if (expected) assert.deepEqual(ui.session.snapshot().state, expected);
    const base = ui.session.snapshot().state;
    const i = base.cells.findIndex((c, i) => c.bytes?.length === 2 && Math.floor(i / base.columns) < 4 && i % base.columns < 65 &&
        (!expectSplit || c.fg !== base.cells[i + 1].fg || c.bg !== base.cells[i + 1].bg));
    assert.ok(i >= 0, "Authentic visible two-cell content");
    if (expectSplit) assert.ok(base.cells[i].fg !== base.cells[i + 1].fg || base.cells[i].bg !== base.cells[i + 1].bg, "Authentic split workflow must overwrite a genuinely split-colour pair");
    await choose([65]); tool(); await ok({type: "setTypingColors", fg: continued ? 14 : 6, bg: 3});
    const before = context(ui.session.snapshot()), want = structuredClone(before), attrs = base.cells[i];
    want.state.cells[i] = {owner: i, bytes: [32], fg: attrs.fg, bg: attrs.bg};
    for (let k = i + 1; k <= i + 3; k++) {
        const oldOwner = base.cells[k].owner, old = base.cells[oldOwner];
        if (old.bytes.length === 2) for (let j = oldOwner; j < oldOwner + 2; j++) if (j < i + 1 || j > i + 3) want.state.cells[j] = {owner: j, bytes: [32], fg: base.cells[j].fg, bg: base.cells[j].bg};
        want.state.cells[k] = {owner: k, bytes: [65], fg: continued ? 14 : 6, bg: 3};
    }
    await event("mouseDown", i % base.columns + 1, Math.floor(i / base.columns));
    await event("mouseMove", i % base.columns + 3, Math.floor(i / base.columns), true); await event("mouseUp", i % base.columns + 3, Math.floor(i / base.columns));
    assert.deepEqual(context(ui.session.snapshot()), want, "Independent full-state ordinary/split overwrite oracle");
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before); await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), want);
    await ok({type: "saveAs", destination: file}); assert.deepEqual(JSON.parse(require("node:fs").readFileSync(file)).state, want.state);
    assert.deepEqual(want.state.source, base.source); assert.deepEqual(want.state.rendering, base.rendering);
    const png = await ok({type: "exportPng"}), UPNG = require("upng-js"), image = UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset, png.bytes.byteOffset + png.bytes.byteLength));
    assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])], pixels()); assert.equal(image.width, base.columns * 10); assert.equal(image.height, base.rows * 20);
    await ok({type: "selectRectangle", anchor: {x: 0, y: 0}, focus: {x: 3, y: 1}}); assert.equal(document.getElementById("big5-selection").hidden, false);
    assert.deepEqual((await ok({type: "exportPng"})).bytes, png.bytes);
    console.log(`PASS: authentic freehand ${continued ? "continued" : "initial"} overwrite/full-state/Undo/Redo/save/artwork-only PNG`);
    return want.state;
}
module.exports = {interactions, authentic};
