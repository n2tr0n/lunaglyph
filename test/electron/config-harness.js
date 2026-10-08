const {app} = require("electron");
const fs = require("node:fs");
const path = require("node:path");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const scratch = fs.mkdtempSync("/tmp/opencode/moeb5-config-test-");
app.setPath("userData", scratch);
app.whenReady().then(async () => {
    const main = require("../../app/moebius");
    const configPath = path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json");
    const win = await main.new_document_window({backend: "big5", configPath});
    const legacy = await main.new_document_window();
    console.log(await require("./config-tests").run({win, scratch}));
    legacy.destroy(); win.destroy();
    for (const other of require("electron").BrowserWindow.getAllWindows()) other.destroy();
    fs.rmSync(scratch, {recursive: true, force: true});
    app.quit();
}).catch(error => { console.error(error); app.exit(1); });
