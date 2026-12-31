const electron = require("electron");
const events = require("events");
const path = require("path");
const {drawingGridPresets} = require("./drawing-grid-presets");
const floatingSelectionControls = require("./floating-selection-controls");
const {productName} = require("../package.json");
const darwin = process.platform === "darwin";
const menus = [];
const drawingGridStates = new WeakMap();
const selectionModes = new WeakMap();
const displayModes = new WeakMap();
const matchesPttStyle = display => !!(display?.smoothAnsiArt && display.smoothText);
const supported_app = {label: productName, submenu: [
    {role: "services"},
    {type: "separator"},
    {role: "hide", label: `Hide ${productName}`},
    {role: "hideothers"},
    {role: "unhide"},
    {type: "separator"},
    {role: "quit", label: `Quit ${productName}`},
]};
const window_menu_items = {label: "Window", submenu: [{role: "minimize"}, {role: "zoom"}, {type: "separator"}, {role: "front"}]};
const supported_help = {label: "Help", submenu: [
    {label: "Artist’s Guide", id: "artist_guide", async click() {
        const root = electron.app.isPackaged ? process.resourcesPath : electron.app.getAppPath();
        const guide = path.join(root, "docs", "user-guide.md");
        const error = await electron.shell.openPath(guide);
        if (error) electron.dialog.showErrorBox("Cannot open Artist’s Guide", `${error}\n\n${guide}`);
    }},
    {label: "Acknowledgements", id: "acknowledgements", click() {event.emit("show_acknowledgements");}},
    {label: "Keyboard Shortcuts", id: "keyboard_shortcuts", click() {event.emit("show_keyboard_shortcuts");}},
    {label: "Source Code", id: "source_code", click() {electron.shell.openExternal("https://github.com/n2tr0n/lunaglyph");}},
    {label: "About", id: "about", click() {event.emit("show_about");}},
]};
const application = electron.Menu.buildFromTemplate([
    ...(darwin ? [supported_app] : []),
    {label: "File", submenu: [
        {label: "New", id: "new_document", accelerator: "CmdorCtrl+N", click() {event.emit("new_document");}},
        {label: "Open…", id: "open", accelerator: "CmdorCtrl+O", click() {event.emit("open");}},
        ...(darwin ? [{role: "recentDocuments", submenu: [{role: "clearRecentDocuments"}]}] : []),
        {role: "close"},
    ]},
    ...(darwin ? [window_menu_items] : []), supported_help,
]);

function debug_menu_template(win) {
    return {label: "Debug", submenu: [{label: "Open Dev Tools", id: "open_dev_tools", click() {win.openDevTools({mode: "detach"});}}]};
}

function checkDrawingGrid(grids, presetId) {
    for (const item of grids.submenu.items) item.checked = item.id === presetId;
}

