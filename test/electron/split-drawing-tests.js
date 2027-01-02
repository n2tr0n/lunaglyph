const assert = require("node:assert/strict"), {ipcRenderer} = require("electron");
const {openChooser} = require("./chooser-controls");
const pairs = [{fg: 12, bg: 1}, {fg: 3, bg: 6}];
const context = s => ({state: s.state, cursor: s.cursor, selection: s.selection, rectangle: s.rectangle});
async function environment() {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const $ = id => document.getElementById(id);
    const ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const change = async (id, value, idle = true) => {
        if (id.startsWith('big5-drawing-')) return require('./draw-controls').changeDrawingControl(id, value, {idle: () => ui.idle(), wait: idle});
        const node = $(id); assert.ok(node, `${id} offered in production toolbar`);
        if (node.type === "checkbox") node.checked = value; else node.value = String(value);
        node.dispatchEvent(new Event("change", {bubbles: true})); if (idle) await ui.idle();
    };
    const event = async (type, x, y = 0, held = false, idle = true) => {
        const s = ui.session.snapshot(), rect = $("canvas_container").getBoundingClientRect();
        await ipcRenderer.invoke("split_drawing_pointer", {type, x: Math.round(rect.left + (x + .5) * rect.width / s.state.columns),
            y: Math.round(rect.top + (y + .5) * rect.height / s.state.rows), button: "left", clickCount: 1, ...(held ? {modifiers: ["leftButtonDown"]} : {})});
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); if (idle) await ui.idle();
    };
    const choose = async bytes => {
        const key = Buffer.from(bytes).toString("hex");
        const {profile, renderer, rendering} = ui.session.activeResources();
        const {builtInBank, createCharacterCatalog} = require("../../app/big5/character-banks");
        const entries = builtInBank(createCharacterCatalog({profile, glyphStatus: renderer.glyphStatus, rendering}), "all");
        const index = entries.findIndex(entry => entry.key === key);
        assert.ok(index >= 0); await require("./chooser-controls").openChooserReady(); require("./chooser-controls").selectCollection("all");
        const page = document.querySelector("[data-grid-page-input]"); page.value = String(Math.floor(index / 96) + 1); page.dispatchEvent(new Event("change", {bubbles: true}));
        const entry = document.querySelector(`[data-grid-entry][data-key="${key}"]`); assert.ok(entry); assert.equal(entry.disabled, false); entry.click(); await ui.idle();
    };
    const {selectTool: tool} = require("./tool-controls");
    const controls = () => [require('./draw-controls').splitEnabled(), ...['fg','bg'].map(k => String(ui.session.snapshot().typingColors[k])), ...['fg','bg'].map(k => require('./draw-controls').rightIndex(k))];
    const colours = async (attrs = pairs) => {
        await change("big5-drawing-split", true);
        for (const [side, a] of [["left", attrs[0]], ["right", attrs[1]]]) for (const channel of ["fg", "bg"]) await change(`big5-drawing-${side}-${channel}`, a[channel]);
    };
    const checkPreview = async (bytes, attrs) => {
        await ui.idle();
        const tool = require('./tool-controls').activeTool(), family = tool.split('-')[0];
        if (!['freehand','stamp','line','rectangle','ellipse'].includes(family)) return;
        const actual = $(`big5-${['freehand','stamp'].includes(family) ? 'draw' : family}-glyph-preview`).firstChild;
        const resources = ui.session.activeResources(), expected = await resources.renderer.renderGlyph({bytes, attrs, rendering: resources.rendering});
        assert.deepEqual([...actual.getContext('2d').getImageData(0,0,actual.width,actual.height).data], [...expected.canvas.getContext('2d').getImageData(0,0,expected.canvas.width,expected.canvas.height).data], 'actual chosen glyph preview uses captured per-cell attributes');
    };
    return {ui, $, ok, event, change, tool, choose, controls, colours, checkPreview};
}

