const assert = require("node:assert/strict");
const {selectTool, activeTool} = require("./tool-controls");
const {ipcRenderer} = require("electron");
const {openChooser} = require("./chooser-controls");

async function toolbox() {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const $ = id => document.getElementById(id);
    assert.equal($("big5-picker"), null, "Obsolete top glyph row is absent");
    assert.ok($("big5-bank-host"), "Functional character bank remains available");
    assert.ok($("big5-tool-select"), "Select/Text is available in the sidebar");
    assert.ok($("big5-tool-draw"), "Draw is available in the sidebar");
    assert.equal($("big5-tool-colorize"), null, 'Standalone Colorize is retired');
    for (const id of ["fill", "eyedropper", "line", "rectangle", "ellipse"]) assert.ok($(`big5-tool-${id}`), `${id} is available in the sidebar`);
    assert.equal($("big5-tool-mode"), null, "Shape families replace the Other tools selector");
    assert.ok($("big5-shape-mode"), "Shape mode is contextual to the selected family");
    assert.equal(activeTool(), "select");
    assert.equal($("big5-tool-select").getAttribute("aria-pressed"), "true");
    assert.equal($("big5-draw-controls").hidden, true);
    const before = ui.session.snapshot();
    const bounds = () => ["toolbar", "canvas_container"].map(id => {
        const r = $(id).getBoundingClientRect(); return [r.x, r.y, r.width, r.height];
    });
    const initialBounds = bounds();
    $("big5-tool-draw").click(); await ui.idle();
    assert.equal(activeTool(), "freehand");
    assert.equal($("big5-draw-controls").hidden, false);
    assert.equal($("big5-colors"), null);
    await selectTool("stamp");
    await require('./draw-controls').changeDrawingControl('big5-drawing-split', true);
    await selectTool("select"); $("big5-tool-draw").click(); await ui.idle();
    assert.equal(activeTool(), "freehand");
    assert.equal(require('./draw-controls').splitEnabled(), true);
    assert.equal(require('./draw-controls').rightIndex('fg'), '7');
    assert.equal($('big5-drawing-right-fg').disabled,true,'ASCII does not use the right pair');
    const drawBounds = bounds();
    assert.deepEqual(drawBounds[0].slice(0, 3), initialBounds[0].slice(0, 3), "toolbars retain their horizontal frame");
    assert.equal(drawBounds[0][3], 58, "Draw uses its approved compact toolbar height");
    assert.deepEqual([drawBounds[1][0], ...drawBounds[1].slice(2)], [initialBounds[1][0], ...initialBounds[1].slice(2)], "tool changes preserve artwork x-position and pixel dimensions");
    assert.equal(drawBounds[1][1] - initialBounds[1][1], drawBounds[0][3] - initialBounds[0][3], "artwork offset follows the actual toolbar-height change without changing cell geometry");
    for (const id of ["big5-tool-select", "big5-tool-draw", "big5-tool-fill", "big5-tool-eyedropper", "big5-tool-line", "big5-tool-rectangle", "big5-tool-ellipse"]) {
        assert.equal($(id).getBoundingClientRect().width, 48); assert.equal($(id).getBoundingClientRect().height, 48);
        assert.ok($(id).getAttribute("aria-label")); assert.ok($(id).title);
        const icon = $(id).querySelector("img");
        assert.ok(icon, `${id} contains an icon`);
        assert.equal(icon.alt, "");
        assert.equal(icon.getAttribute("aria-hidden"), "true");
        assert.equal(icon.complete, true, `${id} icon is loaded`);
        assert.equal(icon.naturalWidth, 48, `${id} bundled icon width`);
        assert.equal(icon.naturalHeight, 48, `${id} bundled icon height`);
    }
    const iconNames = {select: "select", draw: "brush", fill: "fill", eyedropper: "sample", line: "line", rectangle: "rectangle_outline", ellipse: "ellipse_outline"};
    const iconFor = id => $(`big5-tool-${id}`).querySelector("img");
    for (const [id, name] of Object.entries(iconNames)) assert.match(iconFor(id).src, new RegExp(`/img/${name}\\.png$`), `${id} uses its bundled icon`);
    const drawIcon = iconFor("draw"), fillIcon = iconFor("fill");
    assert.equal(getComputedStyle(drawIcon).width, "24px");
    assert.equal(getComputedStyle(drawIcon).height, "24px");
    const initialDark = document.body.classList.contains("dark");
    const contrast = (foreground, background) => {
        const channel = value => {
            value /= 255;
            return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
        };
        const luminance = rgb => .2126 * channel(rgb[0]) + .7152 * channel(rgb[1]) + .0722 * channel(rgb[2]);
        const [a, b] = [luminance(foreground), luminance(background)].sort((x, y) => y - x);
        return (a + .05) / (b + .05);
    };
    const sourcePixel = async image => {
        const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d", {willReadFrequently: true});
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] === 255) return [pixels[i], pixels[i + 1], pixels[i + 2]];
        assert.fail("Bundled icon has an opaque source pixel");
    };
    const mixed = (source, background, opacity) => source.map((channel, i) => channel * opacity + background[i] * (1 - opacity));
    const fillSource = await sourcePixel(fillIcon);
    assert.deepEqual(fillSource, [255, 255, 255], "Bundled unselected icon has opaque white source pixels");
    assert.equal(getComputedStyle(fillIcon).filter, "none", "Contrast source is not transformed by an icon filter");
    const nativeMove = async (x, y) => {
        await ipcRenderer.invoke("p2b-test-native", {events: [{type: "mouseMove", x, y}]});
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    };
    const checkUnselectedContrast = async (dark, hover) => {
        document.body.classList.toggle("dark", dark);
        const button = $("big5-tool-fill"), icon = iconFor("fill");
        button.setAttribute("aria-pressed", "false");
        const r = button.getBoundingClientRect();
        if (hover) {
            await nativeMove(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2));
        } else await nativeMove(innerWidth - 2, innerHeight - 2);
        assert.equal(button.matches(":hover"), hover, `${dark ? "dark" : "light"} ${hover ? "hover" : "normal"} pointer state is explicit`);
        const bg = getComputedStyle(button).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number);
        assert.equal(getComputedStyle(button).backgroundColor, hover ? "rgb(58, 64, 74)" : "rgb(41, 44, 51)", "Unselected backdrop matches its explicit normal/hover colour");
        const opacity = Number(getComputedStyle(icon).opacity);
        assert.equal(opacity, .85, "Unselected icon keeps the approved soft-white opacity");
        assert.equal(getComputedStyle(icon).filter, "none", "Neither theme transforms the source colour");
        const foreground = mixed(fillSource, bg, opacity);
        assert.ok(contrast(foreground, bg) >= 4.5, `${dark ? "dark" : "light"} theme ${hover ? "hover" : "normal"} icon contrast is at least 4.5:1`);
    };
    try {
        for (const dark of [false, true]) for (const hover of [false, true]) await checkUnselectedContrast(dark, hover);
        const draw = $("big5-tool-draw"), drawBounds = draw.getBoundingClientRect();
        await nativeMove(Math.round(drawBounds.left + drawBounds.width / 2), Math.round(drawBounds.top + drawBounds.height / 2));
        assert.equal(draw.matches(":hover"), true, "Selected Draw receives the trusted hover");
        assert.equal(getComputedStyle(draw).backgroundColor, "rgb(52, 80, 100)", "Hover preserves selected Draw background");
        assert.equal(getComputedStyle(drawIcon).opacity, "1", "Hover preserves selected Draw icon opacity");
        $("big5-tool-fill").disabled = true;
        const fillBounds = $("big5-tool-fill").getBoundingClientRect();
        await nativeMove(Math.round(fillBounds.left + fillBounds.width / 2), Math.round(fillBounds.top + fillBounds.height / 2));
        assert.equal($("big5-tool-fill").matches(":hover"), true, "Disabled Fill receives the trusted hover");
        assert.equal(getComputedStyle($("big5-tool-fill")).backgroundColor, "rgb(41, 44, 51)", "Disabled hover does not override the unselected dark backdrop");
        assert.equal(getComputedStyle(fillIcon).opacity, "0.55", "Disabled icon remains subdued");
        $("big5-tool-fill").disabled = false;
        document.body.classList.add("dark");
        assert.equal(getComputedStyle(drawIcon).filter, "none", "Dark theme preserves the white icon");
        document.body.classList.remove("dark");
        assert.equal(getComputedStyle(fillIcon).filter, "none", "Light theme keeps the soft-white unselected icon");
        assert.equal(getComputedStyle(drawIcon).filter, "none", "Light selected button keeps its white icon");
        $("big5-tool-draw").disabled = true;
        assert.equal(getComputedStyle(drawIcon).opacity, "0.55", "Disabled icon remains discernibly subdued");
        assert.equal(getComputedStyle(drawIcon).filter, "none", "Light disabled selected icon stays white");
        $("big5-tool-draw").disabled = false;
        $("big5-tool-select").focus();
        assert.notEqual(getComputedStyle($("big5-tool-select")).outlineStyle, "none", "Keyboard focus remains visible");
    } finally { document.body.classList.toggle("dark", initialDark); }
    assert.equal($("big5-shape-mode").value, "character");
    for (const family of ["line", "rectangle", "ellipse"]) {
        const familyBefore = ui.session.snapshot();
        await selectTool(`${family}-character`);
        assert.equal(activeTool(), `${family}-character`);
        assert.deepEqual(ui.session.snapshot(), familyBefore, "Family switching changes transient tool context only");
        assert.equal($(`big5-tool-${family}`).getAttribute("aria-pressed"), "true");
        for (const other of ["line", "rectangle", "ellipse"]) if (other !== family) assert.equal($(`big5-tool-${other}`).getAttribute("aria-pressed"), "false");
        assert.equal($(`big5-${family}-controls`).hidden, false);
        assert.equal($(`big5-${family}-colorize`).getAttribute('aria-pressed'), 'false');
        await selectTool(`${family}-colorize`);
        assert.equal(activeTool(), `${family}-colorize`);
        assert.equal($("big5-colorize-channels"), null);
        assert.equal($(`big5-${family}-colorize`).getAttribute('aria-pressed'), 'true');
        assert.equal($("big5-shape-mode-label").hidden, true);
        $(`big5-tool-${family}`).click(); await ui.idle();
        assert.equal(activeTool(), `${family}-colorize`, "Clicking the active family retains its current mode");
        assert.deepEqual(ui.session.snapshot(), familyBefore);
        if (family === "rectangle") assert.equal($("big5-rectangle-fill-label").hidden, true);
        if (family === "ellipse") assert.equal($("big5-ellipse-fill-label").hidden, true);
    }
    await selectTool("draw-colorize");
    assert.equal(activeTool(), "draw-colorize");
    assert.equal($("big5-draw-colorize").getAttribute("aria-pressed"), "true");
    assert.equal($("big5-colorize-channels"), null);
    assert.equal($("big5-shape-mode").hidden, true);
    assert.equal($("big5-tool-draw").getAttribute("aria-pressed"), "true");
    await require('./draw-controls').setColorizeChannels(false,true);
    for (const tool of ["fill", "eyedropper"]) {
        const snapshot = ui.session.snapshot(); await selectTool(tool);
        assert.equal(activeTool(), tool); assert.equal($("big5-shape-mode").hidden, true);
        assert.equal($("big5-colors"), null); assert.equal($("big5-apply"), null);
        assert.equal($("big5-draw-controls").hidden, true);
        assert.equal($("big5-colorize-channels"), null);
        assert.equal(!!$("big5-bank-host").getClientRects().length, false, "Fill and Eyedropper are agreed bank-free");
        assert.equal($("big5-mode-guidance"), null, "Tool changes do not restore the obsolete instruction block");
        assert.equal($("big5-info").textContent, "", "Usable panel has no ordinary status text mirror");
        assert.equal(document.activeElement, $("big5-text-input"));
        for (const id of ["select", "draw", "fill", "eyedropper", "line", "rectangle", "ellipse"]) assert.equal($(`big5-tool-${id}`).getAttribute("aria-pressed"), String(id === tool));
        assert.deepEqual(ui.session.snapshot(), snapshot, `${tool} changes only transient tool context`);
    }
    await selectTool('draw-colorize');
    assert.equal($("big5-draw-paint-fg").getAttribute('aria-pressed'), 'false'); assert.equal($("big5-draw-paint-bg").getAttribute('aria-pressed'), 'true');
    await selectTool("select");
    const after = ui.session.snapshot();
    for (const key of ["state", "cursor", "selection", "dirty", "canUndo", "canRedo"]) assert.deepEqual(after[key], before[key], `Tool-only change preserves ${key}`);
    await shapeStyles(ui);
    await shapeStyleGuards(ui);
    await productionGuards(ui);
    await documentAdmission(ui);
    await gatedTransitions(ui);
    await isolatedTransitions(ui);
    await shortWindow(ui);
    return {marker: "PASS: contextual toolbox production interactions", groups: 8};
}

