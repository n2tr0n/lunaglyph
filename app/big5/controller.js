const {ipcRenderer} = require("electron");
const remote = require("@electron/remote");
const path = require("node:path");
const fs = require("node:fs/promises");
const {createResourceRegistry} = require("./resources");
const {loadResourceBundle} = require("./resource-bundle");
const {createProjectIO} = require("./project-io");
const {createSession} = require("./session");
const {createPanel} = require("./panel");
const {bindInput, formFocused} = require("./input");
const {unitAt} = require("./model");
const {createWorkspaceView} = require("../document/ui/workspace-view");
const {createWorkspaceControls} = require("../document/ui/workspace-controls");
const win = remote.getCurrentWindow();
const $ = id => document.getElementById(id);
const send = (channel, data = {}) => ipcRenderer.send(channel, {id: win.id, ...data});
let ui, stopped = false, delivery = Promise.resolve();
const queued = [];
let resolveReady;
const ready = new Promise(resolve => { resolveReady = resolve; });
function alive() { try { return !stopped && !win.isDestroyed(); } catch { return false; } }
window.addEventListener("unload", () => { stopped = true; queued.length = 0; }, {once: true});
function receive(cmd) {
    if (!alive() || !cmd || typeof cmd.type !== "string") return;
    if (cmd.type === "close" && !ui) {
        stopped = true; queued.length = 0; send("big5_close_ready"); return;
    }
    queued.push(cmd);
    if (ui) drain();
}
function drain() {
    for (const cmd of queued.splice(0)) delivery = delivery.then(() => alive() && ui.handleCommand(cmd)).catch(error => {
        if (alive() && $("big5-error")) $("big5-error").textContent = error.message;
    }).finally(() => {
        // A queued setup request is not complete until its actual session dispatch
        // settles (activation, rejection or cancellation), including error display.
        if (alive() && cmd.type === "open" && Number.isSafeInteger(cmd.requestId) && cmd.requestId > 0) send("big5_open_complete", {requestId: cmd.requestId});
    });
}
ipcRenderer.on("big5_command", (event, cmd) => receive(cmd));
ipcRenderer.on("big5_initialize", (event, candidate) => {
    if (candidate?.path) receive({type: "open", path: candidate.path, kind: candidate.kind, requestId: candidate.requestId});
});

