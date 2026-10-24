function createTypingPalette({root, palette, isAllowed = () => true, onChange = () => {}, onFeedback = () => {}}) {
    let colors = {fg: 7, bg: 0}, disabled = false, disposed = false;
    const listeners = [];
    root.replaceChildren();
    root.setAttribute("aria-label", "Typing color palette");
    const preview = document.createElement("div"); preview.id = "big5-current-colors";
    preview.setAttribute("aria-label", "Current typing colors");
    const makePreview = kind => {
        const span = document.createElement("span"); span.id = `big5-typing-${kind}`;
        span.setAttribute("role", "img"); preview.append(span); return span;
    };
    const fgPreview = makePreview("fg"), bgPreview = makePreview("bg");
    const hint = document.createElement("p"); hint.className = "big5-typing-palette-hint";
    hint.id = "big5-typing-palette-hint";
    hint.textContent = "Left click selects foreground; right click or Ctrl+left click selects background. Background colors 8–15 are unavailable in the current working profile.";
    const grid = document.createElement("div"); grid.className = "big5-typing-swatches";
    const buttons = [];
    const paint = () => {
        for (const [kind, span] of [["fg", fgPreview], ["bg", bgPreview]]) {
            const index = colors[kind], hex = palette[index];
            span.dataset.colorIndex = String(index); span.style.backgroundColor = `#${hex}`;
            span.setAttribute("aria-label", `${kind === "fg" ? "Foreground" : "Background"} color ${index}, #${hex}`);
        }
        for (const button of buttons) {
            const index = Number(button.dataset.typingColor);
            button.classList.toggle("selected_fg", colors.fg === index);
            button.classList.toggle("selected_bg", colors.bg === index);
            button.disabled = disabled || disposed;
        }
    };
    const permitted = () => !disposed && !disabled && isAllowed();
    const choose = (index, kind) => {
        if (!permitted()) return;
        if (kind === "bg" && index > 7) {
            onFeedback("The current working profile supports background colors 0–7 only; bright background colors 8–15 are unavailable. Background unchanged."); return;
        }
        colors = {...colors, [kind]: index}; paint(); onChange({...colors});
    };
    // Moebius/EGA display order; values remain our canonical ANSI colour indices.
    const visualOrder = [0, 4, 2, 6, 1, 5, 3, 7, 8, 12, 10, 14, 9, 13, 11, 15];
    for (let position = 0; position < visualOrder.length; position++) {
        const index = visualOrder[position];
        const button = document.createElement("button"); button.type = "button";
        button.dataset.typingColor = String(index); button.value = String(index);
        button.style.gridColumn = position < 8 ? "1" : "2";
        button.style.gridRow = String(position % 8 + 1);
        button.title = `Color ${index}, #${palette[index]}. Left click: foreground; right click or Ctrl+left: background${index > 7 ? " (background unavailable)" : ""}.`;
        button.setAttribute("aria-label", button.title); button.setAttribute("aria-describedby", hint.id);
        button.style.backgroundColor = `#${palette[index]}`;
        const down = event => {
            if (event.button !== 0 && event.button !== 2) return;
            event.preventDefault(); choose(index, event.button === 2 || event.ctrlKey ? "bg" : "fg");
        };
        const context = event => event.preventDefault();
        const click = event => { if (event.detail === 0) choose(index, event.ctrlKey ? "bg" : "fg"); };
        button.addEventListener("mousedown", down); button.addEventListener("contextmenu", context); button.addEventListener("click", click);
        listeners.push(() => { button.removeEventListener("mousedown", down); button.removeEventListener("contextmenu", context); button.removeEventListener("click", click); });
        buttons.push(button); grid.append(button);
    }
    root.append(preview, hint, grid); paint();
    return {
        update({colors: next, disabled: nextDisabled} = {}) {
            if (disposed) return;
            if (next) colors = {...colors, ...next};
            if (nextDisabled !== undefined) disabled = Boolean(nextDisabled);
            paint();
        },
        getColors: () => ({...colors}),
        dispose() { if (disposed) return; disposed = true; listeners.forEach(remove => remove()); root.replaceChildren(); }
    };
}

module.exports = {createTypingPalette};
