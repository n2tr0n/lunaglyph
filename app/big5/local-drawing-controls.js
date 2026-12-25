const {fail} = require("./util");

function createControlAccess(document) {
    const ids = new WeakMap();
    let nextId = 0;
    const selector = 'button,input,select,textarea,[role="button"],[role="tab"],[role="option"],[role="checkbox"],[role="radio"],[role="menuitem"],summary';
    function describe(element) {
        if (!ids.has(element)) ids.set(element, `control:${++nextId}`);
        const label = element.getAttribute("aria-label") || element.labels?.[0]?.textContent ||
            element.title || element.textContent || element.id || element.tagName.toLowerCase();
        return {
            id: ids.get(element), ...(element.id && {name: element.id}),
            label: label.trim().replace(/\s+/g, " "),
            disabled: element.matches(":disabled") || element.getAttribute("aria-disabled") === "true",
            ...(element.hasAttribute("aria-pressed") && {pressed: element.getAttribute("aria-pressed") === "true"}),
            ...(element.type === "checkbox" || element.type === "radio" ? {value: element.checked} :
                "value" in element && element.tagName !== "BUTTON" ? {value: element.value} : {}),
            ...(element.tagName === "SELECT" && {options: Array.from(element.options, option => ({value: option.value, label: option.label}))})
        };
    }
    return ({id, operation = "click", value}) => {
        const visible = [...document.querySelectorAll(selector)].filter(element =>
            !element.closest('[hidden],[inert],[data-big5-input-owned],[data-drawing-client-local]') && element.getClientRects().length &&
            document.defaultView.getComputedStyle(element).visibility === "visible");
        if (id === undefined) return {ok: true, controls: visible.map(describe)};
        const element = visible.find(item => describe(item).id === id);
        if (!element) fail("UNKNOWN_CONTROL", "List controls again; this control is no longer visible");
        if (describe(element).disabled) fail("CONTROL_DISABLED", "This control is disabled");
        const {Event, MouseEvent} = document.defaultView;
        if (operation === "click") element.click();
        else if (operation === "context") {
            for (const type of ["mousedown", "mouseup", "contextmenu"]) {
                element.dispatchEvent(new MouseEvent(type, {bubbles: true, cancelable: true, button: 2,
                    buttons: type === "mousedown" ? 2 : 0}));
            }
        }
        else if (operation === "set") {
            if (element.type === "checkbox" || element.type === "radio") {
                if (typeof value !== "boolean" || (element.type === "radio" && !value)) fail("INVALID_ACTION", "Supply a valid boolean value");
                if (element.checked !== value) element.click();
            } else {
                if (!["INPUT", "SELECT", "TEXTAREA"].includes(element.tagName) || !["string", "number"].includes(typeof value)) {
                    fail("INVALID_ACTION", "This control does not accept a value");
                }
                const previous = element.value;
                element.value = String(value);
                if (element.value !== String(value)) {
                    element.value = previous;
                    fail("INVALID_ACTION", "The control does not accept that value");
                }
                element.dispatchEvent(new Event("input", {bubbles: true}));
                element.dispatchEvent(new Event("change", {bubbles: true}));
            }
        } else fail("INVALID_ACTION", "Unknown control operation");
        return {ok: true, control: describe(element)};
    };
}

module.exports = {createControlAccess};