async function shapeStyles(ui) {
    const $ = id => document.getElementById(id), before = ui.session.snapshot();
    const iconFor = id => $(`big5-tool-${id}`).querySelector("img");
    const right = async family => {
        const button = $(`big5-tool-${family}`); button.scrollIntoView({block: "nearest"});
        const r = button.getBoundingClientRect(), x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2);
        await ipcRenderer.invoke("p2b-test-native", {events: [{type: "mouseDown", x, y, button: "right", clickCount: 1}, {type: "mouseUp", x, y, button: "right", clickCount: 1}]});
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); await ui.idle();
    };
    const style = (family, value, active = true) => {
        const b = $(`big5-tool-${family}`);
        assert.equal(b.dataset.style, value, "Sidebar exposes committed shape style");
        assert.match(b.title, /right.click/i); assert.match(b.getAttribute("aria-label"), new RegExp(value, "i"));
        assert.equal(b.getAttribute("aria-pressed"), String(active));
        if (active) { assert.equal(getComputedStyle(b).backgroundColor, "rgb(52, 80, 100)", "Shape style never overrides selected background"); assert.equal(getComputedStyle(b).color, "rgb(255, 255, 255)"); }
        else assert.equal(getComputedStyle(b).backgroundColor, "rgb(41, 44, 51)", "Unselected shape background remains charcoal");
    };
    await selectTool("rectangle-colorize"); style("rectangle", "outline");
    const wasDark = document.body.classList.contains("dark");
    document.body.classList.remove("dark");
    assert.equal(getComputedStyle(iconFor("rectangle")).filter, "none", "Light selected outline icon stays white");
    document.body.classList.toggle("dark", wasDark);
    assert.match(iconFor("rectangle").src, /\/img\/rectangle_outline\.png$/);
    await right("rectangle"); assert.equal(activeTool(), "rectangle-colorize"); style("rectangle", "filled");
    assert.match(iconFor("rectangle").src, /\/img\/rectangle_filled\.png$/);
    $("big5-tool-rectangle").click(); await ui.idle(); style("rectangle", "filled"); assert.equal(activeTool(), "rectangle-colorize");
    await right("rectangle"); style("rectangle", "outline");
    await right("rectangle"); style("rectangle", "filled");
    await right("ellipse"); assert.equal(activeTool(), "ellipse-character"); style("ellipse", "filled"); style("rectangle", "filled", false);
    assert.match(iconFor("ellipse").src, /\/img\/ellipse_filled\.png$/);
    await right("rectangle"); assert.equal(activeTool(), "rectangle-character"); style("rectangle", "outline"); style("ellipse", "filled", false);
    assert.match(iconFor("rectangle").src, /\/img\/rectangle_outline\.png$/);
    await right("rectangle"); style("rectangle", "filled");
    await selectTool("ellipse-colorize"); style("ellipse", "filled");
    await right("ellipse"); style("ellipse", "outline");
    assert.match(iconFor("ellipse").src, /\/img\/ellipse_outline\.png$/);
    for (const family of ["rectangle", "ellipse"]) {
        const event = new MouseEvent("auxclick", {button: 1, bubbles: true}); $(`big5-tool-${family}`).dispatchEvent(event); await ui.idle();
    }
    assert.equal(activeTool(), "ellipse-colorize"); style("ellipse", "outline");
    assert.deepEqual(ui.session.snapshot(), before, "Style gestures preserve exact content/history/selection");
    await selectTool("select");
}

