// Privileged preload in an isolated world. The page has no Node or IPC access.
const {ipcRenderer} = require("electron");

document.addEventListener("DOMContentLoaded", () => {
    const image = document.getElementById("welcome-art");
    const button = document.getElementById("welcome-new");
    const error = document.getElementById("welcome-error");
    ipcRenderer.on("welcome_retry", () => { button.disabled = false; });
    button.addEventListener("click", async () => {
        button.disabled = true;
        error.textContent = "";
        try {
            if (await ipcRenderer.invoke("welcome_new")) return;
        } catch { /* The welcome window may close while New is pending. */ }
        error.textContent = "Could not open the editor. Try New again.";
        button.disabled = false;
    });
    const reveal = () => { if (image.naturalWidth) image.classList.add("reveal"); };
    if (image.complete) reveal();
    else image.addEventListener("load", reveal, {once: true});
    document.getElementById("welcome-close").addEventListener("click", () => window.close());
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") window.close();
    });
}, {once:true});
