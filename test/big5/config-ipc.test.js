const assert = require("node:assert/strict");
const test = require("node:test");
const {registerBig5ConfigIPC} = require("../../app/big5-config-ipc");

for (const rejection of ["closed_document", "non_main_frame"]) {
    test(`ownership_rejected_before_validation_${rejection}`, async () => {
        let handler, validations = 0, remembers = 0;
        const sender = {mainFrame: {}}, win = {webContents: sender, isDestroyed: () => false};
        const doc = {backend: "big5", win, ...(rejection === "closed_document" ? {destroyed: true} : {})};
        registerBig5ConfigIPC({ipcMain: {handle: (_, fn) => { handler = fn; }}, getDocument: () => doc,
            remember: async () => { remembers++; }, validateConfig: async () => { validations++; }});
        const event = {sender, ...(rejection === "non_main_frame" ? {senderFrame: {}} : {})};
        const result = await handler(event, {id: 1, configPath: __filename});
        assert.equal(result.ok, false);
        assert.equal(result.error.code, "UNAUTHORIZED");
        assert.equal(validations, 0);
        assert.equal(remembers, 0);
    });
}

for (const rejection of ["closed_document", "non_main_frame"]) {
    test(`ownership_rechecked_after_validation_${rejection}`, async () => {
        let handler, release, entered;
        const gate = new Promise(resolve => { release = resolve; });
        const started = new Promise(resolve => { entered = resolve; });
        const sender = {mainFrame: {}}, win = {webContents: sender, isDestroyed: () => false};
        const doc = {backend: "big5", win};
        let remembers = 0;
        registerBig5ConfigIPC({ipcMain: {handle: (_, fn) => { handler = fn; }}, getDocument: () => doc,
            remember: async () => { remembers++; }, validateConfig: async () => { entered(); await gate; }});
        const event = {sender, senderFrame: sender.mainFrame};
        const pending = handler(event, {id: 1, configPath: __filename});
        await started;
        if (rejection === "closed_document") doc.destroyed = true;
        else sender.mainFrame = {};
        release();
        const result = await pending;
        assert.equal(result.ok, false);
        assert.equal(result.error.code, "UNAUTHORIZED");
        assert.equal(remembers, 0);
    });
}

for (const change of ["destroy", "unregister", "replace", "replace_window", "replace_sender"]) {
    test(`ownership_rechecked_after_validation_${change}`, async () => {
        let handler, release, entered;
        const gate = new Promise(resolve => { release = resolve; });
        const started = new Promise(resolve => { entered = resolve; });
        const sender = {}, win = {webContents: sender, isDestroyed: () => false};
        let doc = {backend: "big5", win};
        let remembers = 0;
        registerBig5ConfigIPC({ipcMain: {handle: (_, fn) => { handler = fn; }}, getDocument: () => doc,
            remember: async () => { remembers++; }, validateConfig: async () => { entered(); await gate; }});
        const pending = handler({sender}, {id: 1, configPath: __filename});
        await started;
        if (change === "destroy") win.isDestroyed = () => true;
        if (change === "unregister") doc = undefined;
        if (change === "replace") doc = {backend: "big5", win};
        if (change === "replace_window") doc.win = {webContents: sender, isDestroyed: () => false};
        if (change === "replace_sender") win.webContents = {};
        release();
        const result = await pending;
        assert.equal(result.ok, false);
        assert.equal(result.error.code, "UNAUTHORIZED");
        assert.equal(remembers, 0);
    });
}