async function shapeStyleGuards(ui) {
    const {createPanel} = require("../../app/big5/panel"), bundle = ui.session.activeResources(), status = ui.session.snapshot();
    for (const reason of ["saving", "blocked", "closed", "denied", "epoch", "blur", "failure", "inactive-failure", "throw", "modal", "composition", "latest", "repeat", "style", "dispose"]) {
        let resolveDrain, rejectDrain, allowed = true, drain = Promise.resolve({ok: true});
        const panel = createPanel({...bundle, command: () => Promise.resolve({ok: true}), isToolChangeAllowed: () => allowed, finishFreehand: () => drain});
        const root = [...document.querySelectorAll("#big5-panel")].at(-1), sidebar = [...document.querySelectorAll("#big5-toolbox")].at(-1);
        const button = sidebar.querySelector("#big5-tool-rectangle");
        const right = () => { const e = new MouseEvent("contextmenu", {button: 2, cancelable: true}); button.dispatchEvent(e); assert.equal(e.defaultPrevented, true, "Only shape context menus are suppressed even when guarded"); };
        try {
            panel.update(status); if (reason !== "inactive-failure") button.click(); await panel.idle();
            drain = new Promise((resolve, reject) => { resolveDrain = resolve; rejectDrain = reject; });
            right();
            assert.equal(panel.toolChangeBusy(), true, reason);
            assert.equal(panel.getRectangleFill(), "outline", `No future preview style before drain: ${reason}`);
            assert.equal(button.dataset.style, "outline", `DOM retains committed style: ${reason}`);
            if (reason === "saving") panel.update({...status, saving: true});
            if (reason === "blocked") panel.update({...status, blockedReasons: ["PROFILE_MISMATCH"]});
            if (reason === "closed") panel.update({...status, closed: true});
            if (["denied", "composition"].includes(reason)) allowed = false;
            if (reason === "epoch") panel.update({...status, documentEpoch: status.documentEpoch + 1});
            if (reason === "blur") window.dispatchEvent(new Event("blur"));
            if (reason === "modal") openChooser(root);
            if (reason === "latest") button.click();
            if (reason === "repeat") right(); // Latest intent toggles the committed state, not a speculative future style.
            if (reason === "dispose") panel.dispose();
            if (reason === "throw") rejectDrain(new Error("Injected rejected drain")); else resolveDrain(reason.endsWith("failure") ? {ok: false} : {ok: true});
            await panel.idle();
            const success = ["repeat", "style"].includes(reason);
            assert.equal(panel.getRectangleFill(), success ? "filled" : "outline", reason);
            assert.equal(panel.getEllipseFill(), "outline", "Independent family style");
            assert.equal(panel.getTool(), ["epoch", "inactive-failure"].includes(reason) ? "select" : "rectangle-character", reason);
            if (["saving", "blocked", "closed", "denied", "composition", "modal"].includes(reason)) {
                right(); await panel.idle(); assert.equal(panel.getRectangleFill(), "outline", `Rejected at admission: ${reason}`);
            }
        } finally { panel.dispose(); }
        assert.equal(button.oncontextmenu, null, "Disposed shape button has no context handler");
    }
}

