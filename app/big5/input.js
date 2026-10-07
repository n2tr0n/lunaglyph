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
    const click = event => {
        if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey) return;
        const cell = cellFromPointer(event, element, snapshot().state);
        if (cell) { element.focus({preventScroll: true}); command({type: "select", ...cell}); }
    };
    const key = event => {
        if (formFocused(event.target) || event.isComposing) return;
        const direction = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[event.key];
        if (direction && !event.altKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); command({type: "navigate", dx: direction[0], dy: direction[1]}); }
        // Undo/save shortcuts are menu-owned in the real app. The controller's
        // single synthetic/renderer key route handles events not intercepted there.
        else if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "z") {
            event.preventDefault(); command({type: event.shiftKey ? "redo" : "undo"});
        }
    };
    element.addEventListener("mousedown", click); document.addEventListener("keydown", key);
    return () => { element.removeEventListener("mousedown", click); document.removeEventListener("keydown", key); };
}
module.exports = {bindInput, cellFromPointer, formFocused};
