const assert = require('node:assert/strict');
const {BrowserWindow} = require('electron');

function isPage(win, name) {
    return !win.isDestroyed() && win.webContents.getURL().split('?')[0].endsWith(`/app/html/${name}.html`);
}

async function waitForWelcome() {
    const deadline = Date.now() + 3000;
    while (Date.now() < deadline) {
        const win = BrowserWindow.getAllWindows().find(win => isPage(win, 'welcome') && !win.webContents.isLoading());
        if (win) return win;
        await new Promise(resolve => setTimeout(resolve, 20));
    }
    assert.fail('No welcome window on normal launch');
}

function chooseNew(win) {
    return win.webContents.executeJavaScript(`(() => {
        const button = document.getElementById('welcome-new');
        button.click(); button.click(); return true;
    })()`);
}

module.exports = {isPage, waitForWelcome, chooseNew};
