function createPersonalBankLifecycle({client, finishStroke, confirmDiscard, confirmLeaveUnresolved, isCurrent}) {
    let retired = false, leaving = null;
    const current = () => !retired && isCurrent();
    function beforeLeave() {
        if (!current()) return Promise.resolve(false);
        if (leaving) return leaving;
        leaving = (async () => {
            await finishStroke();
            await client.idle();
            if (!current()) return false;
            const state = client.snapshot();
            if (state.phase !== "unsaved") return true;
            if (state.uncertainTransfer) {
                const leave = await confirmLeaveUnresolved?.();
                return current() && leave === true;
            }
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
