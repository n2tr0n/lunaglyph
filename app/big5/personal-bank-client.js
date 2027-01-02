const {randomBytes} = require("node:crypto");
const {capturePersonalRecord, capturePersonalOperation, capturePersonalProfile, emptyPersonalProfile, reducePersonalBanks, validatePersonalProfileHash} = require("./personal-banks");
const {freeze} = require("./util");

function createPersonalBankClient({profileHash, transport, lookupEntry, publish = () => {}}) {
    validatePersonalProfileHash(profileHash);
    let canonical = emptyPersonalProfile(), effective = canonical, localNavigation = canonical.navigation;
    let phase = "loading", feedback = "", pending = null, subscriptionId = null, disposed = false, initial, work = Promise.resolve();
    let navigated = false, navigationQueued = false, early = [];
    const failure = (code, message) => ({ok: false, error: {code, message}});
    const isTransfer = attempt => attempt?.operation.type === "transferFavourites";
    const uncertainTransfer = () => isTransfer(pending) && pending.unknown;
    const snapshot = () => freeze({canonical, effective, phase, pendingOperation: pending?.operation || null, feedback, localNavigation,
        uncertainTransfer: uncertainTransfer()});
    function repairNavigation() {
        if (localNavigation.kind === "custom" && !effective.banks.some(bank => bank.id === localNavigation.bankId)) localNavigation = {kind: "favourites", bankId: null, page: 0};
        if (localNavigation.kind === "favourites") localNavigation = {...localNavigation, page: Math.min(localNavigation.page, Math.max(0, Math.ceil(effective.favourites.length / 12) - 1))};
    }
    function notify() { repairNavigation(); if (!disposed) publish(snapshot()); }
    function accept(value) {
        const state = capturePersonalProfile(value);
        if (state.revision >= canonical.revision) canonical = state;
        if (!pending || (isTransfer(pending) && phase === "unsaved" && !pending.unknown)) effective = canonical;
    }
    const removeListener = transport.onChanged(value => {
        if (disposed || value?.profileHash !== profileHash) return;
        if (!subscriptionId) { if (early.length < 32) early.push(value); return; }
        if (value.subscriptionId !== subscriptionId) return;
        try { accept(value.state); notify(); } catch { /* Invalid publications never alter the saved state. */ }
    });
    function start() {
        if (initial) return initial;
        initial = Promise.resolve().then(() => transport.subscribe(profileHash)).then(async result => {
            if (!result?.ok) throw Object.assign(Error(result?.error?.message || "Unable to read personal banks"), result?.error);
            if (result.profileHash !== profileHash || !/^[0-9a-f]{32}$/.test(result.subscriptionId)) throw Error("Personal-bank subscription ownership mismatch");
            subscriptionId = result.subscriptionId;
            if (disposed) { await transport.unsubscribe(subscriptionId); return failure("UNAUTHORIZED", "Personal-bank panel retired"); }
            accept(result.state);
            for (const value of early) if (value.subscriptionId === subscriptionId) accept(value.state);
            early = [];
            if (!navigated) localNavigation = canonical.navigation;
            phase = "ready"; feedback = ""; notify(); return {ok: true, state: effective};
        }).catch(error => {
            phase = "invalid"; feedback = `Personal banks unavailable; saved data was not changed: ${error.message}`;
            notify(); return failure(error.code || "PERSONAL_BANK_INVALID", error.message);
        });
        return initial;
    }
    function proposal(operation, draftId) {
        if ((operation.type === "favouriteAdd" || operation.type === "assignSlot") && operation.key !== null) {
            const entry = lookupEntry(operation.key);
            if (!entry?.available) throw Object.assign(Error("Character is unavailable in this profile/font"), {code: "PERSONAL_BANK_INVALID"});
        }
        return reducePersonalBanks(canonical, operation, {createBankId: () => draftId}).state;
    }
    function attempt(reconcile = false) {
        const owned = pending;
        const transfer = isTransfer(owned);
        if (!reconcile) {
            try {
                const proposed = proposal(owned.operation, owned.draftId);
                effective = transfer ? canonical : proposed;
                owned.request = freeze({subscriptionId, requestId: randomBytes(16).toString("hex"), expectedRevision: canonical.revision, operation: owned.operation});
            } catch (error) {
                if (transfer) effective = canonical;
                phase = "unsaved"; feedback = `Unsaved personal-bank change — ${error.message}`; notify();
                return Promise.resolve(failure(error.code || "PERSONAL_BANK_INVALID", error.message));
            }
        }
        phase = "saving"; feedback = "Saving personal banks…"; notify();
        // Invoke synchronously: admission/capture precedes any stroke or lifecycle waits.
        let response, transferNoncommit = false;
        try { response = transport.mutate(owned.request); } catch (error) { response = Promise.reject(error); }
        const task = Promise.resolve(response).then(result => {
            if ((transfer || result?.ok) && (result?.profileHash !== profileHash || result?.subscriptionId !== subscriptionId || result?.requestId !== owned.request.requestId)) throw Error("Personal-bank reply ownership mismatch");
            if (transfer) {
                if (result.ok === true) {
                    if (capturePersonalProfile(result.state).revision !== owned.request.expectedRevision + 1)
                        throw Error("Personal-bank transfer reply revision mismatch");
                } else {
                    const fields = ["ok", "profileHash", "subscriptionId", "requestId", "error"];
                    const refused = capturePersonalRecord(result, Object.hasOwn(result, "state") ? [...fields, "state"] : fields);
                    const {code, message} = capturePersonalRecord(refused.error, ["code", "message"]);
                    if (refused.ok !== false || typeof code !== "string" || !code || typeof message !== "string")
                        throw Error("Invalid personal-bank transfer reply");
                }
            }
            if (transfer ? Object.hasOwn(result, "state") : result?.state) accept(result.state);
            if (!result?.ok) {
                transferNoncommit = transfer;
                owned.unknown = false;
                throw Object.assign(Error(result?.error?.message || "Personal-bank save failed"), {known: true, code: result?.error?.code});
            }
            if (!result.state) throw Error("Personal-bank reply has no saved state");
            if (pending !== owned) return result;
            if (!transfer && owned.draftId && localNavigation.bankId === owned.draftId) {
                const bank = result.state.banks.find(bank => bank.name === owned.operation.name);
                if (bank) localNavigation = {...localNavigation, bankId: bank.id};
            }
            pending = null; effective = canonical; phase = "ready"; feedback = ""; notify();
            if (!disposed && navigationQueued) {
                navigationQueued = false;
                const saved = canonical.navigation;
                if (saved.kind !== localNavigation.kind || saved.bankId !== localNavigation.bankId || saved.page !== localNavigation.page) {
                    submit({type: "navigate", navigation: localNavigation});
                }
            }
            return {ok: true, state: effective};
        }).catch(error => {
            const known = transfer ? transferNoncommit : error?.known;
            const code = (known || !transfer) && error?.code || "UNKNOWN_OUTCOME";
            const message = error?.message || "No valid personal-bank reply";
            if (pending === owned) {
                owned.unknown = !known; phase = "unsaved";
                if (transfer && known) effective = canonical;
                feedback = `${transfer && owned.unknown ? "Favorite transfer outcome unknown" : "Unsaved personal-bank change"} — ${code}: ${message}${owned.unknown ? ". Retry will reconcile the same request." : ". Retry or discard."}`;
                notify();
            }
            return failure(code, message);
        });
        work = task.then(() => undefined); return task;
    }
    function submit(value) {
        if (disposed || phase !== "ready" || pending) return Promise.resolve(failure("PERSONAL_BANK_INVALID", "Resolve the pending change before making another personal-bank edit"));
        let operation, draftId, proposed;
        try {
            operation = capturePersonalOperation(value);
            draftId = operation.type === "createBank" || operation.type === "transferFavourites" ? randomBytes(16).toString("hex") : null;
            proposed = proposal(operation, draftId);
        } catch (error) { return Promise.resolve(failure(error.code || "PERSONAL_BANK_INVALID", error.message)); }
        pending = {operation, draftId, unknown: false};
        if (!isTransfer(pending)) effective = proposed;
        return attempt();
    }
    function setLocalNavigation(value) {
        let navigation;
        try {
            navigation = capturePersonalOperation({type: "navigate", navigation: value}).navigation;
            reducePersonalBanks(effective, {type: "navigate", navigation});
        } catch (error) { return Promise.resolve(failure(error.code || "PERSONAL_BANK_INVALID", error.message)); }
        if (disposed) return Promise.resolve(failure("UNAUTHORIZED", "Personal-bank panel retired"));
        navigated = true; localNavigation = navigation; notify();
        if (pending || phase !== "ready") {
            if (phase === "saving") navigationQueued = true;
            return Promise.resolve({ok: true, state: effective});
        }
        return submit({type: "navigate", navigation});
    }
    return Object.freeze({start, snapshot, submit, setLocalNavigation,
        retry() {
            if (disposed || phase !== "unsaved" || !pending) return Promise.resolve(failure("PERSONAL_BANK_INVALID", "No unsaved personal-bank change to retry"));
            return attempt(pending.unknown);
        },
        discard() {
            if (phase !== "unsaved" || uncertainTransfer()) return;
            navigationQueued = false; pending = null; effective = canonical; phase = "ready"; feedback = ""; notify();
        },
        async idle() {
            await initial;
            let attempt;
            do { attempt = work; await attempt; } while (attempt !== work);
        },
        dispose() {
            if (disposed) return;
            disposed = true; early = []; removeListener();
            // Keep the subscription authorized until its already-admitted write settles.
            work = work.then(async () => { if (subscriptionId) await transport.unsubscribe(subscriptionId); }).catch(() => {});
        }
    });
}
module.exports = {createPersonalBankClient};
