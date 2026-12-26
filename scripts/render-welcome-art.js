// Developer-only: regenerate the welcome PNG from the checked-in Big5 ANSI artwork.
// Run from the checkout with: bash scripts/headless-run.sh node_modules/.bin/electron scripts/render-welcome-art.js
// Pass --website to export the same artwork without its version label.
const {app, BrowserWindow} = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
require("../app/big5/runtime").configureSoftwareRuntime(app);

async function render(root, website) {
    const {loadResourceBundle} = require(`${root}/app/big5/resource-bundle`);
    const {importAnsi} = require(`${root}/app/big5/import`);
    const {readFileSync} = require("node:fs");
    const source = readFileSync(`${root}/assets/ansi/NI-LOGO1.ANS`);
    const {profile, rendering, renderer} = await loadResourceBundle(`${root}/app/big5/data/private-slots-default-config.json`);
    const state = importAnsi(source, profile, rendering);
    if (state.columns !== 64 || state.rows !== 24) {
        throw new Error(`NI-LOGO1.ANS must be 64×24 cells; got ${state.columns}×${state.rows}`);
    }
    if (state.source.diagnostics.length) throw new Error(state.source.diagnostics.join("\n"));
    if (!website) return Buffer.from(await renderer.exportPng(state)).toString("base64");

    // The version sits on the second-to-last row, just inside the right border.
    const cells = [...state.cells];
    const versionRow = 22 * state.columns;
    for (let column = 48; column < 62; column++) {
        const index = versionRow + column;
        cells[index] = {...cells[index], bytes: [32]};
    }
    return Buffer.from(await renderer.exportPng({...state, cells})).toString("base64");
}

app.setPath("userData", fs.mkdtempSync(path.join(require("node:os").tmpdir(), "moeb5-welcome-render-")));
app.whenReady().then(async () => {
    const win = new BrowserWindow({show: false, webPreferences: {nodeIntegration: true, contextIsolation: false}});
    await win.loadURL("data:text/html,<title>Local welcome artwork render</title>");
    const website = process.argv[2] === "--website";
    const data = await win.webContents.executeJavaScript(`(${render})(${JSON.stringify(root)}, ${website})`);
    const destination = website ? path.join(root, "docs/site-assets/title-art.png") :
        process.argv[2] || path.join(root, "app/img/welcome-art.png");
    fs.writeFileSync(destination, Buffer.from(data, "base64"));
    console.log(destination);
    app.exit(0);
}).catch(error => { console.error(error); app.exit(1); });
