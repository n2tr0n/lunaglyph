const remote = require("@electron/remote");

if (process.platform === "darwin") {
    document.querySelectorAll("[data-platform-modifier]").forEach(element => {
        element.textContent = element.textContent.replace(/^Ctrl/, "Cmd");
    });
    document.querySelectorAll(".platform-other").forEach(element => element.hidden = true);
    document.querySelectorAll(".platform-mac").forEach(element => element.hidden = false);
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") remote.getCurrentWindow().close();
}, true);
