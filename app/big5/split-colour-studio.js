const {previewColours} = require("./colour-selection");

// Left and right source pairs, reversed output halves, and the action label.
const splitLayouts = [
    [[0, 1], [], "Original layout"],
    [[1, 0], [], "Flip halves"],
    [[0, 1], [0, 1], "Reverse both"],
    [[1, 0], [0, 1], "Flip and reverse both"],
    [[0, 1], [0], "Reverse left"],
    [[0, 1], [1], "Reverse right"],
    [[1, 0], [0], "Flip and reverse left"],
    [[1, 0], [1], "Flip and reverse right"],
    [[0, 0], [], "Left pair on both"],
    [[1, 1], [], "Right pair on both"],
    [[0, 0], [0, 1], "Reversed left pair on both"],
    [[1, 1], [0, 1], "Reversed right pair on both"]
];
const singleLayouts = [[[0], [], "Original layout"], [[0], [0], "Reverse foreground/background"]];
const reverseSplit = [2, 3, 0, 1, 5, 4, 7, 6, 10, 11, 8, 9];
const directions = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};

function createSplitColourStudio({root, renderer, rendering, apply, focusArtwork, onOpenChange, onCloseWhileHeld}) {
    function add(tag, parent, text, className) {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        if (className) node.className = className;
        if (tag === "button") node.type = "button";
        parent.append(node);
        return node;
    }
    const dialog = add("dialog", root);
    dialog.id = "big5-split-colour-studio";
    dialog.tabIndex = -1;
    dialog.setAttribute("aria-labelledby", "big5-split-colour-title");
    const header = add("header", dialog);
    add("strong", header, "Split Colour Studio").id = "big5-split-colour-title";
    const location = add("small", header);
    const body = add("div", dialog, null, "split-colour-body");
    const left = add("section", body, null, "split-colour-rail");
    const center = add("div", body, null, "split-colour-center");
    const right = add("section", body, null, "split-colour-rail");
    const hero = add("div", center, null, "split-colour-hero");
    function sample(label) {
        const block = add("div", hero, label, "split-colour-sample");
        return add("div", block, null, "split-colour-preview");
    }
    const original = sample("Original");
    const reverse = add("button", hero, null, "split-colour-reverse");
    const isMac = process.platform === "darwin";
    const reverseShortcut = isMac ? "Cmd+R" : "Ctrl+R";
    reverse.title = `Reverse foreground and background (${reverseShortcut})`;
    reverse.setAttribute("aria-keyshortcuts", isMac ? "Meta+R" : "Control+R");
    const reverseIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    reverseIcon.setAttribute("viewBox", "0 0 14 14");
    reverseIcon.setAttribute("width", "14");
    reverseIcon.setAttribute("height", "14");
    reverseIcon.setAttribute("aria-hidden", "true");
    const arrow = document.createElementNS(reverseIcon.namespaceURI, "path");
    arrow.setAttribute("d", "M1.5 7h11 M4.5 4l-3 3 3 3 M9.5 4l3 3-3 3");
    arrow.setAttribute("fill", "none");
    arrow.setAttribute("stroke", "currentColor");
    arrow.setAttribute("stroke-width", "1.5");
    arrow.setAttribute("stroke-linecap", "round");
    arrow.setAttribute("stroke-linejoin", "round");
    reverseIcon.append(arrow);
    reverse.append(reverseIcon);
    add("span", reverse, "Reverse");
    const preview = sample("Preview");
    const layoutTitle = add("strong", center, "Split colours");
    const grid = add("div", center, null, "split-colour-grid");
    const uniformTitle = add("strong", center, "Same on both halves");
    const uniform = add("div", center, null, "split-colour-grid");
    const note = add("small", center);
    note.setAttribute("aria-live", "polite");
    const footer = add("footer", dialog);
    const hint = add("small", footer);
    const actions = add("div", footer);
    const cancel = add("button", actions, "Cancel");
    const confirm = add("button", actions, "Apply");
    confirm.className = "split-colour-apply";
    let target = null, pairs, selected, layouts, busy = false, error = "";
    const heldKeys = new Set();
    const rendered = new Map();

    function layout(index) {
        const [sources, reversals] = layouts[index];
        const attrs = sources.map((source, half) => {
            const {fg, bg} = pairs[source];
            return reversals.includes(half) ? {fg: bg, bg: fg} : {fg, bg};
        });
        return attrs.some(({bg}) => bg >= 8) ? null : attrs;
    }
    function paint(well, attrs) {
        const active = target;
        const key = attrs && attrs.map(({fg, bg}) => `${fg}:${bg}`).join("/");
        if (well.dataset.paint === key) return;
        well.dataset.paint = key;
        well.textContent = attrs ? "" : "—";
        if (!attrs) return;
        if (!rendered.has(key)) {
            rendered.set(key, Promise.resolve().then(() => renderer.renderGlyph({
                bytes: [...active.bytes], attrs, rendering
            })).catch(() => null));
        }
        rendered.get(key).then(result => {
            if (target !== active || well.dataset.paint !== key) return;
            if (!result) { well.textContent = "—"; return; }
            const canvas = document.createElement("canvas");
            canvas.width = result.canvas.width; canvas.height = result.canvas.height;
            canvas.getContext("2d").drawImage(result.canvas, 0, 0);
            well.replaceChildren(canvas);
        });
    }
    function choose(index) {
        if (busy || !layouts[index] || !layout(index)) return false;
        selected = index;
        error = "";
        update();
        return true;
    }
    const tiles = splitLayouts.map((_, index) => {
        const button = add("button", index < 8 ? grid : uniform);
        const well = add("span", button, null, "split-colour-preview");
        well.setAttribute("aria-hidden", "true");
        add("kbd", button, `F${index + 1}`);
        button.onclick = () => choose(index);
        return {button, well};
    });
    const swatches = [left, right].flatMap((rail, side) => {
        const title = add("strong", rail, side ? "Right half" : "Left half");
        if (!side) title.className = "split-colour-left-title";
        const strips = add("div", rail, null, "split-colour-strips");
        return ["fg", "bg"].flatMap(channel => {
            const strip = add("div", strips, null, `split-colour-strip ${channel}`);
            add("small", strip, channel.toUpperCase());
            return rendering.palette.slice(0, channel === "fg" ? 16 : 8).map((hex, index) => {
                const button = add("button", strip);
                button.style.backgroundColor = `#${hex}`;
                button.title = `${side ? "Right" : "Left"} ${channel === "fg" ? "foreground" : "background"} ${index}`;
                button.setAttribute("aria-label", button.title);
                button.onclick = () => {
                    pairs[side][channel] = index;
                    if (!layout(selected)) selected = 0;
                    error = "";
                    update();
                };
                button.oncontextmenu = event => {
                    event.preventDefault();
                    if (button.disabled) return;
                    button.focus({preventScroll: true});
                    button.click();
                };
                return {button, side, channel, index};
            });
        });
    });
    function reversedIndex() { return target.width === 1 ? 1 - selected : reverseSplit[selected]; }
    function update() {
        for (const [index, {button, well}] of tiles.entries()) {
            button.hidden = index >= layouts.length;
            if (button.hidden) continue;
            const attrs = layout(index);
            button.disabled = busy || !attrs;
            button.title = `${layouts[index][2]}${attrs ? "" : " · Bright background unavailable"}`;
            button.setAttribute("aria-label", `F${index + 1} · ${button.title}`);
            button.setAttribute("aria-pressed", String(index === selected));
            paint(well, attrs);
        }
        for (const {button, side, channel, index} of swatches) {
            button.disabled = busy;
            button.setAttribute("aria-pressed", String(pairs[side]?.[channel] === index));
        }
        reverse.disabled = busy || !layout(reversedIndex());
        confirm.disabled = cancel.disabled = busy;
        note.textContent = error || `F${selected + 1} · ${layouts[selected][2]}`;
        paint(preview, layout(selected));
    }
    function close(restoreFocus = true) {
        if (!target) return;
        target = null;
        rendered.clear();
        dialog.close();
        onCloseWhileHeld(heldKeys);
        heldKeys.clear();
        onOpenChange(false);
        if (restoreFocus) focusArtwork();
    }
    async function commit() {
        if (!target || busy) return;
        const active = target;
        busy = true;
        update();
        const result = await apply(active, layout(selected));
        if (target !== active) return;
        busy = false;
        if (result.ok) close();
        else {
            error = result.error?.message || "The colours could not be applied.";
            update();
        }
    }
    reverse.onclick = () => choose(reversedIndex());
    cancel.onclick = () => close();
    confirm.onclick = commit;
    dialog.addEventListener("cancel", event => { event.preventDefault(); if (!busy) close(); });
    dialog.addEventListener("keyup", event => heldKeys.delete(event.code || event.key));
    function moveFocus(dx, dy) {
        const focused = document.activeElement;
        const buttons = [...dialog.querySelectorAll("button:enabled")].filter(button => button.getClientRects().length);
        if (!buttons.includes(focused)) {
            (buttons.includes(tiles[selected].button) ? tiles[selected].button : buttons[0])?.focus();
            return;
        }
        const origin = focused.getBoundingClientRect();
        let nearest, distance = Infinity;
        for (const button of buttons) {
            const rect = button.getBoundingClientRect();
            const x = rect.left + rect.width / 2 - (origin.left + origin.width / 2);
            const y = rect.top + rect.height / 2 - (origin.top + origin.height / 2);
            const forward = x * dx + y * dy;
            if (forward <= 1) continue;
            const score = forward + 2 * Math.abs(x * dy - y * dx);
            if (score < distance) {
                nearest = button;
                distance = score;
            }
        }
        nearest?.focus();
    }
    dialog.addEventListener("keydown", event => {
        event.stopPropagation();
        if (event.isComposing) return;
        const key = /^F([1-9]|1[0-2])$/.exec(event.key);
        const unmodified = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
        const primaryOnly = !event.altKey && !event.shiftKey && event.metaKey === isMac && event.ctrlKey !== isMac;
        if (primaryOnly && event.key.toLowerCase() === "r") {
            event.preventDefault();
            heldKeys.add(event.code || event.key);
            if (!event.repeat) reverse.click();
        } else if (unmodified && Object.hasOwn(directions, event.key)) {
            event.preventDefault();
            heldKeys.add(event.code || event.key);
            if (!busy) moveFocus(...directions[event.key]);
        } else if (unmodified && event.key === " ") {
            event.preventDefault();
            if (event.repeat || busy || !event.target.matches("button:enabled")) return;
            heldKeys.add(event.code || event.key);
            event.target.click();
        } else if (key && unmodified) {
            event.preventDefault();
            heldKeys.add(event.code || event.key);
            const index = Number(key[1]) - 1;
            if (!event.repeat && choose(index)) tiles[index].button.focus();
        } else if (event.key === "Escape" || event.key === "Enter") {
            event.preventDefault();
            if (event.repeat || busy) return;
            heldKeys.add(event.code || event.key);
            if (event.key === "Escape") close();
            else commit();
        }
    });
    return {
        isOpen: () => dialog.open,
        close,
        open(next) {
            target = next;
            const split = next.width === 2;
            layouts = split ? splitLayouts : singleLayouts;
            pairs = next.attrs.map(attrs => ({...previewColours(attrs)}));
            selected = 0; error = ""; busy = false;
            for (const well of [original, preview, ...tiles.map(tile => tile.well)]) delete well.dataset.paint;
            right.hidden = uniform.hidden = uniformTitle.hidden = !split;
            body.dataset.split = String(split);
            left.firstElementChild.textContent = split ? "Left half" : "Colours";
            layoutTitle.textContent = split ? "Split colours" : "Layouts";
            const columns = split ? `${next.x + 1}–${next.x + 2}` : String(next.x + 1);
            const source = next.fromPlacement ? "Last placed" :
                next.fallback === "last selected" ? "Last selected" : next.fallback === "first character" ? "First editable character" : "";
            location.textContent = `${source ? `${source} · ` : ""}Row ${next.y + 1} · Col ${columns}`;
            hint.textContent = `Arrows Move · Space Select · ${split ? "F1–F12" : "F1–F2"} Preview · Enter Apply · Esc Cancel`;
            paint(original, pairs);
            update();
            dialog.showModal();
            tiles[selected].button.focus();
            onOpenChange(true);
        },
        dispose() { close(false); dialog.remove(); }
    };
}

module.exports = {createSplitColourStudio};
