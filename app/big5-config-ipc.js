const fs = require("node:fs/promises");

const registered = new WeakSet();

function registerBig5ConfigIPC({ipcMain, getDocument, remember, validateConfig}) {
    if (!ipcMain || typeof ipcMain.handle !== "function" || typeof getDocument !== "function" ||
        typeof remember !== "function" || typeof validateConfig !== "function") throw new TypeError("Invalid Big5 configuration IPC dependencies");
    if (registered.has(ipcMain)) return;
    registered.add(ipcMain);
    ipcMain.handle("big5_remember_config", async (event, payload) => {
        try {
            if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
                Object.keys(payload).length !== 2 || !Object.hasOwn(payload, "id") || !Object.hasOwn(payload, "configPath") ||
                (typeof payload.id !== "string" && typeof payload.id !== "number") ||
                typeof payload.configPath !== "string" || payload.configPath.length < 1 || payload.configPath.length > 4096 || !payload.configPath.trim())
                throw Object.assign(new Error("Invalid configuration selection request"), {code: "INVALID_RESOURCE"});
            const doc = getDocument(payload.id);
            const win = doc?.win;
            if (!doc || doc.backend !== "big5" || doc.destroyed || !doc.win || doc.win.isDestroyed() ||
                doc.win.webContents !== event.sender || (event.senderFrame && event.senderFrame !== doc.win.webContents.mainFrame))
                throw Object.assign(new Error("Configuration selection is not authorized"), {code: "UNAUTHORIZED"});
            const canonicalPath = await fs.realpath(payload.configPath);
            await validateConfig(canonicalPath, event.sender);
            const current = getDocument(payload.id);
            if (current !== doc || current?.win !== win || current.backend !== "big5" || current.destroyed || win.isDestroyed() ||
                win.webContents !== event.sender || (event.senderFrame && event.senderFrame !== win.webContents.mainFrame))
                throw Object.assign(new Error("Configuration selection is not authorized"), {code: "UNAUTHORIZED"});
            await remember(canonicalPath);
            return {ok: true, path: canonicalPath};
        } catch (error) {
            return {ok: false, error: {code: typeof error?.code === "string" ? error.code : "INVALID_RESOURCE",
                message: typeof error?.message === "string" ? error.message : "Configuration could not be remembered"}};
        }
    });
}

module.exports = {registerBig5ConfigIPC};
