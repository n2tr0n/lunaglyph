const {dataRecord} = require("./big5/bank-preferences");
const {captureGlyphBorders} = require("./big5/glyph-border-settings");
const registered = new WeakSet();
const fail = (code, message) => Object.assign(Error(message), {code});

function registerBig5SettingsIPC({ipcMain, getDocument, listDocuments, read, remember, modalChanged, getWelcome = () => null, settingsCommitted = () => {}}) {
    if (!ipcMain || typeof ipcMain.handle !== "function" || [getDocument, listDocuments, read, remember, modalChanged].some(fn => typeof fn !== "function")) throw TypeError("Invalid settings IPC dependencies");
    if (registered.has(ipcMain)) return;
    registered.add(ipcMain);
    function changed(doc) {
        try { modalChanged(doc); } catch { /* Menu updates cannot change persistence outcomes. */ }
    }
    function broadcast(snapshot) {
        const welcome = getWelcome();
        for (const doc of [...listDocuments(), welcome].filter(Boolean)) {
            try {
                if (doc !== welcome && (getDocument(doc.win?.id) !== doc || doc.backend !== "big5" || !doc.shellReady || doc.destroyed || doc.closeRequested)) continue;
                if (!doc.win || doc.win.isDestroyed() || doc.win.webContents.isDestroyed?.()) continue;
                doc.win.webContents.mainFrame?.send("big5_settings_changed", snapshot);
            } catch { /* A disappearing recipient must not hide a durable commit. */ }
        }
    }
    for (const operation of ["read", "write", "modal"]) ipcMain.handle(`big5_settings_${operation}`, async (event, payload) => {
        let savingDoc;
        try {
            let request;
            const fromWelcome = !Object.hasOwn(payload ?? {}, "id");
            const keys = operation === "read" ? [] : operation === "modal" ? ["open"] : ["expectedRevision", "settings"];
            try { request = dataRecord(payload, fromWelcome ? keys : ["id", ...keys]); }
            catch { throw fail("GLYPH_BORDER_INVALID", "Settings require a plain data request"); }
            if (!fromWelcome && (!Number.isSafeInteger(request.id) || request.id < 1)) throw fail("GLYPH_BORDER_INVALID", "Invalid document ID");
            if (operation === "write") {
                if (!Number.isSafeInteger(request.expectedRevision) || request.expectedRevision < 0) throw fail("GLYPH_BORDER_INVALID", "Invalid expected revision");
                request.settings = captureGlyphBorders(request.settings);
            }
            if (operation === "modal" && typeof request.open !== "boolean") throw fail("GLYPH_BORDER_INVALID", "Invalid modal state");
            const owner = () => fromWelcome ? getWelcome() : getDocument(request.id);
            const doc = owner(), win = doc?.win, frame = event.senderFrame;
            const authorized = () => !!doc && owner() === doc && doc.win === win &&
                (fromWelcome ? !doc.starting && (operation !== "write" || doc.settingsOpen) : doc.backend === "big5" && !doc.destroyed && !doc.closeRequested) &&
                !!win && !win.isDestroyed() && win.webContents === event.sender && !event.sender.isDestroyed?.() && !!frame && !frame.detached && frame === event.sender.mainFrame && frame === event.senderFrame;
            const check = () => { if (!authorized()) throw fail("UNAUTHORIZED", "Settings request is not owned by a live main frame"); };
            check();
            doc.settingsOpen = doc.settingsOpen === true;
            doc.settingsSaving = doc.settingsSaving === true;
            if (operation === "modal") {
                if (!request.open && doc.settingsSaving) throw fail("GLYPH_BORDER_PENDING", "Wait for the pending settings write");
                doc.settingsOpen = request.open; changed(doc); return {ok: true};
            }
            if (operation === "read") {
                const snapshot = await read(); check(); return {ok: true, snapshot};
            }
            if (doc.settingsSaving) throw fail("GLYPH_BORDER_PENDING", "Wait for the pending settings write");
            // Reserve before invoking persistence or yielding: the OS close guard reads this flag.
            savingDoc = doc; doc.settingsSaving = true; changed(doc);
            const snapshot = await remember({expectedRevision: request.expectedRevision, settings: request.settings}, authorized);
            if (snapshot.revision > request.expectedRevision) {
                settingsCommitted(snapshot);
                broadcast(snapshot);
            }
            check();
            return {ok: true, snapshot};
        } catch (error) {
            const result = {ok: false, error: {code: typeof error?.code === "string" ? error.code : "GLYPH_BORDER_INVALID",
                message: typeof error?.message === "string" ? error.message.slice(0, 1024) : "Settings request failed"}};
            if (error?.snapshot) result.snapshot = {revision: error.snapshot.revision, settings: captureGlyphBorders(error.snapshot.settings)};
            return result;
        } finally {
            if (savingDoc) { savingDoc.settingsSaving = false; changed(savingDoc); }
        }
    });
}
module.exports = {registerBig5SettingsIPC};
