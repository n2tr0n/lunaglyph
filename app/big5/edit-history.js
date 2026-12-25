"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail, freeze} = require("./util");
const {validateEditorSnapshot} = require("./edit-cursor");
const {captureState} = require("./model");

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
    const cloned = {...copy({...snapshot, state: null}), state: captureState(snapshot.state, profile)};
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
    function admit(snapshot, memo) {
        if (owned.has(snapshot)) return snapshot;
        if (memo?.has(snapshot)) return memo.get(snapshot);
        const next = copySnapshot(snapshot, profile);
        memo?.set(snapshot, next);
        return next;
    }
    function contextOnly(next) {
        return own(next.state === current.state ? next : {...next, state: current.state});
    }
    let current = own(copySnapshot(initial, profile));
    let saved = current.state;
    const undos = [], redos = [];
    return Object.freeze({
        snapshot: () => current,
        peekUndo: () => undos.length ? undos[undos.length - 1].before : current,
        peekRedo: () => redos.length ? redos[redos.length - 1].after : current,
        isDirty(candidate = current) {
            const isOwned = owned.has(candidate);
            if (!isOwned) validateEditorSnapshot(candidate, profile, true);
            const {state} = candidate;
            if (isOwned && dirtyCache.has(state)) return dirtyCache.get(state);
            const dirty = !isDeepStrictEqual(state, saved);
            if (isOwned) dirtyCache.set(state, dirty);
            return dirty;
        },
        canUndo: () => undos.length > 0,
        canRedo: () => redos.length > 0,
        beginGroup() {
            const start = undos.length;
            const before = current;
            return () => {
                if (undos.length > start) {
                    undos.splice(start, undos.length - start, {before, after: current});
                }
            };
        },
        move(snapshot) {
            const next = admit(snapshot);
            if (!sameDocument(next, current)) fail("INVALID_TRANSACTION", "Cannot move to a different document");
            current = contextOnly(next);
            return current;
        },
        commit(result) {
            keysOnly(result, ["snapshot", "transaction", "diagnostics", "originalText"]);
            const {snapshot, transaction, diagnostics, originalText} = result;
            if (!Object.hasOwn(result, "snapshot") || !Object.hasOwn(result, "transaction") || !Object.hasOwn(result, "diagnostics") || (Object.hasOwn(result, "originalText") && typeof originalText !== "string")) fail("INVALID_TRANSACTION", "Malformed edit result");
            const memo = new Map(), next = admit(snapshot, memo);
            validateDiagnostics(diagnostics, next);
            if (transaction === null) {
                if (!sameDocument(next, current)) fail("INVALID_TRANSACTION", "A changed state needs a transaction");
                current = contextOnly(next);
            } else {
                if (!transaction || typeof transaction !== "object" || Reflect.ownKeys(transaction).length !== 2 || !Object.hasOwn(transaction, "before") || !Object.hasOwn(transaction, "after")) fail("INVALID_TRANSACTION", "Malformed transaction");
                const {before: beforeInput, after: afterInput} = transaction;
                const before = admit(beforeInput, memo), after = admit(afterInput, memo);
                if (!isDeepStrictEqual(before, current) || !isDeepStrictEqual(after, next) || sameDocument(before, after)) fail("INVALID_TRANSACTION", "Stale or inconsistent transaction");
                const accepted = own(next);
                undos.push({before: current, after: accepted});
                redos.length = 0;
                current = accepted;
            }
            return current;
        },
        undo() {
            if (undos.length) {
                const meta = undos.pop();
                redos.push(meta);
                current = meta.before;
            }
            return current;
        },
        redo() {
            if (redos.length) {
                const meta = redos.pop();
                undos.push(meta);
                current = meta.after;
            }
            return current;
        },
        markSaved(snapshot) {
            const next = admit(snapshot);
            saved = next.state;
            // A completed save may refer to an older snapshot, not current.
            // Replace only after success; every cached answer used the old checkpoint.
            dirtyCache = new WeakMap();
        }
    });
}
module.exports = {createEditHistory};
