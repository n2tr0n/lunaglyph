const docs = {};
const electron = require("electron");
require("./big5/runtime").configureSoftwareRuntime(electron.app);
const window = require("./window");
const menu = require("./menu");
const path = require("path");
const {productName} = require("../package.json");
let last_win_pos;
const darwin = process.platform === "darwin";
const win32 = process.platform === "win32";
if (win32) electron.app.setAppUserModelId("io.github.n2tr0n.lunaglyph");
let skipWelcomeAtStartup = false;
let welcome;
const fs = require("fs");
const argv = require("minimist")(process.argv.slice(process.defaultApp ? 2 : 1),
    {boolean: ["diagnose-selection", "mcp"], string: ["mcp-attach", "mcp-pipe"]});
const drawingProfile = win32 && argv.mcp && electron.app.commandLine.getSwitchValue("user-data-dir");
if (drawingProfile) electron.app.setPath("userData", drawingProfile);
const prefs = require("./prefs");
function applyTheme({settings}) {
    const theme = settings.theme ?? "system";
    if (electron.nativeTheme.themeSource !== theme) electron.nativeTheme.themeSource = theme;
}
const restoreTheme = () => applyTheme(prefs.readGlyphBorderSettings());
if (electron.app.isReady()) restoreTheme();
else electron.app.once("ready", restoreTheme);
const attachingMcp = Object.hasOwn(argv, "mcp-attach");
if (argv.mcp || attachingMcp) {
    console.log = console.info = console.debug = (...args) => console.error(...args);
}
const diagnoseSelection = argv["diagnose-selection"] === true;
const {classifyFile} = require("./file-routing");
const pendingFiles = new Map();
let nextOpenRequestId = 0;
let welcomeFileLaunches = 0;
const openDialogOptions = {filters: [{name: "Big5 artwork", extensions: ["ans"]}], properties: ["openFile", "multiSelections"]};
const openArtworkFolder = "big5_open_artwork_folder";
const openCurrentArtworkFolder = "big5_open_current_artwork_folder";

function withRememberedFolder(options, preference) {
    const folder = prefs.peek(preference);
    if (typeof folder === "string" && path.isAbsolute(folder)) {
        try {
            fs.accessSync(folder, fs.constants.X_OK);
            fs.opendirSync(folder).closeSync();
            return {...options, defaultPath: folder};
        } catch { /* The folder is no longer accessible; use the native default. */ }
    }
    return options;
}

function rememberSelectedFolder(preference, file) {
    const folder = path.dirname(file);
    if (folder !== prefs.peek(preference)) {
        try { prefs.set(preference, folder); }
        catch { /* Remembering the folder is optional; still open the file. */ }
    }
}
const {selectConfigPath} = require("./big5/config-selection");
const {registerBig5ConfigIPC} = require("./big5-config-ipc");
const {registerBig5BankIPC} = require("./big5-bank-ipc");
const {registerPersonalBankIPC} = require("./big5-personal-bank-ipc");
const knownBankProfiles = new Map();
function rememberKnownBankProfile(profile) {
    if (profile && (knownBankProfiles.has(profile.fingerprint) || knownBankProfiles.size < 32)) knownBankProfiles.set(profile.fingerprint, profile);
}

function cleanup(id) {
    docs[id].stopDrawingClient?.();
    menu.cleanup(id);
    finishFileRequest(docs[id], false);
    last_win_pos = docs[id].win_pos;
    delete docs[id];
    if (Object.keys(docs).length === 0) menu.set_application_menu();
}

