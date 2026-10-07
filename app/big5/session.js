const path = require("node:path");
const {createBlank, validateState, unitAt} = require("./model");
const {createHistory} = require("./history");
const {applyOperation} = require("./operations");
const {importAnsi} = require("./import");
const {decodeProject} = require("./project");
const {fail, freeze, readBounded} = require("./util");

function createSession({profile, rendering, renderer, io, notify = () => {}}) {
    let history = createHistory(createBlank({columns: 80, rows: 23, profile, rendering}));
    let sourcePath = null, projectPath = null, selection = freeze({x: 0, y: 0, half: 0});
    let blockedReasons = freeze([]), saving = false, closed = false, destructivePending = 0;
    let lifecycle = Promise.resolve(), edits = Promise.resolve();
    const candidates = new WeakSet();
    const allowed = new Set(["open", "revert", "save", "saveAs", "close", "exportPng", "undo", "redo", "place", "replace", "colors", "select", "navigate", "resolveResources"]);
    const snapshot = () => Object.freeze({state: history.snapshot(), sourcePath, projectPath, selection,
        blockedReasons, saving, closed, dirty: history.isDirty(), canUndo: history.canUndo(), canRedo: history.canRedo()});
    const publish = () => notify(snapshot());
    function requireUsable() {
        if (closed) fail("SESSION_CLOSED", "Session is closed");
        if (blockedReasons.length) fail("SESSION_BLOCKED", "Required project resources are unavailable or incompatible");
    }
    function select(x, y) {
        const unit = unitAt(history.snapshot(), x, y);
        selection = freeze({x: unit.x, y: unit.y, half: x - unit.x});
    }
    async function prepareOpen(file, kind) {
        if (!["project", "ansi"].includes(kind) || typeof file !== "string") fail("INVALID_COMMAND", "Open requires a path and explicit project/ansi kind");
        const selected = path.resolve(file);
        const opened = kind === "project" ? await io.open(selected) : {state: importAnsi(await readBounded(selected, 2 * 1024 * 1024), profile, rendering), blockedReasons: []};
        validateState(opened.state, opened.blockedReasons.length ? undefined : profile);
        const candidate = Object.freeze({state: opened.state, blockedReasons: freeze([...opened.blockedReasons]),
            sourcePath: kind === "ansi" ? selected : null, projectPath: kind === "project" ? selected : null,
            render: opened.blockedReasons.length ? null : await renderer.render(opened.state)});
        candidates.add(candidate);
        return candidate;
    }
    function activateCandidate(candidate) {
        if (!candidates.has(candidate)) fail("INVALID_CANDIDATE", "Activation requires a prepared candidate");
        candidates.delete(candidate);
        history = createHistory(candidate.state); sourcePath = candidate.sourcePath; projectPath = candidate.projectPath;
        blockedReasons = candidate.blockedReasons; selection = freeze({x: 0, y: 0, half: 0}); publish();
        return {ok: true, changed: true, render: candidate.render, blockedReasons};
    }
    async function saveActive(command) {
        requireUsable();
        const destination = command.destination !== undefined ? command.destination :
            (command.type === "saveAs" ? null : projectPath) || (command.chooseDestination ? await command.chooseDestination() : null);
        if (!destination) return {ok: true, changed: false, canceled: true};
        const state = history.snapshot();
        saving = true; publish();
        try {
            const saved = await io.save({state, profile, destination, sourcePath});
            history.markSaved(saved.savedState); projectPath = saved.path;
            return {ok: true, changed: false, savedState: saved.savedState, path: saved.path};
        } finally { saving = false; publish(); }
    }
    async function confirmWork(command) {
        if (!history.isDirty()) return true;
        const choice = command.confirm ? await command.confirm(snapshot()) : "cancel";
        if (choice === "discard") return true;
        if (choice !== "save") return false;
        const saved = await saveActive({...command, destination: undefined});
        return !saved.canceled && !history.isDirty();
    }
    async function lifecycleCommand(command) {
        if (closed) fail("SESSION_CLOSED", "Session is closed");
        switch (command.type) {
            case "resolveResources": {
                if (!blockedReasons.length) fail("INVALID_LIFECYCLE", "Resource resolution is only for a blocked project");
                const resolved = decodeProject(Buffer.from(JSON.stringify({format: "moeB5ius-experiment", version: 1, state: history.snapshot()})), () => command.resources);
                if (resolved.blockedReasons.length || !command.renderer || !command.io) fail("RESOURCE_MISMATCH", "Exact project resources are still unavailable or incompatible");
                const painted = await command.renderer.render(resolved.state);
                profile = command.resources.profile; renderer = command.renderer; io = command.io;
                rendering = resolved.state.rendering;
                blockedReasons = freeze([]); publish(); return {ok: true, changed: false, render: painted};
            }
            case "save": case "saveAs": return saveActive(command);
            case "open": case "revert": {
                const file = command.type === "revert" ? projectPath : command.path;
                if (!file) fail("NO_PROJECT", "No saved project to revert");
                const candidate = await prepareOpen(file, command.type === "revert" ? "project" : command.kind);
                if (!await confirmWork(command)) return {ok: true, changed: false, canceled: true};
                return activateCandidate(candidate);
            }
            case "close": {
                if (!await confirmWork(command)) return {ok: true, changed: false, closed: false, canceled: true};
                closed = true; publish(); return {ok: true, changed: false, closed: true};
            }
            case "exportPng":
                requireUsable(); return {ok: true, changed: false, bytes: await renderer.exportPng(history.snapshot())};
        }
    }
    async function editCommand(command) {
        if (closed) fail("SESSION_CLOSED", "Session is closed");
        if (command.type === "select") { select(command.x, command.y); publish(); return {ok: true, changed: false}; }
        if (command.type === "navigate") {
            const {dx = 0, dy = 0} = command;
            if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) !== 1) fail("INVALID_COMMAND", "Navigation requires one-cell direction");
            const state = history.snapshot(), unit = unitAt(state, selection.x, selection.y);
            const x = Math.max(0, Math.min(state.columns - 1, selection.x + (dx > 0 ? unit.width : dx)));
            const y = Math.max(0, Math.min(state.rows - 1, selection.y + dy));
            select(x, y); publish(); return {ok: true, changed: false};
        }
        requireUsable();
        if (command.type === "undo" || command.type === "redo") {
            const available = command.type === "undo" ? history.canUndo() : history.canRedo();
            if (!available) return {ok: true, changed: false};
            const before = history.snapshot(), next = command.type === "undo" ? history.peekUndo() : history.peekRedo();
            const painted = await renderer.render(next);
            history[command.type]();
            select(selection.x, selection.y); publish();
            return {ok: true, changed: next !== before, render: painted};
        }
        const result = applyOperation(history.snapshot(), command, profile);
        if (!result.transaction) return {ok: true, changed: false};
        const painted = await renderer.render(result.state);
        history.commit(result); select(selection.x, selection.y); publish();
        return {ok: true, changed: true, render: painted};
    }
    function resultError(error) {
        return {ok: false, changed: false, closed: false, error: {code: error.code || "SESSION_ERROR", message: error.message,
            ...(Number.isInteger(error.offset) && error.offset >= 0 ? {offset: error.offset} : {})}};
    }
    function dispatch(command) {
        if (!command || !allowed.has(command.type)) return Promise.resolve(resultError(Object.assign(new Error("Unsupported experimental command"), {code: "UNSUPPORTED_COMMAND"})));
        const destructive = ["open", "revert", "close", "exportPng", "resolveResources"].includes(command.type);
        if (destructive || ["save", "saveAs"].includes(command.type)) {
            const priorEdits = edits;
            if (destructive) destructivePending++;
            const pending = lifecycle.then(async () => { await priorEdits; return lifecycleCommand(command); });
            lifecycle = pending.catch(() => undefined);
            return pending.catch(resultError).finally(() => { if (destructive) destructivePending--; });
        }
        if (destructivePending) return Promise.resolve(resultError(Object.assign(new Error("A destructive lifecycle action is pending"), {code: "SESSION_BUSY"})));
        const pending = edits.then(() => editCommand(command));
        edits = pending.catch(() => undefined);
        return pending.catch(resultError);
    }
    return Object.freeze({dispatch, prepareOpen, snapshot, async activate(candidate) {
        if (closed || history.isDirty() || saving || destructivePending) fail("INVALID_LIFECYCLE", "Direct activation is allowed only for an idle clean session");
        await edits;
        if (closed || history.isDirty() || saving || destructivePending) fail("INVALID_LIFECYCLE", "Work changed before direct activation");
        return activateCandidate(candidate);
    }});
}
module.exports = {createSession};
