{
    const fs = require("node:fs/promises");
    const path = require("node:path");
    const remote = require("@electron/remote");
    const root = remote.app.getAppPath();
    const {loadResourceBundle} = require(path.join(root, "app/big5/resource-bundle"));
    const {decodeProject} = require(path.join(root, "app/big5/project"));
    const pages = [
        ["drawing", "Drawing & character banks"],
        ["editing", "Editing & selection"],
        ["workspace", "Files, view & reference"],
        ["dialogs", "Dialogs & macOS"]
    ];
    const byId = id => document.getElementById(`shortcut-${id}`);
    const art = byId("art");
    const artView = byId("art-view");
    const text = byId("text");
    const previous = byId("prev");
    const next = byId("next");
    let renderedPages;
    let index = 0;
    function showPage(value) {
        if (!renderedPages || value < 0 || value >= pages.length) return;
        const focused = document.activeElement;
        index = value;
        art.replaceChildren(...renderedPages[value]);
        byId("page").textContent = `${value + 1} / ${pages.length} · ${pages[value][1]}`;
        previous.disabled = value === 0;
        next.disabled = value === pages.length - 1;
        if (focused === previous && previous.disabled) next.focus();
        if (focused === next && next.disabled) previous.focus();
    }
    previous.onclick = () => showPage(index - 1);
    next.onclick = () => showPage(index + 1);
    document.addEventListener("keydown", event => {
        if (artView.hidden || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
            (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
        event.preventDefault();
        if (!event.repeat) showPage(index + (event.key === "ArrowLeft" ? -1 : 1));
    });

    async function loadPages() {
        const bundle = await loadResourceBundle(path.join(root, "app/big5/data/private-slots-default-config.json"));
        const result = [];
        for (const [file, label] of pages) {
            const bytes = await fs.readFile(path.join(root, "assets/shortcuts", `${file}.mb5`));
            // Bundled art is a read-only preview. Keep exact profile, font,
            // palette and geometry checks; the editor still enforces the saved runtime for editing.
            const {state, blockedReasons} = decodeProject(bytes, () => ({
                ...bundle, runtimeFingerprint: bundle.rendering.runtimeFingerprint
            }));
            if (blockedReasons.some(reason => reason !== "RUNTIME_MISMATCH")) {
                throw new Error(`Cannot render ${file}: ${blockedReasons.join(", ")}`);
            }
            if (state.columns !== 80 || state.rows !== 28) throw new Error(`Wrong artwork dimensions: ${file}`);
            const {canvases} = await bundle.renderer.render(state);
            for (const canvas of canvases) {
                canvas.setAttribute("role", "img");
                canvas.setAttribute("aria-label", label);
            }
            result.push(canvases);
        }
        renderedPages = result;
        showPage(0);
        artView.hidden = false;
    }
    loadPages().catch(error => {
        console.error("Shortcut art could not be displayed:", error);
        text.hidden = false;
    });
}