async function new_document_window(options = {}) {
    let configPath, configError;
    try {
        configPath = selectConfigPath({explicitPath: options.configPath,
            environmentPath: process.env.MOEB5_LOCAL_CONFIG,
            // Plain startup uses the accepted product repertoire, not an older
            // experiment's remembered default. Explicit test/resource overrides
            // remain available.
            defaultPath: path.join(__dirname, "big5/data/private-slots-default-config.json")}).path;
    } catch (error) { configError = error.message; }
    if (configPath) {
        try { rememberKnownBankProfile((await require("./big5/profile-config").loadLocalConfig(configPath)).profile); }
        catch { /* The existing renderer setup owns resource-error feedback and recovery. */ }
    }
    if (options.canCreate && !options.canCreate()) return null;
    const win = await window.new_doc({configPath, configError, diagnoseSelection, onCreated: register});
    if (!win.isDestroyed()) win.send("big5_initialize");
    return win;
    function register(win) {
        if (last_win_pos) {
            const display = electron.screen.getPrimaryDisplay();
            const [max_x, max_y] = [display.workArea.width + display.workArea.x - 1280, display.workArea.height + display.workArea.y - 800];
            const [new_x, new_y] = [last_win_pos[0] + 30, last_win_pos[1] + 30];
            if (new_x < max_x && new_y < max_y) win.setPosition(new_x, new_y);
        }
        const win_pos = win.getPosition();
        last_win_pos = win_pos;
        const settingsSnapshot = prefs.readGlyphBorderSettings();
        const doc = docs[win.id] = {win, backend: "big5", diagnoseSelection, settingsOpen: false, settingsSaving: false, glyphBorderSettings: settingsSnapshot,
            menu: menu.document_menu(win, prefs.get("debug"), settingsSnapshot, prefs.readGlyphBorderSettings), edited: false,
            saving: false, ready: false, closeRequested: false, win_pos, destroyed: false};
        if (options.mcp) {
            doc.mcp = true;
            options.onDrawingWindow(win, doc.menu, () => {
                if (win.isDestroyed()) return;
                doc.destroyed = true; win.close();
            }, busy => { doc.mcpBusy = busy; });
        }
        // One main-owned accelerator route. preventDefault also suppresses the
        // platform menu accelerator and renderer key/paste events (Electron 28).
        // Ordinary forms retain Chromium's normal copy/cut/paste/select behavior.
        win.webContents.on("before-input-event", (event, input) => {
            if (doc.destroyed || input.isComposing) return;
            const key = input.key.toLowerCase();
            if (key === "f" && input.control && !input.alt && !input.meta && !input.shift) {
                event.preventDefault();
                const item = doc.menu.getMenuItemById("open_favorites_manager");
                if (input.type === "keyDown" && !input.isAutoRepeat && item?.enabled) item.click();
                return;
            }
            if (doc.formFocused || !(darwin ? input.meta : input.control)) return;
            if (input.alt) {
                if (input.shift || (darwin ? input.control : input.meta) || (input.code !== "KeyC" && key !== "c")) return;
                event.preventDefault();
                const item = doc.menu.getMenuItemById("set_canvas_size");
                if (input.type === "keyDown" && !input.isAutoRepeat && item?.enabled) item.click();
                return;
            }
            if (key === "y" && (darwin || !input.control || input.meta || input.shift)) return;
            const id = {c: "copy_selection", x: "cut_selection", v: "paste_block", a: "select_all", z: input.shift ? "redo" : "undo",
                ...(!darwin && key === "y" && !input.shift ? {y: "redo"} : {})}[key];
            if (!id) return;
            event.preventDefault();
            const item = doc.menu.getMenuItemById(id);
            if (input.type === "keyDown" && !input.isAutoRepeat && item?.enabled) item.click();
        });
        win.once("closed", () => { if (docs[win.id]) cleanup(win.id); });
        win.once("show", () => dismissWelcomeFor(doc));
        win.on("focus", () => {
            if (!docs[win.id] || doc.destroyed || win.isDestroyed()) return;
            if (darwin) electron.Menu.setApplicationMenu(doc.modal && !doc.modal.isDestroyed() ? menu.modal_menu : doc.menu);
            else win.setMenu(doc.menu);
        });
        win.on("close", event => {
            if (!doc.destroyed) {
                event.preventDefault();
                if (doc.settingsSaving) return;
                if (doc.settingsOpen) doc.closeAfterSettings = true;
                else doc.closeRequested = true;
                menu.update_state(doc);
                if (doc.shellReady) win.send("big5_command", {type: "close"});
            } else cleanup(win.id);
        });
        options.onCreated?.(win);
    }
}

function showWelcome() {
    if (welcome && !welcome.win.isDestroyed()) return;
    const win = window.new_welcome();
    const owner = welcome = {win, starting: false, editor: null};
    win.on("close", event => { if (owner.settingsSaving) event.preventDefault(); });
    win.once("closed", () => { if (welcome === owner) welcome = null; });
    win.loadFile(path.join(__dirname, "html/welcome.html")).catch(() => {
        if (!win.isDestroyed()) win.close();
    });
}

function dismissWelcomeFor(doc) {
    if (doc.ready && !doc.closeRequested && !doc.closeAfterSettings && !doc.win.isDestroyed() && doc.win.isVisible() &&
        welcome && !welcome.win.isDestroyed() && !welcome.settingsOpen &&
        (welcome.editor === doc.win || !welcome.starting)) welcome.win.close();
}

function acceptWelcomeAction(event, args) {
    const owner = welcome;
    if (args.length || !owner || owner.win.isDestroyed() ||
        event.sender !== owner.win.webContents || !event.senderFrame ||
        event.senderFrame !== event.sender.mainFrame) return null;
    return claimWelcomeAction(owner) ? owner : null;
}

function claimWelcomeAction(owner) {
    if (owner.starting || owner.settingsOpen) return false;
    owner.starting = true;
    return true;
}

function liveWelcome(owner) { return welcome === owner && !owner.win.isDestroyed(); }

electron.ipcMain.handle("welcome_new", async (event, ...args) => {
    const owner = acceptWelcomeAction(event, args);
    return owner ? startWelcomeNew(owner) : false;
});

async function startWelcomeNew(owner) {
    function allowRetry() {
        owner.editor = null;
        owner.starting = false;
        if (liveWelcome(owner)) owner.win.send("welcome_retry");
    }
    try {
        const editor = await new_document_window({canCreate: () => liveWelcome(owner), onCreated(win) {
            owner.editor = win;
            win.once("closed", allowRetry);
        }});
        return !!editor;
    } catch {
        if (owner.editor && !owner.editor.isDestroyed()) owner.editor.destroy();
        allowRetry();
        return false;
    }
}

electron.ipcMain.handle("welcome_open", async (event, ...args) => {
    const owner = acceptWelcomeAction(event, args);
    return owner ? openFromWelcome(owner) : false;
});

