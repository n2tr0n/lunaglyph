"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail, freeze} = require("./util");
const {validateEditorSnapshot} = require("./edit-cursor");
const {createHistory} = require("./history");

function copy(value) {
    try { return structuredClone(value); }
    catch { fail("INVALID_TRANSACTION", "Transaction data cannot be cloned"); }
}
function keysOnly(value, allowed) {
    if (!value || typeof value !== "object" || Array.isArray(value) || Reflect.ownKeys(value).some(key => typeof key !== "string" || !allowed.includes(key))) fail("INVALID_TRANSACTION", "Malformed edit result");
}
function validateDiagnostics(diagnostics, snapshot) {
    if (!Array.isArray(diagnostics) || Reflect.ownKeys(diagnostics).some(key => key !== "length" && (!/^(0|[1-9]\d*)$/.test(String(key)) || Number(key) >= diagnostics.length))) fail("INVALID_TRANSACTION", "Malformed diagnostics");
    const codes = ["CHARACTER_WONT_FIT", "ROW_END", "BOTTOM_TRUNCATION", "SUBSTITUTED_INPUT"];
    for (let i = 0; i < diagnostics.length; i++) {
        if (!Object.hasOwn(diagnostics, i)) fail("INVALID_TRANSACTION", "Sparse diagnostics");
        const item = diagnostics[i];
        keysOnly(item, ["code", "tokenIndex", "original", "x", "y"]);
        const maxX = item.code === "BOTTOM_TRUNCATION" ? snapshot.state.columns : snapshot.state.columns - 1;
        if (!codes.includes(item.code) || !Number.isInteger(item.x) || item.x < 0 || item.x > maxX || !Number.isInteger(item.y) || item.y < 0 || item.y >= snapshot.state.rows) fail("INVALID_TRANSACTION", "Malformed diagnostic");
        if (Object.hasOwn(item, "tokenIndex") && (!Number.isInteger(item.tokenIndex) || item.tokenIndex < 0)) fail("INVALID_TRANSACTION", "Malformed diagnostic token index");
        if (Object.hasOwn(item, "original") && (typeof item.original !== "string" || !item.original.length)) fail("INVALID_TRANSACTION", "Malformed diagnostic source");
        const hasIndex = Object.hasOwn(item, "tokenIndex"), hasOriginal = Object.hasOwn(item, "original");
        if ((item.code === "SUBSTITUTED_INPUT" && (!hasIndex || !hasOriginal)) || (item.code !== "SUBSTITUTED_INPUT" && hasOriginal)) fail("INVALID_TRANSACTION", "Incomplete substitution diagnostic");
    }
}
function sameDocument(a, b) { return isDeepStrictEqual(a.state, b.state); }
function copySnapshot(snapshot, profile) {
    validateEditorSnapshot(snapshot, profile);
    const cloned = copy(snapshot);
    if (!Object.hasOwn(cloned, "rectangle")) cloned.rectangle = null;
    validateEditorSnapshot(cloned, profile);
    return cloned;
}

function createEditHistory(initial, profile) {
    // Only detached, validated snapshots frozen here belong to this instance.
    // Caller-provided objects (even frozen ones) must always be revalidated.
    const owned = new WeakSet();
    let dirtyCache = new WeakMap();
    function own(snapshot) {
        freeze(snapshot);
        owned.add(snapshot);
        return snapshot;
    }
    let current = own(copySnapshot(initial, profile));
    const history = createHistory(current.state);
    const contexts = [];
    const redoContexts = [];
    return Object.freeze({
        snapshot: () => current,
        peekUndo: () => history.canUndo() ? freeze(copySnapshot(contexts[contexts.length - 1].before, profile)) : current,
        peekRedo: () => history.canRedo() ? freeze(copySnapshot(redoContexts[redoContexts.length - 1].after, profile)) : current,
        isDirty(candidate = current) {
            if (owned.has(candidate) && dirtyCache.has(candidate)) return dirtyCache.get(candidate);
            validateEditorSnapshot(candidate, profile);
            const dirty = history.isDirty(candidate.state);
            if (owned.has(candidate)) dirtyCache.set(candidate, dirty);
            return dirty;
        },
        canUndo: () => history.canUndo(),
        canRedo: () => history.canRedo(),
        move(snapshot) {
            const next = copySnapshot(snapshot, profile);
            if (!sameDocument(next, current)) fail("INVALID_TRANSACTION", "Cannot move to a different document");
            current = own(next);
            return current;
        },
        commit(result) {
            keysOnly(result, ["snapshot", "transaction", "diagnostics", "originalText"]);
            if (!Object.hasOwn(result, "snapshot") || !Object.hasOwn(result, "transaction") || !Object.hasOwn(result, "diagnostics") || (Object.hasOwn(result, "originalText") && typeof result.originalText !== "string")) fail("INVALID_TRANSACTION", "Malformed edit result");
            const next = copySnapshot(result.snapshot, profile);
            validateDiagnostics(result.diagnostics, next);
            let meta = null;
            if (result.transaction === null) {
                if (!sameDocument(next, current)) fail("INVALID_TRANSACTION", "A changed state needs a transaction");
            } else {
                const transaction = result.transaction;
                if (!transaction || typeof transaction !== "object" || Reflect.ownKeys(transaction).length !== 2 || !Object.hasOwn(transaction, "before") || !Object.hasOwn(transaction, "after")) fail("INVALID_TRANSACTION", "Malformed transaction");
                const before = copySnapshot(transaction.before, profile), after = copySnapshot(transaction.after, profile);
                if (!isDeepStrictEqual(before, current) || !isDeepStrictEqual(after, next) || sameDocument(before, after)) fail("INVALID_TRANSACTION", "Stale or inconsistent transaction");
                meta = {before: own(before), after: own(after)};
            }
            const stateResult = {state: next.state, transaction: meta ? {before: current.state, after: next.state} : null};
            history.commit(stateResult);
            if (meta) { contexts.push(meta); redoContexts.length = 0; }
            current = own(next);
            return current;
        },
        undo() {
            if (history.canUndo()) {
                const meta = contexts.pop();
                history.undo();
                redoContexts.push(meta);
                current = meta.before;
            }
            return current;
        },
        redo() {
            if (history.canRedo()) {
                const meta = redoContexts.pop();
                history.redo();
                contexts.push(meta);
                current = meta.after;
            }
            return current;
        },
        markSaved(snapshot) {
            history.markSaved(copySnapshot(snapshot, profile).state);
            // A completed save may refer to an older snapshot, not current.
            // Replace only after success; every cached answer used the old checkpoint.
            dirtyCache = new WeakMap();
        }
    });
}
module.exports = {createEditHistory};
