const doc = require("../doc");
const chat = require("./chat");
const cursor = require("../tools/cursor");
let interval, render;
const {createWorkspaceView} = require("./workspace-view");
let workspace;

function $(name) {
    return document.getElementById(name);
}

function hide(id) {
    $(id).classList.add("hidden");
}

function show(id) {
    $(id).classList.remove("hidden");
}

function start_blinking() {
    let vis_toggle = false;
    $("ice_color_container").style.display = "none";
    $("blink_off_container").style.removeProperty("display");
    if (interval) clearInterval(interval);
    interval = setInterval(() => {
        if (vis_toggle) {
            $("blink_on_container").style.display = "none";
            $("blink_off_container").style.removeProperty("display");
        } else {
            $("blink_off_container").style.display = "none";
            $("blink_on_container").style.removeProperty("display");
        }
        vis_toggle = !vis_toggle;
    }, 300);
}

function stop_blinking() {
    if (interval) clearInterval(interval);
    $("ice_color_container").style.removeProperty("display");
    $("blink_off_container").style.display = "none";
    $("blink_on_container").style.display = "none";
}

function update_frame() {
    if (workspace) workspace.updateFrame();
}

chat.on("update_frame", () => update_frame());

function add(new_render) {
    render = new_render;
    workspace.setArtwork(render);
}

window.addEventListener("DOMContentLoaded", (event) => {
    const elements = Object.fromEntries(["viewport", "preview", "view_frame", "canvas_container", "ice_color_container", "blink_off_container", "blink_on_container"].map(id => [id, $(id)]));
    workspace = createWorkspaceView({elements});
    if (render) workspace.setArtwork(render);
}, true);

function goto_row(row) {
    const rows_in_view = Math.floor($("viewport").getBoundingClientRect().height / doc.font.height);
    $("viewport").scrollTop = (row - Math.floor(rows_in_view / 2)) * doc.font.height;
}

doc.on("render", () => add(doc.render));
doc.on("ice_color", (value) => {
    if (value) {
        start_blinking();
    } else {
        stop_blinking();
    }
});
doc.on("use_9px_font", () => add(doc.render));
doc.on("goto_row", (row_no) => goto_row(row_no));
doc.on("goto_self", () => goto_row(cursor.y));
module.export = {update_frame};
