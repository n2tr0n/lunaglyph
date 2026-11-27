function createAttributePicker({root, palette, onChange, onOpenChange, focusArtwork, onCloseWhileHeld}) {
    const dialog = document.createElement("dialog");
    dialog.id = "big5-attribute-picker";
    dialog.setAttribute("aria-label", "Select colours");
    const cross = document.createElement("div");
    cross.className = "big5-attribute-cross";
    cross.tabIndex = -1;
    cross.setAttribute("autofocus", "");
    const pair = document.createElement("span");
    pair.id = "big5-attribute-pair";
    pair.setAttribute("role", "img");
    pair.append(document.createElement("span"));
    let colors;
    const names = {fg: "Foreground", bg: "Background"};
    const swatches = [];
    const heldKeys = new Set();
    const clearHeldKeys = () => heldKeys.clear();

    function paint() {
        const {fg, bg} = colors;
        pair.dataset.fg = String(fg);
        pair.dataset.bg = String(bg);
        pair.setAttribute("aria-label", `Current colours: foreground ${fg}, background ${bg}`);
        pair.style.backgroundColor = `#${palette[bg]}`;
        pair.firstElementChild.style.backgroundColor = `#${palette[fg]}`;
        cross.style.setProperty("--fg", fg);
        cross.style.setProperty("--bg", bg);
        for (const {button, channel, index} of swatches) {
            const current = index === colors[channel];
            if (current && button === document.activeElement) cross.focus({preventScroll: true});
            button.toggleAttribute("data-current", current);
            button.toggleAttribute("data-after", index > colors[channel]);
        }
    }

    function change(channel, index) {
        colors = {...colors, [channel]: index};
        paint();
        onChange({...colors});
    }

    function close(restoreFocus = true) {
        if (!dialog.open) return;
        document.removeEventListener("keydown", keyDown, true);
        document.removeEventListener("keyup", keyUp, true);
        window.removeEventListener("blur", clearHeldKeys);
        onCloseWhileHeld(heldKeys);
        clearHeldKeys();
        dialog.close();
        if (restoreFocus) focusArtwork();
        onOpenChange(false);
    }

    for (const channel of ["fg", "bg"]) {
        palette.forEach((hex, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.dataset.channel = channel;
            button.style.setProperty("--index", index);
            button.style.backgroundColor = `#${hex}`;
            button.title = `${names[channel]} colour ${index}, #${hex}`;
            button.setAttribute("aria-label", button.title);
            button.onclick = () => {
                if (!dialog.open) return;
                change(channel, index);
                close();
            };
            swatches.push({button, channel, index});
            cross.append(button);
        });
    }
    cross.append(pair);
    dialog.append(cross);
    root.append(dialog);

    const arrows = {ArrowUp: ["fg", -1], ArrowDown: ["fg", 1], ArrowLeft: ["bg", -1], ArrowRight: ["bg", 1]};
    function keyDown(event) {
        event.stopPropagation();
        if (event.isComposing) return;
        heldKeys.add(event.code || event.key);
        const arrow = arrows[event.key];
        if (arrow) {
            event.preventDefault();
            const [channel, step] = arrow;
            change(channel, (colors[channel] + step + 16) % 16);
        } else if (event.key === "Escape" || event.key === "Enter" || event.code === "NumpadEnter") {
            event.preventDefault();
            if (event.repeat) return;
            close();
        }
    }
    function keyUp(event) { heldKeys.delete(event.code || event.key); }
    dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });

    return {
        open(next) {
            if (dialog.open) return;
            colors = {...next};
            paint();
            dialog.showModal();
            document.addEventListener("keydown", keyDown, true);
            document.addEventListener("keyup", keyUp, true);
            window.addEventListener("blur", clearHeldKeys);
            onOpenChange(true);
        },
        close,
        update(next) {
            if (!dialog.open) return;
            colors = {...next};
            paint();
        },
        isOpen: () => dialog.open,
        dispose() {
            close(false);
            dialog.remove();
        }
    };
}

module.exports = {createAttributePicker};
