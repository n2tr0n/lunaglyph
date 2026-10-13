const assert = require("node:assert/strict"), {ipcRenderer} = require("electron");
const pairs = [{fg: 12, bg: 1}, {fg: 3, bg: 6}];
const context = s => ({state: s.state, cursor: s.cursor, selection: s.selection, rectangle: s.rectangle});
async function environment() {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const $ = id => document.getElementById(id);
    const ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const change = async (id, value, idle = true) => {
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
        const key = Buffer.from(bytes).toString("hex"), entries = ui.session.activeResources().profile.entries(), index = entries.findIndex(e => Buffer.from(e.bytes).toString("hex") === key);
        assert.ok(index >= 0); const group = document.querySelector("[data-bank-group]"); group.value = "all"; group.dispatchEvent(new Event("change", {bubbles: true}));
        document.querySelector("[data-chooser-open]").click();
        const page = document.querySelector("[data-grid-page-input]"); page.value = String(Math.floor(index / 96) + 1); page.dispatchEvent(new Event("change", {bubbles: true}));
        const entry = document.querySelector(`[data-grid-entry][data-key="${key}"]`); assert.ok(entry); assert.equal(entry.disabled, false); entry.click(); await ui.idle();
    };
    const tool = value => change("big5-tool-mode", value);
    const controls = () => [$("big5-drawing-split").checked, ...["left-fg", "left-bg", "right-fg", "right-bg"].map(k => $("big5-drawing-" + k).value)];
    const colours = async (attrs = pairs) => {
        await change("big5-drawing-split", true);
        for (const [side, a] of [["left", attrs[0]], ["right", attrs[1]]]) for (const channel of ["fg", "bg"]) await change(`big5-drawing-${side}-${channel}`, a[channel]);
    };
    const preview = () => { const c = $("big5-stamp-character").querySelector("canvas"); assert.ok(c, "Preview has rendered"); return [...c.getContext("2d").getImageData(0, 0, c.width, c.height).data]; };
    const checkPreview = async (bytes, attrs) => {
        const resources = ui.session.activeResources(), result = await resources.renderer.renderGlyph({bytes, attrs, rendering: resources.rendering}), c = result.canvas || result;
        assert.deepEqual(preview(), [...c.getContext("2d").getImageData(0, 0, c.width, c.height).data], "Preview equals effective brush pixels");
    };
    return {ui, $, ok, event, change, tool, choose, controls, colours, checkPreview};
}

