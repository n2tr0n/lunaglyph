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
    for (const id of ["colorize", "fill", "eyedropper", "line", "rectangle", "ellipse"]) assert.ok($(`big5-tool-${id}`), `${id} is available in the sidebar`);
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
    assert.equal($("big5-colors").hidden, true);
    await selectTool("stamp");
    $("big5-drawing-split").checked = true;
    $("big5-drawing-split").dispatchEvent(new Event("change")); await ui.idle();
    $("big5-drawing-right-fg").value = "14";
    await selectTool("select"); $("big5-tool-draw").click(); await ui.idle();
    assert.equal(activeTool(), "stamp");
    assert.equal($("big5-drawing-split").checked, true);
    assert.equal($("big5-drawing-right-fg").value, "14");
    const drawBounds = bounds();
    assert.deepEqual(drawBounds[0].slice(0, 3), initialBounds[0].slice(0, 3), "toolbars retain their horizontal frame");
    assert.equal(drawBounds[0][3], 264, "unmigrated Draw keeps its original toolbar height");
    assert.deepEqual([drawBounds[1][0], ...drawBounds[1].slice(2)], [initialBounds[1][0], ...initialBounds[1].slice(2)], "tool changes preserve artwork x-position and pixel dimensions");
    assert.equal(drawBounds[1][1] - initialBounds[1][1], drawBounds[0][3] - initialBounds[0][3], "artwork offset follows the actual toolbar-height change without changing cell geometry");
    for (const id of ["big5-tool-select", "big5-tool-draw", "big5-tool-colorize", "big5-tool-fill", "big5-tool-eyedropper", "big5-tool-line", "big5-tool-rectangle", "big5-tool-ellipse"]) {
        assert.equal($(id).getBoundingClientRect().width, 48); assert.equal($(id).getBoundingClientRect().height, 48);
        assert.ok($(id).getAttribute("aria-label")); assert.ok($(id).title);
    }
    assert.equal($("big5-shape-mode").value, "character");
    assert.deepEqual([...$("big5-shape-mode").options].map(o => o.value), ["character", "colorize"]);
    for (const family of ["line", "rectangle", "ellipse"]) {
        const familyBefore = ui.session.snapshot();
        await selectTool(`${family}-character`);
        assert.equal(activeTool(), `${family}-character`);
        assert.deepEqual(ui.session.snapshot(), familyBefore, "Family switching changes transient tool context only");
        assert.equal($(`big5-tool-${family}`).getAttribute("aria-pressed"), "true");
        for (const other of ["line", "rectangle", "ellipse"]) if (other !== family) assert.equal($(`big5-tool-${other}`).getAttribute("aria-pressed"), "false");
        assert.equal($("big5-shape-mode").value, "character");
        $("big5-shape-mode").value = "colorize"; $("big5-shape-mode").dispatchEvent(new Event("change")); await ui.idle();
        assert.equal(activeTool(), `${family}-colorize`);
        assert.equal($("big5-colorize-channels").hidden, false);
        assert.equal($("big5-shape-mode").value, "colorize");
        $(`big5-tool-${family}`).click(); await ui.idle();
        assert.equal(activeTool(), `${family}-colorize`, "Clicking the active family retains its current mode");
        assert.deepEqual(ui.session.snapshot(), familyBefore);
        if (family === "rectangle") assert.equal($("big5-rectangle-fill-label").hidden, false);
        if (family === "ellipse") assert.equal($("big5-ellipse-fill-label").hidden, false);
    }
    await selectTool("colorize");
    assert.equal(activeTool(), "colorize");
    assert.equal($("big5-tool-colorize").getAttribute("aria-pressed"), "true");
    assert.equal($("big5-colorize-channels").hidden, false);
    assert.equal($("big5-shape-mode").hidden, true);
    assert.equal($("big5-tool-draw").getAttribute("aria-pressed"), "false");
    $("big5-colorize-fg").checked = false; $("big5-colorize-bg").checked = true;
    for (const tool of ["fill", "eyedropper", "colorize"]) {
        const snapshot = ui.session.snapshot(); await selectTool(tool);
        assert.equal(activeTool(), tool); assert.equal($("big5-shape-mode").hidden, true);
        assert.equal($("big5-colors").hidden, true); assert.equal($("big5-apply").hidden, true);
        assert.equal($("big5-draw-controls").hidden, true);
        assert.equal($("big5-colorize-channels").hidden, tool !== "colorize");
        assert.equal(!!$("big5-bank-host").getClientRects().length, tool !== "fill");
        assert.equal($("big5-mode-guidance"), null, "Tool changes do not restore the obsolete instruction block");
        assert.equal($("big5-info").textContent, "", "Usable panel has no ordinary status text mirror");
        assert.equal(document.activeElement, $("big5-text-input"));
        for (const id of ["select", "draw", "colorize", "fill", "eyedropper", "line", "rectangle", "ellipse"]) assert.equal($(`big5-tool-${id}`).getAttribute("aria-pressed"), String(id === tool));
        assert.deepEqual(ui.session.snapshot(), snapshot, `${tool} changes only transient tool context`);
    }
    assert.equal($("big5-colorize-fg").checked, false); assert.equal($("big5-colorize-bg").checked, true);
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
        assert.equal($(`big5-${family}-fill`).value, value);
        assert.equal(b.getAttribute("aria-pressed"), String(active));
        if (active) { assert.equal(getComputedStyle(b).backgroundColor, value === "outline" ? "rgb(0, 128, 0)" : "rgb(0, 0, 0)"); assert.equal(getComputedStyle(b).color, "rgb(255, 255, 255)"); }
        else assert.notEqual(getComputedStyle(b).backgroundColor, value === "outline" ? "rgb(0, 128, 0)" : "rgb(0, 0, 0)");
    };
    await selectTool("rectangle-colorize"); style("rectangle", "outline");
    await right("rectangle"); assert.equal(activeTool(), "rectangle-colorize"); style("rectangle", "filled");
    $("big5-tool-rectangle").click(); await ui.idle(); style("rectangle", "filled"); assert.equal(activeTool(), "rectangle-colorize");
    await right("rectangle"); style("rectangle", "outline");
    await right("rectangle"); style("rectangle", "filled");
    await right("ellipse"); assert.equal(activeTool(), "ellipse-character"); style("ellipse", "filled"); style("rectangle", "filled", false);
    await right("rectangle"); assert.equal(activeTool(), "rectangle-character"); style("rectangle", "outline"); style("ellipse", "filled", false);
    $("big5-rectangle-fill").value = "filled"; $("big5-rectangle-fill").dispatchEvent(new Event("change")); await ui.idle(); style("rectangle", "filled");
    await selectTool("ellipse-colorize"); style("ellipse", "filled");
    $("big5-ellipse-fill").value = "outline"; $("big5-ellipse-fill").dispatchEvent(new Event("change")); await ui.idle(); style("ellipse", "outline");
    for (const family of ["rectangle", "ellipse"]) {
        const event = new MouseEvent("auxclick", {button: 1, bubbles: true}); $(`big5-tool-${family}`).dispatchEvent(event); await ui.idle();
    }
    assert.equal(activeTool(), "ellipse-colorize"); style("ellipse", "outline");
    assert.deepEqual(ui.session.snapshot(), before, "Style gestures preserve exact content/history/selection");
    await selectTool("select");
}

