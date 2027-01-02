const {createCharacterCatalog, builtInBank} = require("./character-banks");
const {BANK_GROUP_IDS} = require("./bank-preferences");
const {createCharacterBankView} = require("./character-bank-view");
const {captureDrawingAttrs} = require("./drawing-attributes");
const {characterAttrs, cleanupAttrs, previewColours, stepColour} = require("./colour-selection");
const {createPersonalBankManager} = require("./personal-bank-manager");
const {createTypingPalette} = require("./typing-palette");
const {createAttributePicker} = require("./attribute-picker-view");
const {createSplitColourStudio} = require("./split-colour-studio");
const {createToolState} = require("./tool-state");
const {createToolboxView, TOOLBOX_TOOLS} = require("./toolbox-view");
const {createDrawBarView} = require("./draw-bar-view");
const {createBlocksBarView} = require("./blocks-bar-view");
const {isHorizontal, stairAvailable} = require("./stair-step");
const {isTriangleGlyph} = require("./blocks-triangles");
const {halfBlockAvailability} = require("./half-block-edit");
const {feedbackExplanation} = require('./notification-catalog');
function createPanel({profile, rendering, renderer, command, personalClient, notifier, getBrushSize = () => 1, setBrushSize = () => {}, revealSampledGlyph = () => true, closeFavoritesOnBankSelect, strokeBusy = () => false, pendingFill = () => null, finishFreehand = () => Promise.resolve(), isToolChangeAllowed = () => true, deselectForToolSwitch, activateBank = () => {}, splitColourTarget = () => null, onNavigation = () => {}, focusArtwork = () => {}, onPickerCloseWhileHeld = () => {}, onChooserState = () => {}, onHoverInvalidated = () => {}, onInputStateChanged = () => {}}) {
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
    const typing = make("div", "big5-typing-controls");
    const paletteRoot = make("div", "big5-typing-palette", null, document.getElementById("sidebar"));
    const toolboxRoot = make("div", "big5-toolbox", null, document.getElementById("sidebar"));
    let blocksPath = "freehand";
    const blocksEdges = {h: "bottom", v: "left", "horizontal-triangles": "bottom"};
    const blocksSteps = {h: false, "horizontal-triangles": false};
    const blocksStepMode = () => blocksMode === "auto" ? "h" : blocksMode;
    const horizontalBlocksAvailable = stairAvailable(profile, rendering.geometryVersion, "bottom");
    const verticalBlocksAvailable = stairAvailable(profile, rendering.geometryVersion, "left");
    const blocksAvailable = {
        h: horizontalBlocksAvailable,
        v: verticalBlocksAvailable,
        auto: horizontalBlocksAvailable && verticalBlocksAvailable,
        "horizontal-triangles": horizontalBlocksAvailable && profile.entries().some(entry => entry.width === 2 && isTriangleGlyph(entry.unicode))
    };
    let blocksMode = !blocksAvailable.h && blocksAvailable.v ? "v" : "h";
    const toolboxOrder = TOOLBOX_TOOLS.filter(([id]) => id !== "blocks" || blocksAvailable[blocksMode]);
    const blocksTool = () => getTool().startsWith("blocks-");
    const usesHalfBlockStroke = tool => tool === "draw-half-block" || tool.startsWith("blocks-");
    function requestToolboxTool(id) {
        if (id === "draw") return requestTool(status?.selectionMode === "rectangle" && drawingTool() ? getTool() : "freehand");
        if (id === "blocks") return requestTool(`blocks-${blocksMode}`);
        if (["line", "rectangle", "ellipse"].includes(id)) return requestTool(getTool().startsWith(`${id}-`) ? getTool() : `${id}-character`);
        return requestTool(id);
    }
    const toolbox = createToolboxView({root: toolboxRoot, onTool: requestToolboxTool,
        onShapeStyle: family => requestShapeStyle(family, shapeStyles[family] === "outline" ? "filled" : "outline")});
    const typingPalette = createTypingPalette({root: paletteRoot, palette: rendering.palette,
        isAllowed: () => !disposed && !!status && !status.closed && !status.blockedReasons.length && !modalOpen(),
        onChange: colors => queueTypingColors(colors),
        onFeedback: message => showError(message, {severity: 'warning'})});
    const typingColors = () => typingPalette.getColors();
    const drawControls = make("div", "big5-draw-controls", null, typing);
    const blocksControls = make("div", "big5-blocks-controls", null, typing);
    const blocksView = createBlocksBarView({root: blocksControls,
        onMode: mode => requestTool(`blocks-${mode}`),
        onEdge: edge => {
            const mode = blocksMode;
            const orientation = mode === "auto" ? (isHorizontal(edge) ? "h" : "v") : mode;
            changeDrawing(() => { blocksEdges[orientation] = edge; }, () => getTool() === `blocks-${mode}`);
        },
        onStep: step => {
            const mode = blocksMode;
            const orientation = blocksStepMode();
            changeDrawing(() => { blocksSteps[orientation] = step; }, () => Object.hasOwn(blocksSteps, orientation) && getTool() === `blocks-${mode}`);
        },
        onPath: path => changeDrawing(() => { blocksPath = path; }, blocksTool)
    });
    const lineControls = make("div", "big5-line-controls", null, typing);
    const rectangleControls = make("div", "big5-rectangle-controls", null, typing);
    const ellipseControls = make("div", "big5-ellipse-controls", null, typing);
    let paintFg = true, paintBg = false;
    function updateToolControls() {
        if (root.dataset.activeTool !== getTool() || !toolAllowed() || transitionWork.size) { updateHover(null); onHoverInvalidated(); }
        root.dataset.activeTool = getTool();
        banks?.setCompact(getTool() === "select");
        hoverFields.hidden = getTool() !== "fill";
        eyedropperReadout.hidden = getTool() !== "eyedropper";
        drawControls.hidden = !drawingTool();
        blocksControls.hidden = !blocksTool();
        lineControls.hidden = !lineTool();
        rectangleControls.hidden = !rectangleTool();
        ellipseControls.hidden = !ellipseTool();
        if (status) {
            const disabled = !toolAllowed() || blockToolSwitchForPreview(), drawDisabled = status.selectionMode === "preview";
            toolbox.update({tool: getTool() === 'draw-half-block' ? 'freehand' : getTool(), disabled, drawDisabled,
                blocksDisabled: !Object.values(blocksAvailable).some(Boolean), busy: transitionWork.size > 0, shapeStyles});
        }
        const activeEdges = blocksMode === "auto" ? [blocksEdges.h, blocksEdges.v] : [blocksEdges[blocksMode]];
        blocksView.update({mode: blocksMode, activeEdges, step: !!blocksSteps[blocksStepMode()], path: blocksPath,
            available: blocksAvailable,
            allowed: blocksTool() && toolAllowed() && !transitionWork.size && status?.selectionMode === "unit"});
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
        } else if (!disposed && root.isConnected && (getTool() === "select" || drawingTool() || blocksTool() || lineTool() || rectangleTool() || ellipseTool())) {
            document.body.style.setProperty("--big5-select-toolbar-height", `${Math.max(58, Math.ceil(root.getBoundingClientRect().height))}px`);
        }
    }
    let previousTool = "select", sampleGeneration = 0, transitionGeneration = 0;
    const transitionWork = new Set(), brushSizeWork = new Set();
    const baseToolAllowed = () => !disposed && !!status && !status.closed && !status.saving && !status.blockedReasons.length && !modalOpen() && isToolChangeAllowed();
    const drawingPopupOpen = () => [drawView, lineView, rectangleView, ellipseView].some(view => view.popupOpen());
    const toolAllowed = () => baseToolAllowed() && !drawingPopupOpen();
    const blockToolSwitchForPreview = () => status?.preview?.kind === "move" || status?.preview?.kind === "copy";
    const invalidateTools = () => { transitionGeneration++; drawingGeneration++; updateHover(null); onHoverInvalidated(); };
    window.addEventListener("blur", invalidateTools);
    function requestShapeStyle(family, style) {
        const current = getTool();
        return requestTool(current.startsWith(`${family}-`) ? current : `${family}-character`, {family, style});
    }
    function requestTool(next, shapeStyle) {
        try { createToolState().selectTool(next); } catch (error) { showError(error.message); updateToolControls(); return Promise.resolve(false); }
        if (next.startsWith("blocks-") && !blocksAvailable[next.slice("blocks-".length)]) return Promise.resolve(false);
        drawingGeneration++;
        // Even a no-op invalidates a competing in-flight intent.
        const generation = ++transitionGeneration, epoch = status?.documentEpoch;
        const allowed = () => toolAllowed() && !blockToolSwitchForPreview() &&
            (status.selectionMode !== "preview" || (!["stamp", "freehand", "draw-colorize", "draw-blink", "draw-replace"].includes(next) && !usesHalfBlockStroke(next)));
        const current = () => generation === transitionGeneration && epoch === status?.documentEpoch && allowed();
        if (!allowed()) { updateToolControls(); return Promise.resolve(false); }
        if (getTool() === next && (!shapeStyle || shapeStyles[shapeStyle.family] === shapeStyle.style)) { updateToolControls(); return Promise.resolve(true); }
        sampleGeneration++;
        let drain;
        try { drain = finishFreehand(); } catch (error) { showError(error.message); updateToolControls(); return Promise.resolve(false); }
        const work = Promise.resolve(drain).then(async result => {
            if (!current()) return false;
            if (result === false || result?.ok === false) {
                showError(result?.error?.message || "Drawing could not finish; tool unchanged."); return false;
            }
            if (getTool() !== next && status.selectionMode === "rectangle") {
                const rectangle = status.rectangle;
                const deselected = await deselectForToolSwitch(() => current() && status.rectangle === rectangle);
                if (!deselected.ok || !current() || status.selectionMode !== "unit") return false;
            }
            if (next === "eyedropper") previousTool = getTool();
            if (shapeStyle) shapeStyles[shapeStyle.family] = shapeStyle.style;
            toolState.selectTool(next);
            if (blocksTool()) blocksMode = next.slice("blocks-".length);
            updateToolControls(); focusArtwork(); return true;
        }).catch(error => {
            if (!disposed && generation === transitionGeneration && epoch === status?.documentEpoch) showError(error.message);
            return false;
        }).finally(() => { transitionWork.delete(work); if (!disposed) updateToolControls(); });
        transitionWork.add(work); updateToolControls(); return work;
    }
    function cancelEyedropper() {
        return finishEyedropper(previousTool);
    }
    function finishEyedropper(next) {
        if (getTool() !== "eyedropper") return false;
        sampleGeneration++; transitionGeneration++; toolState.selectTool(next);
        updateToolControls(); return true;
    }
    let drawingSplit = false, drawingRight = {fg: 7, bg: 0}, drawingGeneration = 0, drawingIntent = 0;
    let stampChoice = null, disposed = false, brushColors = null, manager;
    const colourDialogOpen = () => attributePicker.isOpen() || splitStudio.isOpen();
    const modalOpen = () => colourDialogOpen() || !!manager?.isOpen() || !!banks?.snapshot().chooserOpen;
    function updatePaletteState() { typingPalette.update({disabled: !status || !!status.closed || !!status.blockedReasons.length || modalOpen() || drawingPopupOpen()}); }
    const attributePicker = createAttributePicker({root: document.body, palette: rendering.palette, focusArtwork, onCloseWhileHeld: onPickerCloseWhileHeld,
        onChange: colors => {
            typingPalette.update({colors});
            queueTypingColors(colors);
        },
        onOpenChange: () => {
            if (!disposed) { updatePaletteState(); updateToolControls(); }
            onChooserState(modalOpen() || drawingPopupOpen());
        }});
    const splitStudio = createSplitColourStudio({root: document.body, renderer, rendering, focusArtwork,
        onCloseWhileHeld: onPickerCloseWhileHeld,
        apply: (target, attrs) => command({type: "applySplitColours", revision: target.revision, attrs}),
        onOpenChange: () => {
            if (disposed) return;
            updatePaletteState();
            updateToolControls();
            onChooserState(modalOpen() || drawingPopupOpen());
        }});
    function canOpenSplitColourStudio() {
        return getTool() === "select" && toolAllowed() && !transitionWork.size;
    }
    function openSplitColourStudio() {
        if (!canOpenSplitColourStudio()) return;
        if (status.preview) {
            showError("Place or cancel the floating block first.", {severity: "warning"});
            focusArtwork();
            return;
        }
        const target = splitColourTarget();
        if (target) splitStudio.open(target);
        else {
            const shortcut = process.platform === "darwin" ? "⌘D" : "Ctrl+D";
            showError(`No character to recolour. Place a character, then press ${shortcut}.`, {severity: "warning"});
            focusArtwork();
        }
    }
    const drawView = createDrawBarView({root: drawControls, palette: rendering.palette, renderGlyph: request => renderer.renderGlyph(request), rendering,
        isAllowed: () => baseToolAllowed() && drawingTool() && status.selectionMode === "unit",
        onGlyph: () => banks?.requestChooser(stampChoice && Buffer.from(stampChoice.bytes).toString("hex")),
        onSplit: () => changeDrawing(() => { drawingSplit = !drawingSplit; }),
        onColorize: () => requestTool(getTool() === "draw-colorize" ? toolState.snapshot().drawMode : "draw-colorize"),
        onBlink: () => requestTool(getTool() === "draw-blink" ? toolState.snapshot().drawMode : "draw-blink"),
        onReplace: () => requestTool(getTool() === "draw-replace" ? toolState.snapshot().drawMode : "draw-replace"),
        onHalfBlock: () => requestTool(getTool() === "draw-half-block" ? toolState.snapshot().drawMode : "draw-half-block"),
        onBrushSize: stepBrushWidth,
        onChannel: channel => {
            const owner = transitionGeneration;
            changeDrawing(() => { if (channel === 'fg') paintFg = !paintFg; else paintBg = !paintBg; },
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
        onReplace: () => requestTool(getTool() === "line-replace" ? "line-character" : "line-replace"),
        onHalfBlock: () => requestTool(getTool() === "line-half-block" ? "line-character" : "line-half-block"),
        onChannel: channel => {
            const owner = transitionGeneration;
            changeDrawing(() => { if (channel === 'fg') paintFg = !paintFg; else paintBg = !paintBg; },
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
        onReplace: () => requestTool(getTool() === "rectangle-replace" ? "rectangle-character" : "rectangle-replace"),
        onHalfBlock: () => requestTool(getTool() === "rectangle-half-block" ? "rectangle-character" : "rectangle-half-block"),
        onChannel: channel => {
            const owner = transitionGeneration;
            changeDrawing(() => { if (channel === 'fg') paintFg = !paintFg; else paintBg = !paintBg; },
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
        onReplace: () => requestTool(getTool() === "ellipse-replace" ? "ellipse-character" : "ellipse-replace"),
        onHalfBlock: () => requestTool(getTool() === "ellipse-half-block" ? "ellipse-character" : "ellipse-half-block"),
        onChannel: channel => {
            const owner = transitionGeneration;
            changeDrawing(() => { if (channel === 'fg') paintFg = !paintFg; else paintBg = !paintBg; },
                () => owner === transitionGeneration && getTool() === 'ellipse-colorize');
        },
        onFeedback: message => showError(message, {severity:'warning'})});
    function stepBrushWidth(delta) {
        const canSize = () => drawingTool() && getTool() !== "stamp";
        const size = Math.max(1, Math.min(9, getBrushSize() + delta));
        if (!canSize() || size === getBrushSize()) return;
        changeDrawing(() => setBrushSize(size), canSize, {deferBrushInvalidation: true});
    }
    function changeDrawing(change, ownsIntent = () => true, {deferBrushInvalidation = false} = {}) {
        const intent = ++drawingIntent;
        // Size is captured by the path, not a brush attribute. Let a normally
        // released Half Block drain before invalidating its captured choice.
        // Held input still interrupts synchronously through finishFreehand.
        const generation = deferBrushInvalidation ? drawingGeneration : ++drawingGeneration, owner = transitionGeneration, epoch = status?.documentEpoch;
        if (!toolAllowed() || status.selectionMode !== "unit" || !ownsIntent()) return;
        // A size intent doesn't own a new input route. Track its drain for idle,
        // not as a tool-change blocker which would revoke released Half Block.
        // The existing stroke/pump still prevents a fresh press until it ends.
        const workSet = deferBrushInvalidation ? brushSizeWork : transitionWork;
        const task = Promise.resolve(finishFreehand()).then(result => {
            if (disposed || intent !== drawingIntent || generation !== drawingGeneration || owner !== transitionGeneration || epoch !== status?.documentEpoch || !toolAllowed() || !ownsIntent() || result === false || result?.ok === false) return;
            if (deferBrushInvalidation) drawingGeneration++;
            change(); updateToolControls(); focusArtwork();
        }).catch(error => { if (!disposed) showError(error.message); }).finally(() => { workSet.delete(task); if (!disposed) updateToolControls(); });
        workSet.add(task); updateToolControls();
    }
    updatePaletteState();
    const drawingTool = () => ["stamp", "freehand", "draw-colorize", "draw-blink", "draw-half-block", "draw-replace"].includes(getTool());
    const lineTool = () => ["line-character", "line-colorize", "line-blink", "line-half-block", "line-replace"].includes(getTool());
    const rectangleTool = () => ["rectangle-character", "rectangle-colorize", "rectangle-blink", "rectangle-half-block", "rectangle-replace"].includes(getTool());
    const ellipseTool = () => ["ellipse-character", "ellipse-colorize", "ellipse-blink", "ellipse-half-block", "ellipse-replace"].includes(getTool());
    function drawingAttrs(entry) {
        if (drawingSplit && entry.width === 2) {
            return captureDrawingAttrs([typingColors(), drawingRight].map(cleanupAttrs), entry.width);
        }
        return captureDrawingAttrs(Array.from({length:entry.width}, () => characterAttrs(typingColors())), entry.width);
    }
    const previewAttrs = entry => drawingTool() || lineTool() || rectangleTool() || ellipseTool() ? drawingAttrs(entry) : Array.from({length:entry.width}, () => characterAttrs(typingColors()));
    const brushKey = entry => `${getTool()}:${JSON.stringify(previewAttrs(entry))}`;
    function updateDrawingControls() {
        drawView.update({entry: stampChoice, attrs: stampChoice ? drawingAttrs(stampChoice) : [], split: drawingSplit, right: drawingRight,
            brushSize: getBrushSize(), brushSizeAvailable: drawingTool() && getTool() !== "stamp",
            colorize: getTool() === 'draw-colorize', blink: getTool() === 'draw-blink', replace: getTool() === 'draw-replace', paintFg, paintBg,
            halfBlock: getTool() === 'draw-half-block', halfBlockAvailable: require('./half-block-edit').halfBlockAvailability(profile).available,
            disabled: !baseToolAllowed() || status?.selectionMode !== "unit", active: drawingTool()});
        lineView.update({entry: stampChoice, attrs: stampChoice ? drawingAttrs(stampChoice) : [],
            split: drawingSplit, right: drawingRight, colorize: getTool() === 'line-colorize', blink: getTool() === 'line-blink', replace: getTool() === 'line-replace', paintFg, paintBg,
            halfBlock: getTool() === 'line-half-block', halfBlockAvailable: require('./half-block-edit').halfBlockAvailability(profile).available,
            disabled: !baseToolAllowed() || status?.selectionMode !== "unit", active: lineTool()});
        rectangleView.update({entry: stampChoice, attrs: stampChoice ? drawingAttrs(stampChoice) : [],
            split: drawingSplit, right: drawingRight, colorize: getTool() === 'rectangle-colorize', blink: getTool() === 'rectangle-blink', replace: getTool() === 'rectangle-replace', paintFg, paintBg,
            halfBlock: getTool() === 'rectangle-half-block', halfBlockAvailable: require('./half-block-edit').halfBlockAvailability(profile).available,
            disabled: !baseToolAllowed() || status?.selectionMode !== "unit", active: rectangleTool()});
        ellipseView.update({entry: stampChoice, attrs: stampChoice ? drawingAttrs(stampChoice) : [],
            split: drawingSplit, right: drawingRight, colorize: getTool() === 'ellipse-colorize', blink: getTool() === 'ellipse-blink', replace: getTool() === 'ellipse-replace', paintFg, paintBg,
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
    function syncTypingColors() {
        typingPalette.update({colors: status.typingColors});
        attributePicker.update(status.typingColors);
    }
    // Typing palette captures the complete colour pair before queuing commands.
    // Draw/shape Split and Right settings remain transient artwork settings.
    function queueTypingColors(colors) {
        const generation = paletteGeneration, epoch = status.documentEpoch;
        const retireShape = ['line-half-block', 'rectangle-half-block', 'ellipse-half-block'].includes(getTool());
        if (retireShape) drawingGeneration++; // Receipt is irreversible even if colours return before render completion.
        pendingPalette++;
        const settled = () => {
            if (disposed || generation !== paletteGeneration || epoch !== status.documentEpoch) return;
            if (--pendingPalette === 0) syncTypingColors();
        };
        Promise.resolve(finishFreehand({retireReleased: retireShape})).then(() => {
            if (!disposed && generation === paletteGeneration && epoch === status.documentEpoch) return command({type: "setTypingColors", ...colors});
        }).then(settled, error => {
            if (!disposed && generation === paletteGeneration && epoch === status.documentEpoch) showError(error.message);
            settled();
        });
    }
    function canOpenFavoritesManager() {
        return !!manager && !manager.isOpen() && !disposed && !!status && !status.closed && !status.saving &&
            !status.blockedReasons.length && !colourDialogOpen() && !drawingPopupOpen() && isToolChangeAllowed();
    }
    async function openFavoritesManager() {
        if (!canOpenFavoritesManager()) return;
        const epoch = status.documentEpoch, tool = getTool();
        await (pendingFill() || finishFreehand());
        if (canOpenFavoritesManager() && epoch === status.documentEpoch && tool === getTool() && banks.closeForManagement()) manager.open();
    }
    if (renderer) {
        const host = make("div", "big5-bank-host");
        bankCatalog = createCharacterCatalog({profile, glyphStatus: renderer.glyphStatus, rendering});
        banks = createCharacterBankView({root: host, catalog: bankCatalog,
            compact: getTool() === "select",
            openSplitColourStudio, canOpenSplitColourStudio,
            beforeOpen: () => {
                if (!toolAllowed()) return false;
                const epoch = status?.documentEpoch, generation = transitionGeneration;
                const pendingEdit = pendingFill() || (strokeBusy() ? finishFreehand() : null);
                if (!pendingEdit) return true;
                return pendingEdit.then(result => result !== false && result?.ok !== false && generation === transitionGeneration && epoch === status?.documentEpoch && toolAllowed());
            },
             personalState: personalClient?.snapshot().effective,
             onOpenFavoritesManager: openFavoritesManager,
            onPersonalOperation: operation => personalClient.submit(operation),
            personalFeedbackHandled: () => personalClient?.snapshot().phase === "unsaved",
            onPersonalNavigation: navigation => personalClient.setLocalNavigation(navigation),
            renderGlyph: renderer.renderGlyph, rendering, getTypingColors: () => previewColours(characterAttrs(status?.typingColors || {fg: 7, bg: 0})),
            onActivate: activateBank,
             onSelect: ({bytes}) => { const epoch = status?.documentEpoch, generation = ++drawingGeneration; finishFreehand().then(() => { if (!disposed && generation === drawingGeneration && epoch === status?.documentEpoch) paintBrush(profile.lookup(bytes)); }); },
            onNavigation, onChooserState: open => { sampleGeneration++; transitionGeneration++; if (open) finishFreehand(); updatePaletteState(); if (status) updateToolControls(); onChooserState(open || !!manager?.isOpen()); },
            focusArtwork: () => { if (!manager?.isOpen()) focusArtwork(); }});
        if (personalClient) {
            const manage = make("button", "big5-personal-manage", "Favorites manager");
            const recoveryRoot = document.createElement("section"); recoveryRoot.setAttribute("aria-label", "Personal bank save recovery"); recoveryRoot.tabIndex = -1;
            const personalFeedback = make("div", "big5-personal-status", null, recoveryRoot); personalFeedback.setAttribute("role", "status");
            const retry = make("button", "big5-personal-retry", "Retry personal change", recoveryRoot), discard = make("button", "big5-personal-discard", "Discard personal change", recoveryRoot);
            const recovery = notifier.attachPersistentFeedback(recoveryRoot);
            const managerRoot = make("section", "big5-personal-manager");
            manager = createPersonalBankManager({root: managerRoot, catalog: bankCatalog, renderGlyph: renderer.renderGlyph, rendering,
                getTypingColors: () => previewColours(characterAttrs(status?.typingColors || {fg: 7, bg: 0})), getState: () => personalClient.snapshot().effective,
                getTransferStatus: () => personalClient.snapshot(),
                 selectActiveBank: banks.selectActiveBank, closeFavoritesOnBankSelect,
                mutate: operation => personalClient.submit(operation),
                chooseCharacter: args => banks.openAssignmentChooser({...args,
                    onChoose: key => { args.onChoose(key); if (!disposed && manager.isOpen()) managerRoot.focus(); },
                    onCancel: () => { args.onCancel?.(); if (!disposed && manager.isOpen()) managerRoot.focus(); }}),
                onModalState: open => { sampleGeneration++; transitionGeneration++; updatePaletteState(); if (status) updateToolControls(); onChooserState(open || banks.snapshot().chooserOpen); },
                focusArtwork: () => {
                    const {phase, pendingOperation} = personalClient.snapshot();
                    if (phase === "unsaved" && pendingOperation?.type === "transferFavourites" && !retry.hidden && !retry.disabled)
                        retry.focus({preventScroll: true});
                    else focusArtwork();
                }});
            manage.onclick = openFavoritesManager;
            banks.setManageControl(manage);
            const recoveryAllowed = () => !disposed && !!status && !status.closed && !status.blockedReasons.length && !modalOpen();
            retry.onclick = () => { if (recoveryAllowed()) personalClient.retry(); };
            discard.onclick = () => { if (recoveryAllowed() && !personalClient.snapshot().uncertainTransfer) personalClient.discard(); };
            root.personalRecoveryState = () => {
                retry.disabled = !recoveryAllowed();
                discard.disabled = retry.disabled || personalClient.snapshot().uncertainTransfer;
            };
            function personalFocus(event) { if (manager.isOpen() && !banks.snapshot().chooserOpen && !managerRoot.contains(event.target)) managerRoot.focus(); }
            document.addEventListener("focusin", personalFocus);
            root.personalCleanup = () => { document.removeEventListener("focusin", personalFocus); recovery.dispose(); retry.onclick = discard.onclick = null; };
            let collectionKey, navigationKey;
            root.personalUpdate = value => {
                if (disposed) return;
                const nextCollections = JSON.stringify([value.effective.favourites, value.effective.banks]), nextNavigation = JSON.stringify(value.localNavigation);
                if (collectionKey !== nextCollections) { banks.updatePersonal(value.effective); collectionKey = nextCollections; }
                if (navigationKey !== nextNavigation && banks.restorePersonalNavigation(value.localNavigation)) navigationKey = nextNavigation;
                const routineSaving = value.phase === "saving" && ["navigate", "favouriteAdd", "favouriteRemove"].includes(value.pendingOperation?.type);
                personalFeedback.textContent = routineSaving ? "" : value.feedback;
                // Retain keyboard ownership while Retry hides its busy controls;
                // the attachment releases that focus only after resolution.
                if (value.phase !== "unsaved" && [retry, discard].includes(document.activeElement)) recoveryRoot.focus({preventScroll: true});
                retry.hidden = discard.hidden = value.phase !== "unsaved";
                root.personalRecoveryState();
                recovery.update(!!personalFeedback.textContent || value.phase === "unsaved");
                if (value.phase === "unsaved" && value.pendingOperation?.type === "transferFavourites" &&
                    document.activeElement === recoveryRoot && !retry.disabled) retry.focus({preventScroll: true});
                manage.disabled = !["ready", "saving", "unsaved"].includes(value.phase) || !!status?.closed || !!status?.blockedReasons.length;
                manager.update();
            };
            root.personalUpdate(personalClient.snapshot());
        }
    }
    const info = make("span", "big5-info");
    const showError = (message, options = {}) => { if (!disposed && message) notifier.push({message, ...options}); };
    document.getElementById("toolbar").appendChild(root);
    let compactFrame = null;
    const compactObserver = new ResizeObserver(() => {
        // Changing the toolbar height also resizes the observed viewport.
        // Do that outside the current ResizeObserver delivery cycle.
        if (compactFrame !== null) return;
        compactFrame = requestAnimationFrame(() => {
            compactFrame = null;
            updateCompactHeight();
        });
    });
    compactObserver.observe(root);
    return {update(next) {
        const activated = status && status.documentEpoch !== next.documentEpoch;
        status = next;
        if (activated || next.closed || next.blockedReasons.length) {
             paletteGeneration++; pendingPalette = 0; attributePicker.close(); splitStudio.close();
        }
        if (!pendingPalette) syncTypingColors();
        if (activated) {
            manager?.close();
              sampleGeneration++; transitionGeneration++; toolState.reset(); previousTool = "select"; shapeStyles.rectangle = shapeStyles.ellipse = "outline"; paintFg = true; paintBg = false;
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
        updateDrawingControls();
        if (!toolAllowed()) transitionGeneration++;
        updateToolControls();
     }, getBankSlot: index => !modalOpen() ? banks?.getBankSlot(index) || null : null,
     selectNamedBank: index => !modalOpen() && banks?.selectNamedBank(index),
     drawingShortcut(type, value, delta) {
         if (type === "splitColourStudio") return openSplitColourStudio();
         if (!toolAllowed() || status.preview || transitionWork.size) return;
        if (type === "tool") return requestToolboxTool(value);
        if (type === "cycleTool") {
            const current = drawingTool() ? "draw" : getTool();
            const index = toolboxOrder.findIndex(([id]) => id === current || current.startsWith(`${id}-`));
            const next = (index + value + toolboxOrder.length) % toolboxOrder.length;
            return requestToolboxTool(toolboxOrder[next][0]);
        }
        if (type === "width") return stepBrushWidth(value);
         if (type === "bank" && getTool() === "select") return banks?.stepBank(value);
        if (type === "colour") {
            const colors = typingColors();
            colors[value] = stepColour(colors[value], delta);
            typingPalette.update({colors});
            queueTypingColors(colors);
        }
    },
    updatePersonal: value => { if (!disposed) root.personalUpdate?.(value); },
    getTool,
    openFavoritesManager,
    openAttributePicker() {
        if (toolAllowed() && status.selectionMode === "unit") attributePicker.open(typingColors());
    },
     attributePickerOpen: attributePicker.isOpen,
     colourDialogOpen,
    updateHover,
    refreshToolControls: () => { if (!disposed) updateToolControls(); },
    toolChangeBusy: () => transitionWork.size > 0,
    idle: async () => { while (transitionWork.size || brushSizeWork.size || hoverWork.size) await Promise.all([...transitionWork, ...brushSizeWork, ...hoverWork]); await drawView.idle(); await lineView.idle(); await rectangleView.idle(); await ellipseView.idle(); },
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
            const reveal = revealSampledGlyph();
            typingPalette.update({colors: {...left}});
            finishEyedropper(reveal ? "select" : previousTool);
            paintBrush(entry, true);
            if (reveal) banks?.revealGlyph(Buffer.from(sample.bytes).toString("hex"));
            return true;
        };
    },
    captureHalfBlockChoice: () => {
        const tool = getTool(), mode = blocksTool() ? blocksMode : null;
        if (disposed || !usesHalfBlockStroke(tool) || !toolAllowed() || status?.selectionMode !== 'unit') return null;
        if (mode ? !blocksAvailable[mode] : !halfBlockAvailability(profile).available) return null;
        const generation = transitionGeneration, colors = typingColors(), epoch = status.documentEpoch, drawing = drawingGeneration;
        return {...colors, profileHash: profile.fingerprint,
            ...(mode && {path: blocksPath, stair: {
                edge: blocksEdges[blocksStepMode()], step: !!blocksSteps[blocksStepMode()], triangles: mode === "horizontal-triangles"
            }}),
            ...(mode === "auto" && {verticalStair: {edge: blocksEdges.v, step: false}}),
            allowed: () => !disposed && generation === transitionGeneration && drawing === drawingGeneration && epoch === status?.documentEpoch &&
                getTool() === tool && toolAllowed() && typingColors().fg === colors.fg && typingColors().bg === colors.bg};
    },
    captureShapeHalfBlockChoice: () => {
        const tool = getTool();
        if (disposed || !['line-half-block', 'rectangle-half-block', 'ellipse-half-block'].includes(tool) || !toolAllowed() || status?.selectionMode !== 'unit' || !require('./half-block-edit').halfBlockAvailability(profile).available) return null;
        const generation = transitionGeneration, drawing = drawingGeneration, colors = typingColors(), epoch = status.documentEpoch;
        return {...colors, profileHash: profile.fingerprint, allowed: () => !disposed && generation === transitionGeneration && drawing === drawingGeneration &&
            epoch === status?.documentEpoch && getTool() === tool && toolAllowed() && typingColors().fg === colors.fg && typingColors().bg === colors.bg};
    },
    getReplaceChoice: () => !disposed && ['draw-replace', 'line-replace', 'rectangle-replace', 'ellipse-replace'].includes(getTool()) && toolAllowed() && status?.selectionMode === "unit" ?
        {profileHash: profile.fingerprint, from: typingColors().bg, to: typingColors().fg} : null,
    getColorizeChoice: () => !disposed && !modalOpen() && status?.selectionMode === "unit" && !status.closed && !status.blockedReasons.length ?
        {profileHash: profile.fingerprint, paintFg, paintBg, ...typingColors(),
            ...((getTool() === 'draw-colorize' || lineTool() || rectangleTool() || ellipseTool()) && drawingSplit ? {right: {...drawingRight}} : {})} : null,
    getStampChoice: () => stampChoice && !modalOpen() && status?.selectionMode === "unit" && !status.closed && !status.blockedReasons.length ?
        {bytes: [...stampChoice.bytes], profileHash: profile.fingerprint, ...typingColors()} : null,
    getDrawingChoice: () => stampChoice && !modalOpen() && status?.selectionMode === "unit" && !status.closed && !status.blockedReasons.length ?
        {bytes: [...stampChoice.bytes], profileHash: profile.fingerprint, attrs: drawingAttrs(stampChoice)} : null,
    restoreBankNavigation: value => banks?.restoreNavigation(value) || false,
    bankNavigation: () => banks?.snapshot(),
    bankPageCounts: () => Object.fromEntries(BANK_GROUP_IDS.map(id => [id, Math.ceil(builtInBank(bankCatalog, id).length / 12)])),
    bankFeedback: message => { if (!disposed && message) showError(message, {severity: 'warning'}); },
     chooserOpen: () => modalOpen() || drawingPopupOpen(), error: showError, dispose() {
           updateHover(null); disposed = true; hoverGeneration++;
             transitionGeneration++; drawingGeneration++; drawView.dispose(); lineView.dispose(); rectangleView.dispose(); ellipseView.dispose(); window.removeEventListener("blur", invalidateTools); toolbox.dispose();
          compactObserver.disconnect();
          if (compactFrame !== null) cancelAnimationFrame(compactFrame);
           document.body.style.removeProperty("--big5-select-toolbar-height");
            document.body.style.removeProperty("--big5-fill-toolbar-height");
            document.body.style.removeProperty("--big5-eyedropper-toolbar-height");
         root.personalCleanup?.(); manager?.dispose();
           splitStudio.dispose(); attributePicker.dispose(); typingPalette.dispose(); paletteRoot.remove();
         fallback?.dispose();
        banks?.dispose();
        for (const control of root.querySelectorAll("button, select, input")) { control.onclick = null; control.onchange = null; }
        root.remove();
    }};
}
module.exports = {createPanel};
