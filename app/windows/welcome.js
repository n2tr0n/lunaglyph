// Privileged preload in an isolated world. The page has no Node or IPC access.
const {ipcRenderer} = require("electron");

document.addEventListener("DOMContentLoaded", () => {
    const image = document.getElementById("welcome-art");
    const newButton = document.getElementById("welcome-new");
    const openButton = document.getElementById("welcome-open");
    const settingsButton = document.getElementById("welcome-settings");
    const error = document.getElementById("welcome-error");
    let starting = false, settings;
    function setPending(pending) {
        starting = pending;
        newButton.disabled = openButton.disabled = settingsButton.disabled = pending;
    }
    function createSettings() {
        const {createSettingsShell} = require("../big5/settings-shell");
        const {createGlyphBorderClient} = require("../big5/glyph-border-client");
        const client = createGlyphBorderClient({
            read: () => ipcRenderer.invoke("big5_settings_read", {}),
            write: request => ipcRenderer.invoke("big5_settings_write", request),
            onChanged(listener) {
                const changed = (_event, snapshot) => listener(snapshot);
                ipcRenderer.on("big5_settings_changed", changed);
                return () => ipcRenderer.removeListener("big5_settings_changed", changed);
            },
            publish: snapshot => settings.publish(snapshot)
        });
        return createSettingsShell({document, client, canOpen: () => !starting,
            onModalState: open => ipcRenderer.invoke("big5_settings_modal", {open}),
            focusArtwork: () => settingsButton.focus(),
            renderSample() {
                if (image.naturalWidth !== 640 || image.naturalHeight !== 480) return null;
                const canvas = document.createElement("canvas");
                canvas.width = 10; canvas.height = 20;
                // The first terminal cell of the bundled artwork contains a rendered #.
                canvas.getContext("2d").drawImage(image, 0, 0, 10, 20, 0, 0, 10, 20);
                return canvas;
            }
        });
    }
    settingsButton.addEventListener("click", async () => {
        if (starting || settings?.isOpen()) return;
        error.textContent = "";
        settings ??= createSettings();
        if (!await settings.open()) {
            settings.dispose();
            settings = undefined;
            error.textContent = "Could not open Settings. Try again.";
        }
    });
    window.addEventListener("unload", () => settings?.dispose(), {once:true});
    ipcRenderer.on("welcome_pending", () => setPending(true));
    ipcRenderer.on("welcome_retry", () => setPending(false));
    for (const [button, channel, failure] of [
        [newButton, "welcome_new", "Could not open the editor. Try New again."],
        [openButton, "welcome_open", "Could not open the file picker. Try Open again."]
    ]) {
        button.addEventListener("click", async () => {
            if (settings?.isOpen()) return;
            setPending(true);
            error.textContent = "";
            try {
                const handled = await ipcRenderer.invoke(channel);
                if (handled && button === newButton) return;
                if (!handled) error.textContent = failure;
            } catch { error.textContent = failure; }
            setPending(false);
        });
    }
    const reveal = () => { if (image.naturalWidth) image.classList.add("reveal"); };
    if (image.complete) reveal();
    else image.addEventListener("load", reveal, {once: true});
    document.getElementById("welcome-close").addEventListener("click", () => window.close());
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !settings?.isOpen()) window.close();
    });
}, {once:true});