async function openFromWelcome(owner) {
    try {
        const options = withRememberedFolder(openDialogOptions, openArtworkFolder);
        const {canceled, filePaths} = await electron.dialog.showOpenDialog(owner.win, options);
        if (canceled || !filePaths.length || !liveWelcome(owner)) return true;
        rememberSelectedFolder(openArtworkFolder, filePaths[0]);
        const opens = [];
        const seen = new Set();
        // A successful editor can close before the next editor has a window.
        welcomeFileLaunches++;
        try {
            for (const file of filePaths) {
                const key = canonical(file);
                if (seen.has(key)) continue;
                seen.add(key);
                const win = await open_file(file);
                if (!win || win.isDestroyed()) continue;
                const doc = docs[win.id];
                if (!doc) continue;
                const opened = doc.requestPath === key ? doc.fileOpenResult : Promise.resolve(isActiveFile(doc, key));
                opens.push(opened.then(success => {
                    if (success && liveWelcome(owner)) owner.win.close();
                }));
            }
        } finally {
            welcomeFileLaunches--;
            quitIfWindowless();
        }
        await Promise.all(opens);
        return true;
    } catch {
        return false;
    } finally {
        owner.starting = false;
    }
}

async function welcomeMenuAction(owner, action) {
    if (!claimWelcomeAction(owner)) return;
    owner.win.send("welcome_pending");
    await action(owner);
    if (liveWelcome(owner) && !owner.starting) owner.win.send("welcome_retry");
}

function big5Window(event, id) {
    if (!Number.isSafeInteger(id) || id < 1) return null;
    const doc = docs[id];
    return doc?.backend === "big5" && !doc.destroyed && doc.win.webContents === event.sender && !doc.win.isDestroyed() &&
        (!event.senderFrame || event.senderFrame === event.sender.mainFrame) ? doc : null;
}
function payloadKeys(payload, keys) {
    return payload && typeof payload === "object" && !Array.isArray(payload) &&
        Object.keys(payload).length === keys.length && keys.every(key => Object.hasOwn(payload, key));
}
function canonical(file) { try { return fs.realpathSync(file); } catch { return path.resolve(file); } }
function activeFilePaths(doc) {
    return [doc.file || doc.sourcePath];
}
function isActiveFile(doc, key) {
    return doc.ready && !doc.closeRequested && !doc.closeAfterSettings &&
        activeFilePaths(doc).some(file => file && canonical(file) === key);
}
function finishFileRequest(doc, success) {
    const finish = doc.finishFileOpen;
    if (!finish) return;
    doc.requestPath = null;
    doc.requestId = null;
    doc.fileOpenResult = null;
    doc.finishFileOpen = null;
    finish(success);
}
registerBig5ConfigIPC({ipcMain: electron.ipcMain, getDocument: id => docs[id],
    remember: prefs.rememberBig5Config, validateConfig: async (...args) => {
        rememberKnownBankProfile(await require("./big5-config-validation").validateBig5Config(...args));
    }});
registerBig5BankIPC({ipcMain: electron.ipcMain, getDocument: id => docs[id],
    read: prefs.readBankNavigation, remember: prefs.rememberBankNavigation});
registerPersonalBankIPC({ipcMain: electron.ipcMain, getDocument: id => docs[id],
    read: prefs.readPersonalBanks, mutate: prefs.mutatePersonalBanks, lookupProfile: hash => knownBankProfiles.get(hash) || null});
require("./selection-trace-ipc").registerSelectionTraceIPC({ipcMain: electron.ipcMain, getDocument: id => docs[id]});
require('./big5-settings-ipc').registerBig5SettingsIPC({ipcMain: electron.ipcMain, getDocument: id => docs[id]?.nativeActionPending ? null : docs[id], listDocuments: () => Object.values(docs),
    getWelcome: () => welcome,
    read: prefs.readGlyphBorderSettings, remember: prefs.rememberGlyphBorderSettings, settingsCommitted: applyTheme,
    modalChanged(changed) {
        if (changed === welcome) {
            if (!changed.settingsOpen && changed.deferredFiles) {
                const files = changed.deferredFiles;
                changed.deferredFiles = null;
                for (const file of files) void open_file(file);
            }
            return;
        }
        if (changed.closeAfterSettings && !changed.settingsOpen && !changed.settingsSaving) {
            changed.closeRequested = true; changed.closeAfterSettings = false;
        }
        const snapshot = prefs.readGlyphBorderSettings();
        for (const doc of Object.values(docs)) { doc.glyphBorderSettings = snapshot; menu.update_state(doc); }
    }});
