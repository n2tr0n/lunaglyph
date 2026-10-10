"use strict";
const {isDeepStrictEqual} = require("node:util");
const {createRectangle} = require("./selection");
const {extractBlock, planBlockEdit, getBlockEditMetadata} = require("./block-edit");
const {copyBlock} = require("./block");
const {encodeClipboard, decodeClipboard} = require("./clipboard-codec");
const {createBlank} = require("./model");
const {fail, freeze} = require("./util");

const shapes = Object.freeze({selectRectangle: ["type", "anchor", "focus"], selectAll: ["type"], deselect: ["type"],
    copySelection: ["type"], cutSelection: ["type"], clearSelection: ["type"], beginCopyBlock: ["type"],
    beginMoveBlock: ["type"], beginPaste: ["type"], positionPreview: ["type", "x", "y"],
    placePreview: ["type"], cancelPreview: ["type"]});
const selectionCommands = Object.freeze(Object.keys(shapes));
function record(value, keys) {
    if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Command must be a data record");
    const descriptors = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(descriptors).length !== keys.length || keys.some(key => !Object.hasOwn(descriptors, key)) ||
        Reflect.ownKeys(descriptors).some(key => typeof key !== "string" || !keys.includes(key) || !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) fail("INVALID_COMMAND", "Unexpected or accessor command fields");
    return Object.fromEntries(keys.map(key => [key, descriptors[key].value]));
}
function captureSelectionCommand(command, type) {
    const captured = record(command, shapes[type]);
    if (type === "selectRectangle") {
        captured.anchor = record(captured.anchor, ["x", "y"]);
        captured.focus = record(captured.focus, ["x", "y"]);
        for (const point of [captured.anchor, captured.focus]) if (!Number.isSafeInteger(point.x) || !Number.isSafeInteger(point.y)) fail("INVALID_COMMAND", "Rectangle endpoints require integer coordinates");
    }
    if (type === "positionPreview" && (!Number.isSafeInteger(captured.x) || !Number.isSafeInteger(captured.y))) fail("INVALID_COMMAND", "Preview position requires integer physical coordinates");
    return freeze(captured);
}

// This coordinator has no stack, document or renderer of its own. All callbacks
// execute inside the session's edit queue; history remains the commit authority.
function createSelectionCoordinator({getHistory, getProfile, getRendering, getRenderer, getEpoch, getTypingColors, clipboard, publish, feedback}) {
    let preview = null;
    const history = () => getHistory();
    function requireRectangle() {
        const rect = history().snapshot().rectangle;
        if (!rect) fail("NO_RECTANGLE", "Select a rectangle first");
        return rect;
    }
    function requireClipboard() {
        if (!clipboard || typeof clipboard.read !== "function" || typeof clipboard.write !== "function") fail("CLIPBOARD_UNAVAILABLE", "Clipboard transport is unavailable");
    }
    function requirePreview() {
        if (!preview) fail("NO_PREVIEW", "No block preview is active");
        if (preview.documentEpoch !== getEpoch() || !isDeepStrictEqual(preview.preSnapshot, history().snapshot())) fail("STALE_PREVIEW", "Preview no longer belongs to the committed editor context");
        return preview;
    }
    function plan(value) {
        return planBlockEdit(value.preSnapshot, {type: value.kind === "move" ? "moveRectangle" : "placeBlock",
            ...(value.kind === "move" ? {source: value.source} : {}), block: value.block, ...value.position}, getProfile());
    }
    async function paintPreview(value) {
        const result = plan(value), metadata = getBlockEditMetadata(result);
        const valid = !!metadata.placed || value.kind === "move";
        const blank = createBlank({columns: value.block.columns, rows: value.block.rows, profile: getProfile(), rendering: getRendering()});
        const artifact = {...blank, cells: value.block.cells.map((cell, i) => cell || blank.cells[i])};
        const blockRender = await getRenderer().render(artifact);
        const candidateRender = await getRenderer().render(result.snapshot.state);
        // Canvas artifacts are intentionally not deep-frozen; editor/block data is.
        return Object.freeze({...value, valid, validity: freeze({valid, code: valid ? null : "NO_FITTING_CONTENT"}),
            display: Object.freeze({blockRender, candidateRender, spill: metadata.spill, placed: metadata.placed})});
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
            if (preview && !["positionPreview", "placePreview", "cancelPreview", "setTypingColors", "setEditMode", "dismissInputFeedback", "reportInputFeedback"].includes(type)) fail("PREVIEW_ACTIVE", "Place or cancel the active block preview first");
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
                    const block = extractBlock(before.state, requireRectangle(), profile);
                    requireClipboard();
                    if (await clipboard.write(encodeClipboard(block, profile)) !== true) fail("CLIPBOARD_VERIFY_FAILED", "Clipboard write was not verified");
                    return {ok: true, changed: false};
                }
                case "clearSelection": case "cutSelection": {
                    const rectangle = requireRectangle();
                    const result = planBlockEdit(before, {type: "clearRectangle"}, profile);
                    let representations;
                    if (command.type === "cutSelection") { requireClipboard(); representations = encodeClipboard(extractBlock(before.state, rectangle, profile), profile); }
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
                        block, preSnapshot: before, documentEpoch: getEpoch(), source, position});
                    preview = next; feedback(diagnostics, originalText); publish();
                    return {ok: true, changed: false, preview, diagnostics, ...(originalText !== undefined ? {originalText} : {})};
                }
                case "positionPreview": {
                    const retained = requirePreview();
                    if (!Number.isSafeInteger(command.x) || !Number.isSafeInteger(command.y)) fail("INVALID_COMMAND", "Preview position requires integer physical coordinates");
                    const next = await paintPreview({...retained, position: freeze({x: command.x, y: command.y})});
                    preview = next; publish(); return {ok: true, changed: false, preview};
                }
                case "placePreview": {
                    const retained = requirePreview();
                    if (!retained.valid) fail("NO_FITTING_CONTENT", "No whole character fits; reposition or cancel the preview");
                    const result = plan(retained);
                    // Always re-render: PNG/export can supersede a display artifact's revision.
                    const render = await getRenderer().render(result.snapshot.state);
                    requirePreview(); history().commit(result); preview = null; publish();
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
module.exports = {selectionCommands, captureSelectionCommand, createSelectionCoordinator};
