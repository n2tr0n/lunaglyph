const {app, BrowserWindow} = require("electron");
const path = require("node:path");
const {configureSoftwareRuntime} = require("../../app/big5/runtime");
process.env.MOEB5_ENABLE_GPU = "0"; // Corpus rendering baselines are software-only.
configureSoftwareRuntime(app);
const {parseArgs} = require("../../scripts/big5-corpus-cli");
const timeout = setTimeout(() => { console.error("Corpus assessment timeout"); app.exit(1); }, 120000);
app.whenReady().then(async () => {
    const win = new BrowserWindow({show: false, webPreferences: {nodeIntegration: true, contextIsolation: false, sandbox: false}});
    await win.loadURL("data:text/html,<html><body>Local corpus assessment</body></html>");
    const options = parseArgs(process.argv.slice(2));
    const report = await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, "../../scripts/big5-corpus.js"))}).run(${JSON.stringify(options)})`);
    console.log(JSON.stringify(report, null, 2));
    clearTimeout(timeout); win.destroy(); app.quit();
}).catch(error => { console.error(error); clearTimeout(timeout); app.exit(1); });
