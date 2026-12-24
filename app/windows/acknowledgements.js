const remote = require("@electron/remote");
const cover = document.getElementById("acknowledgements-cover");
const notices = document.getElementById("third-party-notices");
const showNotices = document.getElementById("show-notices");
const back = document.getElementById("back-to-credits");

showNotices.addEventListener("click", () => {
    cover.hidden = true;
    notices.hidden = false;
    back.focus();
});
back.addEventListener("click", () => {
    notices.hidden = true;
    cover.hidden = false;
    showNotices.focus();
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") remote.getCurrentWindow().close();
});
