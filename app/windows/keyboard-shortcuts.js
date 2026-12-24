const remote = require("@electron/remote");

const frame = document.getElementById("shortcut-art-view");
const pages = [...document.querySelectorAll("#shortcut-art img")];
const previous = document.getElementById("shortcut-prev");
const next = document.getElementById("shortcut-next");
const pageStatus = document.getElementById("shortcut-page");
const loading = document.getElementById("shortcut-loading");
const error = document.getElementById("shortcut-art-error");
let index = 0;

function updateArtwork() {
    const image = pages[index];
    const ready = image.complete && image.naturalWidth === 800 && image.naturalHeight === 560;
    for (const page of pages) page.hidden = !ready || page !== image;
    frame.classList.toggle("has-image", ready);
    loading.hidden = image.complete;
    error.hidden = !image.complete || ready;
}

function showPage(value) {
    if (value < 0 || value >= pages.length) return;
    const focused = document.activeElement;
    index = value;
    updateArtwork();
    pageStatus.textContent = `${index + 1} / ${pages.length} · ${pages[index].alt}`;
    previous.disabled = index === 0;
    next.disabled = index === pages.length - 1;
    if (focused === previous && previous.disabled) next.focus();
    if (focused === next && next.disabled) previous.focus();
}

for (const image of pages) {
    const onSettled = () => { if (image === pages[index]) updateArtwork(); };
    image.addEventListener("load", onSettled);
    image.addEventListener("error", onSettled);
}
previous.onclick = () => showPage(index - 1);
next.onclick = () => showPage(index + 1);
showPage(0);

document.addEventListener("keydown", event => {
    if (event.key === "Escape") remote.getCurrentWindow().close();
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    if (!event.repeat) showPage(index + (event.key === "ArrowLeft" ? -1 : 1));
}, true);
