// Hold the real renderer resource read until the loading UI has been sampled.
const {ipcRenderer} = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const expectation = JSON.parse(process.env.MOEB5_STARTUP_EXPECT);

if (expectation.checkLoading) {
    const config = path.resolve('app/big5/data/private-slots-default-config.json');
    const open = fs.open;
    const gate = new Promise(resolve => ipcRenderer.once('test_release_startup_resources', resolve));
    fs.open = async function (file, ...args) {
        if (file === config && location.pathname.endsWith('/document.html')) {
            ipcRenderer.send('test_startup_resources_pending');
            await gate;
        }
        return open.call(this, file, ...args);
    };
    const invoke = ipcRenderer.invoke;
    ipcRenderer.invoke = async function (channel, ...args) {
        if (channel !== 'welcome_new' || !location.pathname.endsWith('/welcome.html')) return invoke.call(this, channel, ...args);
        const extra = await invoke.call(this, channel, {path: 'must-not-be-opened.mb5'});
        const first = invoke.call(this, channel);
        const duplicate = await invoke.call(this, channel);
        ipcRenderer.send('test_welcome_admission', {extra, duplicate});
        return first;
    };
}

if (expectation.shellFailure) {
    const send = ipcRenderer.send;
    ipcRenderer.send = function (channel, ...args) {
        send.call(this, channel, ...args);
        if (channel === 'big5_shell_ready') throw Error(expectation.setupError);
    };
}
