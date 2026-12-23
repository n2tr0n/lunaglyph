const {fail} = require("./big5/util");
const {listDrawingMenus} = require("./local-drawing-menu");
let nextRequestId = 0;

function connectDrawingWindow(ipcMain, openWindow, {onDisconnected = () => {}} = {}) {
    let target, menu, close, setBusy, disconnectError, active, queue = Promise.resolve();
    let disconnect, stopWatching;
    const opened = openWindow((win, documentMenu, closeWindow, setWindowBusy, alreadyLoaded = false) => {
        target = win; menu = documentMenu; close = closeWindow; setBusy = setWindowBusy;
        disconnect = () => {
            if (disconnectError) return;
            disconnectError = Object.assign(Error("The shared window disconnected"), {code: "WINDOW_CLOSED"});
            active?.reject(disconnectError);
            onDisconnected();
        };
        const contents = win.webContents;
        const navigation = (_event, _url, inPlace, mainFrame) => { if (mainFrame && !inPlace) disconnect(); };
        const watchNavigation = () => contents.on("did-start-navigation", navigation);
        win.once("closed", disconnect);
        contents.on("render-process-gone", disconnect);
        if (alreadyLoaded) watchNavigation();
        else contents.once("did-finish-load", watchNavigation);
        stopWatching = () => {
            win.removeListener("closed", disconnect);
            contents.removeListener("render-process-gone", disconnect);
            contents.removeListener("did-finish-load", watchNavigation);
            contents.removeListener("did-start-navigation", navigation);
        };
    });
    // Also observe startup failure when a client never calls a tool.
    opened.catch(error => console.error(error.message));
    const reply = (event, id, result) => {
        if (!target || target.isDestroyed() || event.sender !== target.webContents ||
            event.senderFrame !== target.webContents.mainFrame || active?.id !== id) return;
        active.resolve(result);
        if (result.closed) setImmediate(close);
    };
    ipcMain.on("lunaglyph_mcp_reply", reply);
    return {
        invoke(tool, args, signal) {
            const task = queue.then(async () => {
                await opened;
                signal.throwIfAborted();
                if (disconnectError) throw disconnectError;
                if (!target || target.isDestroyed()) fail("WINDOW_CLOSED", "The shared window closed");
                if (tool === "editor" && ["acknowledgements", "keyboardShortcuts", "about"].includes(args.action)) {
                    const item = menu.getMenuItemById(args.action === "keyboardShortcuts" ? "keyboard_shortcuts" : args.action);
                    item.click();
                    return {ok: true};
                }
                const id = ++nextRequestId;
                // Keep the queue owned until the renderer replies, including
                // after client cancellation, so edits cannot cross requests.
                const mutating = tool !== "canvas" && (tool !== "controls" || !!args.id);
                try {
                    if (mutating) setBusy?.(true);
                    const result = await new Promise((resolve, reject) => {
                        active = {id, resolve, reject};
                        target.webContents.send("lunaglyph_mcp_call", id, tool, args);
                    });
                    if (tool === "controls" && !args.id && result.ok) return {...result, menus: listDrawingMenus(menu)};
                    return tool === "canvas" && result.ok ? {...result, windowId: target.id} : result;
                } finally {
                    active = undefined;
                    if (mutating) setBusy?.(false);
                }
            });
            queue = task.catch(() => {});
            return task;
        },
        dispose() {
            ipcMain.removeListener("lunaglyph_mcp_reply", reply);
            disconnect?.();
            stopWatching?.();
        }
    };
}

module.exports = {connectDrawingWindow};
