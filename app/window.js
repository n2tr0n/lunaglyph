const electron = require("electron");
const path = require("node:path");
const remote_main = require("@electron/remote/main");
const darwin = (process.platform == "darwin");
const menu = require("./menu");
const static_wins = {};
const modal_prefs = {maximizable: false, resizable: false, fullscreenable: false, backgroundColor: "#292c33"};
remote_main.initialize();

async function new_win(file, {showOnLoad = false, ...options}, touchbar, touchbar_opts, loadOptions, onCreated = () => {}) {
    return new Promise((resolve, reject) => {
        const win = new electron.BrowserWindow({...options, show: false, useContentSize: true, webPreferences: {nodeIntegration: true, contextIsolation: false}});
        remote_main.enable(win.webContents);
        onCreated(win);
        if (touchbar) touchbar(win, touchbar_opts);
        const show = () => {
            if (win.isDestroyed()) return;
            win.show();
            resolve(win);
        };
        if (!showOnLoad) win.once("ready-to-show", show);
        win.once("closed", () => resolve(win));
        const loaded = win.loadFile(path.resolve(__dirname, "..", file), loadOptions);
        if (showOnLoad) loaded.then(show).catch(reject);
        else loaded.catch(reject);
    });
}

async function new_doc({configPath, configError, diagnoseSelection = false, onCreated} = {}) {
    const file = "app/html/document.html";
    const documentPath = path.resolve(__dirname, "..", file);
    // On Linux, a hidden Wayland window can load without emitting ready-to-show.
    return await new_win(file, {width: 1280, height: 800, minWidth: 800, minHeight: 500,
        backgroundColor: "#292c33", showOnLoad: process.platform === "linux"}, undefined, undefined,
        {query: {backend: "big5", ...(configPath ? {config: configPath} : {}), ...(configError ? {configError} : {}), ...(diagnoseSelection ? {diagnoseSelection: "1"} : {})}}, win => {
            require("./big5-clipboard-ipc").registerBig5ClipboardIPC(win.webContents, documentPath);
            onCreated?.(win);
        });
}

function new_welcome() {
    const win = new electron.BrowserWindow({
        width: 720, height: 600, useContentSize: true, resizable: false, maximizable: false,
        show: false, frame: false, backgroundColor: "#000000",
        webPreferences: {contextIsolation: true, nodeIntegration: false, sandbox: false,
            preload: require("node:path").join(__dirname, "windows/welcome.js")}
    });
    if (darwin) win.on("focus", () => menu.set_application_menu());
    else win.removeMenu();
    win.webContents.on("will-navigate", event => event.preventDefault());
    win.webContents.setWindowOpenHandler(() => ({action: "deny"}));
    win.once("ready-to-show", () => { if (!win.isDestroyed()) win.show(); });
    return win;
}

async function new_modal(file, window_opts, touchbar, touchbar_opts) {
    const win = await new_win(file, {...window_opts, ...modal_prefs}, touchbar, touchbar_opts);
    if (!darwin) win.setMenuBarVisibility(false);
    return win;
}

async function static(file, {onCreated, ...window_opts} = {}, touchbar, touchbar_opts) {
    if (static_wins[file] && !static_wins[file].isDestroyed()) {
        if (static_wins[file].isMinimized()) static_wins[file].restore();
        static_wins[file].focus();
    } else {
        const win = await new_win(file, {...window_opts, maximizable: false, resizable: false, fullscreenable: false}, touchbar, touchbar_opts, undefined, onCreated);
        if (win.isDestroyed()) return win;
        static_wins[file] = win;
        if (!darwin) win.setMenuBarVisibility(false);
        win.on("focus", () => menu.set_application_menu());
        win.on("close", () => delete static_wins[file]);
    }
    return static_wins[file];
}

function close_static(name) {
    if (static_wins[name]) static_wins[name].close();
}

// electron.ipcMain.on("konami_code", (event, opts) => console.log("Konami!"));

module.exports = {new_doc, new_welcome, new_modal, static, close_static};
