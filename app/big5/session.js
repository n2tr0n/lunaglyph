const path = require("node:path");
const {types: {isProxy}} = require("node:util");
const {createBlank, validateDimensions, unitAt} = require("./model");
const {createEditHistory} = require("./edit-history");
const {createEditorSnapshot, validateEditorSnapshot, moveCursor} = require("./edit-cursor");
const {planTextEdit} = require("./text-edit");
const {prepareTextInput} = require("./text-input");
const {captureEncodedInput} = require("./encoded-input");
const {captureStampInput} = require("./stamp-input");
const {applyOperation} = require("./operations");
const {resizeState} = require("./resize-edit");
const {importAnsi, hasRecoveredBig5, ANSI_DEFAULT_COLUMNS, ANSI_DEFAULT_ROWS} = require("./import");
const {classifyFile} = require("../file-routing");
const {createAnsiIO} = require("./ansi-io");
const {fail, freeze} = require("./util");
const {captureColourSelection} = require("./colour-selection");
const {captureDrawingAttrs} = require("./drawing-attributes");
const {selectionCommands, captureSelectionCommand, createSelectionCoordinator} = require("./session-selection");
const {strokeCommands, captureStrokeCommand} = require("./freehand-command");
const {createFreehandCoordinator} = require("./session-freehand");
const {candidateCommands: lineCommands, captureCandidateCommand: captureLineCommand} = require("./line-command");
const {createLineCoordinator} = require("./session-line");
const {captureFillInput, planFill} = require("./fill-edit");
const {halfBlockCommands, captureHalfBlockCommand, captureHalfBlockPreview} = require("./half-block-command");
const {createHalfBlockCoordinator} = require("./session-half-block");
const {planBlockRuns, planRecolor} = require("./local-drawing-edit");

