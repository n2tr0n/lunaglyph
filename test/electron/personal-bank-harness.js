const {app, BrowserWindow} = require("electron");
const fs = require("node:fs"), path = require("node:path"), {pathToFileURL} = require("node:url");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
const userAt = process.argv.indexOf("--user-data");
app.setPath("userData", userAt < 0 ? fs.mkdtempSync("/tmp/opencode/personal-banks-") : path.resolve(process.argv[userAt + 1]));
const at = process.argv.indexOf("--config"), configPath = path.resolve(at < 0 ? process.env.MOEB5_LOCAL_CONFIG : process.argv[at + 1]);
const prototype = process.argv.includes("--prototype");
if (process.argv.includes("--persistence") || process.argv.includes("--authentic")) {
    require("./personal-bank-delivery-harness").run({configPath, stage: process.argv.includes("--authentic") ? "authentic" : "persistence",
        phase: process.argv[process.argv.indexOf("--phase") + 1]});
} else if (process.argv.includes("--interaction")) {
    require("./personal-bank-interaction-tests").run({configPath});
} else {
if (Number(prototype) + Number(process.argv.includes("--view")) !== 1 || process.argv.some(arg => ["--interaction", "--authentic", "--persistence"].includes(arg))) throw Error("Specify --view or --prototype; production integration stages are not implemented yet");
const watchdog = prototype ? null : setTimeout(() => { console.error("Personal bank timeout; STOP, no retry"); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const win = new BrowserWindow({show: true, width: 1280, height: 900, webPreferences: {nodeIntegration: true, contextIsolation: false, sandbox: false}});
    win.webContents.on("console-message", (event, level, message) => { if (message.startsWith("PASS:") || level >= 2) console.log(message); });
    await win.loadFile(path.resolve(__dirname, "../../app/html/connecting.html"));
    await win.webContents.executeJavaScript("document.body.replaceChildren(); void 0");
    await win.webContents.executeJavaScript("document.querySelectorAll('link[rel=stylesheet]').forEach(link => { if (new URL(link.href).pathname.endsWith('/connecting.css')) link.remove(); }); void 0");
    const css = pathToFileURL(path.resolve(__dirname, "../../app/css/big5.css")).href;
    await win.webContents.executeJavaScript(`new Promise((resolve,reject)=>{const link=Object.assign(document.createElement('link'),{rel:'stylesheet',href:${JSON.stringify(css)}});link.onload=()=>resolve(true);link.onerror=()=>reject(Error('Stylesheet failed'));document.head.append(link)})`);
    const modulePath = path.resolve(__dirname, prototype ? "personal-bank-prototype.js" : "personal-bank-view-tests.js");
    const result = await win.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).run(${JSON.stringify({configPath})}).then(()=>({ok:true}),error=>({ok:false,message:error.stack||String(error)}))`);
    if (!result.ok) throw Error(result.message);
    if (prototype) { win.on("closed", () => app.quit()); return; }
    clearTimeout(watchdog); win.destroy(); app.quit();
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
}