electron.ipcMain.on("big5_session_status", (event, status) => {
    event.returnValue = false;
    const hasPlacement = !!status && Object.hasOwn(status, "placementMode");
    const hasDisplay = !!status && Object.hasOwn(status, "display");
    if (!payloadKeys(status, ["id", "path", "sourcePath", "dirty", "saving", "canUndo", "canRedo", "blocked", "selectionMode", "hasRectangle", "previewValid", "editMode", ...(hasPlacement ? ["placementMode"] : []), ...(hasDisplay ? ["display"] : [])]) ||
        (hasDisplay && (!payloadKeys(status.display, ["smoothAnsiArt", "smoothText"]) ||
            typeof status.display.smoothAnsiArt !== "boolean" || typeof status.display.smoothText !== "boolean")) ||
        !["dirty", "saving", "canUndo", "canRedo", "blocked", "hasRectangle", "previewValid"].every(key => typeof status[key] === "boolean") ||
        !["unit", "rectangle", "preview"].includes(status.selectionMode) ||
        (status.selectionMode === "rectangle" && !status.hasRectangle) || (status.selectionMode === "unit" && status.hasRectangle) ||
        (status.selectionMode !== "preview" && status.previewValid) || (status.selectionMode === "preview" && (status.canUndo || status.canRedo)) ||
        (hasPlacement && !(status.selectionMode === "preview" ? ["over", "underneath", "transparent"].includes(status.placementMode) : status.placementMode === null)) ||
        !["overwrite", "insert"].includes(status.editMode)) return;
    try {
        if (status.path !== null) {
            classifyFile(status.path);
            if (!path.isAbsolute(status.path)) return;
        }
        if (status.sourcePath !== null && (classifyFile(status.sourcePath).kind !== "ansi" || !path.isAbsolute(status.sourcePath))) return;
    } catch { return; }
    const doc = big5Window(event, status.id); if (!doc) return;
    for (const file of [status.path, status.sourcePath]) if (file && file !== doc.file && file !== doc.sourcePath) electron.app.addRecentDocument(file);
    doc.file = status.path; doc.sourcePath = status.sourcePath; doc.edited = status.dirty; doc.saving = status.saving;
    doc.editMode = status.editMode;
    if (hasDisplay) doc.artworkDisplay = status.display;
    Object.assign(doc, {blocked: status.blocked, canUndo: status.canUndo, canRedo: status.canRedo, selectionMode: status.selectionMode,
        hasRectangle: status.hasRectangle, previewValid: status.previewValid, placementMode: status.placementMode});
    doc.win.setRepresentedFilename(status.path || ""); doc.win.setDocumentEdited(status.dirty);
    const name = status.path ? path.basename(status.path) : status.sourcePath ? path.basename(status.sourcePath) : "Untitled";
    doc.win.setTitle(`${status.dirty ? "* " : ""}${name} — ${productName}`);
    try { doc.drawingClient?.setName?.(name); }
    catch (error) { console.error(`Could not update drawing session name: ${error.message}`); }
    if (doc.drawingClient && doc.drawingClientName !== name) publishDrawingClient(doc);
    menu.update_state(doc);
});
electron.ipcMain.on("big5_reference_state", (event, payload) => {
    if (!event.senderFrame || event.senderFrame !== event.sender.mainFrame ||
        !payloadKeys(payload, ["id", "loaded", "shown"]) || typeof payload.loaded !== "boolean" ||
        typeof payload.shown !== "boolean" || (payload.shown && !payload.loaded)) return;
    const doc = big5Window(event, payload.id);
    if (!doc?.ready) return;
    doc.referenceLoaded = payload.loaded;
    doc.referenceShown = payload.shown;
    menu.update_state(doc);
});
electron.ipcMain.on("big5_preview_state", (event, payload) => {
    if (!event.senderFrame || event.senderFrame !== event.sender.mainFrame ||
        !payloadKeys(payload, ["id", "shown"]) || typeof payload.shown !== "boolean") return;
    const doc = big5Window(event, payload.id);
    if (!doc?.ready) return;
    doc.previewShown = payload.shown;
    menu.update_state(doc);
});
electron.ipcMain.on("big5_drawing_grid_state", (event, payload) => {
    if (!event.senderFrame || event.senderFrame !== event.sender.mainFrame ||
        !payloadKeys(payload, ["id", "requestId", "presetId"]) ||
        !Number.isSafeInteger(payload.requestId) || payload.requestId < 1) return;
    const doc = big5Window(event, payload.id);
    if (doc?.ready) menu.confirmDrawingGrid(doc.menu, payload.requestId, payload.presetId);
});
electron.ipcMain.on("lunaglyph_mcp_grid", (event, payload) => {
    if (!payloadKeys(payload, ["id", "presetId"])) return;
    const doc = big5Window(event, payload.id);
    if ((doc?.mcp || doc?.drawingClient) && doc.ready) menu.setDrawingGridFromApi(doc.menu, payload.presetId);
});
electron.ipcMain.on("lunaglyph_mcp_document_changed", (event, payload) => {
    if (!payloadKeys(payload, ["id"])) return;
    big5Window(event, payload.id)?.stopDrawingClient?.();
});

function publishDrawingClient(doc, {show = false, error} = {}) {
    const win = doc.win;
    if (docs[win.id] !== doc || win.isDestroyed()) return;
    const file = doc.file || doc.sourcePath;
    const name = file ? path.basename(file) : "Untitled";
    const sessionId = doc.drawingClient?.sessionId;
    const phase = error ? "error" : sessionId ? (doc.drawingClientConnected ? "connected" : "waiting") :
        doc.drawingClientStarting ? "starting" : "stopped";
    doc.drawingClientName = name;
    const args = !win32 && process.defaultApp ? [path.resolve(__dirname, "..")] : [];
    const command = win32 ? drawingLauncher() :
        process.platform === "linux" && !process.defaultApp && path.isAbsolute(process.env.APPIMAGE || "") ? process.env.APPIMAGE : process.execPath;
    win.send("lunaglyph_drawing_client_state", {name, phase, show, error, sessionId,
        canStop: !!sessionId && !doc.mcpBusy,
        ...(sessionId && {settings: {command, args: [...args, `--mcp-attach=${sessionId}`]}})
    });
}

