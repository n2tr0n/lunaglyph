const remote = require("@electron/remote");

document.getElementById("about-version").textContent = remote.app.getVersion();
document.getElementById("about-homepage").addEventListener("click", async event => {
    event.preventDefault();
    try {
        await remote.shell.openExternal(event.currentTarget.href);
    } catch (error) {
        remote.dialog.showErrorBox("Cannot open LunaGlyph homepage", error.message);
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") remote.getCurrentWindow().close();
});