async function interactions() {
    const e = await environment(), {ui, $, ok, event, change, tool, choose, controls, colours, checkPreview} = e;
    assert.ok($("big5-drawing-controls"), "Dedicated split drawing controls exist");
    assert.equal($("big5-drawing-controls").hidden, true); assert.deepEqual(controls(), [false, "7", "0", "7", "0"]);
    await choose([162, 98]); await tool("stamp"); await colours(); await checkPreview([162, 98], pairs);
    assert.equal($("big5-drawing-controls").hidden, false); const settings = controls(), before = context(ui.session.snapshot());
    await event("mouseDown", 10); await event("mouseMove", 18, 0, true); await event("mouseUp", 18);
    const want = structuredClone(before); want.state.cells[10] = {owner: 10, bytes: [162, 98], fg: 12, bg: 1}; want.state.cells[11] = {owner: 10, bytes: null, fg: 3, bg: 6};
    assert.deepEqual(context(ui.session.snapshot()), want, "Stamp once uses both split pairs, no held repetition");
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before); await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), want);
    await tool("select"); await ok({type: "select", x: 11, y: 0}); assert.deepEqual(controls(), settings);
    await tool("stamp"); await tool("eyedropper"); await event("mouseDown", 11); await event("mouseUp", 11);
    assert.equal($("big5-tool-mode").value, "stamp"); assert.deepEqual(controls(), settings); await checkPreview([162, 98], pairs);
    await tool("freehand"); const freeBefore = context(ui.session.snapshot());
    await event("mouseDown", 3, 1); await event("mouseMove", 7, 1, true); await event("mouseUp", 7, 1);
    for (const x of [3, 5, 7]) assert.deepEqual(ui.session.snapshot().state.cells.slice(80 + x, 82 + x), [{owner: 80 + x, bytes: [162, 98], fg: 12, bg: 1}, {owner: 80 + x, bytes: null, fg: 3, bg: 6}]);
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), freeBefore); await ok({type: "redo"});
    console.log("PASS: Split controls/preview/Stamp once/Freehand literal halves/one Undo/selection+Eyedropper stability");
    await choose([65]); assert.equal($("big5-drawing-right-unused").hidden, false); assert.equal($("big5-drawing-right-fg").disabled, true);
    await checkPreview([65], [pairs[0]]); await tool("stamp"); await event("mouseDown", 20); await event("mouseUp", 20);
    assert.deepEqual(ui.session.snapshot().state.cells[20], {owner: 20, bytes: [65], fg: 12, bg: 1}); assert.deepEqual(controls(), settings);
    await change("big5-drawing-split", false); await ok({type: "setTypingColors", fg: 9, bg: 4}); await checkPreview([65], [{fg: 9, bg: 4}]);
    await event("mouseDown", 22); await event("mouseUp", 22); assert.deepEqual(ui.session.snapshot().state.cells[22], {owner: 22, bytes: [65], fg: 9, bg: 4});
    await choose([162, 98]); await colours();
    for (const [row, name] of [[3, "line-character"], [4, "rectangle-character"], [5, "ellipse-character"]]) {
        await tool(name); assert.equal($("big5-drawing-controls").hidden, true); await checkPreview([162, 98], [{fg: 9, bg: 4}, {fg: 9, bg: 4}]);
        await event("mouseDown", 3, row); await event("mouseMove", 7, row, true); await event("mouseUp", 7, row);
        for (const x of [3, 5, 7]) assert.deepEqual(ui.session.snapshot().state.cells.slice(row * 80 + x, row * 80 + x + 2), [{owner: row * 80 + x, bytes: [162, 98], fg: 9, bg: 4}, {owner: row * 80 + x, bytes: null, fg: 9, bg: 4}]);
    }
    await tool("select"); await ok({type: "moveCursor", action: {type: "point", x: 30, y: 0}}); await ok({type: "typeEncoded", bytes: [162, 98], documentEpoch: ui.session.snapshot().documentEpoch, profileHash: ui.session.snapshot().state.profileHash});
    assert.deepEqual(ui.session.snapshot().state.cells.slice(30, 32), [{owner: 30, bytes: [162, 98], fg: 9, bg: 4}, {owner: 30, bytes: null, fg: 9, bg: 4}]);
    await tool("colorize"); await event("mouseDown", 11); await event("mouseUp", 11); assert.deepEqual(ui.session.snapshot().state.cells[11], {owner: 10, bytes: null, fg: 9, bg: 6});
    await tool("fill"); await event("mouseDown", 60, 0); await event("mouseUp", 60, 0); assert.equal(ui.session.snapshot().state.cells[60].bg, 4);
    await tool("freehand"); assert.deepEqual(controls(), settings); await checkPreview([162, 98], pairs);
    await ok({type: "selectAll"}); for (const id of ["big5-drawing-split", "big5-drawing-left-fg", "big5-drawing-right-fg"]) assert.equal($(id).disabled, true);
    await ok({type: "beginCopyBlock"}); assert.equal($("big5-drawing-split").disabled, true); await ok({type: "cancelPreview"}); await ok({type: "deselect"});
    console.log("PASS: ASCII left-only/Right unused/split-off uniform/shape preview+output/typing/Colorize/Fill/selection guards");
    await controlChanges(e); await controllerReceipt(e); await stalePreviews(ui);
    const file = require("node:path").join(require("@electron/remote").app.getPath("userData"), "reset.mb5"); await ok({type: "saveAs", destination: file});
    await ok({type: "open", kind: "project", path: file}); assert.deepEqual(controls(), [false, "7", "0", "7", "0"]); assert.equal($("big5-drawing-controls").hidden, true);
    console.log("PASS: Split transient choices reset on project Open; fresh production window starts at defaults");
}

