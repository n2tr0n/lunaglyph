// Privileged preload in an isolated world. The page has no Node or IPC access.
const {ipcRenderer} = require("electron");

document.addEventListener("DOMContentLoaded", () => {
    const image = document.getElementById("welcome-art");
    const newButton = document.getElementById("welcome-new");
    const openButton = document.getElementById("welcome-open");
    const error = document.getElementById("welcome-error");
    function setPending(pending) { newButton.disabled = openButton.disabled = pending; }
    ipcRenderer.on("welcome_retry", () => setPending(false));
    for (const [button, channel, failure] of [
        [newButton, "welcome_new", "Could not open the editor. Try New again."],
        [openButton, "welcome_open", "Could not open the file picker. Try Open again."]
    ]) {
        button.addEventListener("click", async () => {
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
        if (event.key === "Escape") window.close();
    });
}, {once:true});