async function productionGuards(ui) {
    const $ = id => document.getElementById(id);
    const rejectedShapeRight = async () => {
        await ui.idle(); // Composition admission may publish its own feedback first.
        const before = ui.session.snapshot();
        for (const family of ["rectangle", "ellipse"]) {
            const button = $(`big5-tool-${family}`), style = button.dataset.style;
            const event = new MouseEvent("contextmenu", {button: 2, cancelable: true});
            button.dispatchEvent(event); assert.equal(event.defaultPrevented, true); await ui.idle();
            assert.equal(activeTool(), "select"); assert.equal(button.dataset.style, style);
        }
        assert.deepEqual(ui.session.snapshot(), before);
    };
    const ok = async cmd => { const result = await ui.command(cmd); assert.equal(result.ok, true, JSON.stringify(result)); return result; };
    for (const mode of ["rectangle", "preview"]) {
        await ok({type: "selectAll"});
        if (mode === "preview") await ok({type: "beginCopyBlock"});
        const before = ui.session.snapshot();
        assert.equal($("big5-tool-draw").disabled, true);
        $("big5-tool-draw").dispatchEvent(new MouseEvent("click")); await ui.idle();
        assert.equal(activeTool(), "select"); assert.deepEqual(ui.session.snapshot(), before);
        $("big5-tool-select").click(); await ui.idle(); assert.deepEqual(ui.session.snapshot(), before);
        for (const tool of ["fill", "eyedropper"]) {
            assert.equal($(`big5-tool-${tool}`).disabled, false, "Utility selection retains existing selection/preview admission");
            await selectTool(tool); assert.equal(activeTool(), tool); assert.deepEqual(ui.session.snapshot(), before);
        }
        for (const family of ["line", "rectangle", "ellipse"]) {
            assert.equal($(`big5-tool-${family}`).disabled, false, "Shape selection retains existing selection/preview admission");
            await selectTool(`${family}-character`); assert.equal(activeTool(), `${family}-character`); assert.deepEqual(ui.session.snapshot(), before);
        }
        await selectTool("select");
        assert.equal($("big5-block-controls"), null);
        assert.equal($("big5-place-preview"), null);
        assert.equal($("big5-cancel-preview"), null);
        if (mode === "preview") await ok({type: "cancelPreview"});
        await ok({type: "deselect"});
    }
    openChooser(document);
    await rejectedShapeRight();
    for (const id of ["select", "draw", "fill", "eyedropper", "line", "rectangle", "ellipse"]) assert.equal($(`big5-tool-${id}`).disabled, true);
    $("big5-tool-draw").dispatchEvent(new MouseEvent("click")); await ui.idle();
    assert.equal(activeTool(), "select", "Chooser prevents drawing transitions");
    document.querySelector("[data-chooser-cancel]").click(); await ui.idle();
    const sink = $("big5-text-input"); sink.focus();
    sink.dispatchEvent(new CompositionEvent("compositionstart"));
    await rejectedShapeRight();
    $("big5-tool-draw").click(); await ui.idle(); assert.equal(activeTool(), "select");
    sink.dispatchEvent(new CompositionEvent("compositionend"));
    await rejectedShapeRight();
    $("big5-tool-draw").click(); await ui.idle(); assert.equal(activeTool(), "select", "Tool clicks do not clear composition quarantine");
    await ipcRenderer.invoke("p2b-test-native", {events: [{type: "keyDown", keyCode: "Left"}, {type: "keyUp", keyCode: "Left"}]}); await ui.idle();
    await selectTool("stamp");
    assert.equal(activeTool(), "freehand", "Explicit ordinary navigation ends composition quarantine");
    const remembered = activeTool(), epoch = ui.session.snapshot().documentEpoch;
    const failed = await ui.command({type: "open", kind: "project", path: "/tmp/opencode/contextual-toolbox/missing.mb5"});
    assert.equal(failed.ok, false); assert.equal(activeTool(), remembered); assert.equal(ui.session.snapshot().documentEpoch, epoch);
    await selectTool("select");
    // Native keyboard activation exercises the actual sidebar buttons.
    $("big5-tool-draw").focus();
    await ipcRenderer.invoke("p2b-test-native", {events: [{type: "keyDown", keyCode: "Return"}, {type: "char", keyCode: "\r"}, {type: "keyUp", keyCode: "Return"}]}); await ui.idle();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); await ui.idle();
    assert.equal(activeTool(), "freehand"); assert.equal(document.activeElement, sink);
    $("big5-tool-select").focus();
    await ipcRenderer.invoke("p2b-test-native", {events: [{type: "keyDown", keyCode: "Space"}, {type: "char", keyCode: " "}, {type: "keyUp", keyCode: "Space"}]}); await ui.idle();
    assert.equal(activeTool(), "select"); assert.equal(document.activeElement, sink);
}