class MenuEvent extends events.EventEmitter {
    set_application_menu() { if (darwin) electron.Menu.setApplicationMenu(application); }
    get modal_menu() { return electron.Menu.buildFromTemplate([...(darwin ? [supported_app] : []), {label: "File", submenu: [{role: "close"}]}, ...(darwin ? [window_menu_items] : []), supported_help]); }
    get application_menu() { return application; }
    confirmDrawingGrid(menu, requestId, presetId) {
        const state = drawingGridStates.get(menu);
        if (!state || state.requestId !== requestId ||
            (presetId !== null && !drawingGridPresets.some(preset => preset.id === presetId))) return;
        state.presetId = presetId;
        checkDrawingGrid(menu.getMenuItemById("drawing_grids"), presetId);
    }
    setDrawingGridFromApi(menu, presetId) {
        const state = drawingGridStates.get(menu);
        if (state) this.confirmDrawingGrid(menu, ++state.requestId, presetId);
    }
    update_state(doc) {
        const locked = doc.settingsOpen || doc.settingsSaving || doc.resizeOpen;
        const ready = !!doc.ready, idle = ready && !doc.saving && !locked, editable = idle && !doc.blocked;
        const fileAvailable = !doc.pickerOpen && doc.nativeActionPending !== "referenceImage";
        const viewAvailable = idle && fileAvailable && !doc.formFocused && !doc.closeRequested && !doc.nativeActionPending;
        const values = {save: editable && fileAvailable, save_as: editable && fileAvailable,
            revert_to_last_save: idle && fileAvailable && !!doc.file,
            export_png: editable && fileAvailable,
            undo: editable && !doc.formFocused && !!doc.canUndo, redo: editable && !doc.formFocused && !!doc.canRedo,
            copy_selection: editable && !doc.formFocused && doc.selectionMode !== "preview",
            cut_selection: editable && !doc.formFocused && doc.selectionMode === "rectangle",
            move_block: editable && !doc.formFocused && !doc.nativeActionPending && doc.selectionMode === "rectangle",
            copy_block: editable && !doc.formFocused && !doc.nativeActionPending && doc.selectionMode === "rectangle",
            paste_block: editable && !doc.formFocused && doc.selectionMode !== "preview",
            select_all: editable && !doc.formFocused && doc.selectionMode !== "preview",
             new_document: !locked, open: !locked && fileAvailable, open_in_current_window: !doc.saving && !locked && fileAvailable, toggle_insert_mode: editable && !doc.formFocused,
              settings: !doc.settingsSaving && !doc.resizeOpen && !doc.nativeActionPending,
              open_favorites_manager: editable && !doc.nativeActionPending && !doc.closeRequested && !doc.mcpBusy,
             set_canvas_size: editable && fileAvailable && !doc.formFocused && !doc.nativeActionPending && !doc.closeRequested && doc.selectionMode !== "preview",
              drawing_grids: viewAvailable,
               show_preview: viewAvailable,
               artwork_display: viewAvailable && !doc.mcpBusy && doc.selectionMode !== "preview",
             open_reference_image: viewAvailable,
             show_reference_image: viewAvailable && !!doc.referenceLoaded,
             increase_reference_opacity: viewAvailable && !!doc.referenceShown,
             decrease_reference_opacity: viewAvailable && !!doc.referenceShown};
        for (const [id, enabled] of Object.entries(values)) {
            const item = doc.menu.getMenuItemById(id); if (item) item.enabled = enabled;
        }
        const drawingClient = doc.menu.getMenuItemById("show_drawing_client");
        if (drawingClient) {
            drawingClient.enabled = editable && !doc.mcp && !doc.mcpBusy && !doc.drawingClientStarting && !doc.closeRequested;
            drawingClient.label = doc.drawingClient ? "Drawing Client…" : "Connect Drawing Client…";
        }
        const insert = doc.menu.getMenuItemById("toggle_insert_mode");
        if (insert) insert.checked = doc.editMode === "insert";
        const reference = doc.menu.getMenuItemById("show_reference_image");
        if (reference) reference.checked = !!doc.referenceShown;
        const preview = doc.menu.getMenuItemById("show_preview");
        if (preview) preview.checked = doc.previewShown !== false;
        const display = doc.artworkDisplay ?? {smoothAnsiArt: false, smoothText: true};
        displayModes.set(doc.menu, display);
        const ansi = doc.menu.getMenuItemById("smooth_ansi_art"), text = doc.menu.getMenuItemById("smooth_artwork_text");
        const ptt = doc.menu.getMenuItemById("ptt_style");
        if (ansi) ansi.checked = display.smoothAnsiArt;
        if (text) text.checked = display.smoothText;
        if (ptt) ptt.checked = matchesPttStyle(display);
        const floating = editable && viewAvailable && doc.selectionMode === "preview";
        const mode = doc.selectionMode === "preview" ? doc.placementMode ?? "over" : null;
        selectionModes.set(doc.menu, mode);
        for (const control of floatingSelectionControls) {
            const item = doc.menu.getMenuItemById(control.id);
            if (!item) continue;
            item.enabled = floating && (control.key !== "s" || !!doc.previewValid);
            if (control.command.mode) item.checked = control.command.mode === mode;
        }
    }
    document_menu(win, debug, settingsSnapshot, readSettings = () => settingsSnapshot) {
        const command = (type, fields) => () => win.send("big5_command", {type, ...fields});
        const enabledCommand = (type, id) => () => {
            if (menus[win.id]?.getMenuItemById(id)?.enabled) win.send("big5_command", {type});
        };
        const gridState = {presetId: null, requestId: 0};
        const displayCommand = option => item => {
            const menu = menus[win.id];
            const display = displayModes.get(menu);
            // Restore the last applied state until the renderer confirms the change.
            item.checked = option === "pttStyle" ? matchesPttStyle(display) : display?.[option] ?? (option === "smoothText");
            if (menu?.getMenuItemById("artwork_display")?.enabled) win.send("big5_command", {type: "setArtworkDisplay", option});
        };
        function toggleDrawingGrid(presetId) {
            const grids = menus[win.id]?.getMenuItemById("drawing_grids");
            if (!grids) return;
            if (grids.enabled) gridState.presetId = gridState.presetId === presetId ? null : presetId;
            // Electron toggles the clicked item before invoking its handler.
            checkDrawingGrid(grids, gridState.presetId);
            if (grids.enabled) win.send("big5_command", {type: "setDrawingGrid",
                presetId: gridState.presetId, requestId: ++gridState.requestId});
        }
        const template = [
            {label: "&File", submenu: [
                {label: "New", id: "new_document", accelerator: "CmdorCtrl+N", click() {event.emit("new_document", win);}},
                {label: "Open…", id: "open", accelerator: "CmdorCtrl+O", click() {event.emit("open", win);}},
                {label: "Open in Current Window…", id: "open_in_current_window", accelerator: "Ctrl+Alt+O", click() {event.emit("open_in_current_window", win);}},
                ...(darwin ? [{role: "recentDocuments", submenu: [{role: "clearRecentDocuments"}]}] : []),
                {label: "Save", id: "save", accelerator: "CmdorCtrl+S", enabled: false, click: command("save")},
                {label: "Save As…", id: "save_as", accelerator: "CmdorCtrl+Shift+S", enabled: false, click: command("saveAs")},
                {label: "Revert to Last Save", id: "revert_to_last_save", enabled: false, click: command("revert")},
                {label: "Export PNG…", id: "export_png", accelerator: "CmdorCtrl+Shift+E", enabled: false, click: command("exportPng")},
                {label: "Connect Drawing Client…", id: "show_drawing_client", enabled: false, click() {event.emit("show_drawing_client", win);}},
                {label: "Close", id: "close_document", accelerator: "CmdorCtrl+W", click() {win.close();}},
            ]},
            {label: "&Edit", submenu: [
                {label: "Undo", id: "undo", accelerator: "CmdorCtrl+Z", enabled: false, click: command("undo")},
                {label: "Redo", id: "redo", accelerator: process.platform === "darwin" ? "CmdorCtrl+Shift+Z" : "Ctrl+Y", enabled: false, click: command("redo")},
                {type: "separator"},
                {label: "Copy", id: "copy_selection", accelerator: "CmdorCtrl+C", enabled: false, click: command("copySelection", {cursorFallback: true})},
                {label: "Cut", id: "cut_selection", accelerator: "CmdorCtrl+X", enabled: false, click: command("cutSelection")},
                {label: "Paste", id: "paste_block", accelerator: "CmdorCtrl+V", enabled: false, click: command("beginPaste", {cursorFallback: true})},
                {label: "Select All", id: "select_all", accelerator: "CmdorCtrl+A", enabled: false, click: command("selectAll")},
                {type: "separator"},
                {label: process.platform === "darwin" ? "Toggle Insert Mode (Insert)" : "Toggle Insert Mode",
                    id: "toggle_insert_mode", type: "checkbox",
                    ...(process.platform === "darwin" ? {} : {accelerator: "Insert", registerAccelerator: false}), enabled: false,
                    click(menuItem) { win.send("big5_command", {type: "setEditMode", mode: menuItem.checked ? "insert" : "overwrite"}); }},
                {label: "Set Canvas Size…", id: "set_canvas_size", accelerator: "CmdorCtrl+Alt+C", enabled: false,
                    click: enabledCommand("showResizeCanvas", "set_canvas_size")},
                {label: 'Settings…', id: 'settings', accelerator: 'CmdorCtrl+,', click: command('showSettings')},
            ]},
            // Plain letters belong to the renderer's artwork input, never to a
            // native accelerator (including macOS, which ignores registerAccelerator).
            {label: "&Selection", submenu: [
                {label: "Move selection (M)", id: "move_block", enabled: false, click: enabledCommand("beginMoveBlock", "move_block")},
                {label: "Copy selection (C)", id: "copy_block", enabled: false, click: enabledCommand("beginCopyBlock", "copy_block")},
                {type: "separator"},
                ...floatingSelectionControls.map(({id, label, command}) => ({id, label, enabled: false,
                    ...(command.mode ? {type: "checkbox", checked: false} : {}),
                    click() {
                        const menu = menus[win.id], item = menu?.getMenuItemById(id);
                        if (!item) return;
                        if (command.mode) item.checked = command.mode === selectionModes.get(menu);
                        if (item.enabled) win.send("big5_command", command);
                    }})),
            ]},
            {label: "&View", submenu: [
                {label: "Favorites Manager…", id: "open_favorites_manager", accelerator: "Ctrl+F", enabled: false,
                    click: enabledCommand("openFavoritesManager", "open_favorites_manager")},
                {type: "separator"},
                {label: "Zoom In", id: "zoom_in", accelerator: "CmdorCtrl+=", click: command("zoomIn")},
                {label: "Zoom Out", id: "zoom_out", accelerator: "CmdorCtrl+-", click: command("zoomOut")},
                {label: "Actual Size", id: "actual_size", accelerator: "CmdorCtrl+0", click: command("actualSize")},
                {label: "Show Preview", id: "show_preview", type: "checkbox", checked: true,
                    accelerator: "Ctrl+Alt+P", enabled: false, click: enabledCommand("togglePreview", "show_preview")},
                {label: "Display", id: "artwork_display", enabled: false, submenu: [
                    {label: "PTT-style", id: "ptt_style", type: "checkbox", checked: false, click: displayCommand("pttStyle")},
                    {type: "separator"},
                    {label: "Smooth ANSI art", id: "smooth_ansi_art", type: "checkbox", checked: false, click: displayCommand("smoothAnsiArt")},
                    {label: "Smooth text", id: "smooth_artwork_text", type: "checkbox", checked: true, click: displayCommand("smoothText")}
                ]},
                {label: "Drawing Grids", id: "drawing_grids", enabled: false, submenu: drawingGridPresets.map(({id, columns, rows}) => ({
                    id, label: `${columns}×${rows}`, type: "checkbox", checked: false, click: () => toggleDrawingGrid(id)
                }))},
                {type: "separator"},
                {label: "Open Reference Image…", id: "open_reference_image", accelerator: "CmdorCtrl+Shift+O", enabled: false,
                    click: enabledCommand("openReferenceImage", "open_reference_image")},
                {label: "Show Reference Image", id: "show_reference_image", type: "checkbox", accelerator: "Ctrl+Tab", enabled: false,
                    click: enabledCommand("toggleReferenceImage", "show_reference_image")},
                {label: "Increase Reference Opacity", id: "increase_reference_opacity", accelerator: "Alt+]", enabled: false,
                    click: enabledCommand("increaseReferenceOpacity", "increase_reference_opacity")},
                {label: "Decrease Reference Opacity", id: "decrease_reference_opacity", accelerator: "Alt+[", enabled: false,
                    click: enabledCommand("decreaseReferenceOpacity", "decrease_reference_opacity")},
            ]},
        ];
        if (darwin) template.unshift(supported_app);
        if (darwin) template.push(window_menu_items);
        template.push(supported_help);
        if (debug) template.push(debug_menu_template(win));
        const menu = electron.Menu.buildFromTemplate(template); menus[win.id] = menu;
        drawingGridStates.set(menu, gridState);
        return menu;
    }
    get dock_menu() {
        return electron.Menu.buildFromTemplate([
            {label: "New Document", click() {event.emit("new_document");}},
            {label: "Open…", click() {event.emit("open");}},
        ]);
    }
    cleanup(id) { delete menus[id]; }
}

const event = new MenuEvent();
module.exports = event;
