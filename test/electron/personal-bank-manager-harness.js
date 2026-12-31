const {app, BrowserWindow} = require("electron");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
const tempRoot = "/tmp/opencode";
fs.mkdirSync(tempRoot, {recursive: true});
const userData = fs.mkdtempSync(path.join(tempRoot, "moeb5-manager-"));
app.setPath("userData", userData);
const watchdog = setTimeout(() => { console.error("Personal bank manager timeout; STOP, no retry"); app.exit(1); }, 115000);
app.whenReady().then(async () => {
    const win = new BrowserWindow({show: true, webPreferences: {nodeIntegration: true, contextIsolation: false, sandbox: false}});
    await win.loadFile(path.join(__dirname, "fixtures/blank-window.html"));
    await win.webContents.executeJavaScript("document.body.replaceChildren(); void 0");
    const css = pathToFileURL(path.resolve(__dirname, "../../app/css/big5.css")).href;
    await win.webContents.executeJavaScript(`new Promise((resolve, reject) => { const link = Object.assign(document.createElement("link"), {rel:"stylesheet",href:${JSON.stringify(css)}}); link.onload=()=>resolve(true); link.onerror=()=>reject(Error("stylesheet failed")); document.head.appendChild(link); })`);
    const modulePath = path.resolve(__dirname, "personal-bank-manager-tests.js");
    const result = await win.webContents.executeJavaScript(`Promise.resolve().then(() => require(${JSON.stringify(modulePath)}).run()).then(()=>'PASS',error=>'FAIL '+(error&&error.stack||String(error)))`);
    if (!result.startsWith("PASS")) throw Error(result);
    const [start, end] = await win.webContents.executeJavaScript(`
        window.bankDrag = require(${JSON.stringify(modulePath)}).startTrustedBankDrag();
        bankDrag.points
    `);
    win.focus();
    const frame = () => win.webContents.executeJavaScript("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
    win.webContents.sendInputEvent({type: "mouseDown", ...start, button: "left", clickCount: 1});
    await frame();
    win.webContents.sendInputEvent({type: "mouseMove", ...end, button: "left", modifiers: ["leftButtonDown"]});
    await frame();
    assert.equal(await win.webContents.executeJavaScript("bankDrag.marked()"), true, "A mouse drag shows an insertion marker");
    win.webContents.sendInputEvent({type: "mouseUp", ...end, button: "left", clickCount: 1});
    await frame();
    assert.deepEqual(await win.webContents.executeJavaScript("bankDrag.finish()"), {banks: ["Second", "Third", "First"], writes: 1, showingGlyphs: true});
    win.webContents.debugger.attach();
    await win.webContents.debugger.sendCommand("Emulation.setEmulatedMedia",
        {features: [{name: "prefers-reduced-motion", value: "reduce"}]});
    await win.webContents.executeJavaScript(`require(${JSON.stringify(modulePath)}).runReducedMotionReorder()`);
    console.log("PASS personal-bank-manager DOM behavioral groups");
    clearTimeout(watchdog); win.destroy(); app.quit();
    fs.rmSync(userData, {recursive: true, force: true, maxRetries: 3});
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
