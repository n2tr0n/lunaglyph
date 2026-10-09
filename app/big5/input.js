function formFocused(target) { return !!target?.closest?.("input,select,textarea,button,[contenteditable='true']"); }
function cellFromPointer(event, element, state) {
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = Math.floor((event.clientX - rect.left) * state.columns / rect.width);
    const y = Math.floor((event.clientY - rect.top) * state.rows / rect.height);
    return x >= 0 && y >= 0 && x < state.columns && y < state.rows ? {x, y} : null;
}
function bindInput({element, snapshot, command}) {
    element.tabIndex = 0;
    const sink = document.createElement("textarea");
    sink.id = "big5-text-input"; sink.dataset.big5InputOwned = "true";
    sink.setAttribute("aria-label", "Big5 artwork committed text input");
    sink.spellcheck = false;
    for (const attribute of ["autocorrect", "autocomplete", "autocapitalize"]) sink.setAttribute(attribute, "off");
    document.body.appendChild(sink);
    let arm = null, pending = null, compositionActive = false, quarantined = false, disposed = false;
    const ownsFocus = target => !disposed && target === sink;
    const focused = () => ownsFocus(document.activeElement);
    const clear = () => { arm = null; pending = null; sink.value = ""; };
    const report = code => command({type: "reportInputFeedback", code});
    const reject = event => { if (event.cancelable) event.preventDefault(); clear(); };
    const click = event => {
        if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey) return;
        const cell = cellFromPointer(event, element, snapshot().state);
        if (cell) {
            event.preventDefault(); command({type: "moveCursor", action: {type: "point", ...cell}});
            sink.focus({preventScroll: true});
        }
    };
    const key = event => {
        if (formFocused(event.target) && !ownsFocus(event.target)) return;
        if (formFocused(document.activeElement) && !ownsFocus(document.activeElement)) return;
        clear();
        if (compositionActive || event.isComposing || event.keyCode === 229 || ["Dead", "Process", "Unidentified"].includes(event.key)) return;
        // Undo/save shortcuts are menu-owned in the real app. The controller's
        // single synthetic/renderer key route handles events not intercepted there.
        if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "z") {
            event.preventDefault(); command({type: event.shiftKey ? "redo" : "undo"});
            return;
        }
        if (!ownsFocus(event.target) || !focused() || event.altKey || event.ctrlKey || event.metaKey) return;
        const action = {ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", Home: "home", End: "end"}[event.key];
        if (action) { event.preventDefault(); command({type: "moveCursor", action: {type: action}}); }
        else if (["Delete", "Backspace", "Enter"].includes(event.key)) {
            event.preventDefault(); command({type: {Delete: "deleteText", Backspace: "backspaceText", Enter: "enterText"}[event.key]});
        } else if (event.key === "Insert" && !event.shiftKey) {
            event.preventDefault(); command({type: "setEditMode", mode: snapshot().editMode === "insert" ? "overwrite" : "insert"});
        } else if (Array.from(event.key).length === 1) {
            quarantined = false; arm = snapshot().documentEpoch;
        }
    };
    const before = event => {
        pending = null;
        if (event.inputType !== "insertText") {
            reject(event);
            if (!event.isComposing && !compositionActive && !event.inputType?.includes("Composition")) report("INPUT_ROUTE_DISABLED");
            return;
        }
        if (!focused() || compositionActive || quarantined || event.isComposing || typeof event.data !== "string" || arm !== snapshot().documentEpoch) { reject(event); return; }
        pending = {text: event.data, documentEpoch: arm}; arm = null;
    };
    const input = event => {
        const submitted = pending;
        const authorized = submitted && focused() && !compositionActive && !quarantined && !event.isComposing &&
            event.inputType === "insertText" && event.data === submitted.text && submitted.documentEpoch === snapshot().documentEpoch;
        clear();
        if (authorized && submitted.text) command({type: "commitText", text: submitted.text, documentEpoch: submitted.documentEpoch});
    };
    const start = () => { clear(); compositionActive = true; quarantined = true; report("IME_NOT_ENABLED"); };
    const update = () => { clear(); quarantined = true; };
    const end = () => { clear(); compositionActive = false; quarantined = true; };
    const disabled = event => { reject(event); report("INPUT_ROUTE_DISABLED"); };
    const listeners = [[element, "mousedown", click], [document, "keydown", key], [sink, "beforeinput", before], [sink, "input", input],
        [sink, "compositionstart", start], [sink, "compositionupdate", update], [sink, "compositionend", end],
        [sink, "blur", clear], [window, "blur", clear], [sink, "paste", disabled], [sink, "drop", disabled]];
    for (const [target, type, listener] of listeners) target.addEventListener(type, listener);
    return {ownsFocus, resetForDocument: clear, dispose() {
        if (disposed) return;
        clear(); disposed = true;
        for (const [target, type, listener] of listeners) target.removeEventListener(type, listener);
        sink.remove();
    }};
}
module.exports = {bindInput, cellFromPointer, formFocused};
