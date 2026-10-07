const {ipcRenderer} = require("electron");
const remote = require("@electron/remote");
const path = require("node:path");
const fs = require("node:fs/promises");
const {loadLocalConfig} = require("./profile-config");
const {loadFontResource} = require("./font-resource");
const {createRenderer} = require("./renderer");
const {createProjectIO} = require("./project-io");
const {createSession} = require("./session");
const {runtimeFingerprint} = require("./runtime");
const {createPanel} = require("./panel");
const {bindInput, formFocused} = require("./input");
const {unitAt} = require("./model");
const {createWorkspaceView} = require("../document/ui/workspace-view");
const {createWorkspaceControls} = require("../document/ui/workspace-controls");
const win = remote.getCurrentWindow();
const $ = id => document.getElementById(id);
const send = (channel, data = {}) => ipcRenderer.send(channel, {id: win.id, ...data});

async function boot() {
    document.body.dataset.backend = "big5";
    const style = document.createElement("link"); style.rel = "stylesheet"; style.href = "../css/big5.css"; document.head.appendChild(style);
    const elements = Object.fromEntries(["viewport", "preview", "view_frame", "canvas_container", "ice_color_container", "blink_off_container", "blink_on_container", "zoom"].map(id => [id, $(id)]));
    const view = createWorkspaceView({elements});
    const controls = createWorkspaceControls({webContents: remote.getCurrentWebContents(), elements, onZoom: () => view.updateFrame()});
    const outline = document.createElement("div"); outline.id = "big5-selection"; $("editing_layer").appendChild(outline);
    const configPath = new URLSearchParams(location.search).get("config") || process.env.MOEB5_LOCAL_CONFIG;
    if (!configPath) throw Error("Big5 experiment requires an explicit local profile configuration (MOEB5_LOCAL_CONFIG)");
    let config = await loadLocalConfig(configPath), font = await loadFontResource(config);
    let rendering = {id: "converter-canvas-v1", fontHash: config.fontHash, faceIndex: config.faceIndex, cellWidth: 10, cellHeight: 20,
        fontSize: 20, baselinePx: 17, palette: ["000000", "800000", "008000", "808000", "000080", "800080", "008080", "c0c0c0", "808080", "ff0000", "00ff00", "ffff00", "0000ff", "ff00ff", "00ffff", "ffffff"],
        geometryVersion: "converter-shapes-v1", runtimeFingerprint: runtimeFingerprint(process.versions, process.platform)};
    const renderer = createRenderer({profile: config.profile, font});
    const io = createProjectIO({resolveResources: async () => ({profile: config.profile, font, runtimeFingerprint: rendering.runtimeFingerprint})});
    let panel, pending = Promise.resolve();
    function showArtwork(render) {
        if (!render) {
            const state = session.snapshot().state;
            view.setArtwork({width: state.columns * 10, height: state.rows * 20, ice_color_collection: [], preview_collection: []});
            outline.hidden = true; return;
        }
        const previews = render.canvases.map(c => { const p = document.createElement("canvas"); p.width = 260; p.height = Math.round(c.height * 260 / render.width); p.getContext("2d").drawImage(c, 0, 0, p.width, p.height); return p; });
        view.setArtwork({...render, ice_color_collection: render.canvases, preview_collection: previews});
    }
    const session = createSession({profile: config.profile, rendering, renderer, io, notify(status) {
        if (panel) panel.update(status);
        const unit = unitAt(status.state, status.selection.x, status.selection.y);
        Object.assign(outline.style, {left: `${unit.x * 10}px`, top: `${unit.y * 20}px`, width: `${unit.width * 10}px`, height: "20px"});
        outline.hidden = !!status.blockedReasons.length;
        $("columns").textContent = status.state.columns; $("rows").textContent = status.state.rows;
        $("cursor_x").textContent = status.selection.x + 1; $("cursor_y").textContent = status.selection.y + 1;
        send("big5_session_status", {path: status.projectPath, sourcePath: status.sourcePath, dirty: status.dirty, saving: status.saving, canUndo: status.canUndo, canRedo: status.canRedo});
    }});
    async function chooseDestination() {
        const result = await remote.dialog.showSaveDialog(win, {defaultPath: session.snapshot().projectPath || "Untitled.mb5", filters: [{name: "Big5 editable project", extensions: ["mb5"]}]});
        return result.canceled ? null : result.filePath;
    }
    async function confirm() {
        const {response} = await remote.dialog.showMessageBox(win, {message: "Save changes to your Big5 project?", buttons: ["Save", "Cancel", "Discard"], defaultId: 0, cancelId: 1});
        return ["save", "cancel", "discard"][response];
    }
    function command(cmd) {
        const task = session.dispatch({confirm, chooseDestination, ...cmd}).then(result => {
            panel.error(result.ok ? "" : `${result.error.code}: ${result.error.message}${result.error.offset === undefined ? "" : ` (byte offset ${result.error.offset})`}`);
            if (result.ok && Object.hasOwn(result, "render")) showArtwork(result.render);
            return result;
        });
        pending = Promise.all([pending, task]).then(() => undefined);
        return task;
    }
    panel = createPanel({profile: config.profile, rendering, command});
    bindInput({element: elements.canvas_container, snapshot: session.snapshot, command});
    document.addEventListener("focusin", () => send("big5_form_focus", {focused: formFocused(document.activeElement)}));
    document.addEventListener("focusout", () => queueMicrotask(() => send("big5_form_focus", {focused: formFocused(document.activeElement)})));
    async function handleCommand(cmd) {
        if (!cmd || typeof cmd.type !== "string") return;
        if (["undo", "redo"].includes(cmd.type) && formFocused(document.activeElement)) return;
        if (["zoomIn", "zoomOut", "actualSize"].includes(cmd.type)) return controls[cmd.type]();
        if (cmd.type === "resolveResources") {
            const selected = await remote.dialog.showOpenDialog(win, {title: "Resolve exact Big5 configuration", filters: [{name: "Local configuration", extensions: ["json"]}], properties: ["openFile"]});
            if (selected.canceled) return;
            try {
                const candidateConfig = await loadLocalConfig(selected.filePaths[0]), candidateFont = await loadFontResource(candidateConfig);
                const candidateRenderer = createRenderer({profile: candidateConfig.profile, font: candidateFont});
                const candidateIO = createProjectIO({resolveResources: async () => ({profile: candidateConfig.profile, font: candidateFont, runtimeFingerprint: rendering.runtimeFingerprint})});
                const result = await command({type: "resolveResources", resources: {profile: candidateConfig.profile, font: candidateFont, runtimeFingerprint: rendering.runtimeFingerprint}, renderer: candidateRenderer, io: candidateIO});
                if (result.ok) {
                    config = candidateConfig; font = candidateFont; rendering = session.snapshot().state.rendering;
                    $("big5-panel").remove(); panel = createPanel({profile: config.profile, rendering, command}); panel.update(session.snapshot());
                }
            } catch (error) { panel.error(`Resource resolution failed: ${error.message}`); }
            return;
        }
        if (cmd.type === "saveAs" && !Object.hasOwn(cmd, "destination")) {
            const destination = await chooseDestination(); if (!destination) return; cmd = {...cmd, destination};
        }
        if (cmd.type === "exportPng") {
            const destination = await remote.dialog.showSaveDialog(win, {defaultPath: "Artwork.png", filters: [{name: "PNG", extensions: ["png"]}]});
            if (destination.canceled) return;
            const result = await command(cmd);
            if (result.ok) {
                try {
                    if (path.extname(destination.filePath).toLowerCase() !== ".png" || destination.filePath === session.snapshot().sourcePath || destination.filePath === session.snapshot().projectPath) throw Error("PNG export requires a separate .png destination");
                    await fs.writeFile(destination.filePath, result.bytes, {flag: "wx"});
                } catch (error) { panel.error(`PNG export failed: ${error.message}`); }
            }
            return;
        }
        const result = await command(cmd);
        if (cmd.type === "close" && result.closed) send("big5_close_ready");
    }
    panel.update(session.snapshot()); showArtwork(await renderer.render(session.snapshot().state));
    send("big5_ready");
    return {session, command, controls, view, handleCommand, idle: () => pending};
}
const ready = new Promise(resolve => window.addEventListener("DOMContentLoaded", resolve, {once: true})).then(boot);
ipcRenderer.on("big5_command", (event, cmd) => {
    ready.then(ui => ui.handleCommand(cmd), error => {
        if (cmd?.type === "close") send("big5_close_ready");
        else throw error;
    }).catch(error => { if ($("big5-error")) $("big5-error").textContent = error.message; });
});
ipcRenderer.on("big5_initialize", (event, candidate) => {
    ready.then(ui => candidate?.path ? ui.command({type: "open", path: candidate.path, kind: candidate.kind}) : ui.command({type: "select", x: 0, y: 0})).catch(() => send("big5_startup_failed"));
});
ready.catch(error => {
    const message = document.createElement("div"); message.id = "big5-startup-error"; message.textContent = error.message; $("toolbar").appendChild(message);
    send("big5_startup_failed", {message: error.message});
});
module.exports = {ready};
