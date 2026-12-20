// Modified for LunaGlyph: close the credits window by button or Escape.
const remote = require("@electron/remote");

const close = () => remote.getCurrentWindow().close();
document.getElementById("close-acknowledgements").addEventListener("click", close);
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
});