function drawingLauncher() {
    return require("./windows-drawing-transport").windowsLauncherPath({
        packaged: electron.app.isPackaged, resourcesPath: process.resourcesPath
    });
}

function startDrawingTransport(invoke, options) {
    if (win32) return require("./windows-drawing-transport").startWindowsDrawing(invoke, {
        ...options, executable: drawingLauncher()
    });
    return require("./local-drawing-attach").startAttachableDrawing(electron.app.getPath("userData"), invoke, options);
}

electron.ipcMain.handle("lunaglyph_stop_drawing_client", (event, payload) => {
    if (!payloadKeys(payload, ["id", "sessionId"])) return {ok: false, message: "Cannot stop this sharing session."};
    const doc = big5Window(event, payload.id);
    if (!doc?.drawingClient || doc.drawingClient.sessionId !== payload.sessionId) {
        return {ok: false, message: "This drawing is no longer shared."};
    }
    if (doc.mcpBusy) return {ok: false, message: "An edit is in progress. Try again when it finishes."};
    doc.stopDrawingClient();
    return {ok: true};
});

menu.on("show_drawing_client", async win => {
    const doc = docs[win.id];
    if (!doc?.ready || doc.mcp || doc.mcpBusy || doc.closeRequested || doc.drawingClientStarting) return;
    if (doc.drawingClient) return publishDrawingClient(doc, {show: true});
    doc.drawingClientStarting = true;
    menu.update_state(doc);
    publishDrawingClient(doc, {show: true});
    const {connectDrawingWindow} = require("./local-drawing-window");
    const bridge = connectDrawingWindow(electron.ipcMain, async bind => {
        bind(win, doc.menu, () => {
            if (win.isDestroyed()) return;
            doc.destroyed = true;
            win.close();
        }, busy => {
            doc.mcpBusy = busy;
            if (!win.isDestroyed()) menu.update_state(doc);
            if (doc.drawingClient) publishDrawingClient(doc);
        }, true);
    }, {onDisconnected() { if (doc.stopDrawingClient === stop) stop(); }});
    function stop(error) {
        const transport = doc.drawingClient;
        doc.drawingClient = null;
        doc.stopDrawingClient = null;
        doc.drawingClientStarting = false;
        bridge.dispose();
        transport?.close();
        doc.drawingClientConnected = false;
        if (docs[win.id] === doc && !win.isDestroyed()) menu.update_state(doc);
        publishDrawingClient(doc, {error});
    }
    doc.stopDrawingClient = stop;
    try {
        const transport = await startDrawingTransport((tool, args, signal) => {
            if (tool === "editor" && ["new", "open", "revert"].includes(args.action)) {
                return {ok: false, error: {code: "ATTACHED_DOCUMENT_ONLY", message: "This connection can edit only the shared desktop document"}};
            }
            return bridge.invoke(tool, args, signal);
        }, {
            stdio: false,
            name: doc.file || doc.sourcePath ? path.basename(doc.file || doc.sourcePath) : "Untitled",
            onFailure(error) { if (doc.stopDrawingClient === stop) stop(error.message); },
            onConnectionChange(connected) {
                doc.drawingClientConnected = connected;
                if (doc.drawingClient) publishDrawingClient(doc);
            }
        });
        if (doc.stopDrawingClient !== stop) transport.close();
        else {
            doc.drawingClient = transport;
            publishDrawingClient(doc);
        }
    } catch (error) {
        stop(error.message);
    } finally {
        doc.drawingClientStarting = false;
        if (docs[win.id] === doc && !win.isDestroyed()) menu.update_state(doc);
    }
});
electron.ipcMain.on("big5_open_complete", (event, payload) => {
    event.returnValue = false;
    if (!payloadKeys(payload, ["id", "requestId"]) || !Number.isSafeInteger(payload.requestId) || payload.requestId < 1) return;
    const doc = big5Window(event, payload.id);
    if (!doc || doc.closeRequested || doc.requestId !== payload.requestId) return;
    finishFileRequest(doc, isActiveFile(doc, doc.requestPath));
});
electron.ipcMain.on("big5_form_focus", (event, payload) => {
    event.returnValue = false;
    const hasPicker = Object.hasOwn(payload ?? {}, "pickerOpen");
    const hasResize = Object.hasOwn(payload ?? {}, "resizeOpen");
    if (!payloadKeys(payload, ["id", "focused", ...(hasPicker ? ["pickerOpen"] : []), ...(hasResize ? ["resizeOpen"] : [])]) ||
        typeof payload.focused !== "boolean" || (hasPicker && typeof payload.pickerOpen !== "boolean") ||
        (hasResize && (typeof payload.resizeOpen !== "boolean" || (payload.resizeOpen && !payload.focused)))) return;
    const doc = big5Window(event, payload.id);
    if (doc) {
        if (hasPicker) doc.pickerOpen = payload.pickerOpen;
        if (hasResize) doc.resizeOpen = payload.resizeOpen;
        doc.formFocused = payload.focused;
        doc.win.webContents.setIgnoreMenuShortcuts(payload.focused);
        menu.update_state(doc);
    }
});
electron.ipcMain.on("big5_close_ready", (event, payload) => {
    event.returnValue = false;
    if (!payloadKeys(payload, ["id"])) return;
    const doc = big5Window(event, payload.id); if (!doc || !doc.closeRequested) return;
    doc.destroyed = true; doc.win.close();
});
electron.ipcMain.on('big5_close_canceled', (event, payload) => {
    event.returnValue = false;
    if (!event.senderFrame || event.senderFrame.detached || event.senderFrame !== event.sender.mainFrame) return;
    if (!payloadKeys(payload, ['id'])) return;
    const doc = big5Window(event, payload.id);
    if (!doc || !doc.closeRequested || doc.settingsSaving) return;
    doc.closeRequested = false; doc.closeAfterSettings = false; menu.update_state(doc);
    dismissWelcomeFor(doc);
});
electron.ipcMain.on("big5_shell_ready", (event, payload) => {
    event.returnValue = false;
    if (!payloadKeys(payload, ["id"])) return;
    const doc = big5Window(event, payload.id);
    if (doc && !doc.shellReady) { doc.shellReady = true; if (doc.closeRequested) doc.win.send("big5_command", {type: "close"}); }
});
electron.ipcMain.on("big5_ready", (event, payload) => {
    event.returnValue = false;
    if (!payloadKeys(payload, ["id"])) return;
    const doc = big5Window(event, payload.id);
    if (doc && doc.shellReady) {
        doc.ready = true; menu.update_state(doc);
        dismissWelcomeFor(doc);
    }
});

