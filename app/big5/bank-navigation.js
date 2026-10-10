const {validateBankNavigation} = require("./bank-preferences");

function createBankNavigationPersistence({profileHash, pageCounts, read, write, restore, feedback}) {
    let disposed = false, changes = 0, writes = Promise.resolve();
    const initial = Promise.resolve().then(() => read(profileHash)).then(response => {
        if (disposed || changes) return;
        if (!response?.ok) throw Error(response?.error?.message || "Invalid navigation response");
        if (response.navigation === null) return;
        const navigation = validateBankNavigation(response.navigation, {pageCounts});
        if (!restore(navigation)) throw Error("Saved category pages are not valid for this catalogue");
    }).catch(error => {
        if (!disposed && !changes) feedback(`Character-bank navigation was not restored: ${error.message}`);
    });
    return Object.freeze({
        changed(value) {
            if (disposed) return;
            let navigation;
            try { navigation = validateBankNavigation(value, {pageCounts}); }
            catch (error) { feedback(`Character-bank navigation was not remembered: ${error.message}`); return; }
            const version = ++changes;
            writes = writes.then(async () => {
                // Disposal retires UI/read publication, not captured user writes.
                // Main still enforces ownership at the durable commit boundary.
                const response = await write(profileHash, navigation);
                if (!response?.ok) throw Error(response?.error?.message || "Invalid navigation response");
                if (!disposed && changes === version) feedback("");
            }).catch(error => {
                if (!disposed) feedback(`Character-bank navigation was not remembered: ${error.message}`);
            });
        },
        writesIdle: () => writes,
        idle: async () => { await initial; await writes; },
        dispose() { disposed = true; }
    });
}
module.exports = {createBankNavigationPersistence};
