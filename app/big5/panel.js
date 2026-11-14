const {unitAt} = require("./model");
const {createCharacterCatalog, CHARACTER_BANK_GROUPS} = require("./character-banks");
const {createCharacterBankView} = require("./character-bank-view");
const {captureDrawingAttrs} = require("./drawing-attributes");
const {characterAttrs, previewColours} = require("./colour-selection");
const {createPersonalBankManager} = require("./personal-bank-manager");
const {createTypingPalette} = require("./typing-palette");
const {createToolState} = require("./tool-state");
const {createToolboxView} = require("./toolbox-view");
const {createDrawBarView} = require("./draw-bar-view");
const {feedbackExplanation} = require('./notification-catalog');
function createPanel({profile, rendering, renderer, command, personalClient, notifier, strokeBusy = () => false, finishFreehand = () => Promise.resolve(), isToolChangeAllowed = () => true, activateBank = () => {}, onNavigation = () => {}, focusArtwork = () => {}, onChooserState = () => {}, onHoverInvalidated = () => {}, onInputStateChanged = () => {}}) {
    const fallback = notifier ? null : require('./notification-view').createNotificationView({document, focusArtwork});
    notifier = notifier || {push: fallback.store.push, attachPersistentFeedback: fallback.attachPersistentFeedback, feedbackCursor: {lastId: 0}};
    const root = document.createElement("div"); root.id = "big5-panel";
    const toolState = createToolState(), getTool = () => toolState.snapshot().tool;
    const shapeStyles = {rectangle: "outline", ellipse: "outline"};
    let status, banks, bankCatalog, pendingPalette = 0, paletteGeneration = 0;
    const make = (tag, id, text, parent = root) => { const e = document.createElement(tag); e.id = id; if (text) e.textContent = text; parent.appendChild(e); return e; };
    const hoverFields = make("div", "big5-fill-hover"); hoverFields.hidden = true;
    const hoverValues = ["Code", "Foreground", "Background"].map(name => {
        const label = make("label", `big5-fill-hover-${name.toLowerCase()}-label`, null, hoverFields);
        make("span", `big5-fill-hover-${name.toLowerCase()}-caption`, `${name}: `, label);
        const preview = make("span", `big5-fill-hover-${name.toLowerCase()}-preview`, null, label);
        preview.className = "big5-fill-preview"; preview.setAttribute("aria-hidden", "true");
        const value = make("output", `big5-fill-hover-${name.toLowerCase()}`, "—", label);
        if (name === "Code") value.title = "Exact encoded bytes, shown in hexadecimal.";
        return value;
    });
    const hoverPreviews = hoverValues.map(value => value.previousSibling), hoverWork = new Set();
    const eyedropperReadout = make("div", "big5-eyedropper-readout"); eyedropperReadout.hidden = true;
    for (const [key, name, wellName] of [["code", "Code", "glyph"], ["foreground", "Foreground", "colour"], ["background", "Background", "colour"]]) {
        const group = make("div", `big5-eyedropper-${key}`, null, eyedropperReadout);
        group.className = "big5-eyedropper-readout-group";
        group.title = key === "code" ? "Exact encoded bytes in hexadecimal with no prefix." : `${name} in physical left / right order when different.`;
        group.setAttribute("aria-label", `${name}: no artwork cell hovered.`);
        make("span", `big5-eyedropper-${key}-label`, `${name}:`, group);
        make("output", `big5-eyedropper-${key}-value`, "—", group);
        const well = make("span", `big5-eyedropper-${key}-${wellName}`, null, group);
        well.className = `big5-eyedropper-well${key === "code" ? " big5-eyedropper-glyph-well" : " big5-eyedropper-colour-well"}`;
        well.setAttribute("aria-hidden", "true");
    }
    let hoverGeneration = 0, hoverKey = null;
    function updateHover(sample) {
        if (disposed) return;
        const eyedropper = getTool() === "eyedropper";
        if ((!eyedropper && getTool() !== "fill") || !toolAllowed() || transitionWork.size) sample = null;
        const pair = channel => {
            const [left, right = left] = sample.attrs;
            return left[channel] === right[channel] ? String(left[channel]) : `${left[channel]} / ${right[channel]}`;
        };
        const values = sample ? [Buffer.from(sample.bytes).toString("hex").toUpperCase(), eyedropper ? pair("fg") : String(sample.fg), eyedropper ? pair("bg") : String(sample.bg)] : ["—", "—", "—"];
        const valueNodes = eyedropper ? [...eyedropperReadout.querySelectorAll("output")] : hoverValues;
        const previews = eyedropper ? [...eyedropperReadout.querySelectorAll(".big5-eyedropper-well")] : hoverPreviews;
        valueNodes.forEach((value, i) => { if (value.textContent !== values[i]) value.textContent = values[i]; });
        if (eyedropper) [...eyedropperReadout.children].forEach((group, i) => group.setAttribute("aria-label", `${["Code", "Foreground", "Background"][i]}: ${sample ? values[i] : "no artwork cell hovered"}.`));
        for (const [i, channel] of [[1, "fg"], [2, "bg"]]) {
            const [left, right = left] = sample?.attrs || [];
            const split = eyedropper && sample && left[channel] !== right[channel];
            previews[i].style.backgroundColor = sample ? `#${rendering.palette[eyedropper ? left[channel] : sample[channel]]}` : "";
            previews[i].style.backgroundImage = split ? `linear-gradient(to right, #${rendering.palette[left[channel]]} 50%, #${rendering.palette[right[channel]]} 50%)` : "";
        }
        // Resource identity is scoped to this panel. Copy the narrow request now,
        // never read a later document or physical half after the async boundary.
        const request = sample && {bytes: [...sample.bytes], attrs: sample.attrs.map(({fg, bg}) => ({fg, bg})), rendering};
        const key = request && JSON.stringify([getTool(), request.bytes, request.attrs]);
        if (key === hoverKey) return;
        hoverKey = key;
        const generation = ++hoverGeneration;
        hoverPreviews[0].replaceChildren();
        eyedropperReadout.querySelector(".big5-eyedropper-glyph-well").replaceChildren();
        if (!request || !renderer) return;
        const work = Promise.resolve().then(() => renderer.renderGlyph(request)).then(result => {
            if (!disposed && generation === hoverGeneration) previews[0].replaceChildren(result.canvas);
        }).catch(() => {
            if (!disposed && generation === hoverGeneration) {
                previews[0].replaceChildren(); showError("Glyph preview unavailable; artwork editing remains available.", {severity: 'warning'});
            }
        }).finally(() => hoverWork.delete(work));
        hoverWork.add(work);
    }
    const controls = make("div", "big5-colors");
    const splitLabel = make("label", "big5-split-label", "Split colours / 雙色字 ", controls);
    const split = make("input", "big5-split", null, splitLabel); split.type = "checkbox";
    const left = make("span", "big5-left", null, controls), right = make("span", "big5-right", null, controls);
    function swatch(id, count, initial, parent, label) {
        const l = make("label", `${id}-label`, label, parent), select = make("select", id, null, l);
        for (let i = 0; i < count; i++) { const opt = document.createElement("option"); opt.value = i; opt.textContent = `${i} · #${rendering.palette[i]}`; opt.style.backgroundColor = `#${rendering.palette[i]}`; opt.style.color = i < 7 ? "white" : "black"; select.appendChild(opt); }
        select.value = initial; return select;
    }
    const lf = swatch("big5-left-fg", 16, 7, left, "Fg "), lb = swatch("big5-left-bg", 8, 0, left, "Bg ");
    const rf = swatch("big5-right-fg", 16, 7, right, "Right fg "), rb = swatch("big5-right-bg", 8, 0, right, "Right bg ");
    right.hidden = true; split.onchange = () => { right.hidden = !split.checked; };
    const attrs = () => [{fg: Number(lf.value), bg: Number(lb.value)}, {fg: Number(split.checked ? rf.value : lf.value), bg: Number(split.checked ? rb.value : lb.value)}];
    const selected = () => ({x: status.selection.x, y: status.selection.y});
    const apply = make("button", "big5-apply", "Apply colours");
    apply.onclick = () => command(split.checked ? {type: "colors", ...selected(), target: "split", attrs: attrs()} : {type: "colors", ...selected(), target: "whole", ...attrs()[0]});
    const typing = make("div", "big5-typing-controls");
    const paletteRoot = make("div", "big5-typing-palette", null, document.getElementById("sidebar"));
    const toolboxRoot = make("div", "big5-toolbox", null, document.getElementById("sidebar"));
    const toolbox = createToolboxView({root: toolboxRoot, onSelect: () => requestTool("select"), onDraw: () => requestTool("freehand"), onTool: id => {
        if (["line", "rectangle", "ellipse"].includes(id)) {
            const current = getTool();
            return requestTool(current.startsWith(`${id}-`) ? current : `${id}-character`);
        }
        return requestTool(id);
    }, onShapeStyle: family => requestShapeStyle(family, shapeStyles[family] === "outline" ? "filled" : "outline")});
    const typingPalette = createTypingPalette({root: paletteRoot, palette: rendering.palette,
        isAllowed: () => !disposed && !!status && !status.closed && !status.blockedReasons.length && !modalOpen(),
        onChange: colors => queueTypingColors(colors),
        onFeedback: message => showError(message, {severity: 'warning'})});
    const typingColors = () => typingPalette.getColors();
    const shapeModeLabel = make("label", "big5-shape-mode-label", "Shape mode ", typing);
    const shapeMode = make("select", "big5-shape-mode", null, shapeModeLabel);
    for (const [value, label] of [["character", "Character"], ["colorize", "Colorize"]]) { const option = document.createElement("option"); option.value = value; option.textContent = label; shapeMode.appendChild(option); }
    shapeMode.onchange = () => { const family = getTool().split("-")[0]; if (["line", "rectangle", "ellipse"].includes(family)) requestTool(`${family}-${shapeMode.value}`); };
    const drawControls = make("div", "big5-draw-controls", null, typing);
    const lineControls = make("div", "big5-line-controls", null, typing);
    const rectangleControls = make("div", "big5-rectangle-controls", null, typing);
    const ellipseControls = make("div", "big5-ellipse-controls", null, typing);
    const channels = make("div", "big5-colorize-channels", null, typing); channels.hidden = true;
    const fgLabel = make("label", "big5-colorize-fg-label", "Paint FG ", channels), bgLabel = make("label", "big5-colorize-bg-label", "Paint BG ", channels);
    const paintFg = make("input", "big5-colorize-fg", null, fgLabel), paintBg = make("input", "big5-colorize-bg", null, bgLabel);
    paintFg.type = paintBg.type = "checkbox"; paintFg.checked = true; paintBg.checked = false;
    const fillLabel = make("label", "big5-rectangle-fill-label", "Rectangle style ", typing);
    const fill = make("select", "big5-rectangle-fill", null, fillLabel);
    for (const [value, label] of [["outline", "Outline"], ["filled", "Filled"]]) {
        const option = document.createElement("option"); option.value = value; option.textContent = label; fill.appendChild(option);
    }
    fillLabel.hidden = true;
    const ellipseFillLabel = make("label", "big5-ellipse-fill-label", "Ellipse style ", typing);
    const ellipseFill = make("select", "big5-ellipse-fill", null, ellipseFillLabel);
    for (const [value, label] of [["outline", "Outline"], ["filled", "Filled"]]) {
        const option = document.createElement("option"); option.value = value; option.textContent = label; ellipseFill.appendChild(option);
    }
    ellipseFillLabel.hidden = true;
    function updateToolControls() {
        if (root.dataset.activeTool !== getTool() || !toolAllowed() || transitionWork.size) { updateHover(null); onHoverInvalidated(); }
        root.dataset.activeTool = getTool();
        banks?.setCompact(getTool() === "select");
        const shapeFamily = getTool().split("-")[0], isShape = ["line", "rectangle", "ellipse"].includes(shapeFamily);
        shapeModeLabel.hidden = shapeMode.hidden = !isShape || lineTool() || rectangleTool() || ellipseTool();
        shapeMode.value = getTool().endsWith("-colorize") ? "colorize" : "character";
        hoverFields.hidden = getTool() !== "fill";
        eyedropperReadout.hidden = getTool() !== "eyedropper";
        fill.value = shapeStyles.rectangle; ellipseFill.value = shapeStyles.ellipse;
        drawControls.hidden = !drawingTool();
        lineControls.hidden = !lineTool();
        rectangleControls.hidden = !rectangleTool();
        ellipseControls.hidden = !ellipseTool();
        const sampledColorTool = ["colorize", "fill", "eyedropper"].includes(getTool());
        controls.hidden = apply.hidden = getTool() === "select" || drawingTool() || lineTool() || rectangleTool() || ellipseTool() || sampledColorTool;
        if (status) {
            const disabled = !toolAllowed(), drawDisabled = status.selectionMode !== "unit";
            toolbox.update({tool: getTool() === 'draw-half-block' ? 'freehand' : getTool(), disabled, drawDisabled, busy: transitionWork.size > 0, shapeStyles});
            shapeMode.disabled = disabled;
            fill.disabled = ellipseFill.disabled = disabled;
        }
        channels.hidden = getTool() !== "colorize";
        fillLabel.hidden = true;
        ellipseFillLabel.hidden = true;
        updateDrawingControls();
        if (stampChoice && brushColors !== brushKey(stampChoice)) paintBrush(stampChoice);
        updateCompactHeight();
        root.personalRecoveryState?.();
        onInputStateChanged();
    }
    function updateCompactHeight() {
        if (!disposed && root.isConnected && getTool() === "fill") {
            document.body.style.setProperty("--big5-fill-toolbar-height", `${Math.max(58, Math.ceil(root.getBoundingClientRect().height))}px`);
        } else if (!disposed && root.isConnected && getTool() === "eyedropper") {
            document.body.style.setProperty("--big5-eyedropper-toolbar-height", `${Math.max(58, Math.ceil(root.getBoundingClientRect().height))}px`);
        } else if (!disposed && root.isConnected && (getTool() === "select" || drawingTool() || lineTool() || rectangleTool() || ellipseTool())) {
            document.body.style.setProperty("--big5-select-toolbar-height", `${Math.max(58, Math.ceil(root.getBoundingClientRect().height))}px`);
        }
    }
    function finishControlChange() { const epoch = status?.documentEpoch; finishFreehand().then(() => { if (!disposed && epoch === status?.documentEpoch) focusArtwork(); }); }
    let previousTool = "select", sampleGeneration = 0, transitionGeneration = 0;
    const transitionWork = new Set();
    const baseToolAllowed = () => !disposed && !!status && !status.closed && !status.saving && !status.blockedReasons.length && !modalOpen() && isToolChangeAllowed();
    const drawingPopupOpen = () => [drawView, lineView, rectangleView, ellipseView].some(view => view.popupOpen());
    const toolAllowed = () => baseToolAllowed() && !drawingPopupOpen();
    const invalidateTools = () => { transitionGeneration++; drawingGeneration++; updateHover(null); onHoverInvalidated(); };
    window.addEventListener("blur", invalidateTools);
    function requestShapeStyle(family, style) {
        const current = getTool();
        return requestTool(current.startsWith(`${family}-`) ? current : `${family}-character`, {family, style});
    }
    function requestTool(next, shapeStyle) {
        try { createToolState().selectTool(next); } catch (error) { showError(error.message); updateToolControls(); return Promise.resolve(false); }
        drawingGeneration++;
        // Even a no-op invalidates a competing in-flight intent.
        const generation = ++transitionGeneration, epoch = status?.documentEpoch;
        const allowed = () => toolAllowed() && (!["stamp", "freehand", "draw-colorize", "draw-blink", "draw-half-block", "draw-replace"].includes(next) || status.selectionMode === "unit");
        if (!allowed()) { updateToolControls(); return Promise.resolve(false); }
        if (getTool() === next && (!shapeStyle || shapeStyles[shapeStyle.family] === shapeStyle.style)) { updateToolControls(); return Promise.resolve(true); }
        sampleGeneration++;
        let drain;
        try { drain = finishFreehand(); } catch (error) { showError(error.message); updateToolControls(); return Promise.resolve(false); }
        const work = Promise.resolve(drain).then(result => {
            if (disposed || generation !== transitionGeneration || epoch !== status?.documentEpoch || !allowed()) return false;
            if (result === false || result?.ok === false) {
                showError(result?.error?.message || "Drawing could not finish; tool unchanged."); return false;
            }
            if (next === "eyedropper") previousTool = getTool();
            if (shapeStyle) shapeStyles[shapeStyle.family] = shapeStyle.style;
            toolState.selectTool(next); updateToolControls(); focusArtwork(); return true;
        }).catch(error => {
            if (!disposed && generation === transitionGeneration && epoch === status?.documentEpoch) showError(error.message);
            return false;
        }).finally(() => { transitionWork.delete(work); if (!disposed) updateToolControls(); });
        transitionWork.add(work); updateToolControls(); return work;
    }
    function cancelEyedropper() {
        if (getTool() !== "eyedropper") return false;
        sampleGeneration++; transitionGeneration++; toolState.selectTool(previousTool);
        updateToolControls(); return true;
    }
    paintFg.onchange = paintBg.onchange = finishControlChange;
    fill.onchange = () => requestShapeStyle("rectangle", fill.value);
    ellipseFill.onchange = () => requestShapeStyle("ellipse", ellipseFill.value);
    let drawingSplit = false, drawingRight = {fg: 7, bg: 0}, drawingGeneration = 0;
    let stampChoice = null, disposed = false, brushColors = null, manager;
    const modalOpen = () => !!manager?.isOpen() || !!banks?.snapshot().chooserOpen;
    function updatePaletteState() { typingPalette.update({disabled: !status || !!status.closed || !!status.blockedReasons.length || modalOpen() || drawingPopupOpen()}); }
    const drawView = createDrawBarView({root: drawControls, palette: rendering.palette, renderGlyph: request => renderer.renderGlyph(request), rendering,
        isAllowed: () => baseToolAllowed() && drawingTool() && status.selectionMode === "unit",
        onGlyph: () => banks?.requestChooser(stampChoice && Buffer.from(stampChoice.bytes).toString("hex")),
        onSplit: () => changeDrawing(() => { drawingSplit = !drawingSplit; }),
        onColorize: () => requestTool(getTool() === "draw-colorize" ? toolState.snapshot().drawMode : "draw-colorize"),
        onBlink: () => requestTool(getTool() === "draw-blink" ? toolState.snapshot().drawMode : "draw-blink"),
        onReplace: () => requestTool(getTool() === "draw-replace" ? toolState.snapshot().drawMode : "draw-replace"),
        onHalfBlock: () => requestTool(getTool() === "draw-half-block" ? toolState.snapshot().drawMode : "draw-half-block"),
        onChannel: channel => {
            const owner = transitionGeneration;
            changeDrawing(() => { const control = channel === 'fg' ? paintFg : paintBg; control.checked = !control.checked; },
                () => owner === transitionGeneration && getTool() === 'draw-colorize');
        },
        onRight: (channel, index) => changeDrawing(() => { drawingRight = {...drawingRight, [channel]: index}; }),
        onPopupState: open => { updatePaletteState(); if (status && !disposed) updateToolControls(); onChooserState(open || modalOpen()); }, focusArtwork,
        onFeedback: message => showError(message, {severity:'warning'})});
    const lineView = createDrawBarView({root: lineControls, family: 'line', palette: rendering.palette, renderGlyph: request => renderer.renderGlyph(request), rendering,
        isAllowed: () => baseToolAllowed() && lineTool() && status.selectionMode === "unit",
        onSplit: () => changeDrawing(() => { drawingSplit = !drawingSplit; }),
        onRight: (channel, index) => changeDrawing(() => { drawingRight = {...drawingRight, [channel]: index}; }),
        onPopupState: open => { updatePaletteState(); if (status && !disposed) updateToolControls(); onChooserState(open || modalOpen()); }, focusArtwork,
        onGlyph: () => banks?.requestChooser(stampChoice && Buffer.from(stampChoice.bytes).toString("hex")),
        onColorize: () => requestTool(getTool() === "line-colorize" ? "line-character" : "line-colorize"),
        onBlink: () => requestTool(getTool() === "line-blink" ? "line-character" : "line-blink"),
        onHalfBlock: () => requestTool(getTool() === "line-half-block" ? "line-character" : "line-half-block"),
        onChannel: channel => {
            const owner = transitionGeneration;
            changeDrawing(() => { const control = channel === 'fg' ? paintFg : paintBg; control.checked = !control.checked; },
                () => owner === transitionGeneration && getTool() === 'line-colorize');
        },
        onFeedback: message => showError(message, {severity:'warning'})});
    const rectangleView = createDrawBarView({root: rectangleControls, family: 'rectangle', palette: rendering.palette, renderGlyph: request => renderer.renderGlyph(request), rendering,
        isAllowed: () => baseToolAllowed() && rectangleTool() && status.selectionMode === "unit",
        onSplit: () => changeDrawing(() => { drawingSplit = !drawingSplit; }),
        onRight: (channel, index) => changeDrawing(() => { drawingRight = {...drawingRight, [channel]: index}; }),
        onPopupState: open => { updatePaletteState(); if (status && !disposed) updateToolControls(); onChooserState(open || modalOpen()); }, focusArtwork,
        onGlyph: () => banks?.requestChooser(stampChoice && Buffer.from(stampChoice.bytes).toString("hex")),
        onColorize: () => requestTool(getTool() === "rectangle-colorize" ? "rectangle-character" : "rectangle-colorize"),
        onBlink: () => requestTool(getTool() === "rectangle-blink" ? "rectangle-character" : "rectangle-blink"),
        onHalfBlock: () => requestTool(getTool() === "rectangle-half-block" ? "rectangle-character" : "rectangle-half-block"),
        onChannel: channel => {
            const owner = transitionGeneration;
            changeDrawing(() => { const control = channel === 'fg' ? paintFg : paintBg; control.checked = !control.checked; },
                () => owner === transitionGeneration && getTool() === 'rectangle-colorize');
        },
        onFeedback: message => showError(message, {severity:'warning'})});
    const ellipseView = createDrawBarView({root: ellipseControls, family: 'ellipse', palette: rendering.palette, renderGlyph: request => renderer.renderGlyph(request), rendering,
        isAllowed: () => baseToolAllowed() && ellipseTool() && status.selectionMode === "unit",
        onSplit: () => changeDrawing(() => { drawingSplit = !drawingSplit; }),
        onRight: (channel, index) => changeDrawing(() => { drawingRight = {...drawingRight, [channel]: index}; }),
        onPopupState: open => { updatePaletteState(); if (status && !disposed) updateToolControls(); onChooserState(open || modalOpen()); }, focusArtwork,
        onGlyph: () => banks?.requestChooser(stampChoice && Buffer.from(stampChoice.bytes).toString("hex")),
        onColorize: () => requestTool(getTool() === "ellipse-colorize" ? "ellipse-character" : "ellipse-colorize"),
        onBlink: () => requestTool(getTool() === "ellipse-blink" ? "ellipse-character" : "ellipse-blink"),
        onHalfBlock: () => requestTool(getTool() === "ellipse-half-block" ? "ellipse-character" : "ellipse-half-block"),
        onChannel: channel => {
            const owner = transitionGeneration;
            changeDrawing(() => { const control = channel === 'fg' ? paintFg : paintBg; control.checked = !control.checked; },
                () => owner === transitionGeneration && getTool() === 'ellipse-colorize');
        },
        onFeedback: message => showError(message, {severity:'warning'})});
    function changeDrawing(change, ownsIntent = () => true) {
        const generation = ++drawingGeneration, owner = transitionGeneration, epoch = status?.documentEpoch;
        if (!toolAllowed() || status.selectionMode !== "unit" || !ownsIntent()) return;
        const task = Promise.resolve(finishFreehand()).then(result => {
            if (disposed || generation !== drawingGeneration || owner !== transitionGeneration || epoch !== status?.documentEpoch || !toolAllowed() || !ownsIntent() || result === false || result?.ok === false) return;
            change(); updateToolControls(); focusArtwork();
        }).catch(error => { if (!disposed) showError(error.message); }).finally(() => { transitionWork.delete(task); if (!disposed) updateToolControls(); });
        transitionWork.add(task); updateToolControls();
    }
    updatePaletteState();
    const drawingTool = () => ["stamp", "freehand", "draw-colorize", "draw-blink", "draw-half-block", "draw-replace"].includes(getTool());
    const lineTool = () => ["line-character", "line-colorize", "line-blink", "line-half-block"].includes(getTool());
    const rectangleTool = () => ["rectangle-character", "rectangle-colorize", "rectangle-blink", "rectangle-half-block"].includes(getTool());
    const ellipseTool = () => ["ellipse-character", "ellipse-colorize", "ellipse-blink", "ellipse-half-block"].includes(getTool());
    function drawingAttrs(entry) {
        const selections = drawingSplit ? [typingColors(), drawingRight].slice(0, entry.width) : Array.from({length:entry.width}, () => typingColors());
        return captureDrawingAttrs(selections.map(characterAttrs), entry.width);
    }
    const previewAttrs = entry => drawingTool() || lineTool() || rectangleTool() || ellipseTool() ? drawingAttrs(entry) : Array.from({length:entry.width}, () => characterAttrs(typingColors()));
    const brushKey = entry => `${getTool()}:${JSON.stringify(previewAttrs(entry))}`;
    function updateDrawingControls() {
        drawView.update({entry: stampChoice, attrs: stampChoice ? drawingAttrs(stampChoice) : [], split: drawingSplit, right: drawingRight,
            colorize: getTool() === 'draw-colorize', blink: getTool() === 'draw-blink', replace: getTool() === 'draw-replace', paintFg: paintFg.checked, paintBg: paintBg.checked,
            halfBlock: getTool() === 'draw-half-block', halfBlockAvailable: require('./half-block-edit').halfBlockAvailability(profile).available,
            disabled: !baseToolAllowed() || status?.selectionMode !== "unit", active: drawingTool()});
        lineView.update({entry: stampChoice, attrs: stampChoice ? drawingAttrs(stampChoice) : [],
            split: drawingSplit, right: drawingRight, colorize: getTool() === 'line-colorize', blink: getTool() === 'line-blink', paintFg: paintFg.checked, paintBg: paintBg.checked,
            halfBlock: getTool() === 'line-half-block', halfBlockAvailable: require('./half-block-edit').halfBlockAvailability(profile).available,
            disabled: !baseToolAllowed() || status?.selectionMode !== "unit", active: lineTool()});
        rectangleView.update({entry: stampChoice, attrs: stampChoice ? drawingAttrs(stampChoice) : [],
            split: drawingSplit, right: drawingRight, colorize: getTool() === 'rectangle-colorize', blink: getTool() === 'rectangle-blink', paintFg: paintFg.checked, paintBg: paintBg.checked,
            halfBlock: getTool() === 'rectangle-half-block', halfBlockAvailable: require('./half-block-edit').halfBlockAvailability(profile).available,
            disabled: !baseToolAllowed() || status?.selectionMode !== "unit", active: rectangleTool()});
        ellipseView.update({entry: stampChoice, attrs: stampChoice ? drawingAttrs(stampChoice) : [],
            split: drawingSplit, right: drawingRight, colorize: getTool() === 'ellipse-colorize', blink: getTool() === 'ellipse-blink', paintFg: paintFg.checked, paintBg: paintBg.checked,
            halfBlock: getTool() === 'ellipse-half-block', halfBlockAvailable: require('./half-block-edit').halfBlockAvailability(profile).available,
            disabled: !baseToolAllowed() || status?.selectionMode !== "unit", active: ellipseTool()});
    }
    const defaultStamp = () => profile.lookup([35]);
    function paintBrush(entry, available = entry && renderer?.glyphStatus(entry.bytes).available) {
        stampChoice = entry;
        brushColors = entry ? brushKey(entry) : null;
        updateDrawingControls();
        if (!available) { stampChoice = null; return; }
    }
    paintBrush(defaultStamp());
    // Typing palette captures the complete colour pair before queuing commands.
    // Sampled split controls remain exclusively for explicit artwork operations.
    function queueTypingColors(colors) {
        const generation = paletteGeneration, epoch = status.documentEpoch;
        const retireShape = ['line-half-block', 'rectangle-half-block', 'ellipse-half-block'].includes(getTool());
        if (retireShape) drawingGeneration++; // Receipt is irreversible even if colours return before render completion.
        pendingPalette++;
        const settled = () => {
            if (disposed || generation !== paletteGeneration || epoch !== status.documentEpoch) return;
            if (--pendingPalette === 0) typingPalette.update({colors: status.typingColors});
        };
        Promise.resolve(finishFreehand({retireReleased: retireShape})).then(() => {
            if (!disposed && generation === paletteGeneration && epoch === status.documentEpoch) return command({type: "setTypingColors", ...colors});
        }).then(settled, error => {
            if (!disposed && generation === paletteGeneration && epoch === status.documentEpoch) showError(error.message);
            settled();
        });
    }
    if (renderer) {
        const host = make("div", "big5-bank-host");
        bankCatalog = createCharacterCatalog({profile, glyphStatus: renderer.glyphStatus});
        banks = createCharacterBankView({root: host, catalog: bankCatalog,
            compact: getTool() === "select",
            beforeOpen: () => {
                if (!toolAllowed()) return false;
                if (!strokeBusy()) return true;
                const epoch = status?.documentEpoch, generation = transitionGeneration;
                return finishFreehand().then(result => result !== false && result?.ok !== false && generation === transitionGeneration && epoch === status?.documentEpoch && toolAllowed());
            },
            personalState: personalClient?.snapshot().effective,
            onPersonalOperation: operation => personalClient.submit(operation),
            personalFeedbackHandled: () => personalClient?.snapshot().phase === "unsaved",
            onPersonalNavigation: navigation => personalClient.setLocalNavigation(navigation),
            renderGlyph: renderer.renderGlyph, rendering, getTypingColors: () => previewColours(characterAttrs(status?.typingColors || {fg: 7, bg: 0})),
            onActivate: activateBank,
             onSelect: ({bytes}) => { const epoch = status?.documentEpoch, generation = ++drawingGeneration; finishFreehand().then(() => { if (!disposed && generation === drawingGeneration && epoch === status?.documentEpoch) paintBrush(profile.lookup(bytes)); }); },
            onNavigation, onChooserState: open => { sampleGeneration++; transitionGeneration++; if (open) finishFreehand(); updatePaletteState(); if (status) updateToolControls(); onChooserState(open || !!manager?.isOpen()); },
            focusArtwork: () => { if (!manager?.isOpen()) focusArtwork(); }});
        if (personalClient) {
            const manage = make("button", "big5-personal-manage", "Manage banks…");
            const recoveryRoot = document.createElement("section"); recoveryRoot.setAttribute("aria-label", "Personal bank save recovery"); recoveryRoot.tabIndex = -1;
            const personalFeedback = make("div", "big5-personal-status", null, recoveryRoot); personalFeedback.setAttribute("role", "status");
            const retry = make("button", "big5-personal-retry", "Retry personal change", recoveryRoot), discard = make("button", "big5-personal-discard", "Discard personal change", recoveryRoot);
            const recovery = notifier.attachPersistentFeedback(recoveryRoot);
            const managerRoot = make("section", "big5-personal-manager");
            manager = createPersonalBankManager({root: managerRoot, catalog: bankCatalog, renderGlyph: renderer.renderGlyph, rendering,
                getTypingColors: () => previewColours(characterAttrs(status?.typingColors || {fg: 7, bg: 0})), getState: () => personalClient.snapshot().effective,
                mutate: operation => personalClient.submit(operation),
                chooseCharacter: args => banks.openAssignmentChooser({...args,
                    onChoose: key => { args.onChoose(key); if (!disposed && manager.isOpen()) managerRoot.focus(); },
                    onCancel: () => { args.onCancel?.(); if (!disposed && manager.isOpen()) managerRoot.focus(); }}),
                onModalState: open => { sampleGeneration++; transitionGeneration++; updatePaletteState(); if (status) updateToolControls(); onChooserState(open || banks.snapshot().chooserOpen); }, focusArtwork});
            manage.onclick = async () => {
                const epoch = status?.documentEpoch;
                await finishFreehand();
                if (!disposed && epoch === status?.documentEpoch && !status.closed && !status.blockedReasons.length &&
                    !manager.isOpen() && banks.closeForManagement()) manager.open();
            };
            banks.setManageControl(manage);
            const recoveryAllowed = () => !disposed && !!status && !status.closed && !status.blockedReasons.length && !modalOpen();
            retry.onclick = () => { if (recoveryAllowed()) personalClient.retry(); }; discard.onclick = () => { if (recoveryAllowed()) personalClient.discard(); };
            root.personalRecoveryState = () => { retry.disabled = discard.disabled = !recoveryAllowed(); };
            function personalFocus(event) { if (manager.isOpen() && !banks.snapshot().chooserOpen && !managerRoot.contains(event.target)) managerRoot.focus(); }
            document.addEventListener("focusin", personalFocus);
            root.personalCleanup = () => { document.removeEventListener("focusin", personalFocus); recovery.dispose(); retry.onclick = discard.onclick = null; };
            let collectionKey, navigationKey;
            root.personalUpdate = value => {
                if (disposed) return;
                const nextCollections = JSON.stringify([value.effective.favourites, value.effective.banks]), nextNavigation = JSON.stringify(value.localNavigation);
                if (collectionKey !== nextCollections) { banks.updatePersonal(value.effective); collectionKey = nextCollections; }
                if (navigationKey !== nextNavigation && banks.restorePersonalNavigation(value.localNavigation)) navigationKey = nextNavigation;
                personalFeedback.textContent = value.phase === "saving" && value.pendingOperation?.type === "navigate" ? "" : value.feedback;
                // Retain keyboard ownership while Retry hides its busy controls;
                // the attachment releases that focus only after resolution.
                if (value.phase !== "unsaved" && [retry, discard].includes(document.activeElement)) recoveryRoot.focus({preventScroll: true});
                retry.hidden = discard.hidden = value.phase !== "unsaved";
                root.personalRecoveryState();
                recovery.update(!!personalFeedback.textContent || value.phase === "unsaved");
                manage.disabled = !["ready", "saving", "unsaved"].includes(value.phase) || !!status?.closed || !!status?.blockedReasons.length;
                manager.update();
            };
            root.personalUpdate(personalClient.snapshot());
        }
    }
    const info = make("span", "big5-info");
    const showError = (message, options = {}) => { if (!disposed && message) notifier.push({message, ...options}); };
    document.getElementById("toolbar").appendChild(root);
    const compactObserver = new ResizeObserver(updateCompactHeight);
    compactObserver.observe(root);
    let selectedOwner = null, selectedState = null;
    return {update(next) {
        const activated = status && status.documentEpoch !== next.documentEpoch;
        status = next;
        if (activated || next.closed || next.blockedReasons.length) { paletteGeneration++; pendingPalette = 0; }
        if (!pendingPalette) typingPalette.update({colors: next.typingColors});
        if (activated) {
            manager?.close();
             sampleGeneration++; transitionGeneration++; toolState.reset(); previousTool = "select"; shapeStyles.rectangle = shapeStyles.ellipse = "outline"; paintFg.checked = true; paintBg.checked = false;
             drawingGeneration++; drawingSplit = false; drawingRight = {fg: 7, bg: 0}; paintBrush(defaultStamp());
        }
        updateToolControls();
        for (const record of next.inputFeedback) {
            if (record.id <= notifier.feedbackCursor.lastId) continue;
            record.diagnostics.forEach((diagnostic, index) => {
                const parts = [`#${record.id} · ${diagnostic.code}`, feedbackExplanation(diagnostic.code)];
                if (diagnostic.code === 'REPLACE_DARKENED') parts.push(`${diagnostic.cells} cell(s) required a dark counterpart`);
                if (diagnostic.code === 'HALF_BLOCK_SHAPE_SUMMARY') {
                    if (diagnostic.approximated) parts.push(`${diagnostic.approximated} quarter(s) approximated ${diagnostic.requested} → ${diagnostic.actual}`);
                    if (diagnostic.skipped) parts.push(`${diagnostic.skipped} quarter(s) skipped`);
                }
                if (record.originalText !== undefined) parts.push(`submitted ${JSON.stringify(record.originalText)}`);
                const original = diagnostic.original ?? (diagnostic.tokenIndex !== undefined ? Array.from(record.originalText || "")[diagnostic.tokenIndex] : record.originalText);
                if (original !== undefined) {
                    const points = Array.from(original, c => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`).join(" ");
                    parts.push(`original ${JSON.stringify(original)} (${points})`);
                }
                if (diagnostic.tokenIndex !== undefined) parts.push(`position ${diagnostic.tokenIndex + 1}`);
                if (diagnostic.x !== undefined) parts.push(`column ${diagnostic.x + 1}`);
                if (diagnostic.y !== undefined) parts.push(`row ${diagnostic.y + 1}`);
                showError(parts.join(" · "), {severity: 'warning', key: `input:${next.documentEpoch}:${record.id}:${index}`});
            });
            notifier.feedbackCursor.lastId = record.id;
        }
        const unit = unitAt(next.state, next.selection.x, next.selection.y), owner = unit.y * next.state.columns + unit.x;
        if (selectedOwner !== owner || selectedState !== next.state) {
            const a = next.state.cells[owner], b = next.state.cells[owner + (unit.width === 2 ? 1 : 0)];
            lf.value = a.fg; lb.value = a.bg; rf.value = b.fg; rb.value = b.bg;
            selectedOwner = owner; selectedState = next.state;
        }
        info.textContent = next.blockedReasons.length ? "Blocked: " + next.blockedReasons.join(", ") : "";
        info.hidden = !next.blockedReasons.length;
        info.dataset.critical = String(!!next.blockedReasons.length);
        for (const control of root.querySelectorAll("button, select, input")) control.disabled = !!next.blockedReasons.length || next.closed;
        const unavailable = !!next.blockedReasons.length || next.closed;
        if (banks) {
            banks.update(next);
            if (unavailable) for (const control of root.querySelectorAll("#big5-bank-host button, #big5-bank-host select, #big5-bank-host input")) control.disabled = true;
        }
        if (personalClient) root.personalUpdate(personalClient.snapshot());
        updatePaletteState();
        const previewing = next.selectionMode === "preview", rectangle = next.selectionMode === "rectangle";
        for (const control of [apply, split, lf, lb, rf, rb]) control.disabled = unavailable || previewing || rectangle;
        updateDrawingControls();
        if (!toolAllowed()) transitionGeneration++;
        updateToolControls();
    }, getBankSlot: index => !modalOpen() ? banks?.getBankSlot(index) || null : null,
    updatePersonal: value => { if (!disposed) root.personalUpdate?.(value); },
    getTool,
    updateHover,
    refreshToolControls: () => { if (!disposed) updateToolControls(); },
    toolChangeBusy: () => transitionWork.size > 0,
    idle: async () => { while (transitionWork.size || hoverWork.size) await Promise.all([...transitionWork, ...hoverWork]); await drawView.idle(); await lineView.idle(); await rectangleView.idle(); await ellipseView.idle(); },
    getRectangleFill: () => shapeStyles.rectangle,
    getEllipseFill: () => shapeStyles.ellipse,
    cancelEyedropper,
    captureFill(intent) {
        const generation = sampleGeneration, epoch = status?.documentEpoch;
        const allowed = () => !disposed && generation === sampleGeneration && epoch === status?.documentEpoch && getTool() === "fill" && !modalOpen() && status?.selectionMode === "unit" && !status.closed && !status.blockedReasons.length;
        return allowed() && intent?.button === 0 ? {color: typingColors().fg, profileHash: profile.fingerprint, allowed} : null;
    },
    captureSample() {
        const generation = sampleGeneration, epoch = status?.documentEpoch;
        if (disposed || getTool() !== "eyedropper" || modalOpen() || status?.selectionMode !== "unit" || status.closed || status.blockedReasons.length) return null;
        return sample => {
            if (disposed || generation !== sampleGeneration || epoch !== status?.documentEpoch || getTool() !== "eyedropper" || modalOpen() || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length || sample.profileHash !== profile.fingerprint) return false;
            const entry = profile.lookup(sample.bytes); if (!entry) return false;
            // The owning session already checked this exact renderer's glyph.
            const [left, right = left] = sample.attrs;
            drawingRight = {...right}; drawingSplit = left.fg !== right.fg || left.bg !== right.bg;
            typingPalette.update({colors: {...left}}); cancelEyedropper(); paintBrush(entry, true); return true;
        };
    },
    captureHalfBlockChoice: () => {
        if (disposed || getTool() !== 'draw-half-block' || !toolAllowed() || status?.selectionMode !== 'unit' || !require('./half-block-edit').halfBlockAvailability(profile).available) return null;
        const generation = transitionGeneration, colors = typingColors(), epoch = status.documentEpoch, drawing = drawingGeneration;
        return {...colors, profileHash: profile.fingerprint, allowed: () => !disposed && generation === transitionGeneration && drawing === drawingGeneration && epoch === status?.documentEpoch && getTool() === 'draw-half-block' && toolAllowed() && typingColors().fg === colors.fg && typingColors().bg === colors.bg};
    },
    captureShapeHalfBlockChoice: () => {
        const tool = getTool();
        if (disposed || !['line-half-block', 'rectangle-half-block', 'ellipse-half-block'].includes(tool) || !toolAllowed() || status?.selectionMode !== 'unit' || !require('./half-block-edit').halfBlockAvailability(profile).available) return null;
        const generation = transitionGeneration, drawing = drawingGeneration, colors = typingColors(), epoch = status.documentEpoch;
        return {...colors, profileHash: profile.fingerprint, allowed: () => !disposed && generation === transitionGeneration && drawing === drawingGeneration &&
            epoch === status?.documentEpoch && getTool() === tool && toolAllowed() && typingColors().fg === colors.fg && typingColors().bg === colors.bg};
    },
    getReplaceChoice: () => !disposed && getTool() === 'draw-replace' && toolAllowed() && status?.selectionMode === "unit" ?
        {profileHash: profile.fingerprint, from: typingColors().bg, to: typingColors().fg} : null,
    getColorizeChoice: () => !disposed && !modalOpen() && status?.selectionMode === "unit" && !status.closed && !status.blockedReasons.length ?
        {profileHash: profile.fingerprint, paintFg: paintFg.checked, paintBg: paintBg.checked, ...typingColors(),
            ...((getTool() === 'draw-colorize' || lineTool() || rectangleTool() || ellipseTool()) && drawingSplit ? {right: {...drawingRight}} : {})} : null,
    getStampChoice: () => stampChoice && !modalOpen() && status?.selectionMode === "unit" && !status.closed && !status.blockedReasons.length ?
        {bytes: [...stampChoice.bytes], profileHash: profile.fingerprint, ...typingColors()} : null,
    getDrawingChoice: () => stampChoice && !modalOpen() && status?.selectionMode === "unit" && !status.closed && !status.blockedReasons.length ?
        {bytes: [...stampChoice.bytes], profileHash: profile.fingerprint, attrs: drawingAttrs(stampChoice)} : null,
    restoreBankNavigation: value => banks?.restoreNavigation(value) || false,
    bankNavigation: () => banks?.snapshot(),
    bankPageCounts: () => Object.fromEntries(CHARACTER_BANK_GROUPS.map(({id}) => [id, Math.ceil((id === "all" ? bankCatalog.all : bankCatalog.groups[id]).length / 12)])),
    bankFeedback: message => { if (!disposed && message) showError(message, {severity: 'warning'}); },
     chooserOpen: () => modalOpen() || drawingPopupOpen(), error: showError, dispose() {
           updateHover(null); disposed = true; hoverGeneration++;
             transitionGeneration++; drawingGeneration++; drawView.dispose(); lineView.dispose(); rectangleView.dispose(); ellipseView.dispose(); window.removeEventListener("blur", invalidateTools); toolbox.dispose();
          compactObserver.disconnect();
           document.body.style.removeProperty("--big5-select-toolbar-height");
            document.body.style.removeProperty("--big5-fill-toolbar-height");
            document.body.style.removeProperty("--big5-eyedropper-toolbar-height");
         root.personalCleanup?.(); manager?.dispose();
         typingPalette.dispose(); paletteRoot.remove();
         fallback?.dispose();
        banks?.dispose();
        for (const control of root.querySelectorAll("button, select, input")) { control.onclick = null; control.onchange = null; }
        root.remove();
    }};
}
module.exports = {createPanel};
