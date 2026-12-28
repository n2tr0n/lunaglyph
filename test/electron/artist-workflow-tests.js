const assert = require("node:assert/strict"), fs = require("node:fs");
const {environment} = require("./artist-workflow-ui");
const {openManager} = require("./chooser-controls");
const context = s => ({state: s.state, cursor: s.cursor, selection: s.selection, rectangle: s.rectangle});
const pairs = [{fg: 12, bg: 1}, {fg: 3, bg: 6}];

async function createDrawing({file, calibration}) {
    const {ui, $, ok, change, click, choose, tool, pointer, key, idle} = await environment();
    const base = ui.session.snapshot().state, transactions = [];
    assert.equal(base.columns, 80); assert.equal(base.rows, 23); assert.equal(ui.session.snapshot().canUndo, false);
    assert.ok(base.cells.every((c, i) => c.owner === i && c.bytes?.[0] === 32 && c.fg === 7 && c.bg === 0));
    let want = structuredClone(base);
    const single = (x, y, byte, fg, bg) => { const i = y * 80 + x; want.cells[i] = {blink: false, owner: i, bytes: [byte], fg, bg}; };
    const pair = (x, y, attrs = pairs) => { const i = y * 80 + x; want.cells[i] = {blink: false, owner: i, bytes: [162, 98], ...attrs[0]}; want.cells[i + 1] = {blink: false, owner: i, bytes: null, ...attrs[1]}; };
    const drag = async (a, b = a) => { await pointer("mouseDown", ...a); if (a !== b) await pointer("mouseMove", ...b, true); await pointer("mouseUp", ...b); };
    const transact = async (label, action) => {
        const before = context(ui.session.snapshot()); await action();
        assert.deepEqual(ui.session.snapshot().state, want, label);
        transactions.push({before, after: context(ui.session.snapshot())}); want = structuredClone(want);
        console.log(`PASS: artist ${label}`);
    };
    await choose("23"); await tool("rectangle-character");
    for (let y = 2; y <= 6; y++) for (let x = 2; x <= 10; x++) if (y === 2 || y === 6 || x === 2 || x === 10) single(x, y, 35, 7, 0);
    await transact("new literal rectangle ring", () => drag([2, 2], [10, 6]));
    // Fill's accepted destination is sidebar FG, not the obsolete BG-only route.
    await ok({type: "setTypingColors", fg: 3, bg: 7}); await tool("fill");
    for (let y = 3; y <= 5; y++) for (let x = 3; x <= 9; x++) want.cells[y * 80 + x].bg = 3;
    await transact("new literal enclosed Fill", () => drag([3, 3]));
    let unchanged = ui.session.snapshot(); await drag([2, 2]);
    assert.deepEqual(context(ui.session.snapshot()), context(unchanged), "Visible ring Fill preserves artwork/context");
    for (const field of ["dirty", "canUndo", "canRedo"]) assert.equal(ui.session.snapshot()[field], unchanged[field]);
    assert.match($("#big5-error").textContent, /barriers/i);
    await choose("41"); await ok({type: "setTypingColors", fg: 6, bg: 0});
    // Leave deliberately different Split choices enabled; shapes must still use Typing.
    await tool("stamp"); await change("#big5-drawing-split", true);
    // LEFT is now the sidebar pair, shared with shapes. RIGHT stays unused for ASCII.
    await tool("line-character"); for (const [x, y] of [[14, 2], [15, 3], [16, 4]]) single(x, y, 65, 6, 0);
    await transact("new literal Typing-colour line", () => drag([14, 2], [16, 4]));
    await tool("ellipse-character"); for (const [x, y] of [[21, 2], [20, 3], [22, 3], [21, 4]]) single(x, y, 65, 6, 0);
    await transact("new literal Typing-colour ellipse", () => drag([21, 3], [22, 4]));
    unchanged = ui.session.snapshot(); openManager(); await idle();
    $("[data-personal-name]").value = "P4f"; click("[data-personal-create]"); await idle();
    const bankId = $("[data-personal-select-bank]").dataset.personalSelectBank;
    for (const [slot, hex] of [[0, "a262"], [2, "41"]]) {
        click(`[data-personal-slot-select="${slot}"]`); click("[data-personal-choose]"); await idle();
        const index = ui.session.activeResources().profile.entries().findIndex(e => Buffer.from(e.bytes).toString("hex") === hex);
        await change("[data-grid-page-input]", Math.floor(index / 96) + 1); click(`[data-grid-entry][data-key="${hex}"]`); await idle();
    }
    click("[data-personal-close]"); await change("[data-bank-group]", `personal:bank:${bankId}`);
    assert.deepEqual(ui.session.snapshot(), unchanged, "Bank assignment/navigation outside artwork history");
    await key("F2"); assert.deepEqual(ui.session.snapshot(), unchanged, "Empty F2 outside artwork history");
    click('[data-bank-slot="0"] [data-slot-label]'); await idle();
    const index = ui.session.activeResources().profile.entries().findIndex(e => Buffer.from(e.bytes).toString("hex") === "a262");
    await change("[data-grid-page-input]", Math.floor(index / 96) + 1); click('[data-grid-entry][data-key="a262"]'); await idle();
    await require("./personal-bank-workflow").toggleFavourite("a262"); await idle(); assert.deepEqual(ui.session.snapshot(), unchanged, "Chooser favourite outside artwork history");
    await tool("stamp");
    for (const [suffix, value] of [["left-fg", 12], ["left-bg", 1], ["right-fg", 3], ["right-bg", 6]]) await change("#big5-drawing-" + suffix, value);
    pair(4, 3); await transact("new Split Stamp", () => drag([4, 3]));
    await tool("freehand"); for (const x of [4, 6, 8]) pair(x, 4);
    await transact("new Split Freehand independent cells", async () => { if (calibration !== "draw") await drag([4, 4], [8, 4]); });
    await tool("draw-colorize"); await change('#big5-drawing-split', false); await ok({type: "setTypingColors", fg: 9, bg: 0}); want.cells[245].fg = 9;
    await transact("new physical-half Colorize", () => drag([5, 3]));
    await require("./tool-controls").setEyedropperReveal(ui, false);
    unchanged = context(ui.session.snapshot()); await tool("eyedropper"); await drag([5, 3]);
    assert.deepEqual(context(ui.session.snapshot()), unchanged); assert.equal($("#big5-shape-mode"), null); assert.equal(require("./tool-controls").activeTool(), "draw-colorize");
    assert.deepEqual(ui.session.snapshot().typingColors, {fg: 12, bg: 1}, 'Sampling either half supplies physical left to the sidebar');
    assert.equal($("#big5-stamp-character"), null, "Artist workflow does not depend on a separate brush status display");
    assert.equal(require('./draw-controls').rightIndex('fg'), "9");
    assert.equal(require('./draw-controls').rightIndex('bg'), "6");
    await tool("stamp"); await change("#big5-drawing-split", false);
    pair(12, 3, [{fg: 12, bg: 1}, {fg: 12, bg: 1}]); await transact("new sampled ordinary Stamp", () => drag([12, 3]));
    await ok({type: "undo"}); unchanged = ui.session.snapshot(); await drag([79, 3]);
    assert.deepEqual(ui.session.snapshot().state, unchanged.state); assert.equal(ui.session.snapshot().canRedo, true);
    await ok({type: "redo"}); assert.deepEqual(ui.session.snapshot().state, want);
    await tool("select"); await ok({type: "selectRectangle", anchor: {x: 2, y: 2}, focus: {x: 22, y: 6}});
    const captured = [];
    for (let y = 2; y <= 6; y++) for (let x = 2; x <= 22; x++) captured.push({x: x - 2, y: y - 2, cell: structuredClone(want.cells[y * 80 + x])});
    await ok({type: "copySelection"}); await ok({type: "beginPaste"}); await ok({type: "positionPreview", x: 30, y: 8});
    assert.deepEqual(ui.session.snapshot().state, want, "Paste preview does not commit");
    for (const {x, y, cell} of captured) want.cells[(y + 8) * 80 + x + 30] = {...cell, owner: cell.owner + 508};
    await transact("new copied tool output", () => ok({type: "placePreview"}));
    await ok({type: "selectRectangle", anchor: {x: 30, y: 8}, focus: {x: 50, y: 12}});
    for (let y = 8; y <= 12; y++) for (let x = 30; x <= 50; x++) single(x, y, 32, 7, 0);
    for (const {x, y, cell} of captured) want.cells[(y + 9) * 80 + x + 31] = {...cell, owner: cell.owner + 589};
    await transact("new overlapping Move tool output", async () => { await ok({type: "beginMoveBlock"}); await ok({type: "positionPreview", x: 31, y: 9}); await ok({type: "placePreview"}); });
    await history(ui, ok, transactions, base);
    await ok({type: "saveAs", destination: file});
    const project = JSON.parse(fs.readFileSync(file));
    assert.equal(project.format, "moeB5ius-experiment"); assert.equal(project.version, 2);
    assert.ok(Object.keys(project).every(key => ["format","version","state","explicitSpaces","legacyAnsiPadding"].includes(key)));
    assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(file)).state, want);
    return want;
}
async function history(ui, ok, transactions, base) {
    for (const t of [...transactions].reverse()) { await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), t.before, "Combined Undo full context"); }
    assert.deepEqual(ui.session.snapshot().state, base); assert.equal(ui.session.snapshot().canUndo, false);
    for (const t of transactions) { await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), t.after, "Combined Redo full context"); }
    assert.equal(ui.session.snapshot().canRedo, false); console.log("PASS: artist complete cross-tool history");
}
async function reviseAuthentic({rawPath, file, id, calibration}) {
    const {ui, $, ok, change, choose, tool, pointer} = await environment();
    await ok({type: "open", kind: "ansi", path: rawPath});
    const base = ui.session.snapshot().state, ordinary = id === "B5-0021";
    assert.equal(base.source.bytesBase64, fs.readFileSync(rawPath).toString("base64"));
    const x = ordinary ? 71 : 10, y = ordinary ? 1 : 0, retained = ordinary ? 230 : 89, omitted = ordinary ? 153 : 91;
    const ascii = {blink: false, owner: y * 80 + x, bytes: [32], fg: ordinary ? 0 : 7, bg: ordinary ? 7 : 0, explicitSpace: true};
    const pairCell = {blink: false, owner: retained, bytes: ordinary ? [162, 120] : [162, 121], fg: ordinary ? 0 : 15, bg: ordinary ? 7 : 0};
    assert.deepEqual(base.cells[ascii.owner], ascii);
    assert.deepEqual(base.cells.slice(retained, retained + 2), [pairCell, {...pairCell, bytes: null}]);
    assert.deepEqual(base.cells.slice(omitted, omitted + 2), ordinary ?
        [{blink: false, owner: 153, bytes: [162, 105], fg: 7, bg: 7}, {blink: false, owner: 153, bytes: null, fg: 7, bg: 7}] :
        [{blink: false, owner: 91, bytes: [162, 171], fg: 15, bg: 0}, {blink: false, owner: 91, bytes: null, fg: 8, bg: 7}]);
    let want = structuredClone(base); const transactions = [];
    const transact = async (label, action) => {
        const before = context(ui.session.snapshot()); await action(); assert.deepEqual(ui.session.snapshot().state, want, label);
        transactions.push({before, after: context(ui.session.snapshot())}); want = structuredClone(want);
        console.log(`PASS: artist ${id} ${label}`);
    };
    const press = async i => { await pointer("mouseDown", i % 80, Math.floor(i / 80)); await pointer("mouseUp", i % 80, Math.floor(i / 80)); };
    await choose("a262"); await tool("freehand"); await change("#big5-drawing-split", true);
    for (const [suffix, value] of [["left-fg", 12], ["left-bg", 1], ["right-fg", 3], ["right-bg", 6]]) await change("#big5-drawing-" + suffix, value);
    for (const i of [retained, omitted]) {
        want.cells[i] = {blink: false, owner: i, bytes: [162, 98], ...pairs[0]}; want.cells[i + 1] = {blink: false, owner: i, bytes: null, ...pairs[1]};
        await transact("new split brush identity", () => press(i));
    }
    await tool("draw-colorize"); await change('#big5-drawing-split', false); await ok({type: "setTypingColors", fg: 9, bg: 0});
    want.cells[retained + 1].fg = 9; await transact("retained physical-half colour", () => press(retained + 1));
    await choose("41"); await tool("line-character"); await ok({type: "setTypingColors", fg: 6, bg: 0});
    // Three hand-authored diagonal targets. Resolve only displaced owners from
    // the untouched source state; do not call production edit/geometry planners.
    for (const [px, py] of [[0, 8], [1, 9], [2, 10]]) {
        const i = py * 80 + px, owner = want.cells[i].owner, width = want.cells[owner].bytes.length;
        for (let j = owner; j < owner + width; j++) { const {fg, bg} = want.cells[j]; want.cells[j] = {blink: false, owner: j, bytes: [32], fg, bg}; }
        want.cells[i] = {blink: false, owner: i, bytes: [65], fg: 6, bg: 0};
    }
    await transact("literal line preserves displaced attributes", async () => { await pointer("mouseDown", 0, 8); await pointer("mouseMove", 2, 10, true); await pointer("mouseUp", 2, 10); });
    await tool("select"); await ok({type: "selectRectangle", anchor: {x, y}, focus: {x: 79, y: y + 1}});
    const selected = context(ui.session.snapshot()), width = 81 - x;
    assert.deepEqual(selected.rectangle.bounds, {x, y, columns: 80 - x, rows: 2});
    assert.deepEqual(selected.rectangle.footprint, {x: x - 1, y, columns: width, rows: 2, mask: [false, ...Array(width - 1).fill(true), ...Array(width).fill(true)]});
    const drawn = structuredClone(want), copy = structuredClone(drawn), move = structuredClone(drawn);
    for (const expected of [copy, move]) {
        expected.cells[y * 80 + 79] = {...ascii, owner: y * 80 + 79};
        const target = (y + 1) * 80 + 78;
        expected.cells[target] = {...drawn.cells[retained], owner: target}; expected.cells[target + 1] = {...drawn.cells[retained + 1], owner: target};
    }
    // Clear before placing retained data: overlap must not erase newly placed cells.
    for (let row = y; row <= y + 1; row++) for (let col = row === y ? x : x - 1; col < 80; col++) {
        const i = row * 80 + col; move.cells[i] = {blink: false, owner: i, bytes: [32], fg: 7, bg: 0};
    }
    move.cells[y * 80 + 79] = {...ascii, owner: y * 80 + 79};
    const target = (y + 1) * 80 + 78;
    move.cells[target] = {...drawn.cells[retained], owner: target}; move.cells[target + 1] = {...drawn.cells[retained + 1], owner: target};
    await ok({type: "copySelection"}); assert.deepEqual(context(ui.session.snapshot()), selected);
    await ok({type: "beginPaste"}); assert.equal(ui.session.snapshot().preview.block.cells[0], null);
    assert.deepEqual(ui.session.snapshot().preview.block.reference, {x: 1, y: 0});
    await ok({type: "positionPreview", x: 79, y}); assert.deepEqual(ui.session.snapshot().state, drawn);
    await ok({type: "placePreview"}); assert.deepEqual(ui.session.snapshot().state, copy, "Newly drawn pair survives shaped clipped Paste");
    const pasted = context(ui.session.snapshot()); await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), selected);
    await ok({type: "redo"}); assert.deepEqual(context(ui.session.snapshot()), pasted);
    await ok({type: "undo"}); assert.deepEqual(context(ui.session.snapshot()), selected);
    want = move;
    await transact("clipped overlapping Move retains new pair and drops omitted new pair", async () => {
        await ok({type: "beginMoveBlock"}); await ok({type: "positionPreview", x: 79, y});
        if (calibration !== "move") await ok({type: "placePreview"});
    });
    assert.deepEqual(want.cells.slice(omitted, omitted + 2), [omitted, omitted + 1].map(owner => ({blink: false, owner, bytes: [32], fg: 7, bg: 0})));
    await history(ui, ok, transactions, base);
    assert.deepEqual(want.source, base.source); assert.deepEqual(want.rendering, base.rendering);
    await ok({type: "saveAs", destination: file}); assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(file)).state, want);
    return want;
}
module.exports = {createDrawing, reviseAuthentic};
