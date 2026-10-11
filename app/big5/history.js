const {fail, freeze, hash} = require("./util");
const {validateState} = require("./model");

function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
    return value;
}
function stateIdentity(state) { return hash(JSON.stringify(canonical(state))); }

function createHistory(initial) {
    validateState(initial);
    let state = freeze(structuredClone(initial));
    let saved = stateIdentity(state);
    const undos = [], redos = [];
    return Object.freeze({
        snapshot: () => state,
        peekUndo: () => undos.length ? undos[undos.length - 1].before : state,
        peekRedo: () => redos.length ? redos[redos.length - 1].after : state,
        canUndo: () => undos.length > 0,
        canRedo: () => redos.length > 0,
        isDirty(candidate = state) { validateState(candidate); return stateIdentity(candidate) !== saved; },
        markSaved(snapshot) { saved = stateIdentity(snapshot); },
        commit(result) {
            if (!result || !result.state) fail("INVALID_TRANSACTION", "Missing transaction state");
            const transaction = result.transaction;
            if (!transaction) {
                if (stateIdentity(result.state) !== stateIdentity(state)) fail("INVALID_TRANSACTION", "A changed state needs a transaction");
                return state;
            }
            if (stateIdentity(transaction.before) !== stateIdentity(state) || stateIdentity(transaction.after) !== stateIdentity(result.state)) fail("INVALID_TRANSACTION", "Stale or inconsistent transaction");
            validateState(result.state);
            if (stateIdentity(result.state) === stateIdentity(state)) return state;
            const next = freeze(structuredClone(result.state));
            undos.push({before: state, after: next});
            redos.length = 0;
            state = next;
            return state;
        },
        undo() {
            const transaction = undos.pop();
            if (transaction) { redos.push(transaction); state = transaction.before; }
            return state;
        },
        redo() {
            const transaction = redos.pop();
            if (transaction) { undos.push(transaction); state = transaction.after; }
            return state;
        }
    });
}
module.exports = {createHistory};