async function shapeStyleGuards(ui) {
    const {createPanel} = require("../../app/big5/panel"), bundle = ui.session.activeResources(), status = ui.session.snapshot();
    for (const reason of ["saving", "blocked", "closed", "denied", "epoch", "blur", "failure", "inactive-failure", "throw", "modal", "composition", "latest", "repeat", "dropdown", "dispose"]) {
        let resolveDrain, rejectDrain, allowed = true, drain = Promise.resolve({ok: true});
        const panel = createPanel({...bundle, command: () => Promise.resolve({ok: true}), isToolChangeAllowed: () => allowed, finishFreehand: () => drain});
        const root = [...document.querySelectorAll("#big5-panel")].at(-1), sidebar = [...document.querySelectorAll("#big5-toolbox")].at(-1);
        const button = sidebar.querySelector("#big5-tool-rectangle"), dropdown = root.querySelector("#big5-rectangle-fill");
        const right = () => { const e = new MouseEvent("contextmenu", {button: 2, cancelable: true}); button.dispatchEvent(e); assert.equal(e.defaultPrevented, true, "Only shape context menus are suppressed even when guarded"); };
        try {
            panel.update(status); if (reason !== "inactive-failure") button.click(); await panel.idle();
            drain = new Promise((resolve, reject) => { resolveDrain = resolve; rejectDrain = reject; });
            if (reason === "dropdown") { dropdown.value = "filled"; dropdown.dispatchEvent(new Event("change")); } else right();
            assert.equal(panel.toolChangeBusy(), true, reason);
            assert.equal(panel.getRectangleFill(), "outline", `No future preview style before drain: ${reason}`);
            assert.equal(dropdown.value, "outline", `DOM retains committed style: ${reason}`);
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
            const success = ["repeat", "dropdown"].includes(reason);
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
        for (const tool of ["colorize", "fill", "eyedropper"]) {
            assert.equal($(`big5-tool-${tool}`).disabled, false, "Utility selection retains existing selection/preview admission");
            await selectTool(tool); assert.equal(activeTool(), tool); assert.deepEqual(ui.session.snapshot(), before);
        }
        for (const family of ["line", "rectangle", "ellipse"]) {
            assert.equal($(`big5-tool-${family}`).disabled, false, "Shape selection retains existing selection/preview admission");
            await selectTool(`${family}-character`); assert.equal(activeTool(), `${family}-character`); assert.deepEqual(ui.session.snapshot(), before);
        }
        await selectTool("select");
        assert.equal($("big5-block-controls").hidden, false);
        if (mode === "preview") { assert.equal($("big5-cancel-preview").hidden, false); await ok({type: "cancelPreview"}); }
        await ok({type: "deselect"});
    }
    openChooser(document);
    await rejectedShapeRight();
    for (const id of ["select", "draw", "colorize", "fill", "eyedropper", "line", "rectangle", "ellipse"]) assert.equal($(`big5-tool-${id}`).disabled, true);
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
    assert.equal(activeTool(), "stamp", "Explicit ordinary navigation ends composition quarantine");
    const remembered = activeTool(), epoch = ui.session.snapshot().documentEpoch;
    const failed = await ui.command({type: "open", kind: "project", path: "/tmp/opencode/contextual-toolbox/missing.mb5"});
    assert.equal(failed.ok, false); assert.equal(activeTool(), remembered); assert.equal(ui.session.snapshot().documentEpoch, epoch);
    await selectTool("select");
    // Native keyboard activation exercises the actual sidebar buttons.
    $("big5-tool-draw").focus();
    await ipcRenderer.invoke("p2b-test-native", {events: [{type: "keyDown", keyCode: "Return"}, {type: "char", keyCode: "\r"}, {type: "keyUp", keyCode: "Return"}]}); await ui.idle();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); await ui.idle();
    assert.equal(activeTool(), "stamp"); assert.equal(document.activeElement, sink);
    $("big5-tool-select").focus();
    await ipcRenderer.invoke("p2b-test-native", {events: [{type: "keyDown", keyCode: "Space"}, {type: "char", keyCode: " "}, {type: "keyUp", keyCode: "Space"}]}); await ui.idle();
    assert.equal(activeTool(), "select"); assert.equal(document.activeElement, sink);
}