function settleNativeAction(doc) {
    if (docs[doc.win.id] !== doc) return;
    doc.nativeActionPending = false;
    const snapshot = prefs.readGlyphBorderSettings();
    doc.glyphBorderSettings = snapshot;
    menu.update_state(doc);
    // The admission predicate deliberately excludes this document from settings
    // broadcasts while New/Open is pending. Catch up from committed main
    // authority when that restriction ends; do not relax write authorization.
    if (doc.backend !== 'big5' || !doc.shellReady || doc.destroyed || doc.closeRequested ||
        doc.win.isDestroyed() || doc.win.webContents.isDestroyed()) return;
    try { doc.win.webContents.mainFrame?.send('big5_settings_changed', snapshot); }
    catch { /* A disappearing recipient cannot invalidate committed settings. */ }
}
electron.ipcMain.handle("big5_pick_reference_image", async (event, payload) => {
    if (!event.senderFrame || event.senderFrame !== event.sender.mainFrame || !payloadKeys(payload, ["id"])) return null;
    const doc = big5Window(event, payload.id);
    if (!doc?.ready || doc.closeRequested || doc.mcpBusy || doc.settingsOpen || doc.settingsSaving || doc.resizeOpen ||
        doc.pickerOpen || doc.saving || doc.nativeActionPending) return null;
    doc.nativeActionPending = "referenceImage";
    menu.update_state(doc);
    try {
        const preference = "big5_reference_image_folder";
        const options = {
            title: "Open Reference Image",
            filters: [{name: "Images", extensions: ["png", "jpg", "jpeg"]}],
            properties: ["openFile"]
        };
        const result = await electron.dialog.showOpenDialog(doc.win, withRememberedFolder(options, preference));
        if (doc.closeRequested || doc.win.isDestroyed()) return null;
        if (!result.canceled && result.filePaths.length) {
            rememberSelectedFolder(preference, result.filePaths[0]);
        }
        return result;
    } finally {
        settleNativeAction(doc);
    }
});
async function startNew(win) {
    if (argv.mcp && !win) win = Object.values(docs).find(doc => doc.mcp)?.win;
    if (!win && welcome && liveWelcome(welcome)) return welcomeMenuAction(welcome, startWelcomeNew);
    const doc = win && docs[win.id];
    if ((argv.mcp && !doc?.mcp) || (win && (!doc || doc.settingsOpen || doc.settingsSaving || doc.resizeOpen || doc.nativeActionPending || doc.mcpBusy))) return;
    if (doc?.mcp) { win.send("big5_command", {type: "new"}); return win; }
    if (doc) { doc.nativeActionPending = true; menu.update_state(doc); }
    try { return await new_document_window(); }
    finally { if (doc) settleNativeAction(doc); }
}
menu.on('new_document', startNew);
function check_if_file_is_already_open(file) {
    for (const id of Object.keys(docs)) {
        if (!docs[id].win.isDestroyed() && [...activeFilePaths(docs[id]), docs[id].requestPath].some(value => value && canonical(value) === file)) {
            docs[id].win.show(); docs[id].win.focus(); return docs[id].win;
        }
    }
    return null;
}
async function open_file(file) {
    let selected;
    try {
        selected = classifyFile(file);
        if (!fs.statSync(selected.path).isFile()) throw Object.assign(Error("Requested path is not a file"), {code: "INVALID_PATH"});
    } catch (error) { show_open_error(file, error); return null; }
    if (argv.mcp) {
        const doc = Object.values(docs).find(item => item.mcp);
        if (!doc || doc.mcpBusy || doc.win.isDestroyed()) return null;
        doc.win.send("big5_command", {type: "open", ...selected});
        return doc.win;
    }
    const key = canonical(selected.path);
    if (pendingFiles.has(key)) return pendingFiles.get(key);
    const existing = check_if_file_is_already_open(key); if (existing) return existing;
    const request = Promise.resolve().then(async () => {
        const win = await new_document_window();
        if (win.isDestroyed()) return null;
        const doc = docs[win.id];
        const contents = win.webContents;
        const rendererGone = (_event, {reason}) => {
            finishFileRequest(doc, false);
            if (!doc.closeRequested) show_open_error(file, {code: "EDITOR_EXITED", message: `Editor stopped while opening the file (${reason})`});
            if (!win.isDestroyed()) win.destroy();
        };
        doc.requestPath = key; doc.requestId = ++nextOpenRequestId;
        doc.fileOpenResult = new Promise(resolve => {
            doc.finishFileOpen = success => {
                contents.removeListener("render-process-gone", rendererGone);
                resolve(success);
            };
        });
        contents.once("render-process-gone", rendererGone);
        win.send("big5_initialize", {...selected, requestId: doc.requestId});
        return win;
    }).catch(error => { show_open_error(file, error); return null; }).finally(() => pendingFiles.delete(key));
    pendingFiles.set(key, request); return request;
}
function show_open_error(file, error) {
    const requested = file !== null && ["object", "function"].includes(typeof file) ? "<invalid path payload>" : String(file);
    const message = `${requested}\n${error.code || "OPEN_FAILED"}: ${error.message}`;
    if (electron.app.isReady()) electron.dialog.showErrorBox("Cannot open file", message);
    else electron.app.whenReady().then(() => electron.dialog.showErrorBox("Cannot open file", message));
}
async function open(win, current = false) {
    if (argv.mcp && !win) win = Object.values(docs).find(doc => doc.mcp)?.win;
    if (!win && welcome && liveWelcome(welcome)) return welcomeMenuAction(welcome, openFromWelcome);
    if (win && (!docs[win.id] || win.isDestroyed())) return;
    if (win && (docs[win.id].mcpBusy || docs[win.id].settingsOpen || docs[win.id].settingsSaving || docs[win.id].resizeOpen ||
        docs[win.id].nativeActionPending || docs[win.id].pickerOpen)) return;
    const doc = win && docs[win.id];
    if (argv.mcp && (!doc?.mcp || doc.mcpBusy)) return;
    const preference = current ? openCurrentArtworkFolder : openArtworkFolder;
    current ||= !!doc?.mcp;
    if (doc) { doc.nativeActionPending = true; menu.update_state(doc); }
    try {
        const options = doc?.mcp ? {...openDialogOptions, properties: ["openFile"]} : openDialogOptions;
        const files = electron.dialog.showOpenDialogSync(win, withRememberedFolder(options, preference));
        if (!files?.length) return;
        rememberSelectedFolder(preference, files[0]);
        const seen = new Set();
        for (const file of files) {
            if (current && win) {
                try {
                    const selected = classifyFile(file), key = canonical(selected.path);
                    if (seen.has(key)) continue; seen.add(key);
                    if (!win.isDestroyed()) win.send("big5_command", {type: "open", ...selected});
                } catch (error) { show_open_error(file, error); }
            } else await open_file(file);
        }
    } finally { if (doc) settleNativeAction(doc); }
}
menu.on("open", open);
menu.on("open_in_current_window", win => open(win, true));
for (const channel of ["open", "new_document"]) electron.ipcMain.on(channel, (event, payload) => {
    event.returnValue = false;
    if (!payloadKeys(payload, ["id"]) || !big5Window(event, payload.id)) return;
    if (docs[payload.id].settingsOpen || docs[payload.id].settingsSaving) return;
    if (channel === "open") open(docs[payload.id].win); else startNew(docs[payload.id].win);
});
for (const [event, page, width, height] of [
    ["show_acknowledgements", "acknowledgements", 640, 664],
    ["show_about", "about", 396, 144]
]) {
    let pending;
    menu.on(event, () => {
        if (pending) return;
        pending = window.static(`app/html/${page}.html`, {
            width, height, backgroundColor: "#000000", autoHideMenuBar: true, showOnLoad: true,
            onCreated(win) {
                win.webContents.on("will-navigate", event => event.preventDefault());
                win.webContents.setWindowOpenHandler(() => ({action: "deny"}));
            }
        }).catch(error => console.error(error)).finally(() => { pending = undefined; });
    });
}
let keyboardShortcutsPending;
menu.on("show_keyboard_shortcuts", () => {
    if (keyboardShortcutsPending) return;
    keyboardShortcutsPending = window.static("app/html/keyboard-shortcuts.html", {
        // A hidden Help window may never emit ready-to-show on Wayland.
        width: 800, height: 560, backgroundColor: "#000000", autoHideMenuBar: true, showOnLoad: true
    })
        .catch(error => console.error(error))
        .finally(() => { keyboardShortcutsPending = undefined; });
});

