const {app, BrowserWindow} = require("electron");
const path = require("node:path");
app.disableHardwareAcceleration();
const timeout = setTimeout(() => { console.error("Blink renderer timeout"); app.exit(1); },120000);
app.whenReady().then(async () => {
    const win = new BrowserWindow({show:false,webPreferences:{nodeIntegration:true,contextIsolation:false,sandbox:false}});
    await win.loadURL("data:text/html,<html><body>Blink raster test</body></html>");
    console.log(await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname,"blink-renderer-tests.js"))}).run()`));
    clearTimeout(timeout); win.destroy(); app.quit();
}).catch(error => {console.error(error);clearTimeout(timeout);app.exit(1);});
