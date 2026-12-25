const {dataRecord, validateProfileHash, validateBankNavigation} = require("./big5/bank-preferences");
const registered = new WeakSet();

function registerBig5BankIPC({ipcMain, getDocument, read, remember}) {
    if (!ipcMain || typeof ipcMain.handle !== "function" || [getDocument, read, remember].some(fn => typeof fn !== "function")) throw new TypeError("Invalid bank IPC dependencies");
    if (registered.has(ipcMain)) return;
    registered.add(ipcMain);
    for (const operation of ["read", "write"]) ipcMain.handle(`big5_bank_navigation_${operation}`, async (event, payload) => {
        try {
            const request = dataRecord(payload, operation === "read" ? ["id", "profileHash"] : ["id", "profileHash", "navigation"]);
            if (!Number.isSafeInteger(request.id) || request.id < 1) throw Object.assign(Error("Invalid document ID"), {code: "INVALID_BANK_NAVIGATION"});
            validateProfileHash(request.profileHash);
            const navigation = operation === "write" ? validateBankNavigation(request.navigation) : null;
            const doc = getDocument(request.id), win = doc?.win, frame = event.senderFrame;
            const authorized = () => !!doc && getDocument(request.id) === doc && doc.win === win && doc.backend === "big5" && !doc.destroyed &&
                !!win && !win.isDestroyed() && win.webContents === event.sender && !!frame && frame === win.webContents.mainFrame && event.senderFrame === frame;
            const check = () => { if (!authorized()) throw Object.assign(Error("Character-bank navigation request is not authorized"), {code: "UNAUTHORIZED"}); };
            check();
            const result = operation === "read" ? await read(request.profileHash) : await remember(request.profileHash, navigation, authorized);
            check();
            return {ok: true, navigation: result === null ? null : validateBankNavigation(result)};
        } catch (error) {
            return {ok: false, error: {code: typeof error?.code === "string" ? error.code : "INVALID_BANK_NAVIGATION",
                message: typeof error?.message === "string" ? error.message : "Character-bank navigation could not be remembered"}};
        }
    });
}
module.exports = {registerBig5BankIPC};