async function interactions() {
    const e = await environment(), {ui, $, ok, event, change, tool, choose, controls, colours, checkPreview} = e;
    assert.ok($("big5-draw-controls"), "Dedicated drawing controls exist");
    assert.equal($("big5-draw-controls").hidden, true); assert.deepEqual(controls(), [false, "7", "0", "7", "0"]);
    await choose([162, 98]); await tool("stamp"); await colours(); await checkPreview([162, 98], pairs);
    assert.equal($("big5-draw-controls").hidden, false); const settings = controls(), before = context(ui.session.snapshot());
    await event("mouseDown", 10); await event("mouseUp", 10);
    const want = structuredClone(before); want.state.cells[10] = {blink: false, owner: 10, bytes: [162, 98], fg: 12, bg: 1}; want.state.cells[11] = {blink: false, owner: 10, bytes: null, fg: 3, bg: 6};
    assert.deepEqual(context(ui.session.snapshot()), want, "Unified Draw click uses both split pairs exactly once");
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before); await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), want);
    await tool("select"); await ok({type: "select", x: 11, y: 0}); assert.deepEqual(controls(), settings);
    const {activeTool} = require("./tool-controls");
    const bank = $("big5-bank-host");
    const selectedGlyph = () => bank.querySelector("[data-glyph].chosen")?.dataset.key;
    await choose([65]);
    for (const half of [11, 10]) {
        await tool("stamp"); await tool("eyedropper");
        const beforeSample = ui.session.snapshot();
        await event("mouseDown", half); await event("mouseUp", half);
        assert.equal(activeTool(), "select");
        assert.equal(selectedGlyph(), "a262");
        assert.deepEqual(ui.session.snapshot(), beforeSample, "sampling does not change artwork or history");
    }
    bank.querySelector("[data-glyph].chosen").closest("[data-bank-slot]").querySelector("[data-slot-label]").click();
    const chooser = require("./chooser-controls");
    await chooser.openChooserReady(bank);
    chooser.toggleFavourite("a262", bank);
    await ui.idle();
    chooser.commitCollection("personal:favourites", bank, "a262");
    await ui.idle();
    await tool("eyedropper"); await event("mouseDown", 11); await event("mouseUp", 11);
    assert.equal(selectedGlyph(), "a262");
    assert.equal(bank.querySelector("[data-bank-group]").value, "personal:favourites", "the visible Favorites bank is retained");
    await choose([65]);
    const pageBefore = bank.querySelector("[data-bank-page-input]").value;
    await require("./tool-controls").setEyedropperReveal(ui, false);
    await tool("stamp"); await tool("eyedropper"); await event("mouseDown", 11); await event("mouseUp", 11);
    assert.equal(activeTool(), "freehand");
    assert.equal(selectedGlyph(), "41");
    assert.equal(bank.querySelector("[data-bank-page-input]").value, pageBefore);
    await revealWithNamedBank(ui);
    assert.deepEqual(controls(), [true, '12', '1', '3', '6']); await checkPreview([162, 98], pairs);
    await colours();
    await tool("freehand"); const freeBefore = context(ui.session.snapshot());
    await event("mouseDown", 3, 1); await event("mouseMove", 7, 1, true); await event("mouseUp", 7, 1);
    for (const x of [3, 5, 7]) assert.deepEqual(ui.session.snapshot().state.cells.slice(80 + x, 82 + x), [{blink: false, owner: 80 + x, bytes: [162, 98], fg: 12, bg: 1}, {blink: false, owner: 80 + x, bytes: null, fg: 3, bg: 6}]);
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), freeBefore); await ok({type: "redo"});
    console.log("PASS: Split controls/preview/Draw click+drag literal halves/one Undo/sidebar Eyedropper sampling");
    await choose([65]); assert.match($("big5-drawing-right-fg").title, /unused/); assert.equal($("big5-drawing-right-fg").disabled, true);
    await checkPreview([65], [pairs[0]]); await tool("stamp"); await event("mouseDown", 20); await event("mouseUp", 20);
    assert.deepEqual(ui.session.snapshot().state.cells[20], {blink: false, owner: 20, bytes: [65], fg: 12, bg: 1}); assert.deepEqual(controls(), settings);
    await change("big5-drawing-split", false); await ok({type: "setTypingColors", fg: 9, bg: 4}); await checkPreview([65], [{fg: 9, bg: 4}]);
    await event("mouseDown", 22); await event("mouseUp", 22); assert.deepEqual(ui.session.snapshot().state.cells[22], {blink: false, owner: 22, bytes: [65], fg: 9, bg: 4});
    await choose([162, 98]); await colours();
    await ok({type: 'setTypingColors', fg:9, bg:4});
    for (const [row, name] of [[3, "line-character"], [4, "rectangle-character"], [5, "ellipse-character"]]) {
        await tool(name); assert.equal($("big5-draw-controls").hidden, true); await checkPreview([162, 98], [{fg: 9, bg: 4}, {fg: 3, bg: 6}]);
        await event("mouseDown", 3, row); await event("mouseMove", 7, row, true); await event("mouseUp", 7, row);
        for (const x of [3, 5, 7]) assert.deepEqual(ui.session.snapshot().state.cells.slice(row * 80 + x, row * 80 + x + 2), [{blink: false, owner: row * 80 + x, bytes: [162, 98], fg: 9, bg: 4}, {blink: false, owner: row * 80 + x, bytes: null, fg: 3, bg: 6}]);
    }
    await tool("select"); await ok({type: "moveCursor", action: {type: "point", x: 30, y: 0}}); await ok({type: "typeEncoded", bytes: [162, 98], documentEpoch: ui.session.snapshot().documentEpoch, profileHash: ui.session.snapshot().state.profileHash});
    assert.deepEqual(ui.session.snapshot().state.cells.slice(30, 32), [{blink: false, owner: 30, bytes: [162, 98], fg: 9, bg: 4}, {blink: false, owner: 30, bytes: null, fg: 9, bg: 4}]);
    await tool("draw-colorize"); await require('./draw-controls').changeDrawingControl('big5-drawing-split',false); await event("mouseDown", 11); await event("mouseUp", 11); assert.deepEqual(ui.session.snapshot().state.cells[11], {blink: false, owner: 10, bytes: null, fg: 9, bg: 6});
    await require('./draw-controls').changeDrawingControl('big5-drawing-split',true);
    await tool("fill"); const beforeFill = context(ui.session.snapshot());
    await event("mouseDown", 60, 0); await event("mouseUp", 60, 0);
    const afterFill = context(ui.session.snapshot());
    assert.deepEqual(afterFill.state.cells.slice(60, 62), [
        {blink: false, owner: 60, bytes: [162, 105], fg: 9, bg: 0},
        {blink: false, owner: 60, bytes: null, fg: 9, bg: 0}
    ], "Fill captures Typing FG9, retains BG0 and converts the adjacent ASCII spaces to a full-block pair");
    for (let i = 0; i < beforeFill.state.cells.length; i++) {
        const cell = beforeFill.state.cells[i];
        if (cell.bytes?.length !== 1 || cell.bytes[0] !== 32) assert.deepEqual(afterFill.state.cells[i], cell, `earlier authored non-space cell ${i} is unchanged`);
    }
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), beforeFill, "Fill Undo restores complete prior context");
    await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), afterFill, "Fill Redo restores complete post-edit context");
    await tool("freehand"); assert.deepEqual(controls(), [true,'9','4','3','6']); await checkPreview([162, 98], [{fg:9,bg:4},pairs[1]]);
    await ok({type: "selectAll"}); for (const id of ["big5-drawing-split", "big5-drawing-right-fg"]) assert.equal($(id).disabled, true);
    await ok({type: "beginCopyBlock"}); assert.equal($("big5-drawing-split").disabled, true); await ok({type: "cancelPreview"}); await ok({type: "deselect"});
    console.log("PASS: ASCII left-only/Right unused/split-off uniform/shape preview+output/typing/Colorize/Fill/selection guards");
    // Restore the pre-Fill canvas so drawing-control fixtures start without its full-block pairs.
    await ok({type: "undo"}); assert.deepEqual(ui.session.snapshot().state, beforeFill.state, "drawing-control fixture starts from pre-Fill artwork");
    await controlChanges(e); await controllerReceipt(e); await stalePreviews(ui);
    const file = require("node:path").join(require("@electron/remote").app.getPath("userData"), "reset.ans");
    const typingBeforeOpen = {...ui.session.snapshot().typingColors}; assert.deepEqual(typingBeforeOpen, {fg: 12, bg: 1}, "sidebar palette remains the documented shared Left/Typing selection");
    const savedArtwork = structuredClone(ui.session.snapshot().state); await ok({type: "saveAs", destination: file});
    await ok({type: "open", kind: "ansi", path: file});
    const reopened = ui.session.snapshot().state;
    assert.deepEqual([reopened.columns, reopened.rows, reopened.rendering], [savedArtwork.columns, savedArtwork.rows, savedArtwork.rendering]);
    require("../ansi-grid.cjs").assertAnsiGrid(savedArtwork.cells, reopened.cells);
    assert.deepEqual(ui.session.snapshot().typingColors, typingBeforeOpen, "artwork activation retains the shared Typing palette");
    assert.deepEqual(controls(), [false, "12", "1", "7", "0"]); assert.equal($("big5-draw-controls").hidden, true);
    assert.equal(ui.session.snapshot().canUndo, false, "Open starts fresh history");
    console.log("PASS: Same-window ANSI Open retains artwork/Typing palette and resets split/right/history");
}

