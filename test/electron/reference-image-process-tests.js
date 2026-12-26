const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const JSON5 = require("json5");
const {app, dialog, ipcMain, nativeImage} = require("electron");
const {wait} = require("./setup-tests");

require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const scratch = fs.mkdtempSync("/tmp/opencode/reference-image-");
app.setPath("userData", scratch);
const authentic = process.argv.includes("--authentic");
const configPath = authentic ? process.env.MOEB5_LOCAL_CONFIG : path.resolve("app/big5/data/private-slots-default-config.json");
const controller = `require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready`;
const timer = setTimeout(() => { console.error("Reference image check timed out"); app.exit(1); }, 115000);

app.whenReady().then(async () => {
    assert.ok(configPath, "Authentic run requires the local profile");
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
    win.setContentSize(1000, 740);
    const js = script => win.webContents.executeJavaScript(script).catch(error => {
        throw new Error(`Renderer check failed: ${script}`, {cause: error});
    });
    const command = cmd => js(`${controller}.then(async ui => {
        const {ok, error} = await ui.command(${JSON.stringify(cmd)});
        return {ok, error};
    })`);
    const settle = async () => {
        await js(`${controller}.then(ui => ui.idle())`);
        await js("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))");
    };
    const item = id => menus.get(win.id).getMenuItemById(id);
    const view = "document.getElementById('reference_image')";
    const image = `getComputedStyle(${view}).backgroundImage`;
    const shown = `!${view}.hidden && getComputedStyle(${view}).display !== 'none'`;
    const opacity = `Number(getComputedStyle(${view}).opacity)`;
    const state = () => js(`${controller}.then(ui => {
        const {state, cursor, selectionMode, rectangle, dirty, canUndo, canRedo} = ui.session.snapshot();
        return {state, cursor, selectionMode, rectangle, dirty, canUndo, canRedo};
    })`);
    const png = () => js(`${controller}.then(async ui => {
        const result = await ui.command({type: 'exportPng'});
        if (!result.ok) throw Error(result.error.message);
        return Buffer.from(result.bytes).toString('base64');
    })`);

    await settle();
    if (authentic) {
        const result = await command({type: "open", kind: "ansi", path: path.resolve(".local-corpus/intake/ANS/503.ans")});
        assert.equal(result.ok, true, JSON.stringify(result.error));
    }
    assert.ok(item("open_reference_image")?.enabled, "View menu offers Open Reference Image");
    assert.ok(!item("show_reference_image").enabled && !item("show_reference_image").checked);
    assert.equal(item("clear_reference_image"), null, "View menu has no Clear Reference Image action");
    assert.ok(!item("increase_reference_opacity").enabled);
    assert.equal(await js(image), "none");

    const fixture = nativeImage.createFromBitmap(Buffer.from([0, 0, 255, 255, 0, 0, 255, 255]), {width: 2, height: 1});
    const pngPath = path.join(scratch, "reference.png");
    const jpegFolder = path.join(scratch, "other images");
    const jpegPath = path.join(jpegFolder, "reference.jpg");
    const invalidPath = path.join(scratch, "invalid.png");
    const artworkPath = path.join(scratch, "artwork.ans");
    fs.writeFileSync(pngPath, fixture.toPNG());
    fs.mkdirSync(jpegFolder);
    fs.writeFileSync(jpegPath, fixture.toJPEG(90));
    fs.writeFileSync(invalidPath, "not an image");
    const largeFilePath = path.join(scratch, "large-file.png");
    fs.copyFileSync(pngPath, largeFilePath);
    fs.truncateSync(largeFilePath, 16 * 1024 * 1024 + 1);
    const wide = nativeImage.createFromBitmap(Buffer.alloc(8193 * 4, 255), {width: 8193, height: 1});
    const widePngPath = path.join(scratch, "wide.png");
    fs.writeFileSync(widePngPath, wide.toPNG());
    const highPixelCountPath = path.join(scratch, "many-pixels.jpg");
    {
        const width = 4000, height = 4001;
        const manyPixels = nativeImage.createFromBitmap(Buffer.alloc(width * height * 4, 255), {width, height});
        fs.writeFileSync(highPixelCountPath, manyPixels.toJPEG(90));
    }
    const saved = await command({type: "saveAs", destination: artworkPath});
    assert.equal(saved.ok, true, JSON.stringify(saved.error));
    const baselineArtwork = fs.readFileSync(artworkPath);
    const baseline = await state();
    const baselinePng = await png();
    const preview = () => js("Array.from(document.querySelectorAll('#preview canvas'), canvas => canvas.toDataURL()).join(' ')");
    const baselinePreview = await preview();

    const originalPicker = dialog.showOpenDialog, originalSyncPicker = dialog.showOpenDialogSync, originalSavePicker = dialog.showSaveDialog;
    const folderPreference = "big5_reference_image_folder";
    const savedFolder = () => JSON5.parse(fs.readFileSync(path.join(scratch, "preferences.json"), "utf8"))[folderPreference];
    let nextPath, pickerCalls = 0, pickerHold, pickerOptions;
    dialog.showOpenDialog = async (_owner, options) => {
        pickerCalls++;
        pickerOptions = options;
        if (pickerHold) return pickerHold();
        return {canceled: !nextPath, filePaths: nextPath ? [nextPath] : []};
    };
    async function checkRememberedFolder() {
        await openImageWithShortcut(pngPath, [process.platform === "darwin" ? "meta" : "control", "shift"]);
        assert.equal(Object.hasOwn(pickerOptions, "defaultPath"), false, "The first reference picker uses the native default");
        const pngImage = await js(image);
        assert.match(pngImage, /^url\("data:image\/png;base64,/);

        await openImage(null);
        assert.equal(pickerOptions.defaultPath, scratch, "Reopening starts in the last selected image folder");
        assert.equal(savedFolder(), scratch, "The selected folder is stored in the profile");
        await openImage(jpegPath);
        assert.equal(pickerOptions.defaultPath, scratch, "Canceling preserves the starting folder");
        assert.equal(savedFolder(), jpegFolder, "Selecting another folder replaces the stored folder");
        assert.notEqual(await js(image), pngImage, "The second image loads");
        await openImage(null);
        assert.equal(pickerOptions.defaultPath, jpegFolder, "Reopening starts in the updated folder");

        fs.unlinkSync(jpegPath);
        fs.rmdirSync(jpegFolder);
        await openImage(null);
        assert.equal(Object.hasOwn(pickerOptions, "defaultPath"), false, "A deleted folder falls back to the native default");

        const prefs = require("../../app/prefs");
        const setPreference = prefs.set;
        let failedFolderWrites = 0;
        prefs.set = (key, value) => {
            if (key !== folderPreference) return setPreference(key, value);
            failedFolderWrites++;
            throw Object.assign(new Error("Read-only preferences"), {code: "EROFS"});
        };
        try {
            await openImage(pngPath);
            assert.equal(failedFolderWrites, 1);
            assert.equal(await js(image), pngImage, "A preference write failure does not prevent loading the chosen image");
            assert.equal(savedFolder(), jpegFolder, "A failed write does not change the saved folder");
        } finally {
            prefs.set = setPreference;
        }
        console.log("PASS: reference image picker remembers the last selected folder");
    }
    function holdPicker() {
        const {promise: entered, resolve: signalEntry} = deferred();
        const {promise: result, resolve: finish} = deferred();
        pickerHold = () => { signalEntry(); return result; };
        return {entered, finish};
    }
    function deferred() {
        // Electron 28 runs Node 18, before Promise.withResolvers.
        let resolve;
        const promise = new Promise(done => { resolve = done; });
        return {promise, resolve};
    }
    async function openImage(file) {
        nextPath = file;
        const calls = pickerCalls;
        item("open_reference_image").click();
        await wait(win, `${controller}.then(ui => ui.idle()).then(() => true)`);
        await settle();
        assert.equal(pickerCalls, calls + 1, "Menu opens the native picker once");
    }
    async function openImageWithShortcut(file, modifiers) {
        nextPath = file;
        const calls = pickerCalls;
        await js(`${controller}.then(ui => ui.focusArtwork())`);
        await key("O", modifiers);
        await wait(win, `${controller}.then(ui => ui.idle()).then(() => true)`);
        await settle();
        assert.equal(pickerCalls, calls + 1, "Reference-image shortcut opens its picker once");
    }
    async function key(keyCode, modifiers) {
        win.webContents.sendInputEvent({type: "keyDown", keyCode, modifiers});
        win.webContents.sendInputEvent({type: "keyUp", keyCode, modifiers});
        await settle();
    }
    const point = target => js(`(() => {
            const r = document.getElementById(${JSON.stringify(target)}).getBoundingClientRect();
            return {x: Math.ceil(Math.max(0, r.left) + 20), y: Math.ceil(Math.max(0, r.top) + 20)};
        })()`);
    async function wheel(target, deltaY, modifiers) {
        const {x, y} = await point(target);
        await win.webContents.debugger.sendCommand("Input.dispatchMouseEvent", {type: "mouseWheel", x, y, deltaX: 0, deltaY, modifiers});
        await settle();
    }
    try {
        if (process.argv.includes("--picker-folder")) {
            await checkRememberedFolder();
            return;
        }
        win.webContents.debugger.attach("1.3");
        await js(`${controller}.then(ui => ui.focusArtwork())`);
        await key("Tab", ["control"]);
        assert.equal(await js(shown), false, "Ctrl+Tab is inert without a reference image");
        assert.equal(pickerCalls, 0);
        let artworkPickerCalls = 0;
        dialog.showOpenDialogSync = () => { artworkPickerCalls++; return undefined; };
        await openImageWithShortcut(pngPath, [process.platform === "darwin" ? "meta" : "control", "shift"]);
        assert.equal(artworkPickerCalls, 0, "Reference-image shortcut never opens artwork picker");
        const referenceCallsBeforeArtworkShortcut = pickerCalls;
        await js(`${controller}.then(ui => ui.focusArtwork())`);
        await key("O", ["control", "alt"]);
        await settle();
        assert.equal(artworkPickerCalls, 1, "Ctrl+Alt+O opens artwork picker");
        assert.equal(pickerCalls, referenceCallsBeforeArtworkShortcut, "Ctrl+Alt+O never opens reference picker");
        dialog.showOpenDialogSync = originalSyncPicker;
        const original = await js(image);
        assert.match(original, /^url\("data:image\/png;base64,/);
        assert.equal(await js(opacity), 0.4);
        assert.equal(await js(shown), true);
        assert.equal(item("show_reference_image").checked, true);
        await wheel("canvas_container", -120, 1);
        await key("]", ["alt"]);
        item("increase_reference_opacity").click();
        await settle();
        assert.equal(await js(opacity), 0.55);

        await key("Tab", ["control"]);
        assert.equal(await js(shown), false, "Ctrl+Tab hides the reference");
        assert.equal(item("show_reference_image").checked, false);
        assert.equal(item("increase_reference_opacity").enabled, false);
        await wheel("canvas_container", -120, 1);
        await key("Tab", ["control"]);
        assert.equal(await js(shown), true, "Ctrl+Tab shows the reference");
        assert.equal(await js(opacity), 0.55, "Showing again restores opacity");
        assert.equal(item("show_reference_image").checked, true);

        await js("document.querySelector('[data-bank-page-input]').focus()");
        assert.equal(await js("document.activeElement.matches('[data-bank-page-input]')"), true);
        await key("Tab", ["control"]);
        await wheel("canvas_container", -120, 1);
        assert.equal(await js(shown), true, "Form focus suppresses the toggle");
        assert.equal(await js(opacity), 0.55, "Form focus suppresses opacity");
        await js(`${controller}.then(ui => ui.focusArtwork())`);
        await wheel("toolbar", -120, 1);
        await wheel("canvas_container", 120, 0);
        assert.equal(await js(opacity), 0.55, "Plain and out-of-artwork wheel do not set opacity");
        await key("[", ["alt"]);
        assert.equal(await js(opacity), 0.5);
        await wheel("canvas_container", 120, 1);
        assert.equal(await js(opacity), 0.45);
        for (let step = 0; step < 12; step++) item("decrease_reference_opacity").click();
        await settle();
        assert.equal(await js(opacity), 0);
        assert.equal(item("show_reference_image").checked, true, "Zero opacity is still shown");
        for (let step = 0; step < 22; step++) item("increase_reference_opacity").click();
        await settle();
        assert.equal(await js(opacity), 1);

        await openImage(null);
        await openImage(invalidPath);
        await wait(win, "document.getElementById('big5-notifications').textContent.includes('Could not open reference image')");
        assert.equal(await js(image), original);
        assert.equal(await js(opacity), 1);

        const notifications = "document.getElementById('big5-notifications').textContent";
        await openImage(largeFilePath);
        assert.match(await js(notifications), /16 MiB/, "The menu reports the file-size limit");
        await openImage(widePngPath);
        assert.match(await js(notifications), /8,192/, "The menu reports the PNG dimension limit");
        const apiError = await js(`${controller}.then(ui => ui.localDrawing("editor", {
            action: "referenceOpen", path: ${JSON.stringify(highPixelCountPath)}
        }).then(() => null, error => error.message))`);
        assert.match(apiError, /16 million pixels/, "The drawing API reports the JPEG pixel-count limit");
        assert.equal(await js(image), original);
        assert.equal(await js(shown), true);
        assert.equal(await js(opacity), 1);
        assert.deepEqual(await state(), baseline, "Rejected reference images leave the drawing unchanged");

        await openImage(jpegPath);
        assert.notEqual(await js(image), original);
        assert.equal(await js(opacity), 0.4);
        item("show_reference_image").click();
        await settle();
        assert.equal(await js(shown), false, "Menu click can also hide the reference");
        await key("Tab", ["control"]);
        assert.equal(await js(shown), true);

        await wheel("canvas_container", -120, 2);
        assert.ok(Math.abs(win.webContents.zoomFactor - 1.1) < 1e-10, "Ctrl+wheel still zooms");
        const alignment = await js(`(() => {
            const canvas = document.getElementById('canvas_container'), viewport = document.getElementById('viewport');
            viewport.scrollLeft = 30; viewport.scrollTop = 30;
            const a = canvas.getBoundingClientRect(), b = ${view}.getBoundingClientRect(), style = getComputedStyle(${view});
            return {same: ['x', 'y', 'width', 'height'].every(key => a[key] === b[key]),
                scrolled: !!(viewport.scrollLeft || viewport.scrollTop), fit: style.backgroundSize, hit: style.pointerEvents};
        })()`);
        const {fit, ...geometry} = alignment;
        assert.deepEqual(geometry, {same: true, scrolled: true, hit: "none"});
        assert.match(fit, /^100%(?: auto)?$/, "The image fits the artwork width and preserves its aspect ratio");
        assert.deepEqual(await state(), baseline, "Reference controls preserve artwork, cursor, selection and history");
        assert.equal(await preview(), baselinePreview);
        assert.equal(await png(), baselinePng);
        assert.equal((await command({type: "save"})).ok, true);
        assert.deepEqual(fs.readFileSync(artworkPath), baselineArtwork);

        let competingOpens = 0;
        dialog.showOpenDialogSync = () => { competingOpens++; };
        const held = holdPicker();
        item("open_reference_image").click();
        await held.entered;
        await main.open(win, true);
        assert.equal(competingOpens, 0, "The reference picker prevents the main-process artwork picker from opening");
        assert.equal(item("open_in_current_window").enabled, false);
        assert.equal(item("save_as").enabled, false);
        assert.equal(item("export_png").enabled, false);
        let competingSaves = 0;
        dialog.showSaveDialog = async () => {
            competingSaves++;
            return {canceled: true};
        };
        // Model a command already in transit when main disabled its menu item.
        win.send("big5_command", {type: "exportPng"});
        await js("new Promise(resolve => requestAnimationFrame(() => resolve(true)))");
        assert.equal(competingSaves, 0, "Renderer file commands wait for the reference picker to settle");
        held.finish({canceled: true, filePaths: []});
        pickerHold = null;
        await settle();
        assert.equal(item("save_as").enabled, true);
        assert.equal(competingSaves, 1, "The queued export can open its picker after the reference picker closes");

        const beforeOpen = await js(image);
        assert.equal((await command({type: "open", kind: "ansi", path: artworkPath})).ok, true);
        assert.equal(await js(image), beforeOpen, "Opening artwork in this window retains its reference");
        const other = await main.new_document_window({configPath});
        await other.webContents.executeJavaScript(`${controller}.then(ui => ui.idle())`);
        assert.equal(await other.webContents.executeJavaScript(image), "none");
        assert.equal(menus.get(other.id).getMenuItemById("show_reference_image").enabled, false);
        const late = holdPicker();
        menus.get(other.id).getMenuItemById("open_reference_image").click();
        await late.entered;
        const otherId = other.id;
        let latePublications = 0;
        const countLate = (_event, payload) => { if (payload.id === otherId && payload.loaded) latePublications++; };
        ipcMain.on("big5_reference_state", countLate);
        try {
            const closed = new Promise(resolve => other.once("closed", resolve));
            other.close();
            late.finish({canceled: false, filePaths: [pngPath]});
            pickerHold = null;
            await closed;
            assert.equal(latePublications, 0, "Closing discards a reference choice returned by the pending picker");
        } finally {
            ipcMain.removeListener("big5_reference_state", countLate);
        }

        win.focus();
        const {x, y} = await point("canvas_container");
        await win.webContents.debugger.sendCommand("Input.dispatchMouseEvent", {type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1});
        await win.webContents.debugger.sendCommand("Input.dispatchMouseEvent", {type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1});
        win.webContents.sendInputEvent({type: "keyDown", keyCode: "Z"});
        win.webContents.sendInputEvent({type: "char", keyCode: "Z"});
        win.webContents.sendInputEvent({type: "keyUp", keyCode: "Z"});
        await settle();
        assert.equal((await state()).dirty, true, "Artwork pointer and typing input still work with the overlay shown");
        assert.ok(item("show_reference_image").enabled && item("show_reference_image").checked,
            "Reference remains available after artwork edits without a Clear action");
        console.log(`PASS: reference image menu, Ctrl+Tab, opacity, geometry and artwork isolation (${authentic ? "authentic 503.ans" : "shipped profile"})`);
    } finally {
        dialog.showOpenDialog = originalPicker;
        dialog.showOpenDialogSync = originalSyncPicker;
        dialog.showSaveDialog = originalSavePicker;
        menu.document_menu = documentMenu;
    }
}).then(() => { clearTimeout(timer); app.exit(0); }, error => { console.error(error); app.exit(1); });
