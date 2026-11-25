const {SPECIAL_BANK_IDS, validateBankNavigation} = require("./bank-preferences");

function createBankNavigationPersistence({profileHash, pageCounts, read, write, restore, feedback}) {
    let disposed = false, changes = 0, writes = Promise.resolve();
    const initial = Promise.resolve().then(() => read(profileHash)).then(response => {
        if (disposed || changes) return;
        if (!response?.ok) throw Error(response?.error?.message || "Invalid navigation response");
        if (response.navigation === null) return;
        const saved = validateBankNavigation(response.navigation);
        const pages = {...saved.pages};
        let group = saved.group;
        // The same mapping can be rendered with or without placeable private slots.
        if (pageCounts["private-slots"] > 0 && pageCounts.all > 0) pages.all = Math.min(pages.all, pageCounts.all - 1);
        for (const id of SPECIAL_BANK_IDS) if (pageCounts[id] === 0) {
            pages[id] = 0;
            if (group === id) group = "all";
        }
        const navigation = validateBankNavigation({group, pages}, {pageCounts});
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
