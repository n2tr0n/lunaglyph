"use strict";
const {isDeepStrictEqual} = require("node:util");
const {createRectangle} = require("./selection");
const {extractBlock, planBlockEdit, createBlockPreview, placementModes} = require("./block-edit");
const {copyBlock} = require("./block");
const {transformBlock} = require("./block-transform");
const {encodeClipboard, decodeClipboard} = require("./clipboard-codec");
const {MAX_TRANSFER_CELLS} = require("./clipboard-envelope");
const {createBlank, unitAt} = require("./model");
const {fail, freeze} = require("./util");

const shapes = Object.freeze({selectRectangle: ["type", "anchor", "focus"], selectAll: ["type"], deselect: ["type"],
    copySelection: ["type"], cutSelection: ["type"], clearSelection: ["type"], beginCopyBlock: ["type"],
    beginMoveBlock: ["type"], beginPaste: ["type"], positionPreview: ["type", "x", "y"],
    placePreview: ["type"], cancelPreview: ["type"], stampPreview: ["type"], centerPreview: ["type"],
    transformPreview: ["type", "direction"], setPreviewPlacementMode: ["type", "mode"], togglePreviewPlacementMode: ["type", "mode"]});
const selectionCommands = Object.freeze(Object.keys(shapes));
const floatingActions = Object.freeze(["transformPreview", "setPreviewPlacementMode", "togglePreviewPlacementMode", "centerPreview", "stampPreview"]);
function record(value, keys) {
    if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Command must be a data record");
    const descriptors = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(descriptors).length !== keys.length || keys.some(key => !Object.hasOwn(descriptors, key)) ||
        Reflect.ownKeys(descriptors).some(key => typeof key !== "string" || !keys.includes(key) || !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) fail("INVALID_COMMAND", "Unexpected or accessor command fields");
    return Object.fromEntries(keys.map(key => [key, descriptors[key].value]));
}
function captureSelectionCommand(command, type) {
    const fallback = ["copySelection", "beginPaste"].includes(type) && Object.hasOwn(command, "cursorFallback");
    const captured = record(command, fallback ? ["type", "cursorFallback"] : shapes[type]);
    if (fallback && typeof captured.cursorFallback !== "boolean") fail("INVALID_COMMAND", "Cursor fallback must be a boolean");
    if (type === "selectRectangle") {
        captured.anchor = record(captured.anchor, ["x", "y"]);
        captured.focus = record(captured.focus, ["x", "y"]);
        for (const point of [captured.anchor, captured.focus]) if (!Number.isSafeInteger(point.x) || !Number.isSafeInteger(point.y)) fail("INVALID_COMMAND", "Rectangle endpoints require integer coordinates");
    }
    if (type === "positionPreview" && (!Number.isSafeInteger(captured.x) || !Number.isSafeInteger(captured.y))) fail("INVALID_COMMAND", "Preview position requires integer physical coordinates");
    if (type === "transformPreview" && !["x", "y"].includes(captured.direction)) fail("INVALID_COMMAND", "Unknown block transform");
    if (["setPreviewPlacementMode", "togglePreviewPlacementMode"].includes(type) && !placementModes.includes(captured.mode)) fail("INVALID_COMMAND", "Unknown placement mode");
    return freeze(captured);
}