async function revealWithNamedBank(ui) {
    const {createCharacterBankView} = require("../../app/big5/character-bank-view");
    const {createCharacterCatalog, builtInBank, locateEntry} = require("../../app/big5/character-banks");
    const {createBankNavigationPersistence} = require("../../app/big5/bank-navigation");
    const {profile, renderer, rendering} = ui.session.activeResources();
    const catalog = createCharacterCatalog({profile, glyphStatus: renderer.glyphStatus, rendering});
    const root = document.createElement("div");
    document.body.append(root);
    const {emptyPersonalProfile} = require("../../app/big5/personal-banks");
    const id = "a".repeat(32);
    const savedBank = slots => ({...emptyPersonalProfile(), banks: [{id, name: "Sample bank", slots}]});
    let persistence;
    const view = createCharacterBankView({root, catalog, rendering, renderGlyph: renderer.renderGlyph,
        personalState: savedBank(["42", "43", ...Array(10).fill(null)]), onNavigation: state => persistence?.changed(state)});
    try {
        const {pages} = view.snapshot();
        const {bankPage} = locateEntry(builtInBank(catalog, "ascii"), "41");
        view.restoreNavigation({group: "ascii", pages: {...pages, ascii: bankPage}});
        assert.equal(view.selectActiveBank(id), true);
        assert.equal(view.revealGlyph("41"), true);
        assert.equal(view.selectActiveBank(id), true);
        assert.equal(view.getBankSlot(1)?.bytes[0], 67, "Revealing a built-in entry preserves saved bank slots");

        let release;
        const saved = new Promise(resolve => { release = resolve; });
        const pageCounts = Object.fromEntries(Object.keys(pages).map(id => [id, Math.ceil(builtInBank(catalog, id).length / 12)]));
        persistence = createBankNavigationPersistence({profileHash: profile.fingerprint, pageCounts,
            read: () => saved, write: async () => ({ok: true}), restore: view.restoreNavigation, feedback: () => {}});
        assert.equal(view.revealGlyph("41"), true);
        release({ok: true, navigation: {group: "drawing", pages}});
        await persistence.idle();
        assert.equal(view.snapshot().group, "ascii", "a late bank restore cannot hide the sampled glyph");
        assert.equal(root.querySelector("[data-glyph].chosen")?.dataset.key, "41");
        view.updatePersonal(savedBank(["41", "41", ...Array(10).fill(null)]));
        assert.equal(view.selectActiveBank(id), true);
        assert.equal(view.revealGlyph("41"), true);
        assert.equal(root.querySelectorAll("[data-glyph].chosen").length, 1, "duplicate bytes highlight only the selected slot");
    } finally {
        persistence?.dispose();
        view.dispose(); root.remove();
    }
}

