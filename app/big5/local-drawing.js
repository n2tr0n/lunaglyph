const path = require("node:path");
const {unitAt, gridContains} = require("./model");
const {fail} = require("./util");
const {writePng} = require("./png-io");
const {selectionCommands} = require("./session-selection");
const {drawingCapabilities} = require("./local-drawing-edit");

const artwork = new Set(["stampEncoded", "colors", "replace", "deleteText", "backspaceText", "enterText",
    "clearSelection", "placePreview", "stampPreview"]);
const edits = new Set(["undo", "redo", "resizeCanvas", "moveCursor", "setEditMode", "setTypingColors",
    "setArtworkDisplay", "dismissInputFeedback", ...selectionCommands.filter(type => type !== "togglePreviewPlacementMode")]);

function cleanResult(result) {
    const {render, bytes, savedState, confirmationSave, cleanupError, preview, ...summary} = result;
    return {...summary, ...(preview && {preview: {id: preview.id, position: preview.position, mode: preview.mode, valid: preview.valid}}),
        ...(cleanupError && {warning: cleanupError.message})};
}

function pointOnCanvas({x, y}, state) {
    if (!gridContains(x, y, state.columns, state.rows)) fail("OUT_OF_BOUNDS", "Point is outside the artwork");
}

function readCanvas(session, region, stateOfControls) {
    const status = session.snapshot();
    const {state, cursor, selection, rectangle, selectionMode, preview, typingColors, editMode,
        documentEpoch, sourcePath, savePath, dirty, canUndo, canRedo, inputFeedback} = status;
    const result = {ok: true, columns: state.columns, rows: state.rows, cursor, selection, rectangle, selectionMode,
        preview: preview ? {id: preview.id, position: preview.position, mode: preview.mode, valid: preview.valid} : null,
        typingColors, editMode, documentEpoch, sourcePath, savePath,
        dirty, canUndo, canRedo, inputFeedback: inputFeedback.slice(-8), ...stateOfControls()};
    if (Object.keys(region).length === 0) return result;
    const {x, y, width, height} = region;
    pointOnCanvas({x, y}, state);
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 ||
        x + width > state.columns || y + height > state.rows || width * height > 4096) {
        fail("INVALID_REGION", "Read a nonempty rectangle of at most 4096 cells within the canvas");
    }
    const {profile} = session.activeResources();
    const units = [];
    for (let row = y; row < y + height; row++) {
        for (let col = x; col < x + width;) {
            const unit = unitAt(state, col, row);
            const owner = unit.y * state.columns + unit.x;
            const attrs = state.cells.slice(owner, owner + unit.width).map(({fg, bg, blink}) => ({fg, bg, blink}));
            units.push({x: unit.x, y: unit.y, bytes: unit.bytes, text: profile.lookup(unit.bytes)?.unicode, attrs});
            col = unit.x + unit.width;
        }
    }
    return {...result, units};
}

function localPath(value) {
    if (typeof value !== "string" || !value.trim() || value.includes("\0") || /^[a-z][\w+.-]*:\/\//i.test(value)) {
        fail("INVALID_PATH", "Supply a local file path");
    }
    return path.resolve(value);
}