async function controlChanges({ui, $, ok, event, change, tool, choose, colours}) {
    const faults = require("./freehand-faults"); await choose([162, 98]); await tool("freehand");
    for (const [row, suffix, value] of [[7, "left-fg", 14], [8, "left-bg", 5], [9, "right-fg", 10], [10, "right-bg", 2], [11, "split", false]]) {
        await colours(); const before = context(ui.session.snapshot()), gate = faults.gateRender();
        await event("mouseDown", 25, row, false, false); await gate.entered; await event("mouseMove", 29, row, true, false);
        await change("big5-drawing-" + suffix, value, false); await event("mouseMove", 35, row, true, false); gate.release(); await ui.idle(); await event("mouseUp", 35, row);
        const want = structuredClone(before);
        for (const x of [25, 27, 29]) { want.state.cells[row * 80 + x] = {owner: row * 80 + x, bytes: [162, 98], fg: 12, bg: 1}; want.state.cells[row * 80 + x + 1] = {owner: row * 80 + x, bytes: null, fg: 3, bg: 6}; }
        assert.deepEqual(context(ui.session.snapshot()), want, "Control change drains only admitted old-colour path"); assert.equal(ui.session.snapshot().freehand, null);
        await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), before); await ok({type: "redo"});
        const a = suffix === "split" ? [ui.session.snapshot().typingColors, ui.session.snapshot().typingColors] : pairs.map(p => ({...p}));
        if (suffix !== "split") a[suffix.startsWith("left") ? 0 : 1][suffix.endsWith("fg") ? "fg" : "bg"] = value;
        await event("mouseDown", 40, row); await event("mouseUp", 40, row);
        assert.deepEqual(ui.session.snapshot().state.cells.slice(row * 80 + 40, row * 80 + 42), [{owner: row * 80 + 40, bytes: [162, 98], ...a[0]}, {owner: row * 80 + 40, bytes: null, ...a[1]}]);
    }
    console.log("PASS: All four split colour controls and toggle finalize gated immutable strokes; next stroke uses new choice");
}