async function controlChanges({ui, $, ok, event, change, tool, choose, colours}) {
    const faults = require("./freehand-faults"); await choose([162, 98]); await tool("freehand");
    for (const [row, suffix, value] of [[7, "left-fg", 14], [8, "left-bg", 5], [9, "right-fg", 10], [10, "right-bg", 2], [11, "split", false]]) {
        await colours(); const before = context(ui.session.snapshot()), gate = faults.gateRender();
        await event("mouseDown", 25, row, false, false); await gate.entered; await event("mouseMove", 29, row, true, false);
        await change("big5-drawing-" + suffix, value, false); await event("mouseMove", 35, row, true, false); gate.release(); await ui.idle(); await event("mouseUp", 35, row);
        const want = structuredClone(before);
        for (const x of [25, 27, 29]) { want.state.cells[row * 80 + x] = {blink: false, owner: row * 80 + x, bytes: [162, 98], fg: 12, bg: 1}; want.state.cells[row * 80 + x + 1] = {blink: false, owner: row * 80 + x, bytes: null, fg: 3, bg: 6}; }
        assert.deepEqual(context(ui.session.snapshot()), want, "Control change drains only admitted old-colour path"); assert.equal(ui.session.snapshot().freehand, null);
        await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before); await ok({type: "redo"});
        const a = suffix === "split" ? [ui.session.snapshot().typingColors, ui.session.snapshot().typingColors] : pairs.map(p => ({...p}));
        if (suffix !== "split") a[suffix.startsWith("left") ? 0 : 1][suffix.endsWith("fg") ? "fg" : "bg"] = value;
        await event("mouseDown", 40, row); await event("mouseUp", 40, row);
        assert.deepEqual(ui.session.snapshot().state.cells.slice(row * 80 + 40, row * 80 + 42), [{blink: false, owner: row * 80 + 40, bytes: [162, 98], ...a[0]}, {blink: false, owner: row * 80 + 40, bytes: null, ...a[1]}]);
    }
    console.log("PASS: All four split colour controls and toggle finalize gated immutable strokes; next stroke uses new choice");
}

