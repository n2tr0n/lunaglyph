const electron = require("electron");
const path = require("node:path");
const modals = new WeakMap();
function registerModal(win, parent, file) {
    const channels = {
        "resize.html": ["close_modal"], "select_attribute.html": ["close_modal"],
        "sauce.html": ["close_modal"], "fkey_prefs.html": ["close_modal", "set_fkey"],
    }[path.basename(file)];
    if (parent && channels) modals.set(win.webContents, {parent, channels: new Set(channels)});
}
// Scoped facade: only registrations through this object are legacy-only. New
// backend channels register on Electron's real ipcMain and validate explicitly.
function legacyElectron(isExperimental) {
    return {...electron, ipcMain: {on(channel, handler) {
        electron.ipcMain.on(channel, (event, payload, ...args) => {
            const win = electron.BrowserWindow.fromWebContents(event.sender);
            const modal = modals.get(event.sender);
            if ((win && isExperimental(win.id)) || (modal && isExperimental(modal.parent.id))) { event.returnValue = false; return; }
            if (payload?.id !== undefined && (!win || win.id !== payload.id) &&
                !(modal && !modal.parent.isDestroyed() && modal.parent.id === payload.id && modal.channels.has(channel))) { event.returnValue = false; return; }
            return handler(event, payload, ...args);
        });
    }}};
}
module.exports = {legacyElectron, registerModal};
