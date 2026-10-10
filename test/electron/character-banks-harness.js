const {app, BrowserWindow, ipcMain} = require("electron");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
const stages = {renderer: "character-bank-renderer-tests.js", view: "character-bank-view-tests.js", input: "character-bank-input-tests.js", persistence: null, authentic: null};
const stage = Object.keys(stages).find(key => process.argv.includes(`--${key}`));
const configIndex = process.argv.indexOf("--config");
const configPath = configIndex >= 0 ? process.argv[configIndex + 1] : process.env.MOEB5_LOCAL_CONFIG;
if (stage === "persistence" || stage === "authentic") {
    require("./character-bank-production-harness").run({stage, configPath});
} else {
const watchdog = setTimeout(() => { console.error("Character banks timeout; STOP, no retry"); app.exit(1); }, 120000);
app.whenReady().then(async () => {
    if (!stage) throw Error("Specify one supported character-bank stage");
    const win = new BrowserWindow({show: true, webPreferences: {nodeIntegration: true, contextIsolation: false, sandbox: false}});
    if (stage === "input") ipcMain.handle("bank_test_input", (event, input) => {
        if (event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame) throw Error("Unowned input driver");
        win.webContents.sendInputEvent(input);
        return true;
    });
    await win.loadFile(path.resolve(__dirname, "../../app/html/connecting.html"));
    await win.webContents.executeJavaScript("document.body.replaceChildren(); void 0");
    const stylesheet = pathToFileURL(path.resolve(__dirname, "../../app/css/big5.css")).href;
    await win.webContents.executeJavaScript(`new Promise((resolve, reject) => { const link = Object.assign(document.createElement("link"), {rel: "stylesheet", href: ${JSON.stringify(stylesheet)}}); link.onload = () => resolve(true); link.onerror = () => reject(Error("Unable to load production Big5 stylesheet")); document.head.appendChild(link); })`);
    win.focus();
    const modulePath = path.resolve(__dirname, stages[stage]);
    const result = await win.webContents.executeJavaScript(`Promise.resolve().then(() => require(${JSON.stringify(modulePath)}).run(${JSON.stringify({configPath})})).then(value => ({ok: true, value}), error => ({ok: false, error: error && error.stack || String(error)}))`);
    if (!result.ok) throw Error(result.error);
    console.log(result.value);
    clearTimeout(watchdog); win.destroy(); app.quit();
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
}