async function stalePreviews(ui) {
    const {createPanel} = require("../../app/big5/panel"), bundle = ui.session.activeResources();
    let release, entered, newer;
    const gate = new Promise(resolve => { release = resolve; }), reached = new Promise(resolve => { entered = resolve; }), ready = new Promise(resolve => { newer = resolve; });
    const panel = createPanel({...bundle, command: () => Promise.resolve({ok: true}), renderer: {...bundle.renderer, glyphStatus: bundle.renderer.glyphStatus,
        async renderGlyph(request) {
            if (request.bytes.length === 1 && request.bytes[0] === 35 && request.attrs[0].fg === 12) { entered(); await gate; }
            const result = await bundle.renderer.renderGlyph(request);
            if (request.bytes.length === 1 && request.bytes[0] === 35 && request.attrs[0].fg === 14) newer();
            return result;
        }}});
    const root = [...document.querySelectorAll("#big5-panel")].at(-1), $ = id => root.querySelector("#" + id);
    const status = {...ui.session.snapshot(), typingColors:{fg:7,bg:0}, selection: {x: 0, y: 0, half: 0}, selectionMode:'unit', blockedReasons:[]};
    try {
        panel.update(status);
        await require("./tool-controls").selectTool("stamp", {root, toolboxRoot: [...document.querySelectorAll("#big5-toolbox")].at(-1), idle: () => panel.idle()});
        panel.update({...status,typingColors:{fg:12,bg:6}}); await reached;
        panel.update({...status,typingColors:{fg:14,bg:2}}); await ready;
        await new Promise(resolve => requestAnimationFrame(resolve));
        const newest = $('big5-draw-glyph-preview').firstChild; assert.ok(newest);
        release(); await panel.idle(); assert.equal($('big5-draw-glyph-preview').firstChild,newest,'Late old-colour glyph cannot replace newer preview');
        assert.deepEqual(panel.getDrawingChoice().attrs, [{fg:14,bg:2,blink:false}]);
        panel.update({...status, documentEpoch: status.documentEpoch + 1});
        assert.deepEqual(panel.getDrawingChoice().attrs, [{fg:7,bg:0,blink:false}]);
        panel.update({...status, documentEpoch: status.documentEpoch + 1, blockedReasons: ["PROFILE_MISMATCH"]}); assert.equal($("big5-drawing-split").disabled, true);
    } finally { release(); panel.dispose(); }
    console.log("PASS: real renderer delayed Draw preview cannot replace newer colours; activation/resource-block guards");
}