async function documentAdmission(ui) {
    const $ = id => document.getElementById(id), ids = ["select", "draw", "fill", "eyedropper", "line", "rectangle", "ellipse"];
    const enabled = (value, message) => { for (const id of ids) assert.equal($(`big5-tool-${id}`).disabled, !value, `${message}: ${id}`); };
    const file = require("node:path").join(require("@electron/remote").app.getPath("userData"), "toolbox-admission.mb5");
    assert.equal((await ui.command({type: "saveAs", destination: file})).ok, true);
    for (const route of ["direct", "menu"]) {
        console.log(`STAGE: toolbox ${route} document admission`);
        const before = ui.session.snapshot(), oldButtons = ids.map(id => $(`big5-tool-${id}`));
        const gate = require("./freehand-faults").gateRender();
        let opening;
        if (route === "direct") opening = ui.command({type: "open", kind: "project", path: file});
        else await ipcRenderer.invoke("p2b-test-open-menu", {file});
        await gate.entered;
        console.log(`STAGE: toolbox ${route} Open render entered`);
        enabled(false, `${route} Open pending`);
        $("big5-tool-fill").click(); assert.equal(activeTool(), "select");
        let secondGate;
        if (route === "menu") {
            secondGate = require("./freehand-faults").gateRender();
            await ipcRenderer.invoke("p2b-test-open-menu", {file});
        }
        gate.release();
        if (secondGate) {
            await secondGate.entered; enabled(false, "Overlapping native Open remains disabled after first retirement");
            $("big5-tool-fill").click(); assert.equal(activeTool(), "select"); secondGate.release();
        }
        if (opening) assert.equal((await opening).ok, true); await ui.idle();
        console.log(`STAGE: toolbox ${route} Open settled`);
        enabled(true, `${route} Open retired`);
        assert.equal(ui.session.snapshot().documentEpoch, before.documentEpoch + (secondGate ? 2 : 1));
        await selectTool("draw-colorize"); assert.equal(activeTool(), "draw-colorize");
        await selectTool("select");
        // Same-resource reopen keeps controls; replaced resources must not leave a live obsolete toolbox.
        for (const button of oldButtons) if (!button.isConnected) assert.equal(button.onclick, null);
        await ui.command({type: "place", x: 0, y: 0, bytes: [65]});
        const retained = ui.session.snapshot();
        if (route === "direct") assert.equal((await ui.command({type: "open", kind: "project", path: file, confirm: async () => "cancel"})).canceled, true);
        else { await ipcRenderer.invoke("p2b-test-open-menu", {file, cancel: true}); await ui.idle(); }
        assert.deepEqual(ui.session.snapshot(), retained); enabled(true, `${route} canceled Open retired`);
        console.log(`STAGE: toolbox ${route} canceled Open settled`);
        await ui.command({type: "undo"});
        console.log(`STAGE: toolbox ${route} canceled edit undone dirty=${ui.session.snapshot().dirty}`);
        if (route === "direct") assert.equal((await ui.command({type: "open", kind: "project", path: `${file}.missing.mb5`})).ok, false);
        else { await ipcRenderer.invoke("p2b-test-open-menu", {file: `${file}.missing.mb5`}); await ui.idle(); }
        enabled(true, `${route} failed Open retired`);
        console.log(`STAGE: toolbox ${route} failed Open settled`);
        await selectTool("fill"); assert.equal(activeTool(), "fill"); await selectTool("select");
    }
}

