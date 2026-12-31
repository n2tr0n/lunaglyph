const crypto = require("node:crypto");
const {capturePersonalRecord, capturePersonalOperation, capturePersonalProfile, validatePersonalProfileHash,
    captureFavouriteKeys, captureSlotRow} = require("./big5/personal-banks");
const {isConfirmedPersonalNoncommit} = require("./big5/preference-store");
const registered = new WeakMap();
const channels = ["subscribe", "mutate", "unsubscribe"];
const error = (code, message) => Object.assign(new Error(message), {code});
function token(value) {
    if (typeof value !== "string" || !/^[0-9a-f]{32}$/.test(value)) throw error("PERSONAL_BANK_INVALID", "Invalid personal-bank request identity");
    return value;
}
function captureWireOperation(value) {
    const data = capturePersonalRecord(value);
    const hasSourceSlots = data.type === "transferFavourites" || data.type === "reorderSlots";
    const primitive = value => {
        if (value !== null && !["string", "number", "boolean"].includes(typeof value)) throw error("PERSONAL_BANK_INVALID", "Operation fields must be plain data");
        return value;
    };
    return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, key === "navigation" ?
        Object.fromEntries(Object.entries(capturePersonalRecord(value, ["kind", "bankId", "page"])).map(([key, value]) => [key, primitive(value)])) :
        hasSourceSlots && key === "sourceSlots" ? captureSlotRow(value) :
        data.type === "clearFavourites" && key === "sourceFavourites" ? captureFavouriteKeys(value) : primitive(value)]));
}
function registerPersonalBankIPC({ipcMain, getDocument, read, mutate, lookupProfile = () => null}) {
    if (!ipcMain || typeof ipcMain.handle !== "function" || [getDocument, read, mutate, lookupProfile].some(fn => typeof fn !== "function")) throw TypeError("Invalid personal-bank IPC dependencies");
    if (registered.has(ipcMain)) return registered.get(ipcMain);
    const subscriptions = new Map();
    let disposed = false;
    function owningWindow(event, id) {
        if (!Number.isSafeInteger(id) || id < 1) throw error("PERSONAL_BANK_INVALID", "Invalid document ID");
        const doc = getDocument(id), win = doc?.win, frame = event.senderFrame;
        const owned = () => !disposed && !!doc && getDocument(id) === doc && doc.win === win && doc.backend === "big5" && !doc.destroyed &&
            !!win && !win.isDestroyed() && win.webContents === event.sender && !!frame && frame === event.sender.mainFrame && event.senderFrame === frame;
        if (!owned()) throw error("UNAUTHORIZED", "Personal-bank request is not owned by a live Big5 main frame");
        return {doc, win, owned};
    }
    function retire(record) {
        if (!record) return;
        if (subscriptions.get(record.id) === record) subscriptions.delete(record.id);
        record.win.removeListener?.("closed", record.cleanup);
        record.sender.removeListener?.("destroyed", record.cleanup);
    }
    function authorized(record) { return subscriptions.get(record.id) === record && record.owned(); }
    function check(record) { if (!authorized(record)) throw error("UNAUTHORIZED", "Personal-bank subscription is no longer authorized"); }
    function broadcast(profileHash, value) {
        const state = capturePersonalProfile(value);
        for (const record of subscriptions.values()) {
            if (!authorized(record)) { retire(record); continue; }
            if (record.profileHash !== profileHash) continue;
            try { record.win.webContents.send("big5_personal_banks_changed", {subscriptionId: record.subscriptionId, profileHash, state}); }
            catch { /* A failed notification does not roll back an already durable edit. */ }
        }
    }
    function failure(caught) {
        const response = {ok: false, error: {code: typeof caught?.code === "string" ? caught.code : "PERSONAL_BANK_INVALID",
            message: typeof caught?.message === "string" ? caught.message.slice(0, 1024) : "Personal-bank request failed"}};
        if (caught?.state) response.state = capturePersonalProfile(caught.state);
        return response;
    }
    const handlers = {
        async subscribe(event, payload) {
            let record;
            try {
                const request = capturePersonalRecord(payload, ["id", "profileHash"]);
                validatePersonalProfileHash(request.profileHash);
                const owner = owningWindow(event, request.id);
                retire(subscriptions.get(request.id));
                record = {...owner, sender: event.sender, id: request.id, profileHash: request.profileHash, subscriptionId: crypto.randomBytes(16).toString("hex"), last: null, pending: null};
                record.cleanup = () => retire(record);
                subscriptions.set(request.id, record);
                record.win.once?.("closed", record.cleanup);
                record.win.webContents.once?.("destroyed", record.cleanup);
                const state = capturePersonalProfile(await read(record.profileHash));
                check(record);
                return {ok: true, subscriptionId: record.subscriptionId, profileHash: record.profileHash, state};
            } catch (caught) { retire(record); return failure(caught); }
        },
        async unsubscribe(event, payload) {
            try {
                const request = capturePersonalRecord(payload, ["id", "subscriptionId"]);
                token(request.subscriptionId); owningWindow(event, request.id);
                const record = subscriptions.get(request.id);
                if (record?.subscriptionId === request.subscriptionId) retire(record);
                return {ok: true};
            } catch (caught) { return failure(caught); }
        },
        async mutate(event, payload) {
            try {
                const request = capturePersonalRecord(payload, ["id", "subscriptionId", "requestId", "expectedRevision", "operation"]);
                token(request.subscriptionId); token(request.requestId);
                if (!Number.isSafeInteger(request.expectedRevision) || request.expectedRevision < 0) throw error("PERSONAL_BANK_INVALID", "Invalid expected revision");
                const rawOperation = captureWireOperation(request.operation);
                const captured = {...request, operation: rawOperation};
                if (Buffer.byteLength(JSON.stringify(captured), "utf8") > 16 * 1024) throw error("PERSONAL_BANK_LIMIT", "Personal-bank request exceeds 16 KiB");
                const operation = capturePersonalOperation(rawOperation);
                owningWindow(event, request.id);
                const record = subscriptions.get(request.id);
                if (!record || record.subscriptionId !== request.subscriptionId) throw error("UNAUTHORIZED", "Personal-bank subscription does not belong to this window");
                check(record);
                const signature = JSON.stringify({expectedRevision: request.expectedRevision, operation});
                for (const attempt of [record.pending, record.last]) if (attempt?.requestId === request.requestId) {
                    if (attempt.signature !== signature) throw error("PERSONAL_BANK_INVALID", "Request identity was reused with another operation");
                    const result = await attempt.result;
                    check(record); return result;
                }
                if (record.pending) throw error("PERSONAL_BANK_CONFLICT", "Wait for the pending personal-bank operation");
                const attempt = {requestId: request.requestId, signature};
                // Reserve synchronously before invoking external persistence, including synchronous throws.
                record.pending = attempt;
                attempt.result = Promise.resolve().then(async () => {
                    try {
                        check(record);
                        const profile = lookupProfile(record.profileHash);
                        let saved;
                        try {
                            saved = await mutate(record.profileHash,
                                {expectedRevision: request.expectedRevision, operation}, {authorize: () => authorized(record),
                                    lookupEntry: profile ? key => profile.lookup([...Buffer.from(key, "hex")]) : undefined});
                        } catch (caught) {
                            const rejected = failure(caught);
                            if (operation.type !== "transferFavourites" || !isConfirmedPersonalNoncommit(caught)) return rejected;
                            check(record);
                            return {...rejected, subscriptionId: record.subscriptionId, profileHash: record.profileHash, requestId: request.requestId};
                        }
                        // After the store returns, an error is not proof of noncommit.
                        const state = capturePersonalProfile(saved);
                        if (state.revision > request.expectedRevision) broadcast(record.profileHash, state);
                        check(record);
                        return {ok: true, subscriptionId: record.subscriptionId, profileHash: record.profileHash, requestId: request.requestId, state};
                    } catch (caught) { return failure(caught); }
                });
                const result = await attempt.result;
                if (record.pending === attempt) { record.pending = null; record.last = attempt; }
                check(record); return result;
            } catch (caught) { return failure(caught); }
        }
    };
    for (const channel of channels) ipcMain.handle(`big5_personal_banks_${channel}`, handlers[channel]);
    const service = Object.freeze({dispose() {
        if (disposed) return;
        disposed = true;
        for (const record of subscriptions.values()) retire(record);
        for (const channel of channels) ipcMain.removeHandler?.(`big5_personal_banks_${channel}`);
        registered.delete(ipcMain);
    }});
    registered.set(ipcMain, service);
    return service;
}
module.exports = {registerPersonalBankIPC};