async function documentAdmission(ui) {
    const $ = id => document.getElementById(id), ids = ["select", "draw", "colorize", "fill", "eyedropper", "line", "rectangle", "ellipse"];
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
        $("big5-tool-colorize").click(); assert.equal(activeTool(), "select");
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
        await selectTool("colorize"); assert.equal(activeTool(), "colorize");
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
    $("big5-drawing-split").checked = false;
    for (const intent of ["switch", "latest", "same", "blur", "failure"]) {
        console.log(`STAGE: toolbox gated ${intent} active=${activeTool()} disabled=${$("big5-tool-draw").disabled}`);
        const before = ui.session.snapshot();
        faults.takeCommands(); const gate = faults.gateRender();
        await pointer("mouseDown", 30, 2); await gate.entered;
        await pointer("mouseMove", 33, 2, true);
        $("big5-tool-select").click();
        assert.equal(activeTool(), "freehand", "No effective switch before drain");
        assert.equal($("big5-toolbox").getAttribute("aria-busy"), "true");
        if (intent === "latest") { $("big5-draw-mode").value = "stamp"; $("big5-draw-mode").dispatchEvent(new Event("change")); }
        if (intent === "same") $("big5-tool-draw").click();
        if (intent === "blur") { $("big5-tool-select").focus(); window.dispatchEvent(new Event("blur")); }
        if (intent === "failure") faults.failNextRender();
        await pointer("mouseMove", 40, 2, true);
        gate.release(); await ui.idle();
        assert.equal(activeTool(), intent === "switch" ? "select" : intent === "latest" ? "stamp" : "freehand", intent);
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
    const retained = ui.session.snapshot(), settings = document.getElementById("big5-drawing-right-fg").value;
    const canceled = await ui.command({type: "open", kind: "project", path: file, confirm: async () => "cancel"});
    assert.equal(canceled.canceled, true); assert.deepEqual(ui.session.snapshot(), retained);
    assert.equal(activeTool(), "stamp"); assert.equal(document.getElementById("big5-drawing-right-fg").value, settings);
    await ui.command({type: "undo"}); await selectTool("freehand");
    const epoch = ui.session.snapshot().documentEpoch, gate = faults.gateRender();
    await pointer("mouseDown", 30, 2); await gate.entered;
    $("big5-tool-select").click();
    const replacement = ui.command({type: "open", kind: "project", path: file, confirm: async () => "discard"});
    gate.release(); assert.equal((await replacement).ok, true); await ui.idle();
    assert.equal(ui.session.snapshot().documentEpoch, epoch + 1);
    assert.equal(activeTool(), "select"); assert.equal($("big5-draw-mode").value, "freehand");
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
        for (const tool of ["colorize", "fill", "eyedropper"]) {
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
        const shapeButton = sidebar.querySelector("#big5-tool-line"), shapeSelector = root.querySelector("#big5-shape-mode");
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
                root.querySelector("#big5-shape-mode").value = "colorize";
                root.querySelector("#big5-shape-mode").dispatchEvent(new Event("change"));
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
        for (const id of ["select", "draw", "colorize", "fill", "eyedropper", "line", "rectangle", "ellipse"]) {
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