async function gatedTransitions(ui) {
    const faults = require("./freehand-faults"), $ = id => document.getElementById(id);
    const pointer = async (type, x, y, held = false) => {
        const r = $("canvas_container").getBoundingClientRect();
        await ipcRenderer.invoke("p2b-test-native", {events: [{type, x: Math.round(r.left + (x + .5) * 10), y: Math.round(r.top + (y + .5) * 20), button: "left", clickCount: 1, ...(held ? {modifiers: ["leftButtonDown"]} : {})}]});
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    };
    await selectTool("freehand");
    await require('./draw-controls').changeDrawingControl('big5-drawing-split', false);
    for (const intent of ["switch", "latest", "same", "blur", "failure"]) {
        console.log(`STAGE: toolbox gated ${intent} active=${activeTool()} disabled=${$("big5-tool-draw").disabled}`);
        const before = ui.session.snapshot();
        faults.takeCommands(); const gate = faults.gateRender();
        await pointer("mouseDown", 30, 2); await gate.entered;
        await pointer("mouseMove", 33, 2, true);
        $("big5-tool-select").click();
        assert.equal(activeTool(), "freehand", "No effective switch before drain");
        assert.equal($("big5-toolbox").getAttribute("aria-busy"), "true");
        if (intent === "latest") $("big5-tool-fill").click();
        if (intent === "same") $("big5-tool-draw").click();
        if (intent === "blur") { $("big5-tool-select").focus(); window.dispatchEvent(new Event("blur")); }
        if (intent === "failure") faults.failNextRender();
        await pointer("mouseMove", 40, 2, true);
        gate.release(); await ui.idle();
        assert.equal(activeTool(), intent === "switch" ? "select" : intent === "latest" ? "fill" : "freehand", intent);
        if (intent === "blur") assert.notEqual(document.activeElement, $("big5-text-input"), "Stale completion cannot refocus artwork");
        const commands = faults.takeCommands();
        if (intent !== "failure") {
            assert.equal(commands.filter(type => type === "endFreehand").length, 1);
            assert.deepEqual(ui.session.snapshot().state.cells[2 * 80 + 30].bytes, [35]);
            assert.deepEqual(ui.session.snapshot().state.cells[2 * 80 + 33].bytes, [35]);
            assert.deepEqual(ui.session.snapshot().state.cells[2 * 80 + 40].bytes, [32]);
            assert.equal((await ui.command({type: "undo"})).ok, true);
            for (const key of ["state", "cursor", "selection"]) assert.deepEqual(ui.session.snapshot()[key], before[key], `Exactly one stroke Undo restores ${key}`);
        } else {
            assert.deepEqual(ui.session.snapshot().state, before.state);
            assert.match($("big5-error").textContent, /Drawing|FREEHAND_FAILED/);
            await selectTool("select"); assert.equal(activeTool(), "select", "A completed historical failure must not permanently prevent switching");
        }
        await pointer("mouseUp", 40, 2); await ui.idle();
        await selectTool("freehand");
    }
    // Identical cell after a context round trip: trusted pointer mapping did not move.
    await selectTool("stamp"); await pointer("mouseDown", 30, 2); await pointer("mouseUp", 30, 2); await ui.idle();
    assert.deepEqual(ui.session.snapshot().state.cells[190].bytes, [35]); await ui.command({type: "undo"});
    await selectTool("select");
    const file = require("node:path").join(require("@electron/remote").app.getPath("userData"), "toolbox.mb5");
    assert.equal((await ui.command({type: "saveAs", destination: file})).ok, true);
    await selectTool("stamp");
    await pointer("mouseDown", 30, 2); await pointer("mouseUp", 30, 2); await ui.idle();
    const retained = ui.session.snapshot(), settings = require('./draw-controls').rightIndex('fg');
    const canceled = await ui.command({type: "open", kind: "project", path: file, confirm: async () => "cancel"});
    assert.equal(canceled.canceled, true); assert.deepEqual(ui.session.snapshot(), retained);
    assert.equal(activeTool(), "freehand"); assert.equal(require('./draw-controls').rightIndex('fg'), settings);
    await ui.command({type: "undo"}); await selectTool("freehand");
    const epoch = ui.session.snapshot().documentEpoch, gate = faults.gateRender();
    await pointer("mouseDown", 30, 2); await gate.entered;
    $("big5-tool-select").click();
    const replacement = ui.command({type: "open", kind: "project", path: file, confirm: async () => "discard"});
    gate.release(); assert.equal((await replacement).ok, true); await ui.idle();
    assert.equal(ui.session.snapshot().documentEpoch, epoch + 1);
    assert.equal(activeTool(), "select"); assert.equal($("big5-draw-mode"), null);
    assert.equal(document.querySelectorAll("#big5-toolbox").length, 1);
    await pointer("mouseUp", 30, 2);
}

