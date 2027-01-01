const {COLOUR_ARROW_STEPS} = require("./colour-selection");
const {TOOLBOX_TOOLS} = require("./toolbox-view");
const numberedTools = TOOLBOX_TOOLS.filter(([id]) => id !== "blocks");
const floatingSelectionControls = require("../floating-selection-controls");

function formFocused(target) { return !!target?.closest?.("input,select,textarea,button,[contenteditable='true']"); }
function cellFromPointer(event, element, state, outside = false) {
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = Math.floor((event.clientX - rect.left) * state.columns / rect.width);
    const y = Math.floor((event.clientY - rect.top) * state.rows / rect.height);
    return outside || (x >= 0 && y >= 0 && x < state.columns && y < state.rows) ? {x, y} : null;
}
function fillPointFromPointer(event, element, state) {
    const rect = element.getBoundingClientRect();
    if (![rect.left, rect.top, rect.width, rect.height, event.clientX, event.clientY].every(Number.isFinite) || rect.width <= 0 || rect.height <= 0) return null;
    const nativeX = Math.floor((event.clientX - rect.left) * (state.columns * 10) / rect.width);
    const nativeY = Math.floor((event.clientY - rect.top) * (state.rows * 20) / rect.height);
    if (nativeX < 0 || nativeX >= state.columns * 10 || nativeY < 0 || nativeY >= state.rows * 20) return null;
    return {x: Math.floor(nativeX / 10), y: Math.floor(nativeY / 20), pixelX: nativeX % 10, pixelY: nativeY % 20};
}
function bindInput({element, snapshot, command: dispatchCommand, getBankSlot = () => null, selectNamedBank = () => {}, getTool = () => "select", getBrushSize = () => 1, getRectangleFill = () => "outline", getEllipseFill = () => "outline", getStampChoice = () => null, getDrawingChoice = () => {
    const choice = getStampChoice(); return choice ? {bytes: [...choice.bytes], profileHash: choice.profileHash, attrs: require("./drawing-attributes").uniformDrawingAttrs(choice.fg, choice.bg, choice.bytes.length)} : null;
}, getColorizeChoice = () => null, getReplaceChoice = () => null, getHalfBlockChoice = () => null, getShapeHalfBlockChoice = () => null, previewHalfBlock = () => {}, clearHalfBlockPreview = () => {}, previewBlocksPath, clearBlocksPath, captureSample = () => null, captureFill = () => null, hoverArtwork = () => {}, captureLineOwner = () => () => true, cancelEyedropper = () => false, openAttributePicker = () => {}, onDrawingShortcut = () => {}, pendingSelectionStart = () => null, artworkInputBlocked = () => false}) {
    element.tabIndex = 0;
    const sink = document.createElement("textarea");
    sink.id = "big5-text-input"; sink.dataset.big5InputOwned = "true";
    sink.setAttribute("aria-label", "Big5 artwork committed text input");
    sink.spellcheck = false;
    for (const attribute of ["autocorrect", "autocomplete", "autocapitalize"]) sink.setAttribute(attribute, "off");
    document.body.appendChild(sink);
    let arm = null, pending = null, compositionActive = false, quarantined = false, disposed = false;
    const suppressedRepeats = new Set();
    const gestureModifiers = new Set();
    let bankHold = null, bankPlacements = 0;
    let drag = null, interactions = Promise.resolve(), interactionWork = 0, shiftContext = null;
    let mousePosition = null;
    let freehand = null, freehandId = 0, freehandPending = Promise.resolve(), freehandWork = 0;
    let sampleGeneration = 0, sampleGesture = null;
    let fillBusy = false, fillGesture = null, suppressFillMouse = false;
    let hover = null;
    let drawingResults;
    const track = result => {
        if (drawingResults) drawingResults.push(result);
        return result;
    };
    const command = (request, owner, expectedPreview) => track(dispatchCommand(request, owner, expectedPreview));
    function hoverAllowed(status) {
        return !disposed && !artworkInputBlocked() && !compositionActive && !quarantined &&
            ["fill", "eyedropper"].includes(getTool()) && !status.closed && !status.blockedReasons.length &&
            (getTool() !== "eyedropper" || (!status.saving && status.selectionMode === "unit"));
    }
    function clearHover() { hover = null; if (!disposed) { hoverArtwork(null); halfBlock.clearPreview(); } }
    function refreshHover() {
        if (disposed) return;
        halfBlock.refresh();
        // Observe a blocker/tool transition when it happens, not merely on the
        // next movement after a chooser has opened and closed again.
        if (["Blink", "Replace"].includes(freehand?.family) && (artworkInputBlocked() || getTool() !== freehand.tool || !freehand.owner())) finishFreehand();
        if (["blink", "half-block", "replace"].includes(line?.mode) && !lineOwned(line)) cancelLine();
        if (shapeHalfTool() && !line) refreshShapeHover();
        if (!hover) { hoverArtwork(null); return; }
        const status = snapshot();
        if (!hover || !hoverAllowed(status) || hover.epoch !== status.documentEpoch) { hover = null; hoverArtwork(null); return; }
        hoverArtwork(hover.cell, status);
    }
    function moveHover(event) {
        if (!["fill", "eyedropper"].includes(getTool())) return;
        const status = snapshot(), cell = cellFromPointer(event, element, status.state);
        hover = cell ? {cell, epoch: status.documentEpoch} : null;
        refreshHover();
    }
    let line = null, lineId = 0, linePending = Promise.resolve(), lineWork = 0;
    // All three settled shapes share endpoint-candidate ownership and release safety.
    const shapeHalfTool = () => ["line-half-block", "rectangle-half-block", "ellipse-half-block"].includes(getTool());
    const lineTool = () => shapeHalfTool() || ["line-character", "line-colorize", "line-blink", "line-replace", "rectangle-character", "rectangle-colorize", "rectangle-blink", "rectangle-replace", "ellipse-character", "ellipse-colorize", "ellipse-blink", "ellipse-replace"].includes(getTool());
    const blinkTool = () => getTool() === "draw-blink" || (lineTool() && getTool().endsWith("-blink"));
    const modified = event => event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
    function shapeHalfPoint(event) {
        const r = element.getBoundingClientRect(), state = snapshot().state;
        if (![r.left, r.top, r.width, r.height, event.clientX, event.clientY].every(Number.isFinite) || r.width <= 0 || r.height <= 0) return null;
        const x = Math.floor((event.clientX - r.left) * state.columns / r.width), hy = Math.floor((event.clientY - r.top) * state.rows * 2 / r.height);
        return x >= 0 && x < state.columns && hy >= 0 && hy < state.rows * 2 ? {x, hy} : null;
    }
    let shapeHover = null;
    function refreshShapeHover(event) {
        if (event) shapeHover = shapeHalfPoint(event);
        const choice = getShapeHalfBlockChoice(), status = snapshot();
        if (!shapeHover || line || !choice?.allowed() || artworkInputBlocked() || status.selectionMode !== 'unit' || disposed) { clearHalfBlockPreview(); return; }
        previewHalfBlock({...shapeHover, color: choice.fg, documentEpoch: status.documentEpoch, profileHash: choice.profileHash});
    }
    function releaseLine(stroke) {
        if (line === stroke) line = null;
        if (element.hasPointerCapture?.(stroke.id)) element.releasePointerCapture(stroke.id);
    }
    function cancelLine() {
        const stroke = line;
        if (!stroke) return linePending;
        stroke.canceled = true; releaseLine(stroke);
        if (stroke.mode === "half-block") { shapeHover = null; clearHalfBlockPreview(); }
        return command({type: `cancel${stroke.family}`, ...stroke.token});
    }
    function finishLineForCommand({retireReleased = false} = {}) {
        if (line?.mode !== 'half-block') return Promise.resolve();
        if (!line.released || retireReleased) {
            const pending = line.finishing || linePending;
            const canceled = cancelLine(); // Receipt retires the token before awaiting its pump.
            return Promise.all([canceled, pending]).then(() => undefined);
        }
        return line.finishing || linePending;
    }
    function lineOwned(stroke) {
        const status = snapshot(), choice = stroke.mode === "replace" ? getReplaceChoice() : stroke.mode === "half-block" ? stroke.choice : stroke.mode === "blink" ? {profileHash: status.state.profileHash} : stroke.mode === "colorize" ? getColorizeChoice() : getDrawingChoice();
        let attrs;
        if (stroke.mode === "character" && choice) {
            try { attrs = require("./drawing-attributes").captureDrawingAttrs(choice.attrs, choice.bytes.length); }
            catch { return false; }
        }
        const geometry = ["blink", "half-block", "replace"].includes(stroke.mode) ? element.getBoundingClientRect() : null;
        return !stroke.canceled && !disposed && !artworkInputBlocked() && !compositionActive && !quarantined &&
            stroke.owner() &&
            (!geometry || Object.keys(stroke.geometry).every(key => geometry[key] === stroke.geometry[key])) &&
            (stroke.family !== "Rectangle" || getRectangleFill() === stroke.fill) &&
            (stroke.family !== "Ellipse" || getEllipseFill() === stroke.fill) &&
            getTool() === stroke.tool && status.documentEpoch === stroke.token.documentEpoch && status.selectionMode === "unit" &&
            !status.closed && !status.blockedReasons.length && choice && choice.profileHash === stroke.token.profileHash &&
              (stroke.mode === "replace" ? choice.from === stroke.brush.from && choice.to === stroke.brush.to : stroke.mode === "half-block" ? choice.allowed() : stroke.mode === "blink" ? true : stroke.mode === "colorize" ?
                 choice.fg === stroke.brush.fg && choice.bg === stroke.brush.bg &&
                 JSON.stringify(choice.right) === JSON.stringify(stroke.brush.right) &&
                 choice.paintFg === stroke.brush.paintFg && choice.paintBg === stroke.brush.paintBg :
                  JSON.stringify(attrs) === JSON.stringify(stroke.brush.attrs) &&
                 choice.bytes.length === stroke.brush.bytes.length && choice.bytes.every((b, i) => b === stroke.brush.bytes[i]));
    }
    function pumpLine(stroke) {
        if (stroke.pump) return stroke.pump;
        const work = (async () => {
            if (!lineOwned(stroke)) { cancelLine(); return false; }
            if (!stroke.begun) {
                stroke.begun = true;
                const result = await command({type: `begin${stroke.family}`, ...stroke.token, mode: stroke.mode,
                    ...(stroke.family !== "Line" ? {fill: stroke.fill} : {}), origin: stroke.origin, ...stroke.brush});
                if (!result.ok) { stroke.canceled = true; releaseLine(stroke); return false; }
            }
            while (stroke.pending && lineOwned(stroke)) {
                const endpoint = stroke.pending; stroke.pending = null;
                const result = await command({type: `update${stroke.family}`, ...stroke.token, endpoint});
                if (!result.ok) { stroke.canceled = true; releaseLine(stroke); return false; }
            }
            if (!lineOwned(stroke)) { cancelLine(); return false; }
            return true;
        })();
        stroke.pump = work; lineWork++; linePending = work.then(() => undefined);
        work.finally(() => { lineWork--; if (stroke.pump === work) stroke.pump = null; });
        return work;
    }
    function beginLine(event, origin, status) {
        event.preventDefault();
        if (event.shiftKey || line || lineWork || freehand || freehandWork || disposed || compositionActive || quarantined || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length) return;
        const tool = getTool(), mode = shapeHalfTool() ? "half-block" : tool.endsWith("-replace") ? "replace" : tool.endsWith("-blink") ? "blink" : tool.endsWith("-colorize") ? "colorize" : "character";
        const choice = mode === "replace" ? getReplaceChoice() : mode === "half-block" ? getShapeHalfBlockChoice() : mode === "blink" ? {profileHash: status.state.profileHash} : mode === "colorize" ? getColorizeChoice() : getDrawingChoice();
        if (!choice) { report("INPUT_ROUTE_DISABLED"); return; }
        if (mode === "half-block" && (modified(event) || event.isPrimary === false || !choice.allowed() || event.buttons !== (event.button === 2 ? 2 : 1))) return;
        if (mode === "colorize" && !choice.paintFg && !choice.paintBg) return;
        clear(); release(); shiftContext = null; sink.focus({preventScroll: true});
        const geometry = element.getBoundingClientRect();
        const stroke = {id: event.pointerId, pointerType: event.pointerType, tool, mode, choice,
            button: event.button, buttonMask: ["blink", "half-block"].includes(mode) && event.button === 2 ? 2 : 1,
            geometry: ["blink", "half-block", "replace"].includes(mode) ? {left: geometry.left, top: geometry.top, width: geometry.width, height: geometry.height} : null,
            family: tool.startsWith("ellipse-") ? "Ellipse" : tool.startsWith("rectangle-") ? "Rectangle" : "Line",
            fill: tool.startsWith("ellipse-") ? getEllipseFill() : getRectangleFill(),
            owner: captureLineOwner(), origin: {...origin}, endpoint: {...origin}, pending: null,
            token: {lineId: ++lineId, documentEpoch: status.documentEpoch, profileHash: choice.profileHash},
            brush: mode === "replace" ? {from: choice.from, to: choice.to} : mode === "half-block" ? {color: event.button === 2 ? choice.bg : choice.fg} : mode === "blink" ? {blink: event.button === 0} : mode === "character" ? {bytes: [...choice.bytes], attrs: require("./drawing-attributes").captureDrawingAttrs(choice.attrs, choice.bytes.length)} :
                {paintFg: choice.paintFg, paintBg: choice.paintBg, fg: choice.fg, bg: choice.bg, ...(choice.right ? {right: {...choice.right}} : {})}};
        line = stroke;
        if (mode === "half-block") { shapeHover = null; clearHalfBlockPreview(); }
        if (event.isTrusted) { try { element.setPointerCapture(event.pointerId); } catch { releaseLine(stroke); return; } }
        pumpLine(stroke);
    }
    function moveLine(event) {
        const stroke = line; if (!stroke) return;
        if (stroke.released) return;
        const cell = stroke.mode === "half-block" ? shapeHalfPoint(event) : cellFromPointer(event, element, snapshot().state);
        if (stroke.mode === "half-block" && (modified(event) || event.buttons !== stroke.buttonMask)) { cancelLine(); return; }
        if (!cell || !(event.buttons & stroke.buttonMask) || !lineOwned(stroke)) { cancelLine(); return; }
        if (cell.x === stroke.endpoint.x && (stroke.mode === "half-block" ? cell.hy === stroke.endpoint.hy : cell.y === stroke.endpoint.y)) return;
        stroke.endpoint = cell; stroke.pending = cell; pumpLine(stroke);
    }
    function commitLine(event) {
        const stroke = line; if (!stroke || event.button !== stroke.button || stroke.released || stroke.finishing) return;
        const cell = stroke.mode === "half-block" ? shapeHalfPoint(event) : cellFromPointer(event, element, snapshot().state);
        if (stroke.mode === "half-block" && (modified(event) || event.buttons !== 0)) { cancelLine(); return; }
        if (!cell || !lineOwned(stroke)) { cancelLine(); return; }
        if (cell.x !== stroke.endpoint.x || (stroke.mode === "half-block" ? cell.hy !== stroke.endpoint.hy : cell.y !== stroke.endpoint.y)) { stroke.endpoint = cell; stroke.pending = cell; }
        // Pointerup releases native capture automatically. That expected loss is
        // not cancellation; keep logical ownership until the queued commit settles.
        stroke.released = true;
        if (element.hasPointerCapture?.(stroke.id)) element.releasePointerCapture(stroke.id);
        stroke.finishing = pumpLine(stroke).then(async ok => {
            if (!ok || !lineOwned(stroke)) return;
            // A move can arrive in the promise-settlement turn; consume the latest.
            if (stroke.pending && !(await pumpLine(stroke))) return;
            if (!lineOwned(stroke)) return;
            const result = await command({type: `commit${stroke.family}`, ...stroke.token});
            releaseLine(stroke); return result;
        });
        lineWork++; linePending = stroke.finishing.then(() => undefined);
        stroke.finishing.finally(() => { lineWork--; });
    }
    const freehandCommand = (stroke, type, fields = {}) => command({type, ...stroke.token, ...fields});
    function releaseFreehand(stroke) {
        if (freehand === stroke) freehand = null;
        if (element.hasPointerCapture?.(stroke.id)) element.releasePointerCapture(stroke.id);
    }
    function pumpFreehand(stroke) {
        if (stroke.pump) return stroke.pump;
        const work = (async () => {
            if (!stroke.begun) {
                stroke.begun = true;
                const result = await freehandCommand(stroke, `begin${stroke.family}`, {...stroke.brush, origin: stroke.origin});
                if (!result.ok) { stroke.path.finish(); releaseFreehand(stroke); return false; }
            }
            while (stroke.path.pendingCount()) {
                const result = await freehandCommand(stroke, `extend${stroke.family}`, {targets: stroke.path.take(128)});
                if (!result.ok) { stroke.path.finish(); releaseFreehand(stroke); return false; }
            }
            return true;
        })();
        stroke.pump = work;
        freehandWork++;
        freehandPending = work;
        work.finally(() => { freehandWork--; if (stroke.pump === work) stroke.pump = null; });
        return work;
    }
    function finishCharacterFreehand() {
        if (line?.mode !== 'half-block') cancelLine();
        const stroke = freehand;
        // Only current drain work owns its outcome; an old failed stroke must
        // not poison later idle tool changes.
        if (!stroke) return freehandWork > 0 ? freehandPending : Promise.resolve();
        if (stroke.finishing) return stroke.finishing;
        stroke.path.finish(); releaseFreehand(stroke);
        const work = pumpFreehand(stroke).then(ok => ok ? freehandCommand(stroke, `end${stroke.family}`) : false);
        freehandWork++;
        work.finally(() => { freehandWork--; });
        stroke.finishing = work; freehandPending = work;
        return work;
    }
    function finishFreehand(options) {
        const shape = finishLineForCommand(options), half = halfBlock.finishForCommand(options), ordinary = finishCharacterFreehand();
        return Promise.all([half, ordinary, shape]).then(([, result]) => result);
    }
    function beginFreehand(event, origin, status) {
        event.preventDefault();
        if (freehand || freehandWork > 0 || disposed || compositionActive || quarantined || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length) return;
        const tool = getTool(), colorize = tool === "draw-colorize", blink = tool === "draw-blink", replace = tool === "draw-replace";
        const choice = replace ? getReplaceChoice() : blink ? {profileHash: status.state.profileHash} : colorize ? getColorizeChoice() : getDrawingChoice(); if (!choice) { report("INPUT_ROUTE_DISABLED"); return; }
        if (colorize && !choice.paintFg && !choice.paintBg) return;
        clear(); release(); shiftContext = null; sink.focus({preventScroll: true});
        const path = require("./stroke-path").createStrokePath({columns: status.state.columns, rows: status.state.rows,
            width: colorize || blink || replace ? 1 : choice.bytes.length, brushSize: getBrushSize(), origin});
        path.take(1); // Begin paints the captured origin; subsequent batches start after it.
        const geometry = element.getBoundingClientRect();
        const stroke = {id: event.pointerId, pointerType: event.pointerType, button: event.button, buttonMask: blink && event.button === 2 ? 2 : 1, origin: {...origin}, path, tool, family: replace ? "Replace" : blink ? "Blink" : colorize ? "Colorize" : "Freehand",
            owner: blink || replace ? captureLineOwner() : null, geometry: blink || replace ? {left: geometry.left, top: geometry.top, width: geometry.width, height: geometry.height} : null,
            token: {strokeId: ++freehandId, documentEpoch: status.documentEpoch, profileHash: choice.profileHash},
            brush: replace ? {from: choice.from, to: choice.to} : blink ? {blink: event.button === 0} : colorize ? {paintFg: choice.paintFg, paintBg: choice.paintBg, fg: choice.fg, bg: choice.bg,
                ...(choice.right ? {right: {...choice.right}} : {})} : {bytes: [...choice.bytes], attrs: require("./drawing-attributes").captureDrawingAttrs(choice.attrs, choice.bytes.length)}};
        freehand = stroke;
        if (event.isTrusted) element.setPointerCapture(event.pointerId);
        pumpFreehand(stroke);
    }
    function moveFreehand(event) {
        if (!freehand) return;
        const status = snapshot(), cell = cellFromPointer(event, element, status.state);
        if (["Blink", "Replace"].includes(freehand.family)) {
            const rect = element.getBoundingClientRect();
            if (!freehand.owner() || Object.keys(freehand.geometry).some(key => rect[key] !== freehand.geometry[key])) { finishFreehand(); return; }
        }
        if (!cell || !(event.buttons & freehand.buttonMask) || artworkInputBlocked() || disposed || compositionActive || quarantined || getTool() !== freehand.tool || status.documentEpoch !== freehand.token.documentEpoch) {
            finishFreehand(); return;
        }
        freehand.path.push(cell); pumpFreehand(freehand);
    }
    const run = (task, ready) => {
        const epoch = snapshot().documentEpoch;
        interactionWork++;
        interactions = interactions.then(async () => {
            const started = ready ? await ready : null;
            if (!disposed && !artworkInputBlocked() && epoch === snapshot().documentEpoch) return task(started);
        }).catch(() => report("INPUT_ROUTE_DISABLED")).finally(() => { interactionWork--; });
        return interactions;
    };
    function runPreview(status, starting, task) {
        // Events queued during rendering belong only to the preview they started with.
        return run(started => {
            const id = starting ? started?.preview?.id : status.preview?.id;
            const current = snapshot().preview;
            if (current && current.id === id) return task(current, request => command(request, undefined, current));
        }, starting);
    }
    function trackMousePosition(event) {
        if (event.pointerType && event.pointerType !== "mouse") return true;
        const moved = !mousePosition || mousePosition.x !== event.clientX || mousePosition.y !== event.clientY;
        mousePosition = {x: event.clientX, y: event.clientY};
        return moved;
    }
    const release = () => {
        if (drag && element.hasPointerCapture?.(drag.id)) element.releasePointerCapture(drag.id);
        drag = null;
    };
    const ownsFocus = target => !disposed && target === sink;
    const focused = () => ownsFocus(document.activeElement);
    const clear = () => { arm = null; pending = null; sink.value = ""; };
    const report = code => command({type: "reportInputFeedback", code});
    const activateBank = (choice, overwrite = false) => {
        const status = snapshot();
        if (disposed || artworkInputBlocked() || compositionActive || quarantined || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length || !choice) return Promise.resolve(false);
        const payload = {type: "typeEncoded", bytes: [...choice.bytes], profileHash: choice.profileHash, documentEpoch: status.documentEpoch,
            ...(overwrite ? {mode: "overwrite"} : {})};
        bankPlacements++;
        return run(() => command(payload)).finally(() => { bankPlacements--; });
    };
    const reject = event => { if (event.cancelable) event.preventDefault(); clear(); };
    const stampAt = (event, cell, status) => {
        event.preventDefault();
        if (disposed || compositionActive || quarantined || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length) return;
        const choice = getDrawingChoice();
        if (!choice) { report("INPUT_ROUTE_DISABLED"); return; }
        // Capture before joining the pointer queue, including DOM Typing colours.
        const payload = {type: "stampEncoded", bytes: [...choice.bytes], profileHash: choice.profileHash,
            documentEpoch: status.documentEpoch, ...cell, attrs: require("./drawing-attributes").captureDrawingAttrs(choice.attrs, choice.bytes.length)};
        clear(); release(); shiftContext = null; sink.focus({preventScroll: true});
        run(() => {
            const current = snapshot();
            if (compositionActive || quarantined || current.selectionMode !== "unit" || current.closed || current.blockedReasons.length || getTool() !== "stamp") return;
            return command(payload);
        });
    };
    const sampleAt = (event, cell, status) => {
        event.preventDefault();
        if (disposed || compositionActive || quarantined || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length) return;
        const sample = captureSample(); if (!sample) return;
        const generation = ++sampleGeneration;
        sampleGesture = event.pointerId;
        clear(); release(); sink.focus({preventScroll: true});
        run(async () => {
            await finishFreehand();
            return track(sample(cell, () => !disposed && generation === sampleGeneration && !artworkInputBlocked() && !compositionActive && !quarantined && getTool() === "eyedropper" && status.documentEpoch === snapshot().documentEpoch));
        });
    };
    const fillAt = (event, cell, status) => {
        event.preventDefault();
        if (event.shiftKey || fillBusy || fillGesture !== null || freehand || freehandWork || line || lineWork || disposed || compositionActive || quarantined || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length) return;
        const point = fillPointFromPointer(event, element, status.state); if (!point) return;
        const fill = captureFill({button: event.button, ctrlKey: !!event.ctrlKey, shiftKey: !!event.shiftKey}); if (!fill) return;
        fillBusy = true; fillGesture = event.pointerId; suppressFillMouse = true;
        clear(); release(); shiftContext = null; sink.focus({preventScroll: true});
        const admitted = () => !disposed && !artworkInputBlocked() && !compositionActive && !quarantined && getTool() === "fill" && snapshot().documentEpoch === status.documentEpoch && snapshot().state === status.state;
        run(() => track(fill(point, admitted))).finally(() => { fillBusy = false; });
    };
    const point = async cell => {
        const epoch = snapshot().documentEpoch;
        shiftContext = null;
        if (snapshot().rectangle) await command({type: "deselect"});
        if (epoch !== snapshot().documentEpoch) return;
        return command({type: "moveCursor", action: {type: "point", ...cell}});
    };
    const click = event => {
        if (suppressFillMouse) { suppressFillMouse = false; event.preventDefault(); return; }
        if (artworkInputBlocked()) return;
        // Compatibility for synthetic legacy mousedown callers. Trusted mouse
        // events follow pointerdown exclusively, so one click cannot edit twice.
        if (event.isTrusted) return;
        if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey) return;
        if (fillBusy || fillGesture !== null || sampleGesture !== null || lineTool() || getTool().startsWith("blocks-") ||
            ["fill", "freehand", "draw-colorize", "draw-blink", "draw-half-block", "draw-replace", "eyedropper"].includes(getTool())) { event.preventDefault(); return; }
        const cell = cellFromPointer(event, element, snapshot().state);
        if (cell && getTool() === "stamp") { stampAt(event, cell, snapshot()); return; }
        if (cell && !snapshot().preview) {
            event.preventDefault(); run(() => point(cell));
            sink.focus({preventScroll: true});
        }
    };
    const pointerDown = (event, explicitPosition = false) => {
        if (!explicitPosition) trackMousePosition(event);
        if (halfBlock.pointerDown(event)) return;
        if (line?.mode === 'half-block' && event.pointerId === line.id && !line.released) { if (event.button !== line.button || event.buttons !== line.buttonMask) cancelLine(); return; }
        const starting = pendingSelectionStart();
        if (artworkInputBlocked() && (!starting || getTool() !== "select")) return;
        if (fillBusy || fillGesture !== null) { event.preventDefault(); return; }
        if (sampleGesture !== null) { event.preventDefault(); return; }
        if ((event.button !== 0 && !((blinkTool() || shapeHalfTool()) && event.button === 2)) || event.altKey || event.ctrlKey || event.metaKey || compositionActive) return;
        const status = snapshot(), cell = shapeHalfTool() ? shapeHalfPoint(event) : cellFromPointer(event, element, status.state, !!status.preview || !!starting);
        if (!cell) return;
        if (getTool() === "fill") { fillAt(event, cell, status); return; }
        if (lineTool()) { beginLine(event, cell, status); return; }
        if (getTool() === "eyedropper") { sampleAt(event, cell, status); return; }
        if (["freehand", "draw-colorize", "draw-blink", "draw-replace"].includes(getTool())) { beginFreehand(event, cell, status); return; }
        if (getTool() === "stamp") { stampAt(event, cell, status); return; }
        event.preventDefault(); clear(); sink.focus({preventScroll: true}); shiftContext = null;
        if (status.preview || starting) {
            const directPointer = event.pointerType && event.pointerType !== "mouse";
            runPreview(status, starting, async (preview, send) => {
                if (preview.kind === "paste" || explicitPosition || directPointer) {
                    const positioned = await send({type: "positionPreview", ...cell});
                    const current = snapshot();
                    if (!positioned.ok || current.documentEpoch !== status.documentEpoch || current.preview?.id !== preview.id) return;
                }
                await send({type: "placePreview"});
            });
            return;
        }
        release();
        const anchor = event.shiftKey ? status.rectangle?.anchor || {x: status.cursor.x, y: status.cursor.y} : cell;
        drag = {id: event.pointerId, pointerType: event.pointerType, anchor, focus: cell};
        // Synthetic PointerEvents have no active native pointer to capture.
        if (event.isTrusted) element.setPointerCapture(event.pointerId);
        run(() => event.shiftKey ? command({type: "selectRectangle", anchor, focus: cell}) : point(cell));
    };
    const moveDragTo = (cell, status) => {
        if (!drag || !cell) return;
        const focus = {x: Math.max(0, Math.min(status.state.columns - 1, cell.x)), y: Math.max(0, Math.min(status.state.rows - 1, cell.y))};
        if (focus.x === drag.focus.x && focus.y === drag.focus.y) return;
        drag.focus = focus;
        const anchor = drag.anchor;
        run(() => command({type: "selectRectangle", anchor, focus}));
    };
    const pointerMove = (event, explicitPosition = false) => {
        const moved = !explicitPosition && trackMousePosition(event);
        if (halfBlock.pointerMove(event)) return;
        if (shapeHalfTool() && !line) { refreshShapeHover(event); return; }
        moveHover(event);
        if (getTool() === "fill") return;
        if (line && event.pointerId === line.id) { moveLine(event); return; }
        if (sampleGesture !== null || getTool() === "eyedropper") return;
        if (freehand && event.pointerId === freehand.id) { moveFreehand(event); return; }
        const starting = pendingSelectionStart();
        if (artworkInputBlocked() && !starting) return;
        const status = snapshot();
        if (compositionActive) return;
        if ((status.preview || starting) && !drag) {
            const cell = cellFromPointer(event, element, status.state, true);
            if (cell && (moved || status.preview?.kind === "paste")) runPreview(status, starting, (preview, send) => {
                if (cell.x !== preview.position.x || cell.y !== preview.position.y) {
                    return send({type: "positionPreview", ...cell});
                }
            });
            return;
        }
        if (!drag || event.pointerId !== drag.id) return;
        moveDragTo(cellFromPointer(event, element, status.state, true), status);
    };
    const mouseMove = event => {
        if (halfBlock.mouseMove(event)) return;
        if (shapeHalfTool() && !line) { refreshShapeHover(event); return; }
        moveHover(event);
        if (getTool() === "fill") return;
        if (line?.pointerType === "mouse") { moveLine(event); return; }
        if (freehand?.pointerType === "mouse") { moveFreehand(event); return; }
        if (disposed || artworkInputBlocked() || compositionActive || !drag || drag.pointerType !== "mouse" || !(event.buttons & 1)) return;
        const status = snapshot();
        moveDragTo(cellFromPointer(event, element, status.state, true), status);
    };
    const pointerUp = (event, explicitPosition = false) => {
        if (halfBlock.pointerUp(event)) return;
        if (fillGesture === event.pointerId) { fillGesture = null; return; }
        if (line && event.pointerId === line.id) { commitLine(event); return; }
        if (sampleGesture === event.pointerId) { sampleGesture = null; return; }
        if (freehand && freehand.id === event.pointerId && event.button === freehand.button) { finishFreehand(); return; }
        if (drag && drag.id === event.pointerId) { pointerMove(event, explicitPosition); release(); }
    };
    const cancelPointer = event => {
        if (halfBlock.cancelPointer(event)) return;
        if (fillGesture === event.pointerId) fillGesture = null;
        if (line && event.pointerId === line.id && !(line.released && event.type === "lostpointercapture")) cancelLine();
        if (sampleGesture === event.pointerId) { sampleGesture = null; sampleGeneration++; }
        if (freehand && event.pointerId === freehand.id) finishFreehand();
        if (drag && event.pointerId === drag.id) release();
    };
    const windowPointerMove = event => { trackMousePosition(event); if (halfBlock.pointerMove(event)) return; if (line && event.pointerId === line.id) moveLine(event); if (freehand && event.pointerId === freehand.id) moveFreehand(event); };
    const windowMouseMove = event => { if (halfBlock.mouseMove(event)) return; if (line?.pointerType === "mouse") moveLine(event); if (freehand?.pointerType === "mouse") moveFreehand(event); };
    const windowPointerUp = event => { if (halfBlock.pointerUp(event)) return; if (fillGesture === event.pointerId) fillGesture = null; if (line && event.pointerId === line.id) commitLine(event); if (sampleGesture === event.pointerId) sampleGesture = null; if (freehand && event.pointerId === freehand.id && event.button === freehand.button) finishFreehand(); };
    const leaveArtwork = () => { halfBlock.pointerLeave(); shapeHover = null; clearHalfBlockPreview(); clearHover(); cancelLine(); if (freehand) finishFreehand(); };
    const shiftMove = async action => {
        const status = snapshot();
        const {moveCursor} = require("./edit-cursor"), {unitAt} = require("./model");
        const anchor = status.rectangle?.anchor || {x: status.cursor.x, y: status.cursor.y};
        const focus = status.rectangle?.focus || anchor, unit = unitAt(status.state, focus.x, focus.y);
        const current = shiftContext && shiftContext.state === status.state && shiftContext.focus.x === focus.x && shiftContext.focus.y === focus.y ? shiftContext.cursor : {x: unit.x, y: unit.y, preferredX: focus.x};
        const moved = moveCursor({state: status.state, cursor: current, selection: {x: current.x, y: current.y, half: 0}, rectangle: null}, {type: action});
        const next = {x: moved.cursor.x, y: moved.cursor.y};
        await command({type: "selectRectangle", anchor, focus: next});
        shiftContext = {state: snapshot().state, focus: next, cursor: moved.cursor};
    };
    const interactionBusy = (ignoreBankPlacements = false) => halfBlock.busy() || !!(drag || freehand || freehandWork || line || lineWork ||
        interactionWork > (ignoreBankPlacements ? bankPlacements : 0) ||
        sampleGesture !== null || fillGesture !== null || fillBusy || compositionActive || quarantined || pending);
    const primaryModifier = process.platform === "darwin" ? "Meta" : "Control";
    function stopBankHold() {
        if (!bankHold) return;
        clearTimeout(bankHold.timeout);
        bankHold = null;
    }
    function drawingShortcutAllowed(status, {ignoreBankPlacements = false, allowPreview = false} = {}) {
        return !gestureModifiers.size && !interactionBusy(ignoreBankPlacements) && !artworkInputBlocked() &&
            (allowPreview || !status.preview) && !status.closed && !status.saving && !status.blockedReasons.length;
    }
    function startBankHold(code, delta, documentEpoch) {
        const hold = {code, timeout: setTimeout(step, 300)};
        bankHold = hold;
        function step() {
            const status = snapshot();
            if (!focused() || getTool() !== "select" || status.documentEpoch !== documentEpoch || !drawingShortcutAllowed(status)) {
                stopBankHold();
                return;
            }
            onDrawingShortcut("bank", delta);
            hold.timeout = setTimeout(step, 100);
        }
    }
    function drawingShortcut(event) {
        if (!(primaryModifier === "Meta" ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey) ||
            event.altKey || event.getModifierState?.("AltGraph")) return null;
        if (event.shiftKey) {
            return Object.hasOwn(COLOUR_ARROW_STEPS, event.key) ? ["colour", ...COLOUR_ARROW_STEPS[event.key]] : null;
        }
        if (/^[1-7]$/.test(event.key)) return ["tool", numberedTools[Number(event.key) - 1][0]];
        if (event.key.toLowerCase() === "d" && getTool() === "select") return ["splitColourStudio"];
        if (event.key === "ArrowUp" || event.key === "ArrowDown") return ["cycleTool", event.key === "ArrowUp" ? -1 : 1];
        if (event.key === "[" || event.key === "]") return ["width", event.key === "[" ? -1 : 1];
        if (event.key === "PageUp" || event.key === "PageDown") return ["bank", event.key === "PageUp" ? -1 : 1];
        return null;
    }
    function previewKey(event, status, starting, action) {
        if (action && event.key.startsWith("Arrow")) {
            event.preventDefault();
            runPreview(status, starting, ({position}, send) => send({type: "positionPreview",
                x: position.x + (action === "left" ? -1 : action === "right" ? 1 : 0),
                y: position.y + (action === "up" ? -1 : action === "down" ? 1 : 0)}));
        } else if (event.key === "Enter" || event.key === "Escape") {
            event.preventDefault();
            if (event.key === "Enter" || !event.repeat) {
                runPreview(status, starting, (preview, send) => send({type: event.key === "Enter" ? "placePreview" : "cancelPreview"}));
            }
        } else return false;
        return true;
    }
    const key = event => {
        const code = event.code || event.key;
        if (bankHold && (!event.repeat || code !== bankHold.code)) stopBankHold();
        if (suppressedRepeats.has(code)) {
            if (event.repeat) { event.preventDefault(); return; }
            suppressedRepeats.delete(code);
        }
        if (ownsFocus(event.target) && focused()) {
            // A modifier can interrupt a stroke before its chord's final key arrives.
            // Keep that press ineligible until the modifier is physically released.
            if ((event.key === primaryModifier || event.key === "Shift") && interactionBusy(getTool() === "select")) gestureModifiers.add(code);
            const action = drawingShortcut(event);
            if (action && !event.defaultPrevented && !event.isComposing && event.keyCode !== 229) {
                event.preventDefault();
                const status = snapshot();
                const studio = action[0] === "splitColourStudio";
                const waitForPlacement = studio && bankPlacements > 0;
                if (!event.repeat && drawingShortcutAllowed(status, {ignoreBankPlacements: waitForPlacement, allowPreview: studio})) {
                    clear();
                    if (waitForPlacement) run(() => { if (focused()) onDrawingShortcut(...action); });
                    else onDrawingShortcut(...action);
                    if (action[0] === "bank" && getTool() === "select") startBankHold(code, action[1], status.documentEpoch);
                }
                return;
            }
        }
        if (halfBlock.keyDown(event)) return;
        const keyName = event.key.toLowerCase();
        const orderedShortcut = line?.mode === 'half-block' && line.released && !event.altKey &&
            (['Control', 'Meta'].includes(event.key) || event.key === 'Shift' && (event.ctrlKey || event.metaKey) ||
                (event.ctrlKey || event.metaKey) && ['s', 'z', 'y', 'c', 'x', 'v', 'a'].includes(keyName));
        const canceledLine = !!line && !orderedShortcut;
        if (canceledLine) cancelLine();
        const starting = pendingSelectionStart();
        if (artworkInputBlocked() && !starting) { clear(); return; }
        const functionKey = /^F([1-9]|1[0-2])$/.exec(event.key);
        const namedBankShortcut = functionKey && event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey;
        if (!namedBankShortcut && formFocused(event.target) && !ownsFocus(event.target)) return;
        if (!namedBankShortcut && formFocused(document.activeElement) && !ownsFocus(document.activeElement)) return;
        clear();
        if (compositionActive || event.isComposing || event.keyCode === 229 || ["Dead", "Process", "Unidentified"].includes(event.key)) return;
        const action = {ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", Home: "home", End: "end"}[event.key];
        if (starting) {
            if (ownsFocus(event.target) && focused() && !event.altKey && !event.ctrlKey && !event.metaKey) {
                previewKey(event, snapshot(), starting, action);
            }
            return;
        }
        if (namedBankShortcut) {
            event.preventDefault();
            suppressedRepeats.add(code);
            const status = snapshot();
            if (!event.repeat && !quarantined && !status.closed && !status.saving && !status.blockedReasons.length) {
                selectNamedBank(Number(functionKey[1]) - 1);
            }
            return;
        }
        // Undo/save shortcuts are menu-owned in the real app. The controller's
        // single synthetic/renderer key route handles events not intercepted there.
        const shortcut = {c: "copySelection", x: "cutSelection", v: "beginPaste", a: "selectAll", z: event.shiftKey ? "redo" : "undo",
            ...(process.platform !== "darwin" && keyName === "y" && !event.shiftKey ? {y: "redo"} : {})}[keyName];
        if ((event.ctrlKey || event.metaKey) && !event.altKey && shortcut) {
            const controlY = keyName === "y";
            if (controlY && (process.platform === "darwin" || !event.ctrlKey || event.metaKey || event.shiftKey || event.repeat)) return;
            event.preventDefault();
            if (!quarantined) command(keyName === "c" || keyName === "v" ? {type: shortcut, cursorFallback: true} : {type: shortcut});
            return;
        }
        const artworkEscape = event.key === "Escape" && event.target === document.activeElement &&
            (event.target === document.body || event.target === element);
        if ((!artworkEscape && (!ownsFocus(event.target) || !focused())) || event.altKey || event.metaKey) return;
        const status = snapshot();
        if (event.ctrlKey) return;
        const block = {c: "beginCopyBlock", m: "beginMoveBlock"}[event.key.toLowerCase()];
        if (block && !event.shiftKey && event.repeat && ["rectangle", "preview"].includes(status.selectionMode)) {
            event.preventDefault(); return;
        }
        if (block && !event.shiftKey && status.selectionMode === "rectangle" && status.rectangle && !status.preview) {
            event.preventDefault();
            if (!event.repeat && !quarantined && !status.closed && !status.saving && !status.blockedReasons.length &&
                !drag && !freehand && !freehandWork && !lineWork && !interactionWork && sampleGesture === null && fillGesture === null && !fillBusy) {
                command({type: block});
            }
            return;
        }
        if (functionKey) {
            if (event.shiftKey) return;
            event.preventDefault(); activateBank(getBankSlot(Number(functionKey[1]) - 1)); return;
        }
        if (event.key === "Escape") {
            event.preventDefault();
            if (event.repeat || canceledLine) return;
            if (status.preview) {
                release();
                previewKey(event, status, null, action);
            } else if (status.rectangle || drag) {
                release();
                run(() => command({type: snapshot().preview ? "cancelPreview" : "deselect"}));
            } else if (getTool() === "eyedropper") {
                sampleGeneration++; sampleGesture = null; cancelEyedropper();
            } else if (freehand) finishFreehand();
            else if (!quarantined && !halfBlock.busy() && !freehandWork && !lineWork && !interactionWork &&
                !fillBusy && fillGesture === null && !status.line && !status.closed && !status.saving && !status.blockedReasons.length) {
                openAttributePicker();
            }
        } else if (event.key === "Insert" && !event.shiftKey) {
            event.preventDefault(); command({type: "setEditMode", mode: status.editMode === "insert" ? "overwrite" : "insert"});
        } else if (status.preview) {
            const floating = !event.shiftKey && floatingSelectionControls.find(control => control.key === keyName);
            if (floating) {
                event.preventDefault();
                if (!event.repeat && !quarantined && (floating.key !== "s" || status.preview.valid)) {
                    const id = status.preview.id;
                    run(() => snapshot().preview?.id === id && command(floating.command));
                }
                return;
            }
            if (!previewKey(event, status, null, action) && event.key !== "Tab") { event.preventDefault(); report("INPUT_ROUTE_DISABLED"); }
        } else if (action) {
            event.preventDefault(); quarantined = false;
            run(async () => {
                if (event.shiftKey) return shiftMove(action);
                shiftContext = null;
                if (snapshot().rectangle) {
                    const deselected = await command({type: "deselect"});
                    if (!deselected.ok || status.documentEpoch !== snapshot().documentEpoch) return;
                }
                return command({type: "moveCursor", action: {type: action}});
            });
        }
        else if (["Delete", "Backspace", "Enter"].includes(event.key)) {
            event.preventDefault(); command({type: status.rectangle && event.key === "Delete" ? "clearSelection" : {Delete: "deleteText", Backspace: "backspaceText", Enter: "enterText"}[event.key]});
        } else if (Array.from(event.key).length === 1) {
            if (status.rectangle) { event.preventDefault(); report("INPUT_ROUTE_DISABLED"); return; }
            quarantined = false; arm = snapshot().documentEpoch;
        }
    };
    const keyUp = event => {
        halfBlock.keyUp(event);
        const code = event.code || event.key;
        suppressedRepeats.delete(code);
        gestureModifiers.delete(code);
        if (bankHold && (code === bankHold.code || event.key === primaryModifier)) stopBankHold();
    };
    const before = event => {
        pending = null;
        if (event.inputType !== "insertText") {
            reject(event);
            if (!event.isComposing && !compositionActive && !event.inputType?.includes("Composition")) report("INPUT_ROUTE_DISABLED");
            return;
        }
        if (artworkInputBlocked() || snapshot().selectionMode !== "unit" || !focused() || compositionActive || quarantined || event.isComposing || typeof event.data !== "string" || arm !== snapshot().documentEpoch) { reject(event); return; }
        pending = {text: event.data, documentEpoch: arm}; arm = null;
    };
    const input = event => {
        const submitted = pending;
        const authorized = submitted && !artworkInputBlocked() && snapshot().selectionMode === "unit" && focused() && !compositionActive && !quarantined && !event.isComposing &&
            event.inputType === "insertText" && event.data === submitted.text && submitted.documentEpoch === snapshot().documentEpoch;
        clear();
        if (authorized && submitted.text) command({type: "commitText", text: submitted.text, documentEpoch: submitted.documentEpoch});
    };
    const start = () => { halfBlock.leave(); compositionActive = true; quarantined = true; clearHover(); cancelLine(); release(); clear(); report("IME_NOT_ENABLED"); };
    const update = () => { quarantined = true; clearHover(); clear(); };
    const end = () => { compositionActive = false; quarantined = true; clearHover(); clear(); };
    const disabled = event => { reject(event); report("INPUT_ROUTE_DISABLED"); };
    const paste = event => {
        reject(event);
        if (!artworkInputBlocked() && focused() && !compositionActive && !quarantined) command({type: "beginPaste", cursorFallback: true});
    };
    const resetInput = () => { stopBankHold(); sampleGeneration++; sampleGesture = null; fillGesture = null; finishFreehand(); release(); shiftContext = null; clear(); };
    const blur = () => { halfBlock.leave(); if (line?.mode === 'half-block') cancelLine(); shapeHover = null; clearHalfBlockPreview(); clearHover(); resetInput(); };
    const windowBlur = () => { suppressedRepeats.clear(); gestureModifiers.clear(); blur(); };
    const halfBlock = require('./half-block-input').createHalfBlockInput({element, snapshot, command, getChoice: getHalfBlockChoice, getBrushSize,
        captureOwner: captureLineOwner, isBlocked: () => disposed || compositionActive || quarantined || artworkInputBlocked() || !!drag || !!freehand || !!freehandWork || !!line || !!lineWork || !!fillBusy,
        onPreview: previewHalfBlock, onClearPreview: clearHalfBlockPreview, onPathPreview: previewBlocksPath, onClearPath: clearBlocksPath,
        focusArtwork: () => { clear(); release(); shiftContext = null; sink.focus({preventScroll:true}); }});
    const contextmenu = event => { if (halfBlock.contextmenu(event)) return; if ((blinkTool() || shapeHalfTool()) && event.button === 2) event.preventDefault(); };
    const viewport = element.closest("#viewport");
    const viewportPointerDown = event => { if (event.target === viewport) halfBlock.clickOutside(event); };
    const listeners = [[element, "contextmenu", contextmenu], [element, "mousedown", click], [element, "pointerdown", pointerDown], [element, "pointermove", pointerMove], [element, "mousemove", mouseMove],
        [element, "pointerup", pointerUp], [element, "pointercancel", cancelPointer], [element, "lostpointercapture", cancelPointer],
        [element, "pointerleave", leaveArtwork], [element, "mouseleave", clearHover], [window, "pointermove", windowPointerMove], [window, "mousemove", windowMouseMove], [window, "pointerup", windowPointerUp],
        [document, "keydown", key], [document, "keyup", keyUp, true], [sink, "beforeinput", before], [sink, "input", input],
        [sink, "compositionstart", start], [sink, "compositionupdate", update], [sink, "compositionend", end],
        [sink, "blur", blur], [window, "blur", windowBlur], [sink, "paste", paste], [sink, "drop", disabled]];
    if (viewport) listeners.push([viewport, "pointerdown", viewportPointerDown]);
    for (const [target, type, listener, capture] of listeners) target.addEventListener(type, listener, capture);
    async function idle() { await interactions; await freehandPending; await linePending; await halfBlock.idle(); }
    async function drawGesture({points, button = "primary", shift = false}) {
        const {fail} = require("./util");
        const {gridContains} = require("./model");
        if (interactionBusy() || artworkInputBlocked()) fail("EDITOR_BUSY", "Finish the active gesture and retry");
        if (!Array.isArray(points) || !points.length || points.length > 4096 || !["primary", "secondary"].includes(button) ||
            typeof shift !== "boolean") fail("INVALID_ACTION", "Supply 1–4096 points and a valid button");
        const {state, preview} = snapshot();
        const bounds = element.getBoundingClientRect();
        const pointerId = -1, code = button === "primary" ? 0 : 2, buttons = code || 1;
        if (code && !blinkTool() && !shapeHalfTool() && !getHalfBlockChoice()) {
            fail("INVALID_ACTION", "The active tool does not use a secondary button");
        }
        const events = points.map(({x, y, pixelX = 5, pixelY = 10}) => {
            if (!gridContains(x, y, state.columns, state.rows) || !gridContains(pixelX, pixelY, 10, 20)) {
                fail("OUT_OF_BOUNDS", "Gesture points and in-cell pixels must be inside the artwork");
            }
            return {pointerId, pointerType: "mouse", button: code, buttons, shiftKey: shift, preventDefault() {},
                clientX: bounds.left + (x + (pixelX + 0.5) / 10) * bounds.width / state.columns,
                clientY: bounds.top + (y + (pixelY + 0.5) / 20) * bounds.height / state.rows};
        });
        const before = snapshot().state;
        const results = drawingResults = [];
        try {
            pointerDown(events[0], true);
            if (!preview) for (const event of events.slice(1)) pointerMove(event, true);
            pointerUp({...events[preview ? 0 : events.length - 1], buttons: 0}, true);
            halfBlock.applyPath();
            await idle();
            const completed = (await Promise.all(results)).filter(Boolean);
            if (!completed.length) fail("GESTURE_NOT_APPLIED", "The current tool or selection could not use this gesture");
            const failed = completed.find(result => !result.ok || result.refused);
            if (failed) return failed;
            return {ok: true, changed: snapshot().state !== before, diagnostics: completed.flatMap(result => result.diagnostics ?? [])};
        } finally {
            drawingResults = undefined;
        }
    }
    return {ownsFocus, activateBank, finishFreehand, finishLineForCommand, cancelLine, clearHover, refreshHover, drawGesture,
        suppressKeyRepeats: keys => { for (const key of keys) suppressedRepeats.add(key); },
        interactionBusy,
        pendingFill: () => fillBusy ? interactions : null,
        ownsHalfBlock: halfBlock.owns,
        ownsLine: token => !!line && line.token.lineId === token.lineId && line.token.documentEpoch === token.documentEpoch && line.token.profileHash === token.profileHash && lineOwned(line),
        freehandBusy: () => halfBlock.busy() || line?.mode === 'half-block' || !!freehand || freehandWork > 0, focus: () => { if (!disposed) sink.focus({preventScroll: true}); }, quarantined: () => compositionActive || quarantined,
         idle,
        resetForDocument() { blur(); }, resetForShortcut() { resetInput(); }, dispose() {
        if (disposed) return;
        windowBlur(); halfBlock.dispose(); disposed = true;
        for (const [target, type, listener, capture] of listeners) target.removeEventListener(type, listener, capture);
        sink.remove();
    }};
}
module.exports = {bindInput, cellFromPointer, fillPointFromPointer, formFocused};