// This coordinator has no stack, document or renderer of its own. All callbacks
// execute inside the session's edit queue; history remains the commit authority.
function createSelectionCoordinator({getHistory, getProfile, getRendering, getRenderer, getEpoch, getTypingColors, clipboard, publish, feedback}) {
    let preview = null, nextPreviewId = 0;
    const previewPlacements = new WeakMap();
    const history = () => getHistory();
    function requireRectangle() {
        const rect = history().snapshot().rectangle;
        if (!rect) fail("NO_RECTANGLE", "Select a rectangle first");
        return rect;
    }
    function requireClipboard() {
        if (!clipboard || typeof clipboard.read !== "function" || typeof clipboard.write !== "function") fail("CLIPBOARD_UNAVAILABLE", "Clipboard transport is unavailable");
    }
    function encodeSelection(state, rectangle, profile) {
        const {columns, rows} = rectangle.footprint ?? rectangle.bounds;
        if (columns * rows > MAX_TRANSFER_CELLS) fail("CLIPBOARD_TOO_LARGE", "Clipboard block exceeds 24,000 cells");
        return encodeClipboard(extractBlock(state, rectangle, profile), profile);
    }
    function requirePreview() {
        if (!preview) fail("NO_PREVIEW", "No block preview is active");
        if (preview.documentEpoch !== getEpoch() || !isDeepStrictEqual(preview.preSnapshot, history().snapshot())) fail("STALE_PREVIEW", "Preview no longer belongs to the committed editor context");
        return preview;
    }
    function plan(value) {
        return planBlockEdit(value.preSnapshot, {type: value.kind === "move" ? "moveRectangle" : "placeBlock",
            ...(value.kind === "move" ? {source: value.source} : {}), block: value.block, ...value.position, mode: value.mode}, getProfile());
    }
    async function paintPreview(value, renderedState) {
        const base = value.preSnapshot.state;
        const sameBlock = preview?.block === value.block;
        const placement = sameBlock && preview.source === value.source && preview.preSnapshot.state === base
            ? previewPlacements.get(preview) : createBlockPreview(base, value.kind === "move" ? value.source : null, value.block, getProfile());
        const {changes, placed, spill} = placement(value.position, value.mode);
        const valid = !!placed || (value.kind === "move" && value.mode === "over");
        const renderer = getRenderer();
        let blockRender = sameBlock ? preview.display.blockRender : null;
        if (!blockRender) {
            const blank = createBlank({columns: value.block.columns, rows: value.block.rows, profile: getProfile(), rendering: getRendering()});
            const artifact = {...blank, cells: value.block.cells.map((cell, i) => cell || blank.cells[i])};
            blockRender = await renderer.render(artifact);
        }
        let candidateRender = changes.size ? null : renderedState;
        if (!candidateRender) {
            if (renderer.renderBlockPreview) candidateRender = await renderer.renderBlockPreview(base, changes);
            else {
                // Compatibility for injected renderers that only accept a dense state.
                const state = changes.size ? {...base, cells: [...base.cells]} : base;
                for (const [index, cell] of changes) state.cells[index] = cell;
                candidateRender = await renderer.render(freeze(state));
            }
        }
        // Canvas artifacts are intentionally not deep-frozen; editor/block data is.
        const painted = Object.freeze({...value, valid, validity: freeze({valid, code: valid ? null : "NO_FITTING_CONTENT"}),
             display: Object.freeze({blockRender, candidateRender, spill: freeze(spill), placed: freeze(placed)})});
        previewPlacements.set(painted, placement);
        return painted;
    }
    async function updatePreview(value) {
        preview = await paintPreview(value);
        publish();
        return {ok: true, changed: false, preview};
    }
    async function commitBlock(result, beforeCommit) {
        const render = result.transaction || beforeCommit ? await getRenderer().render(result.snapshot.state) : undefined;
        if (beforeCommit) await beforeCommit();
        history().commit(result);
        publish();
        return {ok: true, changed: !!result.transaction, ...(render !== undefined ? {render} : {}), diagnostics: result.diagnostics};
    }
    return Object.freeze({
        preview: () => preview,
        reset() { preview = null; },
        guard(type) {
            if (preview && !["positionPreview", "placePreview", "cancelPreview", "setTypingColors", "setEditMode", "dismissInputFeedback", "reportInputFeedback", ...floatingActions].includes(type)) fail("PREVIEW_ACTIVE", "Place or cancel the active block preview first");
            if (history().snapshot().rectangle && ["commitText", "typeEncoded", "deleteText", "backspaceText", "enterText", "place", "replace", "colors"].includes(type)) fail("RECTANGLE_ACTIVE", "Clear/deselect the rectangle or use a block command");
        },
        async execute(command) {
            const profile = getProfile(), before = history().snapshot();
            switch (command.type) {
                case "selectRectangle": case "selectAll": {
                    const anchor = command.type === "selectAll" ? {x: 0, y: 0} : command.anchor;
                    const focus = command.type === "selectAll" ? {x: before.state.columns - 1, y: before.state.rows - 1} : command.focus;
                    const rectangle = createRectangle(before.state, anchor, focus, profile);
                    history().move({...before, rectangle}); publish();
                    return {ok: true, changed: false};
                }
                case "deselect":
                    history().move({...before, rectangle: null}); publish(); return {ok: true, changed: false};
                case "copySelection": {
                    let representations;
                    if (command.cursorFallback && !before.rectangle) {
                        const {x, y, width} = unitAt(before.state, before.cursor.x, before.cursor.y);
                        const block = extractBlock(before.state, {x, y, columns: width, rows: 1}, profile);
                        representations = encodeClipboard(block, profile, {cell: true});
                    } else {
                        representations = encodeSelection(before.state, requireRectangle(), profile);
                    }
                    requireClipboard();
                    if (await clipboard.write(representations) !== true) fail("CLIPBOARD_VERIFY_FAILED", "Clipboard write was not verified");
                    return {ok: true, changed: false};
                }
                case "clearSelection": case "cutSelection": {
                    const rectangle = requireRectangle();
                    let representations;
                    if (command.type === "cutSelection") { requireClipboard(); representations = encodeSelection(before.state, rectangle, profile); }
                    const result = planBlockEdit(before, {type: "clearRectangle"}, profile);
                    return commitBlock(result, representations ? async () => {
                        if (await clipboard.write(representations) !== true) fail("CLIPBOARD_VERIFY_FAILED", "Clipboard write was not verified");
                    } : null);
                }
                case "beginCopyBlock": case "beginMoveBlock": case "beginPaste": {
                    let block, source = null, diagnostics = [], originalText;
                    const colors = getTypingColors();
                    if (command.type === "beginPaste") {
                        requireClipboard();
                        const decoded = decodeClipboard(await clipboard.read(), profile, colors);
                        if (!decoded) return {ok: true, changed: false};
                        if (command.cursorFallback && !before.rectangle && decoded.cell) {
                            const result = planBlockEdit(before, {type: "placeBlockAtCursor", block: decoded.block}, profile);
                            return result.transaction ? commitBlock(result) : {ok: true, changed: false};
                        }
                        block = freeze(copyBlock(decoded.block, profile)); originalText = decoded.originalText;
                        // Clipboard provenance belongs to feedback, not strict history diagnostics.
                        diagnostics = freeze(decoded.diagnostics.map(item => ({code: "SUBSTITUTED_INPUT", tokenIndex: item.tokenIndex,
                            original: item.original, row: item.row, column: item.column, x: item.column, y: item.row})));
                    } else {
                        source = freeze(structuredClone(requireRectangle()));
                        block = extractBlock(before.state, source, profile);
                    }
                    const position = freeze(source ? {x: source.bounds.x, y: source.bounds.y} : {x: before.cursor.x, y: before.cursor.y});
                    const next = await paintPreview({kind: command.type === "beginMoveBlock" ? "move" : command.type === "beginCopyBlock" ? "copy" : "paste",
                         id: ++nextPreviewId, mode: "over", block, preSnapshot: before, documentEpoch: getEpoch(), source, position});
                    preview = next; feedback(diagnostics, originalText); publish();
                    return {ok: true, changed: false, preview, diagnostics, ...(originalText !== undefined ? {originalText} : {})};
                }
                case "positionPreview": {
                    const retained = requirePreview();
                    return updatePreview({...retained, position: freeze({x: command.x, y: command.y})});
                }
                case "transformPreview": {
                    const retained = requirePreview();
                    const block = transformBlock(retained.block, command.direction, profile, getRenderer());
                    return updatePreview({...retained, block});
                }
                case "setPreviewPlacementMode": case "togglePreviewPlacementMode": {
                    const retained = requirePreview();
                    let mode = command.mode;
                    if (command.type === "togglePreviewPlacementMode" && retained.mode === mode) {
                        mode = mode === "over" ? "underneath" : "over";
                    }
                    if (retained.mode === mode) return {ok: true, changed: false, preview: retained};
                    return updatePreview({...retained, mode});
                }
                case "centerPreview": {
                    const retained = requirePreview();
                    const {block, position} = retained;
                    const x = Math.max(0, Math.floor((before.state.columns - block.columns) / 2)) + block.reference.x;
                    if (x === position.x) return {ok: true, changed: false, preview: retained};
                    return updatePreview({...retained, position: freeze({x, y: position.y})});
                }
                case "placePreview": case "stampPreview": {
                    const retained = requirePreview();
                    if (!retained.valid) fail("NO_FITTING_CONTENT", "No whole character fits; reposition or cancel the preview");
                    const result = plan(retained);
                    // A no-op adopts the placement context but keeps the committed grid.
                    const placed = result.transaction ? result.snapshot : freeze({...result.snapshot, state: before.state});
                    // Always re-render: PNG/export can supersede a display artifact's revision.
                    const render = await getRenderer().render(placed.state);
                    const next = command.type === "stampPreview" ? await paintPreview({...retained,
                         kind: retained.kind === "move" ? "copy" : retained.kind, source: null, preSnapshot: placed}, render) : null;
                    requirePreview(); history().commit(result); preview = next; publish();
                    return {ok: true, changed: !!result.transaction, render, diagnostics: result.diagnostics};
                }
                case "cancelPreview": {
                    const retained = requirePreview(), render = await getRenderer().render(retained.preSnapshot.state);
                    requirePreview(); history().move(retained.preSnapshot); preview = null; publish();
                    return {ok: true, changed: false, canceled: true, render};
                }
            }
        }
    });
}
module.exports = {selectionCommands, floatingActions, captureSelectionCommand, createSelectionCoordinator};