function has_documents_open() { return Object.keys(docs).length > 0; }
electron.app.on("open-file", (event, file) => {
    event.preventDefault(); skipWelcomeAtStartup = true;
    if (attachingMcp) return;
    if (welcome?.settingsOpen) {
        (welcome.deferredFiles ??= new Set()).add(file);
        return;
    }
    if (electron.app.isReady()) open_file(file); else electron.app.whenReady().then(() => open_file(file));
});
if (darwin) electron.app.on("activate", () => { if (!argv.mcp && !attachingMcp && !has_documents_open() && !pendingFiles.size) showWelcome(); });
electron.app.on("ready", () => {
    if (attachingMcp) {
        if (win32 || argv.mcp) {
            console.error(win32 ? "On Windows, use the settings copied from Connect an AI drawing client" : "Use --mcp or --mcp-attach, not both");
            electron.app.exit(1);
            return;
        }
        require("./local-drawing-attach").attachDrawing(electron.app.getPath("userData"), argv["mcp-attach"])
            .then(() => electron.app.exit(0), error => { console.error(error.message); electron.app.exit(1); });
        return;
    }
    if (argv.mcp) {
        const sessionId = argv["mcp-pipe"];
        if (win32 && !require("./windows-drawing-transport").windowsSessionId.test(sessionId ?? "")) {
            console.error("On Windows, launch MCP through lunaglyph-mcp.exe");
            electron.app.exit(1);
            return;
        }
        const {connectDrawingWindow} = require("./local-drawing-window");
        let server, ended = false;
        function closeTransport() { ended = true; return server?.close(); }
        const bridge = connectDrawingWindow(electron.ipcMain, onDrawingWindow => new_document_window({mcp: true, onDrawingWindow}),
            {onDisconnected: closeTransport});
        const start = startDrawingTransport(bridge.invoke, {sessionId, onFailure(error) {
            console.error(error.message);
            closeTransport();
        }});
        Promise.resolve(start).then(transport => {
            server = transport;
            if (ended) server.close();
        }).catch(error => { console.error(error.message); electron.app.quit(); });
        if (win32) {
            electron.app.once("before-quit", event => {
                if (!server) return;
                event.preventDefault();
                // Keep Electron alive until the console relay drains the final reply.
                closeTransport().then(() => electron.app.quit());
            });
        }
        electron.app.once("will-quit", () => { bridge.dispose(); closeTransport(); });
        return;
    }
    const files = argv._;
    if (files.length > 0) files.forEach(file => open_file(file));
    else if (!skipWelcomeAtStartup) showWelcome();
    if (darwin) electron.app.dock.setMenu(menu.dock_menu);
});
function quitIfWindowless() {
    if ((!darwin || argv.mcp) && !welcomeFileLaunches && electron.BrowserWindow.getAllWindows().length === 0) electron.app.quit();
}
electron.app.on("window-all-closed", () => { if (darwin && !argv.mcp) menu.set_application_menu(); else quitIfWindowless(); });
if (win32 && prefs.get("ignore_hdpi")) {
    electron.app.commandLine.appendSwitch("high-dpi-support", "true");
    electron.app.commandLine.appendSwitch("force-device-scale-factor", "1");
}
if (darwin) {
    electron.systemPreferences.setUserDefault("NSDisabledDictationMenuItem", "boolean", true);
    electron.systemPreferences.setUserDefault("NSDisabledCharacterPaletteMenuItem", "boolean", true);
}