function createSession({profile, rendering, renderer, io = createAnsiIO(), clipboard, notify = () => {}, defaultBundle, ansiDefaults, lineInputAllowed = () => true, halfBlockInputAllowed = () => true, allowBlockOverwrite = () => false, canPatchText = () => false}) {
    if (defaultBundle) ({profile, rendering, renderer} = defaultBundle);
    const resources = Object.freeze({profile, rendering, renderer});
    let revision = 0, lastPlaced = null, lastSelected = null;
    let history = createEditHistory(createEditorSnapshot(createBlank({
        columns: ANSI_DEFAULT_COLUMNS, rows: ANSI_DEFAULT_ROWS, profile, rendering
    }), {}, profile), profile);
    let sourcePath = null, ansiBacking = null;
    const savePath = () => ansiBacking?.path ?? null;
    let typingColors = freeze({fg: 7, bg: 0}), editMode = "overwrite", documentEpoch = 0;
    let display = freeze({smoothAnsiArt: false, smoothText: true});
    let inputFeedback = freeze([]), feedbackId = 0;
    const blockedReasons = freeze([]);
    let saving = false, closed = false, destructivePending = 0;
    let lifecycle = Promise.resolve(), edits = Promise.resolve();
    let fillGeneration = 0, pendingFill = null;
    const cancelFill = () => { fillGeneration++; };
    const candidates = new WeakMap();
    const saveCommands = ["save", "saveAs"];
    const allowed = new Set(["new", "open", "revert", ...saveCommands, "close", "exportPng", "undo", "redo", "resizeCanvas", "place", "replace", "colors", "select", "navigate",
        "moveCursor", "commitText", "typeEncoded", "stampEncoded", "deleteText", "backspaceText", "enterText", "setTypingColors", "setEditMode", "setArtworkDisplay", "dismissInputFeedback", "reportInputFeedback",
        "blockRuns", "recolor", "applySplitColours", ...selectionCommands, ...strokeCommands, ...lineCommands, ...halfBlockCommands]);
    const effectiveSnapshot = () => halfBlockCoordinator.hasStroke() ? halfBlockCoordinator.effectiveSnapshot() : freehandCoordinator.effectiveSnapshot();
    const liveChanged = () => !!(halfBlockCoordinator.snapshot()?.changed || freehandCoordinator.snapshot()?.changed);
    let liveDirty = null;
    function dirtyStatus() {
        const candidate = effectiveSnapshot();
        if (candidate === history.snapshot()) {
            liveDirty = null;
            return history.isDirty();
        }
        // Drawing coordinators publish immutable snapshots. Reuse the answer for
        // this exact snapshot without admitting it as history-owned.
        if (liveDirty?.candidate !== candidate || liveDirty.history !== history)
            liveDirty = {candidate, history, dirty: history.isDirty(candidate)};
        return liveDirty.dirty;
    }
    const snapshot = () => Object.freeze({...effectiveSnapshot(), sourcePath, savePath: savePath(), typingColors, editMode, display, documentEpoch, inputFeedback,
        freehand: freehandCoordinator.snapshot(),
        halfBlock: halfBlockCoordinator.snapshot(),
        // Retain the existing render-only Lines slot for all three endpoint shapes.
        line: lineCoordinator.snapshot(),
        blockedReasons, saving, closed, dirty: dirtyStatus(), canUndo: !selectionCoordinator.preview() && (liveChanged() || history.canUndo()), canRedo: !selectionCoordinator.preview() && !liveChanged() && history.canRedo(),
        preview: selectionCoordinator.preview(), selectionMode: selectionCoordinator.preview() ? "preview" : history.snapshot().rectangle ? "rectangle" : "unit"});
    const publish = (textPatch) => {
        const {state, selection, rectangle} = history.snapshot();
        if (lastPlaced) {
            const {x, y, bytes, selection: anchor} = lastPlaced;
            const index = y * state.columns + x;
            const cell = x < state.columns && y < state.rows ? state.cells[index] : null;
            if (rectangle || selection.x !== anchor.x || selection.y !== anchor.y || selection.half !== anchor.half ||
                cell?.owner !== index || cell.bytes.length !== bytes.length || bytes.some((byte, i) => byte !== cell.bytes[i])) lastPlaced = null;
        }
        if (!rectangle && !selectionCoordinator.preview()) {
            const {x, y} = lastPlaced || selection;
            const unit = unitAt(state, x, y);
            // Check renderability only when opening Studio; unrelated edits need no glyph lookup.
            if (unit.bytes[0] !== 32) lastSelected = {x: unit.x, y: unit.y, bytes: unit.bytes};
        }
        revision++;
        notify(snapshot(), textPatch);
    };
    const selectionCoordinator = createSelectionCoordinator({getHistory: () => history, getProfile: () => profile,
        getRendering: () => rendering, getRenderer: () => renderer, getEpoch: () => documentEpoch,
        getTypingColors: () => typingColors, clipboard, publish, feedback});
    const freehandCoordinator = createFreehandCoordinator({getHistory: () => history, getProfile: () => profile,
        getRenderer: () => renderer, getEpoch: () => documentEpoch, publish, feedback});
    const halfBlockCoordinator = createHalfBlockCoordinator({getHistory: () => history, getProfile: () => profile,
        getRenderer: () => renderer, getEpoch: () => documentEpoch, getResources: () => resources, getDisplay: () => display,
        allowBlockOverwrite, inputAllowed: halfBlockInputAllowed, publish, feedback, guard({admission = false} = {}) {
            requireUsable();
            if (admission && destructivePending) fail("SESSION_BUSY", "Document replacement is pending");
            selectionCoordinator.guard("stampEncoded");
            if (history.snapshot().rectangle) fail("RECTANGLE_ACTIVE", "Deselect before drawing");
            if (freehandCoordinator.hasStroke() || lineCoordinator.hasLine()) fail("SESSION_BUSY", "Another drawing gesture owns artwork");
        }});
    const lineCoordinator = createLineCoordinator({getHistory: () => history, getProfile: () => profile,
        getRenderer: () => renderer, getEpoch: () => documentEpoch, allowBlockOverwrite, inputAllowed: lineInputAllowed, publish, feedback, guard({admission = true} = {}) {
            requireUsable();
            if (admission && destructivePending) fail("SESSION_BUSY", "Document replacement is pending");
            selectionCoordinator.guard("stampEncoded");
            if (history.snapshot().rectangle) fail("RECTANGLE_ACTIVE", "Deselect before drawing");
            if (freehandCoordinator.hasStroke()) fail("SESSION_BUSY", "Another drawing stroke owns artwork");
            if (halfBlockCoordinator.hasStroke()) fail("SESSION_BUSY", "Half Block owns artwork");
        }});
    const activeResources = () => resources;
    function editableGlyph(bytes) {
        return bytes && bytes[0] !== 32 && renderer.glyphStatus?.(bytes)?.available !== false;
    }
    function splitColourTarget() {
        const {state, selection, rectangle} = history.snapshot();
        if (closed || saving || destructivePending || selectionCoordinator.preview() ||
            freehandCoordinator.hasStroke() || halfBlockCoordinator.hasStroke() || lineCoordinator.hasLine() || pendingFill) return null;
        if (!rectangle) {
            const {x, y} = lastPlaced || selection;
            const unit = unitAt(state, x, y);
            if (editableGlyph(unit.bytes)) return Object.freeze({...unit, revision, fromPlacement: !!lastPlaced});
        }
        if (lastSelected && lastSelected.x < state.columns && lastSelected.y < state.rows) {
            const {x, y, bytes} = lastSelected;
            const unit = unitAt(state, x, y);
            if (unit.x === x && unit.bytes.length === bytes.length && bytes.every((byte, i) => byte === unit.bytes[i]) && editableGlyph(unit.bytes))
                return Object.freeze({...unit, revision, fallback: "last selected"});
        }
        const index = state.cells.findIndex(cell => editableGlyph(cell.bytes));
        if (index < 0) return null;
        const unit = unitAt(state, index % state.columns, Math.floor(index / state.columns));
        return Object.freeze({...unit, revision, fallback: "first character"});
    }
    function requireUsable() {
        if (closed) fail("SESSION_CLOSED", "Session is closed");
    }
    function select(x, y) {
        const next = moveCursor(history.snapshot(), {type: "point", x, y}, profile);
        history.move({...next, selection: {x: next.selection.x, y: next.selection.y, half: x - next.selection.x}});
    }
    function feedback(diagnostics, originalText) {
        if (!diagnostics.length) return;
        inputFeedback = freeze([...inputFeedback, {id: ++feedbackId,
            ...(originalText !== undefined ? {originalText} : {}), diagnostics: structuredClone(diagnostics)}]);
    }
    function wrapOperation(state) {
        const before = history.snapshot();
        const repair = position => unitAt(state, Math.min(position.x, state.columns - 1), Math.min(position.y, state.rows - 1));
        const cursorPoint = repair(before.cursor), selectionPoint = repair(before.selection);
        const cursor = {x: cursorPoint.x, y: cursorPoint.y, preferredX: Math.min(before.cursor.preferredX, state.columns - 1)};
        const selection = {x: selectionPoint.x, y: selectionPoint.y, half: 0};
        if (selection.x === before.selection.x && selection.y === before.selection.y && selectionPoint.width === 2) selection.half = before.selection.half;
        const next = freeze({state, cursor, selection, rectangle: null});
        validateEditorSnapshot(next, profile);
        return {snapshot: next, transaction: {before, after: next}, diagnostics: []};
    }
    async function prepareOpenCandidate(file, kind) {
        if (closed) fail("SESSION_CLOSED", "Session is closed");
        const preparedRevision = revision;
        const {path: selected} = classifyFile(file);
        if (kind !== "ansi") fail("INVALID_COMMAND", "Open requires the ANSI artwork route");
        const {bytes, canonicalPath} = await io.openAnsi(selected);
        const state = importAnsi(bytes, profile, rendering);
        const candidate = Object.freeze({state, sourcePath: selected, render: await renderer.render(state)});
        candidates.set(candidate, {revision: preparedRevision, canonicalPath});
        return candidate;
    }
    function activateCandidate(candidate, expectedRevision = candidates.get(candidate)?.revision) {
        if (!candidates.has(candidate)) fail("INVALID_CANDIDATE", "Activation requires a prepared candidate");
        if (closed || revision !== expectedRevision) fail("INVALID_LIFECYCLE", "Work changed after candidate preparation");
        const {canonicalPath} = candidates.get(candidate);
        candidates.delete(candidate);
        history = createEditHistory(createEditorSnapshot(candidate.state, {}, profile), profile);
        sourcePath = candidate.sourcePath;
        // A recovered source is provenance, not an in-place save target.
        ansiBacking = sourcePath && !hasRecoveredBig5(candidate.state.source) ?
            {path: sourcePath, canonicalPath, sha256: candidate.state.source.sha256} : null;
        documentEpoch++; lastPlaced = lastSelected = null; editMode = "overwrite"; inputFeedback = freeze([]); selectionCoordinator.reset(); freehandCoordinator.reset(); lineCoordinator.reset(); halfBlockCoordinator.reset();
        publish();
        return {ok: true, changed: true, render: candidate.render, blockedReasons};
    }
    async function saveActive(command) {
        requireUsable();
        const ordinary = command.type === "save";
        let destination = command.destination !== undefined ? command.destination :
            (ordinary ? savePath() : null) || (command.chooseDestination ? await command.chooseDestination() : null);
        if (!destination) return {ok: true, changed: false, canceled: true};
        const captured = history.snapshot(), state = captured.state;
        const extension = typeof destination === "string" ? path.extname(destination).toLowerCase() : "";
        if (extension !== ".ans") fail("INVALID_EXTENSION", "Choose an .ans file for Big5 ANSI.");
        let replacing = ordinary && ansiBacking?.path === path.resolve(destination);
        let savingAs = !ordinary;
        let checkOnly = replacing && !history.isDirty();
        if (!ansiDefaults) fail("ANSI_RESOURCES", "Big5 ANSI save requires LunaGlyph’s packaged default configuration.");
        saving = true; publish();
        try {
            let expectedSha256 = replacing ? ansiBacking.sha256 : undefined;
            let expectedCanonicalPath = replacing ? ansiBacking.canonicalPath : undefined;
            let saved;
            while (!saved) {
                try {
                    saved = await io.saveAnsi({state, defaults: ansiDefaults, destination,
                        expectedSha256, expectedCanonicalPath, checkOnly, recreateMissing: replacing,
                        promptIfExists: savingAs && !!command.confirmOverwrite});
                } catch (error) {
                    if (!command.confirmOverwrite || !error.conflictingSha256 || error.cleanupError) throw error;
                    const choice = await command.confirmOverwrite(destination, replacing ? "save" : "saveAs");
                    if (choice === "overwrite") {
                        expectedSha256 = error.conflictingSha256;
                        expectedCanonicalPath = error.conflictingCanonicalPath;
                    } else if (choice === "saveAs") {
                        destination = await command.chooseDestination?.(replacing ? undefined : destination);
                        if (!destination) return {ok: true, changed: false, canceled: true};
                        replacing = false;
                        savingAs = true;
                        expectedSha256 = undefined;
                        expectedCanonicalPath = undefined;
                    } else {
                        return {ok: true, changed: false, canceled: true};
                    }
                    checkOnly = false;
                }
            }
            if (saved.unchanged) return {ok: true, changed: false, path: saved.path};
            history.markSaved(captured);
            // A new stroke can start while the captured document is saving.
            liveDirty = null;
            ansiBacking = {path: replacing ? saved.path : saved.canonicalPath,
                canonicalPath: saved.canonicalPath, sha256: saved.sha256};
            return {ok: true, changed: false, savedState: state, path: savePath(),
                columns: state.columns, cleanupError: saved.cleanupError};
        } finally { saving = false; publish(); }
    }
    async function confirmWork(command) {
        if (!history.isDirty()) return {proceed: true, saved: false};
        const choice = command.confirm ? await command.confirm(snapshot()) : "cancel";
        if (choice === "discard") return {proceed: true, saved: false};
        if (choice !== "save") return {proceed: false, saved: false};
        const saved = await saveActive({...command, type: "save", destination: undefined});
        return {proceed: !saved.canceled && !history.isDirty(), saved: saved.canceled ? null : saved};
    }
    async function lifecycleCommand(command, admittedEpoch) {
        if (closed) fail("SESSION_CLOSED", "Session is closed");
        switch (command.type) {
            case "save": case "saveAs":
                if (admittedEpoch !== documentEpoch) fail("INVALID_LIFECYCLE", "The document changed before Save.");
                return saveActive(command);
            case "new": {
                const state = createBlank({columns: command.columns ?? ANSI_DEFAULT_COLUMNS,
                    rows: command.rows ?? ANSI_DEFAULT_ROWS, profile, rendering});
                const candidate = {state, sourcePath: null, render: await renderer.render(state)};
                const confirmation = await confirmWork(command);
                if (!confirmation.proceed) return {ok: true, changed: false, canceled: true};
                candidates.set(candidate, {revision, canonicalPath: null});
                return activateCandidate(candidate);
            }
            case "open": case "revert": {
                const file = command.type === "revert" ? savePath() : command.path;
                if (!file) fail("NO_PROJECT", "No saved ANSI artwork to revert");
                const kind = command.type === "revert" ? "ansi" : command.kind;
                let candidate = await prepareOpenCandidate(file, kind);
                if (revision !== candidates.get(candidate).revision) fail("INVALID_LIFECYCLE", "Work changed during preparation");
                const confirmation = await confirmWork(command);
                if (!confirmation.proceed) return {ok: true, changed: false, canceled: true};
                // Save may replace the backing file (including aliases and a
                // new document's chosen destination). Re-read and repaint
                // before activation; failure retains the legitimate saved work.
                if (confirmation.saved) {
                    candidates.delete(candidate);
                    candidate = await prepareOpenCandidate(command.type === "revert" ? savePath() : file, kind);
                    if (revision !== candidates.get(candidate).revision) fail("INVALID_LIFECYCLE", "Work changed during preparation");
                }
                return {...activateCandidate(candidate, revision), ...(confirmation.saved && {confirmationSave: confirmation.saved})};
            }
            case "close": {
                const confirmation = await confirmWork(command);
                if (!confirmation.proceed) return {ok: true, changed: false, closed: false, canceled: true};
                closed = true; selectionCoordinator.reset(); publish();
                return {ok: true, changed: false, closed: true, ...(confirmation.saved && {confirmationSave: confirmation.saved})};
            }
            case "exportPng":
                requireUsable(); return {ok: true, changed: false, bytes: await renderer.exportPng(history.snapshot().state)};
        }
    }
    async function editCommand(command, resizeBase) {
        if (closed) fail("SESSION_CLOSED", "Session is closed");
        if (halfBlockCommands.includes(command.type)) return halfBlockCoordinator.execute(command);
        if (lineCommands.includes(command.type)) return lineCoordinator.execute(command);
        if (strokeCommands.includes(command.type)) {
            requireUsable();
            if (["beginFreehand", "beginColorize", "beginBlink", "beginReplace"].includes(command.type)) {
                selectionCoordinator.guard("stampEncoded");
                if (history.snapshot().rectangle) fail("RECTANGLE_ACTIVE", "Deselect before drawing");
            }
            return freehandCoordinator.execute(command);
        }
        selectionCoordinator.guard(command.type);
        if (command.type === "stampEncoded" && history.snapshot().rectangle) fail("RECTANGLE_ACTIVE", "Deselect the rectangle before stamping");
        if (selectionCommands.includes(command.type)) {
            requireUsable(); return selectionCoordinator.execute(command);
        }
        if (command.type === "select") { select(command.x, command.y); lastPlaced = null; publish(); return {ok: true, changed: false}; }
        if (command.type === "navigate") {
            const {dx = 0, dy = 0} = command;
            if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) !== 1) fail("INVALID_COMMAND", "Navigation requires one-cell direction");
            history.move(moveCursor(history.snapshot(), {type: dx ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up")}, profile));
            publish(); return {ok: true, changed: false};
        }
        requireUsable();
        if (command.type === "moveCursor") {
            history.move(moveCursor(history.snapshot(), command.action, profile));
            if (command.action.type === "point") lastPlaced = null;
            publish(); return {ok: true, changed: false};
        }
        if (command.type === "setTypingColors") {
            typingColors = captureColourSelection({fg: command.fg, bg: command.bg}); publish(); return {ok: true, changed: false};
        }
        if (command.type === "setEditMode") {
            if (!["overwrite", "insert"].includes(command.mode)) fail("INVALID_COMMAND", "Invalid edit mode");
            editMode = command.mode; publish(); return {ok: true, changed: false};
        }
        if (command.type === "setArtworkDisplay") {
            const {option} = command;
            const next = freeze(option === "pttStyle" ? {smoothAnsiArt: true, smoothText: true} :
                {...display, [option]: !display[option]});
            if (next.smoothAnsiArt === display.smoothAnsiArt && next.smoothText === display.smoothText) return {ok: true, changed: false};
            renderer.setDisplay(next);
            let painted;
            try { painted = await renderer.render(history.snapshot().state); }
            catch (error) { renderer.setDisplay(display); throw error; }
            display = next;
            publish(painted);
            return {ok: true, changed: false};
        }
        if (command.type === "dismissInputFeedback") {
            inputFeedback = freeze([]); publish(); return {ok: true, changed: false};
        }
        if (command.type === "reportInputFeedback") {
            if (!["IME_NOT_ENABLED", "INPUT_ROUTE_DISABLED"].includes(command.code)) fail("INVALID_COMMAND", "Unsupported input feedback");
            feedback([{code: command.code}]); publish(); return {ok: true, changed: false};
        }
        if (command.type === "undo" || command.type === "redo") {
            const available = command.type === "undo" ? history.canUndo() : history.canRedo();
            if (!available) return {ok: true, changed: false};
            const before = history.snapshot(), next = command.type === "undo" ? history.peekUndo() : history.peekRedo();
            const painted = await renderer.render(next.state);
            history[command.type]();
            publish();
            return {ok: true, changed: next !== before, render: painted};
        }
        let result, originalText, textBase, summary, placed;
        if (command.type === "applySplitColours") {
            const target = splitColourTarget();
            if (!target || command.revision !== target.revision) fail("STALE_INPUT", "The character changed. Reopen Split Colour Studio.");
            if (command.attrs.length !== target.width) fail("INVALID_COMMAND", "Colours must match character width");
            const before = history.snapshot();
            const operation = applyOperation(before.state, {type: "colors", x: target.x, y: target.y,
                ...(target.width === 2 ? {target: "split", attrs: command.attrs} : {target: "whole", ...command.attrs[0]})}, profile);
            if (!operation.transaction) return {ok: true, changed: false};
            const after = {...before, state: operation.state};
            result = {snapshot: after, transaction: {before, after}, diagnostics: []};
        } else if (command.type === "blockRuns" || command.type === "recolor") {
            const before = history.snapshot();
            if (command.type === "recolor" && !command.preview && command.revision !== revision) {
                fail("STALE_RECOLOR", "The editor changed after preview; preview the recolour again");
            }
            const plan = command.type === "blockRuns" ? planBlockRuns(before, command, resources) : planRecolor(before, command, profile);
            summary = plan.summary;
            if (command.preview || plan.state === before.state) return {ok: true, changed: false, ...summary};
            if (command.type === "blockRuns") result = wrapOperation(plan.state);
            else {
                const after = {...before, state: plan.state};
                result = {snapshot: after, transaction: {before, after}, diagnostics: []};
            }
        } else if (command.type === "resizeCanvas") {
            if (saving || freehandCoordinator.hasStroke() || halfBlockCoordinator.hasStroke() || lineCoordinator.hasLine()) fail("SESSION_BUSY", "Finish the active operation before resizing");
            const before = history.snapshot().state;
            if (resizeBase.epoch !== documentEpoch || resizeBase.state !== before) fail("STALE_RESIZE", "Artwork changed. Close Set Canvas Size and try again.");
            const state = resizeState(before, command.columns, command.rows, profile);
            if (state === before) return {ok: true, changed: false};
            result = wrapOperation(state);
        } else if (["commitText", "typeEncoded", "deleteText", "backspaceText", "enterText"].includes(command.type)) {
            let planned;
            if (command.type === "typeEncoded") {
                if (command.documentEpoch !== documentEpoch || command.profileHash !== profile.fingerprint) fail("STALE_INPUT", "Encoded input belongs to different document resources");
                planned = {type: "type", bytes: command.bytes, mode: command.mode || editMode, ...typingColors};
            } else if (command.type === "commitText") {
                if (!Number.isInteger(command.documentEpoch) || command.documentEpoch !== documentEpoch) fail("STALE_INPUT", "Input belongs to a different document activation");
                const prepared = prepareTextInput(command.text, profile);
                originalText = prepared.originalText;
                if (!prepared.ok) {
                    feedback(prepared.diagnostics, originalText); publish();
                    return {ok: false, changed: false, originalText, diagnostics: prepared.diagnostics,
                        error: {code: "CONTROL_INPUT_REJECTED", message: "Control characters are not committed text"}};
                }
                if (!prepared.tokens.length) return {ok: true, changed: false, originalText, diagnostics: freeze([])};
                planned = prepared.tokens.length === 1 && prepared.tokens[0].original === undefined ?
                    {type: "type", bytes: prepared.tokens[0].bytes, mode: editMode, ...typingColors} :
                    {type: "paste", tokens: prepared.tokens, originalText, mode: editMode, ...typingColors};
            } else planned = {type: {deleteText: "delete", backspaceText: "backspace", enterText: "enter"}[command.type], ...typingColors};
            result = planTextEdit(history.snapshot(), planned, profile);
            if (planned.type === "type") {
                if (!result.diagnostics.length) {
                    const {x, y} = history.snapshot().cursor;
                    placed = planned.bytes[0] === 32 ? null : {x, y, bytes: planned.bytes};
                }
                if (result.transaction && canPatchText(result.transaction.before.state)) textBase = result.transaction.before;
            }
        } else {
            let operationCommand = command;
            if (command.type === "stampEncoded") {
                if (command.documentEpoch !== documentEpoch || command.profileHash !== profile.fingerprint) fail("STALE_INPUT", "Stamp belongs to different document resources");
                const entry = profile.lookup(command.bytes);
                if (!entry) fail("UNSUPPORTED_CHARACTER", "Character is outside selected profile");
                if (!renderer.glyphStatus?.(command.bytes).available) fail("MISSING_GLYPH", "Pinned face cannot render the stamp character");
                operationCommand = {type: "place", x: command.x, y: command.y, bytes: command.bytes,
                    attrs: command.attrs || Array.from({length: entry.width}, () => ({fg: command.fg, bg: command.bg}))};
            }
            const operation = applyOperation(history.snapshot().state, operationCommand, profile);
            if (!operation.transaction) return {ok: true, changed: false};
            result = wrapOperation(operation.state);
        }
        validateEditorSnapshot(result.snapshot, profile);
        const painted = result.transaction ? await renderer.render(result.snapshot.state, textBase) : undefined;
        history.commit(result);
        if (placed !== undefined) lastPlaced = placed && {...placed, selection: history.snapshot().selection};
        // Install a dependent patch before the next queued edit can prepare one.
        feedback(result.diagnostics, originalText); publish(painted?.patch ? painted : undefined);
        return {ok: true, changed: !!result.transaction, ...(painted !== undefined ? {render: painted} : {}),
            diagnostics: result.diagnostics, ...summary, ...(originalText !== undefined ? {originalText} : {})};
    }
    function resultError(error) {
        return {ok: false, changed: false, closed: false, error: {code: error.code || "SESSION_ERROR", message: error.message,
            ...(Number.isInteger(error.offset) && error.offset >= 0 ? {offset: error.offset} : {})}};
    }
    function dispatch(command, expectedPreview) {
        let resizeBase;
        try {
            if (isProxy(command)) fail("INVALID_COMMAND", "Command must not be a proxy");
            const type = command && Object.getOwnPropertyDescriptor(command, "type");
            if (!type || !type.enumerable || !Object.hasOwn(type, "value")) fail("INVALID_COMMAND", "Command type must be an own data field");
            if (!allowed.has(type.value)) fail("UNSUPPORTED_COMMAND", "Unsupported experimental command");
            if (type.value === "blockRuns" || type.value === "recolor") command = structuredClone(command);
            if (saveCommands.includes(type.value)) {
                const {destination, chooseDestination, confirmOverwrite} = command;
                command = {type: type.value, destination, chooseDestination, confirmOverwrite};
            }
            if (type.value === "resizeCanvas") {
                const fields = Object.getOwnPropertyDescriptors(command);
                if (Reflect.ownKeys(fields).length !== 3 || ["columns", "rows"].some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_COMMAND", "Invalid resize fields");
                const {columns, rows} = command;
                validateDimensions(columns, rows);
                requireUsable();
                selectionCoordinator.guard(type.value);
                if (saving || destructivePending || freehandCoordinator.hasStroke() || halfBlockCoordinator.hasStroke() || lineCoordinator.hasLine()) fail("SESSION_BUSY", "Finish the active operation before resizing");
                resizeBase = {epoch: documentEpoch, state: history.snapshot().state};
                command = {type: type.value, columns, rows};
            }
            if (type.value === "setTypingColors") {
                if (![Object.prototype, null].includes(Object.getPrototypeOf(command))) fail("INVALID_COMMAND", "Invalid typing colour command");
                const fields = Object.getOwnPropertyDescriptors(command);
                if (Reflect.ownKeys(fields).length !== 3 || ["type", "fg", "bg"].some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_COMMAND", "Invalid typing colour fields");
                command = freeze({type:type.value, ...captureColourSelection({fg:fields.fg.value, bg:fields.bg.value})});
            }
            if (type.value === "applySplitColours") {
                const fields = Object.getOwnPropertyDescriptors(command);
                if (Reflect.ownKeys(fields).length !== 3 || ["revision", "attrs"].some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value")) ||
                    !Number.isSafeInteger(fields.revision.value)) fail("INVALID_COMMAND", "Invalid Split Colour Studio command");
                const attrs = fields.attrs.value;
                const width = !isProxy(attrs) && Array.isArray(attrs) ? attrs.length : 0;
                command = {type: type.value, revision: fields.revision.value, attrs: captureDrawingAttrs(attrs, width)};
            }
            if (type.value === "setArtworkDisplay") {
                const fields = Object.getOwnPropertyDescriptors(command);
                const option = fields.option?.value;
                if (Reflect.ownKeys(fields).length !== 2 || !fields.option?.enumerable ||
                    !["pttStyle", "smoothAnsiArt", "smoothText"].includes(option)) fail("INVALID_COMMAND", "Invalid artwork display option");
                command = {type: type.value, option};
            }
            if (halfBlockCommands.includes(type.value)) {
                command = halfBlockCoordinator.admit(captureHalfBlockCommand(command));
                if (!command) return Promise.resolve({ok: true, changed: false});
            }
            if (lineCommands.includes(type.value)) {
                command = lineCoordinator.admit(captureLineCommand(command));
                if (!command) return Promise.resolve({ok: true, changed: false});
            }
            if (selectionCommands.includes(type.value)) command = captureSelectionCommand(command, type.value);
            if (type.value === "typeEncoded") command = captureEncodedInput(command);
            if (strokeCommands.includes(type.value)) {
                command = captureStrokeCommand(command);
                requireUsable();
                if (["beginFreehand", "beginColorize", "beginBlink", "beginReplace"].includes(command.type)) {
                    if (halfBlockCoordinator.hasStroke()) fail("SESSION_BUSY", "Half Block owns artwork");
                    if (destructivePending) fail("SESSION_BUSY", "A destructive lifecycle action is pending");
                    selectionCoordinator.guard("stampEncoded");
                    if (history.snapshot().rectangle) fail("RECTANGLE_ACTIVE", "Deselect before drawing");
                }
                command = freehandCoordinator.admit(command);
                if (!command) return Promise.resolve({ok: true, changed: false});
            }
            if (type.value === "stampEncoded") {
                command = captureStampInput(command);
                requireUsable(); selectionCoordinator.guard(command.type);
                if (history.snapshot().rectangle) fail("RECTANGLE_ACTIVE", "Deselect the rectangle before stamping");
                if (command.documentEpoch !== documentEpoch || command.profileHash !== profile.fingerprint) fail("STALE_INPUT", "Stamp belongs to different document resources");
            }
        } catch (error) { return Promise.resolve(resultError(error)); }
        // Control changes keep a captured click's destination. Artwork commands
        // and destructive receipt revoke it immediately, before queue delivery.
        if (!["setTypingColors", "setEditMode", "dismissInputFeedback", "reportInputFeedback", ...saveCommands].includes(command.type)) cancelFill();
        if (!lineCommands.includes(command.type)) {
            if (lineCoordinator.snapshot()?.mode === 'half-block') {
                const finish = lineCoordinator.finishForCommand({retireReleased: ["open", "revert", "close", "setTypingColors"].includes(command.type)});
                edits = edits.then(() => finish);
            } else lineCoordinator.cancel();
        }
        if (!halfBlockCommands.includes(command.type) && halfBlockCoordinator.hasStroke()) {
            halfBlockCoordinator.stopAdmission({retireReleased: ["open", "revert"].includes(command.type)});
            edits = edits.then(() => halfBlockCoordinator.finish());
        }
        if (!strokeCommands.includes(command.type) && freehandCoordinator.hasStroke()) {
            freehandCoordinator.stopAdmission();
            edits = edits.then(() => freehandCoordinator.finish());
        }
        const destructive = ["new", "open", "revert", "close", "exportPng"].includes(command.type);
        if (destructive || saveCommands.includes(command.type)) {
            const priorEdits = edits;
            const admittedEpoch = documentEpoch;
            if (destructive) destructivePending++;
            const pending = lifecycle.then(async () => { await priorEdits; return lifecycleCommand(command, admittedEpoch); });
            lifecycle = pending.catch(() => undefined);
            return pending.catch(resultError).finally(() => { if (destructive) destructivePending--; });
        }
        if (destructivePending && !strokeCommands.includes(command.type)) return Promise.resolve(resultError(Object.assign(new Error("A destructive lifecycle action is pending"), {code: "SESSION_BUSY"})));
        const pending = edits.then(() => {
            // Renderer input can wait behind a cancel or another preview start.
            if (expectedPreview && (expectedPreview.documentEpoch !== documentEpoch ||
                expectedPreview.id !== selectionCoordinator.preview()?.id)) return {ok: true, changed: false};
            return editCommand(command, resizeBase);
        });
        edits = pending.catch(() => undefined);
        return pending.catch(resultError);
    }
    // Local tool transition only. Check the panel owner inside the edit queue,
    // immediately before the non-editing deselect can change selection context.
    function deselectForToolSwitch(ownsSelection) {
        const pending = edits.then(() => {
            if (destructivePending || !ownsSelection()) return {ok: false, changed: false};
            return editCommand({type: "deselect"});
        });
        edits = pending.catch(() => undefined);
        return pending.catch(resultError);
    }
    function prepareOpen(file, kind) {
        cancelFill();
        lineCoordinator.cancel();
        freehandCoordinator.stopAdmission();
        halfBlockCoordinator.stopAdmission({retireReleased: true});
        const pending = edits.then(() => { freehandCoordinator.finish(); halfBlockCoordinator.finish(); });
        edits = pending.catch(() => undefined);
        return lifecycle.then(async () => { await pending; return prepareOpenCandidate(file, kind); });
    }
    // Local click admission, not an IPC/native command. The callback checks the
    // captured input/panel owner without putting functions in the data command.
    function fillArtwork(request, inputAllowed) {
        let command, token, before, ownedHistory, ownedResources;
        function guard() {
            requireUsable();
            if (destructivePending) fail("SESSION_BUSY", "Document replacement is pending");
            if (typeof inputAllowed !== "function" || inputAllowed() !== true) fail("STALE_INPUT", "Fill input ownership changed");
            selectionCoordinator.guard("stampEncoded");
            if (history.snapshot().rectangle) fail("RECTANGLE_ACTIVE", "Deselect before filling");
            if (freehandCoordinator.hasStroke() || lineCoordinator.snapshot() || halfBlockCoordinator.hasStroke()) fail("SESSION_BUSY", "Another drawing gesture owns artwork");
            if (command.documentEpoch !== documentEpoch || command.profileHash !== profile.fingerprint) fail("STALE_INPUT", "Fill belongs to different document resources");
            if (token !== undefined && (token !== fillGeneration || history !== ownedHistory || resources !== ownedResources || history.snapshot() !== before)) fail("STALE_INPUT", "Artwork changed after Fill receipt");
        }
        try {
            command = captureFillInput(request);
            if (pendingFill) fail("SESSION_BUSY", "A Fill click is already pending");
            guard(); unitAt(history.snapshot().state, command.x, command.y);
            token = fillGeneration; before = history.snapshot(); ownedHistory = history; ownedResources = resources;
        } catch (error) { return Promise.resolve(resultError(error)); }
        const receipt = {}; pendingFill = receipt;
        const pending = edits.then(async () => {
            guard();
            const {refused, ...result} = planFill(before, command, profile);
            if (refused) {
                feedback(result.diagnostics); publish();
                return {ok: true, changed: false, refused: true, diagnostics: result.diagnostics};
            }
            if (!result.transaction) {
                if (result.diagnostics.length) { feedback(result.diagnostics); publish(); }
                return {ok: true, changed: false, ...(result.diagnostics.length ? {diagnostics:result.diagnostics} : {})};
            }
            const painted = await ownedResources.renderer.render(result.snapshot.state);
            guard();
            // Fill notices are local operation feedback, not text-input history
            // diagnostics. Keep the history admission contract unchanged.
            history.commit({...result, diagnostics: []});
            feedback(result.diagnostics); publish();
            return {ok: true, changed: true, render: painted, ...(result.diagnostics.length ? {diagnostics:result.diagnostics} : {})};
        });
        edits = pending.catch(() => undefined);
        return pending.catch(resultError).finally(() => { if (pendingFill === receipt) pendingFill = null; });
    }
    // Local artwork input only. The synchronous accept callback owns transient
    // panel/input admission, and commits its choice in the same turn as colours.
    // No renderer, history, cursor or selection operation is involved.
    function sampleArtwork(request, accept) {
        lineCoordinator.cancel();
        if (halfBlockCoordinator.hasStroke()) {
            halfBlockCoordinator.stopAdmission(); edits = edits.then(() => halfBlockCoordinator.finish());
        }
        function guard() {
            requireUsable();
            if (destructivePending) fail("SESSION_BUSY", "Document replacement is pending");
            if (selectionCoordinator.preview() || history.snapshot().rectangle) fail("INPUT_ROUTE_DISABLED", "Deselect before sampling");
            if (request.documentEpoch !== documentEpoch || request.profileHash !== profile.fingerprint) fail("STALE_INPUT", "Sample belongs to different document resources");
        }
        try {
            const fields = ["x", "y", "documentEpoch", "profileHash"];
            if (!request || Reflect.ownKeys(request).length !== fields.length || typeof accept !== "function") fail("INVALID_COMMAND", "Invalid sample request");
            const captured = {};
            for (const key of fields) {
                const d = Object.getOwnPropertyDescriptor(request, key);
                if (!d?.enumerable || !Object.hasOwn(d, "value")) fail("INVALID_COMMAND", "Sample fields must be own data fields");
                captured[key] = d.value;
            }
            if (!Number.isSafeInteger(captured.documentEpoch) || captured.documentEpoch < 0 || typeof captured.profileHash !== "string") fail("INVALID_COMMAND", "Invalid sample identity");
            request = Object.freeze(captured); guard(); unitAt(history.snapshot().state, request.x, request.y);
        } catch (error) { return Promise.resolve(resultError(error)); }
        if (freehandCoordinator.hasStroke()) {
            freehandCoordinator.stopAdmission(); edits = edits.then(() => freehandCoordinator.finish());
        }
        const pending = edits.then(() => {
            guard();
            const state = history.snapshot().state, unit = unitAt(state, request.x, request.y);
            if (!renderer.glyphStatus?.(unit.bytes).available) fail("MISSING_GLYPH", "Pinned face cannot render the sampled character");
            const owner = unit.y * state.columns + unit.x;
            const attrs = state.cells.slice(owner, owner + unit.width).map(({fg, bg}) => ({fg, bg}));
            const sample = freeze({bytes: [...unit.bytes], profileHash: profile.fingerprint, attrs});
            if (accept(sample) !== true) fail("STALE_INPUT", "Sample input or panel ownership changed");
            typingColors = freeze({...attrs[0]}); publish(); return {ok: true, changed: false};
        });
        edits = pending.catch(() => undefined); return pending.catch(resultError);
    }
    function previewHalfBlock(request) { return halfBlockCoordinator.preview(captureHalfBlockPreview(request)); }
    return Object.freeze({dispatch, deselectForToolSwitch, prepareOpen, sampleArtwork, fillArtwork, previewHalfBlock, splitColourTarget,
        previewBlocksPath: halfBlockCoordinator.previewPath, snapshot, activeResources,
        beginArtworkGroup: () => history.beginGroup(), revision: () => revision,
        async activate(candidate) {
        cancelFill();
        lineCoordinator.cancel();
        if (closed || history.isDirty() || freehandCoordinator.hasStroke() || halfBlockCoordinator.hasStroke() || saving || destructivePending) fail("INVALID_LIFECYCLE", "Direct activation is allowed only for an idle clean session");
        const priorEdits = edits;
        destructivePending++;
        const pending = lifecycle.then(async () => {
            await priorEdits;
            if (closed || history.isDirty() || freehandCoordinator.hasStroke() || halfBlockCoordinator.hasStroke() || saving) fail("INVALID_LIFECYCLE", "Work changed before direct activation");
            return activateCandidate(candidate);
        });
        lifecycle = pending.catch(() => undefined);
        try { return await pending; } finally { destructivePending--; }
    }});
}
module.exports = {createSession};
