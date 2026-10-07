const {app, BrowserWindow} = require("electron");
const path = require("node:path");
app.disableHardwareAcceleration(); // Reproducible software Canvas on Xvfb, not GPU parity.
const timeout = setTimeout(() => { console.error("Renderer test timeout"); app.exit(1); }, 120000);
app.whenReady().then(async () => {
    const win = new BrowserWindow({show: false, webPreferences: {nodeIntegration: true, contextIsolation: false, sandbox: false}});
    await win.loadURL("data:text/html,<html><body>Local Big5 test harness</body></html>");
    const compare = process.argv.includes("--compare");
    const configIndex = process.argv.indexOf("--config");
    const options = {configPath: configIndex >= 0 ? process.argv[configIndex + 1] : path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json")};
    const modulePath = compare ? path.resolve(__dirname, "../../scripts/big5-compare.js") : path.resolve(__dirname, "renderer-tests.js");
    const result = await win.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).run(${JSON.stringify(options)})`);
    console.log(result);
    clearTimeout(timeout); win.destroy(); app.quit();
}).catch(error => { console.error(error); clearTimeout(timeout); app.exit(1); });