const obsoleteChannels = ["set_file", "preferences", "show_new_connection_window", "connect_to_server", "get_canvas_size", "document_changed", "destroy", "update_prefs", "discord", "show_rendering_modal", "show_connecting_modal", "close_modal", "chat_input_focus", "chat_input_blur", "set_modal_menu", "set_doc_menu", "get_sauce_info", "update_sauce", "select_attribute", "fkey_prefs", "set_fkey", "ready", "show_controlcharacters", "enable_undo", "disable_undo", "enable_redo", "disable_redo", "enable_reference_image", "disable_clear_reference_image", "enable_selection_menu_items", "disable_selection_menu_items", "disable_selection_menu_items_except_deselect_and_crop", "enable_operation_menu_items", "disable_operation_menu_items", "disable_editing_shortcuts", "enable_editing_shortcuts", "update_menu_checkboxes", "uncheck_transparent", "uncheck_underneath", "check_underneath", "uncheck_over", "check_over", "check_smallscale_guide", "check_square_guide", "check_instagram_guide", "check_file_id_guide", "check_petscii_guide", "check_drawinggrid_4x2", "check_drawinggrid_6x3", "check_drawinggrid_8x4", "check_drawinggrid_12x6", "check_drawinggrid_16x8", "uncheck_all_guides", "enable_chat_window_toggle", "enable_brush_size_shortcuts", "disable_brush_size_shortcuts", "show_editing_touchbar", "show_selection_touchbar", "show_operation_touchbar", "show_brush_touchbar"];
for (const channel of obsoleteChannels) electron.ipcMain.on(channel, event => { event.returnValue = false; });
module.exports = {new_document_window, open_file, open};
