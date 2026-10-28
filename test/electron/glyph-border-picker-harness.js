'use strict';
const {app, BrowserWindow, ipcMain, nativeImage} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
app.disableHardwareAcceleration(); // Match the existing native renderer's pinned software Canvas setup.
const interactive = process.argv.includes('--interactive');
const artifacts = path.resolve(process.env.MOEB5_PICKER_TEST_ARTIFACTS || '.superpowers/sdd/2026-10-25-glyph-border-settings-implementation/task4/picker');
const userData = fs.mkdtempSync('/tmp/opencode/moeb5-picker-');
app.setPath('userData', userData);
const timer = interactive ? null : setTimeout(() => { console.error('Picker harness timed out'); app.exit(1); }, 30000);
app.whenReady().then(async () => {
    const win = new BrowserWindow({width: 600, height: 720, show: true, webPreferences: {nodeIntegration: true, contextIsolation: false}});
    const css = fs.readFileSync(path.resolve('app/css/big5-settings.css'), 'utf8');
    await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<!doctype html><meta charset="utf-8"><style>html,body {margin:0;min-height:100%;background:#202124;color:#e8eaed;font:14px Roboto,"Segoe UI",sans-serif;} ${css}</style><div id="picker"></div>`));
    fs.mkdirSync(artifacts, {recursive: true});
    win.webContents.debugger.attach('1.3');
    // Test-owned window/main-frame only. No product IPC, preload or test hooks.
    const channel = 'glyph-border-picker-test-input';
    ipcMain.handle(channel, async (event, request) => {
        if (event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame) throw Error('Wrong test sender');
        if (request.kind === 'mouse') return win.webContents.debugger.sendCommand('Input.dispatchMouseEvent', request.params);
        if (request.kind === 'key') return win.webContents.debugger.sendCommand('Input.dispatchKeyEvent', request.params);
        if (request.kind === 'touch') return win.webContents.debugger.sendCommand('Input.dispatchTouchEvent', request.params);
        if (request.kind === 'ax') return win.webContents.debugger.sendCommand('Accessibility.getFullAXTree');
        if (request.kind === 'pixel') {
            // CDP forces a compositor snapshot; capturePage can return the prior
            // empty host frame after rapid dispose/remount, even after renderer rAF.
            const captured = await win.webContents.debugger.sendCommand('Page.captureScreenshot', {format: 'png', fromSurface: true});
            const image = nativeImage.createFromBuffer(Buffer.from(captured.data, 'base64'));
            fs.writeFileSync(path.join(artifacts, 'pixel-sample.png'), image.toPNG());
            const size = image.getSize(), bytes = image.toBitmap();
            const at = (Math.round(request.y) * size.width + Math.round(request.x)) * 4;
            return [bytes[at + 2], bytes[at + 1], bytes[at]];
        }
        if (request.kind === 'screenshot') {
            const file = path.join(artifacts, 'picker-native-preview.png');
            fs.writeFileSync(file, (await win.webContents.capturePage()).toPNG()); return file;
        }
        throw Error('Unknown test request');
    });
    console.log(JSON.stringify({display: process.env.DISPLAY, xauthority: process.env.XAUTHORITY, config: process.env.MOEB5_LOCAL_CONFIG, userData, interactive}));
    try {
        const result = await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve('test/electron/glyph-border-picker-tests.js'))}).run({interactive:${interactive}})`);
        console.log(JSON.stringify(result, null, 2));
        if (interactive) {
            console.log('Disposable preview only; Apply is in-memory. Close window to exit.');
            win.on('closed', () => app.quit()); return;
        }
        clearTimeout(timer); ipcMain.removeHandler(channel); app.exit(result.failed ? 1 : 0);
    } catch (error) { console.error(error.stack || error); clearTimeout(timer); app.exit(1); }
}).catch(error => { console.error(error); app.exit(1); });
