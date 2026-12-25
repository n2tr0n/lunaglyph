const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {app, dialog, nativeImage} = require("electron");
const {wait} = require("./setup-tests");

require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const scratch = fs.mkdtempSync("/tmp/opencode/drawing-grid-");
app.setPath("userData", scratch);
const authentic = process.argv.includes("--authentic");
const configPath = authentic ? process.env.MOEB5_LOCAL_CONFIG : path.resolve("app/big5/data/private-slots-default-config.json");
const controller = `require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready`;
const grid = "document.getElementById('big5-drawing-grid')";
const timer = setTimeout(() => { console.error("Drawing Grids check timed out"); app.exit(1); }, 115000);

app.whenReady().then(async () => {
    assert.ok(configPath, "The authentic run requires the local profile");
    const main = require("../../app/moebius");
    const menu = require("../../app/menu");
    const documentMenu = menu.document_menu;
    const menus = new Map();
    menu.document_menu = function (win, ...args) {
        const result = documentMenu.call(this, win, ...args);
        menus.set(win.id, result);
        return result;
    };
    const win = await main.new_document_window({configPath});
    win.setContentSize(780, 430);
    const js = (script, target = win) => target.webContents.executeJavaScript(script);
    const settle = async (target = win) => {
        await js(`${controller}.then(ui => ui.idle())`, target);
        await js("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))", target);
    };
    async function command(cmd) {
        const result = await js(`${controller}.then(async ui => {
            const {ok, error, canceled} = await ui.command(${JSON.stringify(cmd)});
            return {ok, error, canceled};
        })`);
        assert.equal(result.ok, true, `${cmd.type}: ${JSON.stringify(result.error)}`);
        await settle();
        return result;
    }
    const item = (id, target = win) => menus.get(target.id).getMenuItemById(id);
    const sizes = target => item("drawing_grids", target).submenu.items;
    const checked = target => sizes(target).filter(entry => entry.checked).map(entry => entry.label);
    const hidden = target => js(`getComputedStyle(${grid}).display === 'none'`, target);
    const state = () => js(`${controller}.then(ui => {
        const {state, cursor, selectionMode, rectangle, dirty, canUndo, canRedo} = ui.session.snapshot();
        return {state, cursor, selectionMode, rectangle, dirty, canUndo, canRedo};
    })`);
    const preview = () => js("Array.from(document.querySelectorAll('#preview canvas'), canvas => canvas.toDataURL())");
    const png = () => js(`${controller}.then(async ui => {
        const result = await ui.command({type: "exportPng"});
        if (!result.ok) throw new Error(JSON.stringify(result.error));
        return Buffer.from(result.bytes).toString("base64");
    })`);
    const lines = () => js(`Array.from(${grid}.querySelectorAll('line'), line =>
        ['x1', 'y1', 'x2', 'y2'].map(name => Number(line.getAttribute(name))))`);
    async function choose(label, expected) {
        const entry = sizes().find(candidate => candidate.label === label);
        assert.ok(entry.enabled, `${label} is enabled`);
        entry.click();
        await settle();
        assert.deepEqual(checked(), expected);
        assert.equal(await hidden(), !expected.length);
    }

    await settle();
    if (authentic) await command({type: "open", kind: "ansi", path: path.resolve(".local-corpus/intake/ANS/503.ans")});
    const view = menus.get(win.id).items.find(entry => entry.label === "&View");
    assert.ok(view?.submenu.items.some(entry => entry.id === "drawing_grids" && entry.label === "Drawing Grids"),
        "View offers Drawing Grids");
    assert.deepEqual(sizes().map(entry => [entry.label, entry.type, entry.accelerator]),
        ["4×2", "6×3", "8×4", "12×6", "16×8"].map(label => [label, "checkbox", null]));
    assert.deepEqual(checked(), []);
    assert.equal(await hidden(), true);

    const projectPath = path.join(scratch, "baseline.mb5");
    await command({type: "saveAs", destination: projectPath});
    const baseline = await state();
    const baselineProject = fs.readFileSync(projectPath);
    const baselinePreview = await preview();
    const baselinePng = await png();

    await choose("4×2", ["4×2"]);
    await choose("6×3", ["6×3"]);
    await choose("6×3", []);
    await choose("8×4", ["8×4"]);
    const lineRegion = await js(`(() => {
        const canvas = document.getElementById('canvas_container').getBoundingClientRect();
        return {x: Math.round(canvas.left + 77), y: Math.round(canvas.top + 30), width: 6, height: 16};
    })()`);
    const captureLine = async () => (await win.webContents.capturePage()).crop(lineRegion).toBitmap();
    const withLine = await captureLine();
    await choose("8×4", []);
    const withoutLine = await captureLine();
    assert.ok(withLine.length > 0 && withLine.length === withoutLine.length);
    assert.notDeepEqual(withLine, withoutLine, "The first vertical grid line changes the visible artwork surface");
    await choose("8×4", ["8×4"]);

    const clip = await js(`(() => {
        const canvas = document.getElementById('canvas_container'), viewport = document.getElementById('viewport');
        viewport.scrollLeft = 30; viewport.scrollTop = 30;
        const a = canvas.getBoundingClientRect(), b = ${grid}.getBoundingClientRect();
        return {aligned: ['x', 'y', 'width', 'height'].every(key => a[key] === b[key]),
            scrolled: viewport.scrollLeft > 0 && viewport.scrollTop > 0,
            transparent: getComputedStyle(${grid}).pointerEvents === 'none'};
    })()`);
    assert.deepEqual(clip, {aligned: true, scrolled: true, transparent: true});
    const beforeZoom = await lines();
    view.submenu.items.find(entry => entry.label === "Zoom In").click();
    await settle();
    assert.ok(Math.abs(win.webContents.zoomFactor - 1.1) < 1e-10);
    assert.deepEqual(await lines(), beforeZoom, "Zoom leaves the grid on the same cell boundaries");
    view.submenu.items.find(entry => entry.label === "Actual Size").click();
    await settle();
    await js("document.getElementById('viewport').scrollTo(0, 0)");

    // Delay delivery across modal entry while preserving both native menu handlers.
    const originalSend = win.send;
    let gridCommand;
    win.send = function (channel, payload) {
        if (channel === "big5_command" && payload.type === "setDrawingGrid") gridCommand = payload;
        else return originalSend.call(this, channel, payload);
    };
    try {
        sizes().find(entry => entry.label === "12×6").click();
    } finally {
        win.send = originalSend;
    }
    assert.ok(gridCommand);
    item("set_canvas_size").click();
    await wait(win, "document.getElementById('big5-resize-dialog').open");
    assert.equal(item("drawing_grids").enabled, false);
    win.send("big5_command", gridCommand);
    await settle();
    assert.deepEqual(await lines(), beforeZoom, "An in-flight grid command cannot change the view behind Set Canvas Size");
    assert.deepEqual(checked(), ["8×4"], "The menu restores the accepted preset after modal rejection");
    await js("document.querySelector('#big5-resize-dialog button[type=button]').click()");
    await settle();
    assert.ok(item("drawing_grids").enabled);

    const referencePath = path.join(scratch, "reference.png");
    fs.writeFileSync(referencePath, nativeImage.createFromBitmap(Buffer.from([0, 0, 255, 255]), {width: 1, height: 1}).toPNG());
    const originalPicker = dialog.showOpenDialog;
    dialog.showOpenDialog = async () => ({canceled: false, filePaths: [referencePath]});
    try {
        item("open_reference_image").click();
        await wait(win, "!document.getElementById('reference_image').hidden");
    } finally {
        dialog.showOpenDialog = originalPicker;
    }
    assert.equal(await hidden(), false, "Reference and grid can both be shown");
    assert.deepEqual(await state(), baseline, "Grid choices preserve artwork, cursor, selection and history");
    assert.deepEqual(await preview(), baselinePreview);
    assert.deepEqual(await png(), baselinePng);
    await command({type: "save"});
    assert.deepEqual(fs.readFileSync(projectPath), baselineProject);

    const other = await main.new_document_window({configPath});
    await settle(other);
    assert.deepEqual(checked(other), []);
    assert.equal(await hidden(other), true);
    assert.deepEqual(checked(), ["8×4"]);
    other.close();
    win.focus();

    await command({type: "resizeCanvas", columns: 10, rows: 9});
    assert.deepEqual(await lines(), [[80, 0, 80, 180], [0, 80, 100, 80], [0, 160, 100, 160]]);
    await command({type: "resizeCanvas", columns: 8, rows: 3});
    assert.deepEqual(await lines(), [], "A boundary at the outer edge is omitted");
    await command({type: "undo"});
    assert.deepEqual(await lines(), [[80, 0, 80, 180], [0, 80, 100, 80], [0, 160, 100, 160]]);
    await command({type: "redo"});
    assert.deepEqual(await lines(), []);
    const originalMessageBox = dialog.showMessageBox;
    dialog.showMessageBox = async () => ({response: 2});
    try {
        const opened = await command({type: "open", kind: "project", path: projectPath});
        assert.ok(!opened.canceled, "Discarding resize changes opens the saved artwork");
    } finally {
        dialog.showMessageBox = originalMessageBox;
    }
    assert.deepEqual(checked(), ["8×4"]);
    assert.deepEqual(await lines(), beforeZoom, "Artwork replacement updates the current grid");

    await js(`${controller}.then(ui => ui.focusArtwork())`);
    const {x, y} = await js(`(() => {
        const r = document.getElementById('canvas_container').getBoundingClientRect();
        return {x: Math.ceil(r.left + 80), y: Math.round(r.top + 30)};
    })()`);
    const beforeClick = (await state()).state;
    const owner = beforeClick.cells[beforeClick.columns + 8].owner;
    win.webContents.debugger.attach("1.3");
    await win.webContents.debugger.sendCommand("Input.dispatchMouseEvent", {type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1});
    await win.webContents.debugger.sendCommand("Input.dispatchMouseEvent", {type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1});
    await settle();
    const cursor = (await state()).cursor;
    assert.deepEqual([cursor.x, cursor.y], [owner % beforeClick.columns, 1], "A click on a grid line reaches its artwork cell");
    win.webContents.sendInputEvent({type: "keyDown", keyCode: "Z"});
    win.webContents.sendInputEvent({type: "char", keyCode: "Z"});
    win.webContents.sendInputEvent({type: "keyUp", keyCode: "Z"});
    await settle();
    assert.equal((await state()).dirty, true, "Artwork input still works with the grid shown");
    console.log(`PASS: Drawing Grids menu, geometry, resize and artwork isolation (${authentic ? "authentic 503.ans" : "shipped profile"})`);
}).then(() => { clearTimeout(timer); app.exit(0); }, error => { console.error(error); app.exit(1); });
