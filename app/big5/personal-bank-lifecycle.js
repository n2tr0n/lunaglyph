function createPersonalBankLifecycle({client, finishStroke, confirmDiscard, isCurrent}) {
    let retired = false, leaving = null;
    const current = () => !retired && isCurrent();
    function beforeLeave() {
        if (!current()) return Promise.resolve(false);
        if (leaving) return leaving;
        leaving = (async () => {
            await finishStroke();
            await client.idle();
            if (!current()) return false;
            if (client.snapshot().phase !== "unsaved") return true;
            const discard = await confirmDiscard();
            if (!current() || discard !== true) return false;
            client.discard(); return true;
        })().finally(() => { leaving = null; });
        return leaving;
    }
    return Object.freeze({beforeLeave, idle: async () => { await leaving; await client.idle(); },
        retire() { if (retired) return; retired = true; client.dispose(); }});
}
module.exports = {createPersonalBankLifecycle};