async function drawControlsInteractions() {
    const e = await environment();
    await controlChanges(e); await controllerReceipt(e); await stalePreviews(e.ui);
    await e.tool('freehand'); await e.choose([162,98]); await e.colours();
    const gate = require('./freehand-faults').gateRender();
    await e.event('mouseDown',25,14,false,false); await gate.entered;
    await e.change('big5-drawing-split',false,false); window.dispatchEvent(new Event('blur'));
    gate.release(); await e.ui.idle(); await e.event('mouseUp',25,14);
    assert.equal(require('./draw-controls').splitEnabled(),true,'Blur revokes a pending split-change intent, not just tool transitions');
    console.log('PASS: scoped Draw controls and receipt matrix (independent of known Fill baseline)');
}

// Catches caller data retained by ui.command while it drains an active input stroke.
async function controllerReceipt({ui, ok, event, tool, choose, colours}) {
    const faults = require("./freehand-faults"); await choose([162, 98]); await tool("freehand"); await colours();
    const status = ui.session.snapshot(), gate = faults.gateRender();
    await event("mouseDown", 25, 12, false, false); await gate.entered;
    const command = {type: "stampEncoded", bytes: [162, 98], attrs: [{fg: 12, bg: 1}, {fg: 3, bg: 6}],
        x: 50, y: 12, documentEpoch: status.documentEpoch, profileHash: status.state.profileHash};
    const stamping = ui.command(command);
    command.bytes[0] = 164; command.bytes[1] = 64; command.attrs[0].fg = 2; command.attrs[1].bg = 0; command.x = 60;
    gate.release(); await ui.idle(); assert.equal((await stamping).ok, true); await event("mouseUp", 25, 12);
    assert.deepEqual(ui.session.snapshot().state.cells.slice(1010, 1012), [{blink: false, owner: 1010, bytes: [162, 98], fg: 12, bg: 1}, {blink: false, owner: 1010, bytes: null, fg: 3, bg: 6}], "Controller captures exact Stamp bytes/colours/target before Freehand wait");
    let reads = 0; const invalid = {type: "stampEncoded", bytes: [65], x: 55, y: 12, documentEpoch: status.documentEpoch, profileHash: status.state.profileHash};
    Object.defineProperty(invalid, "attrs", {enumerable: true, get() { reads++; return [{fg: 7, bg: 0}]; }});
    const before = ui.session.snapshot().state, refused = await ui.command(invalid);
    assert.equal(refused.error?.code, "INVALID_COMMAND"); assert.equal(reads, 0); assert.deepEqual(ui.session.snapshot().state, before);
    await ok({type: "undo"}); assert.deepEqual(ui.session.snapshot().state.cells[1010].bytes, [32]);
    console.log("PASS: Controller Stamp receipt freezes nested caller colours/bytes/target before active Freehand drain and rejects accessors");
}

