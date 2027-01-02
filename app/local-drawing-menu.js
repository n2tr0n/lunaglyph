const {drawingGridPresets} = require("./drawing-grid-presets");
const floatingSelectionControls = require("./floating-selection-controls");

const mapped = {
    new_document: "new", open: "open", open_in_current_window: "open", save: "save",
    save_as: "saveAs", revert_to_last_save: "revert", export_png: "exportPng", close_document: "close",
    undo: "undo", redo: "redo", copy_selection: {action: "copySelection", cursorFallback: true}, cut_selection: "cutSelection",
    paste_block: {action: "beginPaste", cursorFallback: true}, select_all: "selectAll", toggle_insert_mode: "setEditMode",
    set_canvas_size: "resizeCanvas", settings: "showSettings", move_block: "beginMoveBlock", copy_block: "beginCopyBlock",
    zoom_in: "zoomIn", zoom_out: "zoomOut", actual_size: "actualSize",
    ptt_style: {action: "setArtworkDisplay", option: "pttStyle"},
    smooth_ansi_art: {action: "setArtworkDisplay", option: "smoothAnsiArt"},
    smooth_artwork_text: {action: "setArtworkDisplay", option: "smoothText"},
    open_reference_image: "referenceOpen", show_reference_image: "referenceVisible",
    increase_reference_opacity: "increaseReferenceOpacity", decrease_reference_opacity: "decreaseReferenceOpacity",
    source_code: "sourceCode", artist_guide: "artistGuide", acknowledgements: "acknowledgements",
    keyboard_shortcuts: "keyboardShortcuts", about: "about"
};
for (const {id, command: {type, ...args}} of floatingSelectionControls) {
    mapped[id] = {action: type === "togglePreviewPlacementMode" ? "setPreviewPlacementMode" : type, ...args};
}
for (const {id} of drawingGridPresets) mapped[id] = {action: "setDrawingGrid", presetId: id};

function listDrawingMenus(menu) {
    const items = [];
    function visit(submenu, group, parentDisabled = false) {
        for (const item of submenu.items) {
            const label = item.label?.replace(/&(?=\w)/g, "");
            const disabled = parentDisabled || !item.enabled;
            if (item.submenu) visit(item.submenu, [...group, label], disabled);
            else if (Object.hasOwn(mapped, item.id)) {
                const route = mapped[item.id];
                items.push({id: item.id, label, group, disabled,
                    ...(item.type === "checkbox" && {checked: item.checked}),
                    ...(typeof route === "string" ? {action: route} : route)});
            } else if (item.role || ["open_dev_tools", "show_drawing_client", "show_preview", "open_favorites_manager"].includes(item.id)) {
                items.push({id: item.id || item.role, label, group, desktopOnly: true});
            } else if (item.type !== "separator") {
                items.push({id: item.id, label, group, unmapped: true});
            }
        }
    }
    visit(menu, []);
    return items;
}

module.exports = {listDrawingMenus};