async function boot() {
    document.body.dataset.backend = "big5";
    const style = document.createElement("link"); style.rel = "stylesheet"; style.href = "../css/big5.css"; document.head.appendChild(style);
    const elements = Object.fromEntries(["viewport", "preview", "view_frame", "canvas_container", "ice_color_container", "blink_off_container", "blink_on_container", "zoom"].map(id => [id, $(id)]));
    const view = createWorkspaceView({elements});
    const controls = createWorkspaceControls({webContents: remote.getCurrentWebContents(), elements, onZoom: () => view.updateFrame()});
    const outline = document.createElement("div"); outline.id = "big5-selection"; $("editing_layer").appendChild(outline);
    const setup = document.createElement("div"); setup.id = "big5-setup";
    const choose = document.createElement("button"); choose.id = "big5-setup-choose"; choose.textContent = "Choose local configuration…";
    const error = document.createElement("div"); error.id = "big5-setup-error"; error.setAttribute("role", "alert");
    const notice = document.createElement("div"); notice.id = "big5-config-notice";
    setup.append(choose, error); $("toolbar").append(setup, notice);
    let attempting = false;
    async function attempt(configPath, userSelected = false) {
        if (attempting || ui || !alive()) return;
        attempting = true; choose.disabled = true;
        try {
            if (userSelected) {
                const selected = await remote.dialog.showOpenDialog(win, {title: "Choose Big5 local configuration", filters: [{name: "Local configuration", extensions: ["json"]}], properties: ["openFile"]});
                if (!alive() || selected.canceled) return;
                configPath = selected.filePaths[0];
            }
            if (!configPath) throw Error("Choose a Big5 local profile configuration to begin");
            const registry = createResourceRegistry({defaultConfigPath: configPath, loadBundle: loadResourceBundle});
            const defaultBundle = await registry.defaultBundle();
            if (!alive()) return;
            const candidate = await createUI({registry, defaultBundle, elements, view, controls, outline});
            if (!alive()) return;
            if (userSelected) {
                try {
                    const result = await ipcRenderer.invoke("big5_remember_config", {id: win.id, configPath: defaultBundle.configPath});
                    if (!result.ok) throw Error(result.error.message);
                } catch (failure) {
                    if (alive()) notice.textContent = `Temporary selection — configuration was not remembered: ${failure.message}`;
                }
            }
            if (!alive()) return;
            ui = candidate.activate(); setup.hidden = true;
            send("big5_ready"); drain(); resolveReady(ui);
        } catch (failure) {
            if (alive()) error.textContent = `${configPath || "Configuration"}: ${failure.message}`;
        } finally { attempting = false; if (alive()) choose.disabled = false; }
    }
    choose.onclick = () => attempt(null, true);
    send("big5_shell_ready");
    const query = new URLSearchParams(location.search);
    // Main's strict selection failed: do not reinterpret absence as permission
    // to try a lower-priority configuration. The chooser remains recoverable.
    if (query.has("configError")) error.textContent = query.get("configError");
    else await attempt(query.get("config") || process.env.MOEB5_LOCAL_CONFIG);
}
async function createUI({registry, defaultBundle, elements, view, controls, outline}) {
    const {profile, rendering, renderer} = defaultBundle;
    const io = createProjectIO({resolveResources: async state => {
        const bundle = await registry.resolve(state);
        return bundle && {profile: bundle.profile, font: bundle.font, runtimeFingerprint: bundle.rendering.runtimeFingerprint};
    }});
    let panel, panelResources, input, pending = Promise.resolve();
    const ordinaryFormFocused = target => formFocused(target) && !input?.ownsFocus(target);
    function refreshPanel(status) {
        const active = session.activeResources();
        const sameResources = active === panelResources || (active && panelResources &&
            active.profile === panelResources.profile && active.rendering === panelResources.rendering && active.renderer === panelResources.renderer);
        if (!panel || !sameResources) {
            if (panel) panel.dispose();
            panelResources = active;
            panel = createPanel({profile: active?.profile || profile, rendering: active?.rendering || rendering, command});
        }
        panel.update(status);
    }
    function showArtwork(render) {
        if (!render) {
            const state = session.snapshot().state;
            view.setArtwork({width: state.columns * 10, height: state.rows * 20, ice_color_collection: [], preview_collection: []});
            outline.hidden = true; return;
        }
        const previews = render.canvases.map(c => { const p = document.createElement("canvas"); p.width = 260; p.height = Math.round(c.height * 260 / render.width); p.getContext("2d").drawImage(c, 0, 0, p.width, p.height); return p; });
        view.setArtwork({...render, ice_color_collection: render.canvases, preview_collection: previews});
    }
    const session = createSession({defaultBundle, resolveBundle: registry.resolve, io, notify(status) {
        if (!alive()) return;
        if (panel) refreshPanel(status);
        const unit = unitAt(status.state, status.cursor.x, status.cursor.y);
        Object.assign(outline.style, {left: `${unit.x * 10}px`, top: `${unit.y * 20}px`, width: `${unit.width * 10}px`, height: "20px"});
        outline.hidden = !!status.blockedReasons.length;
        $("columns").textContent = status.state.columns; $("rows").textContent = status.state.rows;
        $("cursor_x").textContent = status.cursor.x + 1; $("cursor_y").textContent = status.cursor.y + 1;
        send("big5_session_status", {path: status.projectPath, sourcePath: status.sourcePath, dirty: status.dirty, saving: status.saving, canUndo: status.canUndo, canRedo: status.canRedo, blocked: status.blockedReasons.length > 0});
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
        const epoch = session.snapshot().documentEpoch;
        const task = session.dispatch({confirm, chooseDestination, ...cmd}).then(result => {
            if (!alive()) return result;
            if (["open", "revert"].includes(cmd.type) && result.ok && !result.canceled && session.snapshot().documentEpoch !== epoch) input?.resetForDocument();
            const requested = cmd.type === "open" && typeof cmd.path === "string" ? `${cmd.path}\n` : "";
            panel.error(result.ok ? "" : `${requested}${result.error.code}: ${result.error.message}${result.error.offset === undefined ? "" : ` (byte offset ${result.error.offset})`}`);
            if (result.ok && Object.hasOwn(result, "render")) showArtwork(result.render);
            return result;
        });
        pending = Promise.all([pending, task]).then(() => undefined);
        return task;
    }
    async function handleCommand(cmd) {
        if (!cmd || typeof cmd.type !== "string") return;
        if (["undo", "redo"].includes(cmd.type) && ordinaryFormFocused(document.activeElement)) return;
        if (["zoomIn", "zoomOut", "actualSize"].includes(cmd.type)) return controls[cmd.type]();
        if (cmd.type === "resolveResources") {
            const selected = await remote.dialog.showOpenDialog(win, {title: "Resolve exact Big5 configuration", filters: [{name: "Local configuration", extensions: ["json"]}], properties: ["openFile"]});
            if (selected.canceled) return;
            try {
                const bundle = await registry.register(selected.filePaths[0]);
                if (alive()) await command({type: "resolveResources", bundle});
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
        if (cmd.type === "close" && result.closed) { stopped = true; queued.length = 0; send("big5_close_ready"); }
        return result;
    }
    const painted = await renderer.render(session.snapshot().state);
    if (!alive()) return;
    return {activate() {
        refreshPanel(session.snapshot()); showArtwork(painted);
        input = bindInput({element: elements.canvas_container, snapshot: session.snapshot, command});
        const focus = () => { if (alive()) send("big5_form_focus", {focused: ordinaryFormFocused(document.activeElement)}); };
        const blur = () => queueMicrotask(focus);
        document.addEventListener("focusin", focus); document.addEventListener("focusout", blur);
        window.addEventListener("unload", () => {
            input.dispose(); document.removeEventListener("focusin", focus); document.removeEventListener("focusout", blur);
        }, {once: true});
        return {session, command, controls, view, handleCommand, idle: async () => { await delivery; await pending; }};
    }};
}
window.addEventListener("DOMContentLoaded", () => boot().catch(error => {
    if (alive() && $("big5-setup-error")) $("big5-setup-error").textContent = error.message;
}), {once: true});
module.exports = {ready};
