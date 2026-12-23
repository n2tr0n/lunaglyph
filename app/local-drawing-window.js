const {fail} = require("./big5/util");
const {listDrawingMenus} = require("./local-drawing-menu");

function connectDrawingWindow(ipcMain, openWindow) {
    let target, menu, close, setBusy, disconnectError, active, sequence = 0, queue = Promise.resolve();
    const opened = openWindow((win, documentMenu, closeWindow, setWindowBusy) => {
        target = win; menu = documentMenu; close = closeWindow; setBusy = setWindowBusy;
        const disconnected = () => {
            disconnectError ??= Object.assign(Error("The shared window disconnected"), {code: "WINDOW_CLOSED"});
            active?.reject(disconnectError);
        };
        win.once("closed", disconnected);
        win.webContents.on("render-process-gone", disconnected);
        win.webContents.once("did-finish-load", () => {
            win.webContents.on("did-start-navigation", (_event, _url, inPlace, mainFrame) => {
                if (mainFrame && !inPlace) disconnected();
            });
        });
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
                const id = ++sequence;
                // Keep the queue owned until the renderer replies, including
                // after client cancellation, so edits cannot cross requests.
                const mutating = tool !== "canvas" && (tool !== "controls" || !!args.id);
                try {
                    if (mutating) setBusy?.(true);
                    const result = await new Promise((resolve, reject) => {
                        active = {id, resolve, reject};
                        target.webContents.send("lunaglyph_mcp_call", id, tool, args);
                    });
                    return tool === "controls" && !args.id && result.ok ? {...result, menus: listDrawingMenus(menu)} : result;
                } finally {
                    active = undefined;
                    if (mutating) setBusy?.(false);
                }
            });
            queue = task.catch(() => {});
            return task;
        },
        dispose() { ipcMain.removeListener("lunaglyph_mcp_reply", reply); }
    };
}

module.exports = {connectDrawingWindow};