async function authentic({rawPath, file, id, expected, continued = false}) {
    const {ui, $, ok, event, tool, choose, controls, colours, checkPreview} = await environment();
    assert.deepEqual(controls(), [false, "7", "0", "7", "0"], "Fresh production window defaults");
    await ok({type: "open", kind: expected ? "project" : "ansi", path: expected ? file : rawPath});
    assert.deepEqual(controls(), [false, "7", "0", "7", "0"], "Artwork restores, transient drawing choices do not");
    if (expected) assert.deepEqual(ui.session.snapshot().state, expected);
    const base = ui.session.snapshot().state;
    const a = continued ? [{fg: 14, bg: 2}, {fg: 10, bg: 5}] : pairs;
    await choose([162, 98]); await tool("stamp"); await colours(a); await checkPreview([162, 98], a);
    const blank = base.cells.findIndex((c, i) => Math.floor(i / base.columns) < 4 && i % base.columns < 65 &&
        c.owner === i && c.bytes?.length === 1 && c.bytes[0] === 32 && base.cells[i + 1].owner === i + 1 && base.cells[i + 1].bytes?.[0] === 32);
    assert.ok(blank >= 0, "Authentic consecutive spaces exist for Stamp");
    const beforeStamp = context(ui.session.snapshot()); await event("mouseDown", blank % base.columns, Math.floor(blank / base.columns)); await event("mouseUp", blank % base.columns, Math.floor(blank / base.columns));
    const stamped = structuredClone(beforeStamp);
    stamped.state.cells[blank] = {blink: false, owner: blank, bytes: [162, 98], ...a[0]}; stamped.state.cells[blank + 1] = {blink: false, owner: blank, bytes: null, ...a[1]};
    assert.deepEqual(context(ui.session.snapshot()), stamped, "Authentic exact split Stamp oracle");
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), beforeStamp); await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), stamped);
    const drawingSettings = controls();
    await tool("select"); $("big5-tool-draw").click(); await ui.idle();
    assert.equal(require("./tool-controls").activeTool(), "freehand", "Authentic Select/Draw round trip uses unified Draw");
    assert.deepEqual(controls(), drawingSettings); assert.deepEqual(context(ui.session.snapshot()), stamped);
    const owner = base.cells.findIndex((c, i) => c.bytes?.length === 2 && Math.floor(i / base.columns) < 4 && i % base.columns < 63 && Math.abs(i - blank) > 5 &&
        (id !== "B5-0012" || c.fg !== base.cells[i + 1].fg || c.bg !== base.cells[i + 1].bg));
    assert.ok(owner >= 0, "Authentic ordinary/split owner exists for overwrite");
    const beforeStroke = context(ui.session.snapshot()), want = structuredClone(beforeStroke), row = Math.floor(owner / base.columns), x = owner % base.columns;
    // Independent terminal-cell oracle: clear displaced owners with original colours, then assign literal new pairs.
    for (const start of [owner + 1, owner + 3]) {
        const owners = new Set([want.state.cells[start].owner, want.state.cells[start + 1].owner]);
        for (const oldOwner of owners) {
            const width = want.state.cells[oldOwner].bytes.length;
            for (let i = oldOwner; i < oldOwner + width; i++) { const cell = want.state.cells[i]; want.state.cells[i] = {blink: false, owner: i, bytes: [32], fg: cell.fg, bg: cell.bg}; }
        }
        want.state.cells[start] = {blink: false, owner: start, bytes: [162, 98], ...a[0]}; want.state.cells[start + 1] = {blink: false, owner: start, bytes: null, ...a[1]};
    }
    await tool("freehand"); await event("mouseDown", x + 1, row); await event("mouseMove", x + 3, row, true); await event("mouseUp", x + 3, row);
    assert.deepEqual(context(ui.session.snapshot()), want, "Authentic overwrite preserves bytes, colours, collateral halves and context");
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), beforeStroke); await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), want);
    assert.deepEqual(want.state.source, base.source); assert.deepEqual(want.state.rendering, base.rendering);
    await ok({type: "saveAs", destination: file}); assert.deepEqual(require("../../app/big5/project").decodeProject(require("node:fs").readFileSync(file)).state, want.state);
    const png = await ok({type: "exportPng"}), UPNG = require("upng-js"), image = UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset, png.bytes.byteOffset + png.bytes.byteLength));
    const pixels = [...document.querySelectorAll("#ice_color_container canvas")].flatMap(c => [...c.getContext("2d").getImageData(0, 0, c.width, c.height).data]);
    assert.equal(image.width, base.columns * 10); assert.equal(image.height, base.rows * 20); assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])], pixels);
    await ok({type: "selectRectangle", anchor: {x: 0, y: 0}, focus: {x: 3, y: 1}}); assert.equal($("big5-selection").hidden, false);
    assert.deepEqual((await ok({type: "exportPng"})).bytes, png.bytes, "PNG excludes selection overlays and split drawing controls");
    console.log(`PASS: Split drawing ${id} ${continued ? "continued" : "initial"} exact Draw click/overwriting stroke/history/save/artwork-only PNG`);
    return want.state;
}
async function reopen({file, expected}) {
    const {ui, ok, controls} = await environment(); await ok({type: "open", kind: "project", path: file});
    assert.deepEqual(ui.session.snapshot().state, expected); assert.deepEqual(controls(), [false, "7", "0", "7", "0"]); assert.equal(ui.session.snapshot().canUndo, false);
    console.log("PASS: Split drawing final genuine reopen retains exact artwork halves and fresh transient/history state");
}
module.exports = {interactions, authentic, reopen, drawControlsInteractions};