async function isolatedTransitions(ui) {
    const {createPanel} = require("../../app/big5/panel"), bundle = ui.session.activeResources();
    let resolveDrain, drain, allowed = true, focus = 0;
    const panel = createPanel({...bundle, command: () => Promise.resolve({ok: true}), isToolChangeAllowed: () => allowed,
        finishFreehand: () => drain, focusArtwork: () => { focus++; }});
    const root = [...document.querySelectorAll("#big5-panel")].at(-1), sidebar = [...document.querySelectorAll("#big5-toolbox")].at(-1);
    const draw = sidebar.querySelector("#big5-tool-draw"), status = ui.session.snapshot();
    try {
        for (const tool of ["fill", "eyedropper"]) {
            allowed = true; panel.update(status); drain = Promise.resolve();
            const button = sidebar.querySelector(`#big5-tool-${tool}`);
            button.click(); await panel.idle(); assert.equal(panel.getTool(), tool);
            assert.equal(button.getAttribute("aria-pressed"), "true");
            for (const unavailable of [{saving: true}, {closed: true}, {blockedReasons: ["PROFILE_MISMATCH"]}]) {
                panel.update({...status, ...unavailable}); assert.equal(button.disabled, true);
                const before = panel.getTool(); button.click(); await panel.idle(); assert.equal(panel.getTool(), before);
            }
            panel.update(status); sidebar.querySelector("#big5-tool-select").click(); await panel.idle();
        }
        drain = Promise.resolve(); sidebar.querySelector("#big5-tool-line").click(); await panel.idle();
        const shapeButton = sidebar.querySelector("#big5-tool-line"), shapeSelector = root.querySelector("#big5-line-colorize");
        for (const unavailable of [{saving: true}, {closed: true}, {blockedReasons: ["PROFILE_MISMATCH"]}]) {
            panel.update({...status, ...unavailable});
            assert.equal(shapeButton.disabled, true); assert.equal(shapeSelector.disabled, true, "Context mode shares the tool admission guard");
        }
        allowed = false; panel.update(status);
        assert.equal(shapeButton.disabled, true); assert.equal(shapeSelector.disabled, true, "Context mode respects the shared external admission guard");
        allowed = true; panel.update(status); sidebar.querySelector("#big5-tool-select").click(); await panel.idle();
        for (const reason of ["saving", "blocked", "closed", "denied", "epoch", "blur", "failure", "modal", "modal-round-trip"]) {
            allowed = true; panel.update(status); let previousFocus = focus;
            drain = new Promise(resolve => { resolveDrain = resolve; });
            draw.click(); assert.equal(panel.toolChangeBusy(), true, reason);
            if (reason === "saving") panel.update({...status, saving: true});
            if (reason === "blocked") panel.update({...status, blockedReasons: ["PROFILE_MISMATCH"]});
            if (reason === "closed") panel.update({...status, closed: true});
            if (reason === "denied") allowed = false;
            if (reason === "epoch") panel.update({...status, documentEpoch: status.documentEpoch + 1});
            if (reason === "blur") window.dispatchEvent(new Event("blur"));
            if (reason.startsWith("modal")) {
                openChooser(root);
                assert.equal(draw.disabled, true, "Modal visibly disables sidebar Draw");
                if (reason === "modal-round-trip") {
                    root.querySelector("[data-chooser-cancel]").click();
                    previousFocus = focus; // Explicit chooser cancellation may legitimately restore focus.
                }
            }
            resolveDrain(reason === "failure" ? {ok: false, error: {message: "Injected drain failure"}} : {ok: true});
            await panel.idle();
            assert.equal(panel.getTool(), "select", reason); assert.equal(focus, previousFocus, reason);
            assert.equal(panel.toolChangeBusy(), false);
            root.querySelector("[data-chooser-cancel]")?.click();
        }
        for (const reason of ["saving", "blocked", "closed", "denied", "epoch", "blur", "failure", "latest", "modal", "dispose"]) {
            allowed = true; panel.update(status); drain = Promise.resolve(); sidebar.querySelector("#big5-tool-select").click(); await panel.idle();
            const previousFocus = focus;
            drain = new Promise(resolve => { resolveDrain = resolve; });
            sidebar.querySelector("#big5-tool-line").click(); assert.equal(panel.toolChangeBusy(), true, `Shape family drain: ${reason}`);
            if (reason === "latest") {
                resolveDrain({ok: true}); await panel.idle();
                drain = new Promise(resolve => { resolveDrain = resolve; });
                root.querySelector("#big5-line-colorize").click();
            }
            if (reason === "saving") panel.update({...status, saving: true});
            if (reason === "blocked") panel.update({...status, blockedReasons: ["PROFILE_MISMATCH"]});
            if (reason === "closed") panel.update({...status, closed: true});
            if (reason === "denied") allowed = false;
            if (reason === "epoch") panel.update({...status, documentEpoch: status.documentEpoch + 1});
            if (reason === "blur") window.dispatchEvent(new Event("blur"));
            if (reason === "modal") openChooser(root);
            if (reason === "dispose") panel.dispose();
            resolveDrain(reason === "failure" ? {ok: false, error: {message: "Injected shape drain failure"}} : {ok: true});
            await panel.idle();
            assert.equal(panel.getTool(), reason === "latest" ? "line-colorize" : "select", `Shape family/context latest intent: ${reason}`);
            if (reason !== "latest") assert.equal(focus, previousFocus, `Invalidated shape switch never refocuses: ${reason}`);
            root.querySelector("[data-chooser-cancel]")?.click();
        }
        panel.update(status); drain = new Promise(resolve => { resolveDrain = resolve; }); draw.click(); panel.dispose(); resolveDrain({ok: true}); await panel.idle();
        assert.equal(panel.getTool(), "select"); assert.equal(sidebar.isConnected, false);
        const markup = sidebar.outerHTML, focused = focus;
        panel.refreshToolControls();
        for (const button of sidebar.querySelectorAll("button")) { assert.equal(button.onclick, null); button.click(); }
        assert.equal(sidebar.outerHTML, markup); assert.equal(focus, focused, "Disposed presentation refresh and controls never refocus");
    } finally { panel.dispose(); }
}