async function stalePreviews(ui) {
    const {createPanel} = require("../../app/big5/panel"), {profile, rendering} = require("../big5/helpers");
    const p = profile(), previews = [];
    const panel = createPanel({profile: p, rendering: rendering(), command: () => Promise.resolve({ok: true}), renderer: {glyphStatus: () => ({available: true, reason: null}), renderGlyph: payload => new Promise((resolve, reject) => previews.push({...payload, resolve, reject}))}});
    const root = [...document.querySelectorAll("#big5-panel")].at(-1), $ = id => root.querySelector("#" + id);
    const status = {...ui.session.snapshot(), state: require("../../app/big5/model").createBlank({columns: 80, rows: 23, profile: p, rendering: rendering()}), selection: {x: 0, y: 0, half: 0}};
    const change = (id, value) => { const n = $(id); if (n.type === "checkbox") n.checked = value; else n.value = String(value); n.dispatchEvent(new Event("change")); };
    try {
        panel.update(status); change("big5-tool-mode", "stamp"); change("big5-drawing-split", true); change("big5-drawing-left-fg", 12); await Promise.resolve();
        const old = previews.at(-1); assert.deepEqual(old.attrs, [{fg: 12, bg: 0}]);
        change("big5-drawing-left-bg", 6); await Promise.resolve(); const latest = previews.at(-1); assert.deepEqual(latest.attrs, [{fg: 12, bg: 6}]);
        const canvas = document.createElement("canvas"); canvas.dataset.latest = "yes"; latest.resolve(canvas); await Promise.resolve(); await Promise.resolve();
        old.reject(Error("stale preview failure")); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
        assert.equal($("big5-stamp-character").querySelector("canvas").dataset.latest, "yes"); assert.deepEqual(panel.getDrawingChoice().attrs, [{fg: 12, bg: 6}]);
        change("big5-drawing-left-fg", 14); await Promise.resolve(); const obsolete = previews.at(-1);
        panel.update({...status, documentEpoch: status.documentEpoch + 1}); await Promise.resolve(); const reset = previews.at(-1); reset.resolve(document.createElement("canvas")); await Promise.resolve(); await Promise.resolve();
        const stale = document.createElement("canvas"); stale.dataset.obsolete = "yes"; obsolete.resolve(stale); await Promise.resolve(); await Promise.resolve();
        assert.equal(root.querySelector("[data-obsolete]"), null); assert.deepEqual(panel.getDrawingChoice().attrs, [{fg: 9, bg: 4}]);
        panel.update({...status, documentEpoch: status.documentEpoch + 1, blockedReasons: ["PROFILE_MISMATCH"]}); assert.equal($("big5-drawing-split").disabled, true);
        panel.dispose(); for (const pending of previews) pending.resolve(document.createElement("canvas")); await Promise.resolve();
    } finally { panel.dispose(); }
    console.log("PASS: Split delayed preview capture/latest ownership/stale failure/activation/disposal/resource-block guards");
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
    assert.deepEqual(ui.session.snapshot().state.cells.slice(1010, 1012), [{owner: 1010, bytes: [162, 98], fg: 12, bg: 1}, {owner: 1010, bytes: null, fg: 3, bg: 6}], "Controller captures exact Stamp bytes/colours/target before Freehand wait");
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
    stamped.state.cells[blank] = {owner: blank, bytes: [162, 98], ...a[0]}; stamped.state.cells[blank + 1] = {owner: blank, bytes: null, ...a[1]};
    assert.deepEqual(context(ui.session.snapshot()), stamped, "Authentic exact split Stamp oracle");
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), beforeStamp); await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), stamped);
    const owner = base.cells.findIndex((c, i) => c.bytes?.length === 2 && Math.floor(i / base.columns) < 4 && i % base.columns < 63 && Math.abs(i - blank) > 5 &&
        (id !== "B5-0012" || c.fg !== base.cells[i + 1].fg || c.bg !== base.cells[i + 1].bg));
    assert.ok(owner >= 0, "Authentic ordinary/split owner exists for overwrite");
    const beforeStroke = context(ui.session.snapshot()), want = structuredClone(beforeStroke), row = Math.floor(owner / base.columns), x = owner % base.columns;
    // Independent terminal-cell oracle: clear displaced owners with original colours, then assign literal new pairs.
    for (const start of [owner + 1, owner + 3]) {
        const owners = new Set([want.state.cells[start].owner, want.state.cells[start + 1].owner]);
        for (const oldOwner of owners) {
            const width = want.state.cells[oldOwner].bytes.length;
            for (let i = oldOwner; i < oldOwner + width; i++) { const cell = want.state.cells[i]; want.state.cells[i] = {owner: i, bytes: [32], fg: cell.fg, bg: cell.bg}; }
        }
        want.state.cells[start] = {owner: start, bytes: [162, 98], ...a[0]}; want.state.cells[start + 1] = {owner: start, bytes: null, ...a[1]};
    }
    await tool("freehand"); await event("mouseDown", x + 1, row); await event("mouseMove", x + 3, row, true); await event("mouseUp", x + 3, row);
    assert.deepEqual(context(ui.session.snapshot()), want, "Authentic overwrite preserves bytes, colours, collateral halves and context");
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), beforeStroke); await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), want);
    assert.deepEqual(want.state.source, base.source); assert.deepEqual(want.state.rendering, base.rendering);
    await ok({type: "saveAs", destination: file}); assert.deepEqual(JSON.parse(require("node:fs").readFileSync(file)).state, want.state);
    const png = await ok({type: "exportPng"}), UPNG = require("upng-js"), image = UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset, png.bytes.byteOffset + png.bytes.byteLength));
    const pixels = [...document.querySelectorAll("#ice_color_container canvas")].flatMap(c => [...c.getContext("2d").getImageData(0, 0, c.width, c.height).data]);
    assert.equal(image.width, base.columns * 10); assert.equal(image.height, base.rows * 20); assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])], pixels);
    await ok({type: "selectRectangle", anchor: {x: 0, y: 0}, focus: {x: 3, y: 1}}); assert.equal($("big5-selection").hidden, false);
    assert.deepEqual((await ok({type: "exportPng"})).bytes, png.bytes, "PNG excludes selection overlays and split drawing controls");
    console.log(`PASS: Split drawing ${id} ${continued ? "continued" : "initial"} exact Stamp/overwriting stroke/history/save/artwork-only PNG`);
    return want.state;
}
async function reopen({file, expected}) {
    const {ui, ok, controls} = await environment(); await ok({type: "open", kind: "project", path: file});
    assert.deepEqual(ui.session.snapshot().state, expected); assert.deepEqual(controls(), [false, "7", "0", "7", "0"]); assert.equal(ui.session.snapshot().canUndo, false);
    console.log("PASS: Split drawing final genuine reopen retains exact artwork halves and fresh transient/history state");
}
module.exports = {interactions, authentic, reopen};