function createLocalDrawing({session, command, lifecycle, stateOfControls, viewAction, operateControls, gesture}) {
    let recolorPreview, nextPreviewId = 0;
    function identities() {
        const {documentEpoch, state} = session.snapshot();
        return {documentEpoch, profileHash: state.profileHash};
    }

    async function drawOne(action) {
        if (!action || typeof action.type !== "string") fail("INVALID_ACTION", "Each artwork action needs a type");
        if (action.type === "text") {
            const {x, y, text} = action;
            if (typeof text !== "string" || text.length > 16384) fail("INVALID_ACTION", "Supply text of at most 16384 code units");
            pointOnCanvas({x, y}, session.snapshot().state);
            const moved = await command({type: "moveCursor", action: {type: "point", x, y}});
            if (!moved.ok) return moved;
            return command({type: "commitText", text, documentEpoch: identities().documentEpoch});
        }
        if (action.type === "gesture") return gesture(action);
        if (action.type === "blockRuns") return command(action);
        if (!artwork.has(action.type)) fail("INVALID_ACTION", "Unknown artwork action");
        return command(action.type === "stampEncoded" ? {...action, ...identities()} : action);
    }

    async function draw({actions}) {
        if (!Array.isArray(actions) || !actions.length || actions.length > 64) fail("INVALID_ACTION", "Supply 1–64 artwork actions");
        const endGroup = session.beginArtworkGroup();
        const results = [];
        try {
            for (const action of actions) {
                let result;
                try { result = cleanResult(await drawOne(action)); }
                catch (error) { result = {ok: false, error: {code: error.code || "EDITOR_ERROR", message: error.message}}; }
                results.push(result);
                if (!result.ok || result.refused) return {ok: false, failedAt: results.length - 1, results};
            }
            return {ok: true, results};
        } finally { endGroup(); }
    }

    async function editor({action, ...args}) {
        const status = session.snapshot();
        if (["new", "open", "revert", "close"].includes(action)) {
            if (status.dirty && args.discard !== true) fail("UNSAVED_WORK", "Save first or pass discard: true");
            const request = {type: action, confirm: () => args.discard === true ? "discard" : "cancel"};
            if (action === "open") Object.assign(request, {path: localPath(args.path), kind: "ansi"});
            if (action === "new") Object.assign(request, {columns: args.columns, rows: args.rows});
            return cleanResult(await lifecycle(request));
        }
        if (action === "save" || action === "saveAs") {
            const destination = args.path === undefined ? status.savePath : localPath(args.path);
            if (!destination || (action === "saveAs" && args.path === undefined)) fail("INVALID_PATH", "Supply a new .ans path");
            if (action === "save" && destination === status.savePath && status.dirty && args.overwrite !== true) {
                fail("OVERWRITE_REQUIRED", "Pass overwrite: true to replace the current ANSI file");
            }
            return cleanResult(await command({type: action, destination}));
        }
        if (action === "preview" || action === "exportPng") {
            const result = await command({type: "exportPng"});
            if (!result.ok) return cleanResult(result);
            if (action === "preview") return {ok: true, image: Buffer.from(result.bytes).toString("base64")};
            return {ok: true, ...await writePng({bytes: result.bytes, destination: localPath(args.path)})};
        }
        if (action === "moveCursor") return cleanResult(await command({type: action, action: args.to}));
        if (action === "drawingCapabilities") return drawingCapabilities(session.activeResources());
        if (action === "previewRecolor") {
            const request = {mask: args.mask, selection: args.selection, replacements: args.replacements};
            recolorPreview = undefined;
            const revision = session.revision();
            const result = await command({...request, type: "recolor", preview: true});
            if (!result.ok) return result;
            if (session.revision() !== revision) fail("STALE_RECOLOR", "The editor changed during preview");
            const previewId = ++nextPreviewId;
            recolorPreview = {previewId, revision, request};
            return {...result, previewId};
        }
        if (action === "applyRecolor") {
            if (!recolorPreview || args.previewId !== recolorPreview.previewId) fail("STALE_RECOLOR", "Preview the recolour before applying it");
            const {revision, request} = recolorPreview;
            recolorPreview = undefined;
            return cleanResult(await command({...request, type: "recolor", revision}));
        }
        if (edits.has(action)) return cleanResult(await command({...args, type: action}));
        return viewAction(action, args);
    }

    return (tool, args) => {
        switch (tool) {
            case "canvas": return readCanvas(session, args, stateOfControls);
            case "draw": return draw(args);
            case "editor": return editor(args);
            case "controls": return operateControls(args);
            default: fail("UNKNOWN_TOOL", "Unknown LunaGlyph tool");
        }
    };
}

module.exports = {createLocalDrawing, localPath};