async function shortWindow(ui) {
    const previous = await ipcRenderer.invoke("p2b-test-size", {width: 900, height: 350});
    try {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const sidebar = document.getElementById("sidebar"), draw = document.getElementById("big5-tool-draw");
        assert.equal(getComputedStyle(sidebar).overflowY, "auto");
        assert.ok(sidebar.clientWidth >= 48, "Short-window sidebar preserves the full 48px content width");
        for (const child of [...document.querySelectorAll("#big5-toolbox button, .big5-typing-swatches button")]) {
            const bounds = child.getBoundingClientRect(), sidebarBounds = sidebar.getBoundingClientRect();
            assert.ok(bounds.right <= sidebarBounds.right, "Tool buttons and palette swatches are not clipped horizontally");
        }
        for (const id of ["select", "draw", "fill", "eyedropper", "line", "rectangle", "ellipse"]) {
            const button = document.getElementById(`big5-tool-${id}`); button.scrollIntoView({block: "end"});
            const bounds = button.getBoundingClientRect();
            assert.ok(bounds.top >= 0 && bounds.bottom <= innerHeight, `Short-window sidebar scroll reaches ${id}`);
        }
        assert.ok(sidebar.scrollTop > 0, "Tools scroll instead of clipping below palette");
        const result = await ui.command({type: "open", kind: "project", path: "/tmp/opencode/contextual-toolbox/missing.mb5"});
        assert.equal(result.ok, false);
        const panel = document.getElementById("big5-notifications").getBoundingClientRect(), error = document.getElementById("big5-error").getBoundingClientRect();
        assert.ok(error.top >= panel.top && error.bottom <= panel.bottom && panel.bottom <= document.getElementById("statusbar").getBoundingClientRect().top + 1, "Errors remain reachable above the bottom status bar");
    } finally { await ipcRenderer.invoke("p2b-test-size", previous); }
}
module.exports = {toolbox};
