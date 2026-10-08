const path = require("node:path");
const {isDeepStrictEqual} = require("node:util");
const {createBlank, validateState, unitAt} = require("./model");
const {createHistory} = require("./history");
const {applyOperation} = require("./operations");
const {importAnsi} = require("./import");
const {decodeProject} = require("./project");
const {fail, freeze, readBounded} = require("./util");

function createSession({profile, rendering, renderer, io, notify = () => {}, defaultBundle, resolveBundle}) {
    let configuredDefault = defaultBundle || Object.freeze({profile, rendering, renderer});
    let legacyPreparationBundle = configuredDefault;
    ({profile, rendering, renderer} = configuredDefault);
    let resources = Object.freeze({profile, rendering, renderer}), revision = 0;
    let history = createHistory(createBlank({columns: 80, rows: 23, profile, rendering}));
    let sourcePath = null, projectPath = null, selection = freeze({x: 0, y: 0, half: 0});
    let blockedReasons = freeze([]), saving = false, closed = false, destructivePending = 0;
    let lifecycle = Promise.resolve(), edits = Promise.resolve();
    const candidates = new WeakMap();
    const allowed = new Set(["open", "revert", "save", "saveAs", "close", "exportPng", "undo", "redo", "place", "replace", "colors", "select", "navigate", "resolveResources"]);
    const snapshot = () => Object.freeze({state: history.snapshot(), sourcePath, projectPath, selection,
        blockedReasons, saving, closed, dirty: history.isDirty(), canUndo: history.canUndo(), canRedo: history.canRedo()});
    const publish = () => { revision++; notify(snapshot()); };
    const activeResources = () => resources;
    const codecResources = bundle => bundle && ({profile: bundle.profile,
        font: bundle.font || {fontHash: bundle.rendering.fontHash, faceIndex: bundle.rendering.faceIndex},
        runtimeFingerprint: bundle.rendering.runtimeFingerprint});
    function validateResources(state, bundle, legacyResources) {
        if (!bundle?.profile || !bundle.renderer || typeof bundle.renderer.render !== "function" || !bundle.rendering) fail("RESOURCE_MISMATCH", "Incomplete project resources");
        const decoded = decodeProject(Buffer.from(JSON.stringify({format: "moeB5ius-experiment", version: 1, state})), () => legacyResources || codecResources(bundle));
        const normalize = value => ({...value, palette: value.palette?.map(color => color.toLowerCase())});
        if (decoded.blockedReasons.length || !isDeepStrictEqual(normalize(state.rendering), normalize(bundle.rendering))) fail("RESOURCE_MISMATCH", "Exact project resources are still unavailable or incompatible");
        validateState(state, bundle.profile);
    }
    function requireUsable() {
        if (closed) fail("SESSION_CLOSED", "Session is closed");
        if (blockedReasons.length) fail("SESSION_BLOCKED", "Required project resources are unavailable or incompatible");
    }
    function select(x, y) {
        const unit = unitAt(history.snapshot(), x, y);
        selection = freeze({x: unit.x, y: unit.y, half: x - unit.x});
    }
    async function prepareOpen(file, kind) {
        if (closed) fail("SESSION_CLOSED", "Session is closed");
        const preparedRevision = revision;
        if (!["project", "ansi"].includes(kind) || typeof file !== "string") fail("INVALID_COMMAND", "Open requires a path and explicit project/ansi kind");
        const selected = path.resolve(file);
        let bundle = kind === "ansi" ? configuredDefault : resources || (!defaultBundle && !resolveBundle ? legacyPreparationBundle : null);
        const opened = kind === "project" ? await io.open(selected, resolveBundle ? {resolveResources: async state => {
            bundle = await resolveBundle(state);
            return codecResources(bundle);
        }} : undefined) : {state: importAnsi(await readBounded(selected, 2 * 1024 * 1024), bundle.profile, bundle.rendering), blockedReasons: []};
        if (!opened.blockedReasons.length) {
            if (resolveBundle || defaultBundle) validateResources(opened.state, bundle);
            else validateState(opened.state, bundle?.profile);
            if (!bundle) fail("RESOURCE_MISMATCH", "No usable candidate renderer");
        }
        const candidate = Object.freeze({state: opened.state, blockedReasons: freeze([...opened.blockedReasons]),
            resources: opened.blockedReasons.length ? null : Object.freeze({profile: bundle.profile, rendering: bundle.rendering, renderer: bundle.renderer}),
            sourcePath: kind === "ansi" ? selected : null, projectPath: kind === "project" ? selected : null,
            render: opened.blockedReasons.length ? null : await bundle.renderer.render(opened.state)});
        candidates.set(candidate, {revision: preparedRevision, bundle});
        return candidate;
    }
    function activateCandidate(candidate, expectedRevision = candidates.get(candidate)?.revision) {
        if (!candidates.has(candidate)) fail("INVALID_CANDIDATE", "Activation requires a prepared candidate");
        if (closed || revision !== expectedRevision) fail("INVALID_LIFECYCLE", "Work changed after candidate preparation");
        if (candidate.resources && (resolveBundle || defaultBundle)) validateResources(candidate.state, candidates.get(candidate).bundle);
        candidates.delete(candidate);
        history = createHistory(candidate.state); sourcePath = candidate.sourcePath; projectPath = candidate.projectPath;
        blockedReasons = candidate.blockedReasons; selection = freeze({x: 0, y: 0, half: 0});
        resources = candidate.resources;
        profile = resources?.profile; rendering = resources?.rendering; renderer = resources?.renderer;
        publish();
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
        if (!history.isDirty()) return {proceed: true, saved: false};
        const choice = command.confirm ? await command.confirm(snapshot()) : "cancel";
        if (choice === "discard") return {proceed: true, saved: false};
        if (choice !== "save") return {proceed: false, saved: false};
        const saved = await saveActive({...command, destination: undefined});
        return {proceed: !saved.canceled && !history.isDirty(), saved: !saved.canceled};
    }
    async function lifecycleCommand(command) {
        if (closed) fail("SESSION_CLOSED", "Session is closed");
        switch (command.type) {
            case "resolveResources": {
                if (!blockedReasons.length) fail("INVALID_LIFECYCLE", "Resource resolution is only for a blocked project");
                const state = history.snapshot();
                const bundle = command.bundle || {profile: command.resources?.profile, rendering: state.rendering, renderer: command.renderer};
                if (!command.bundle && !command.io) fail("RESOURCE_MISMATCH", "Legacy recovery requires project I/O");
                validateResources(state, bundle, command.bundle ? undefined : command.resources);
                const validated = {profile: bundle.profile, rendering: bundle.rendering, renderer: bundle.renderer};
                const painted = await validated.renderer.render(state);
                if (bundle.profile !== validated.profile || bundle.rendering !== validated.rendering || bundle.renderer !== validated.renderer) fail("RESOURCE_MISMATCH", "Recovery resources changed while painting");
                validateResources(state, validated, command.bundle ? undefined : command.resources);
                resources = Object.freeze(validated);
                ({profile, rendering, renderer} = resources);
                if (!command.bundle && !defaultBundle && !resolveBundle) {
                    io = command.io;
                    // Preserve the old injected recovery contract only for old callers.
                    configuredDefault = resources;
                    legacyPreparationBundle = resources;
                }
                blockedReasons = freeze([]); publish(); return {ok: true, changed: false, render: painted};
            }
            case "save": case "saveAs": return saveActive(command);
            case "open": case "revert": {
                const file = command.type === "revert" ? projectPath : command.path;
                if (!file) fail("NO_PROJECT", "No saved project to revert");
                const kind = command.type === "revert" ? "project" : command.kind;
                let candidate = await prepareOpen(file, kind);
                if (revision !== candidates.get(candidate).revision) fail("INVALID_LIFECYCLE", "Work changed during preparation");
                const confirmation = await confirmWork(command);
                if (!confirmation.proceed) return {ok: true, changed: false, canceled: true};
                // Save may replace this project's backing file (including aliases
                // and a new document's chosen destination). Re-read and repaint
                // before activation; failure retains the legitimate saved work.
                if (confirmation.saved && kind === "project") {
                    candidates.delete(candidate);
                    candidate = await prepareOpen(file, kind);
                    if (revision !== candidates.get(candidate).revision) fail("INVALID_LIFECYCLE", "Work changed during preparation");
                }
                return activateCandidate(candidate, revision);
            }
            case "close": {
                if (!(await confirmWork(command)).proceed) return {ok: true, changed: false, closed: false, canceled: true};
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
    return Object.freeze({dispatch, prepareOpen, snapshot, activeResources, async activate(candidate) {
        if (closed || history.isDirty() || saving || destructivePending) fail("INVALID_LIFECYCLE", "Direct activation is allowed only for an idle clean session");
        const priorEdits = edits;
        destructivePending++;
        const pending = lifecycle.then(async () => {
            await priorEdits;
            if (closed || history.isDirty() || saving) fail("INVALID_LIFECYCLE", "Work changed before direct activation");
            return activateCandidate(candidate);
        });
        lifecycle = pending.catch(() => undefined);
        try { return await pending; } finally { destructivePending--; }
    }});
}
module.exports = {createSession};
