// Developer-only: render the original Big5 welcome composition to a PNG.
// Run from the checkout with: bash scripts/headless-run.sh node_modules/.bin/electron scripts/render-welcome-art.js
const {app, BrowserWindow} = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
require("../app/big5/runtime").configureSoftwareRuntime(app);

async function render(root) {
    const {loadResourceBundle} = require(`${root}/app/big5/resource-bundle`);
    const {createBlank} = require(`${root}/app/big5/model`);
    const {profile, rendering, renderer} = await loadResourceBundle(`${root}/app/big5/data/private-slots-default-config.json`);
    const columns = 64, rows = 24;
    const state = structuredClone(createBlank({columns, rows, profile, rendering}));
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) {
            if (x === 0 || x === columns - 1 || y === 0 || y === rows - 1) state.cells[y * columns + x].bytes = [0x23];
        }
    }
    // ＬｕｎａＧｌｙｐｈ — conventional Big5 full-width pairs, not their UAO aliases.
    const title = [0xa2da, 0xa2fd, 0xa2f6, 0xa2e9, 0xa2d5, 0xa2f4, 0xa342, 0xa2f8, 0xa2f0];
    const start = (rows / 2 - 1) * columns + (columns - title.length * 2) / 2;
    title.forEach((pair, i) => {
        const owner = start + i * 2;
        state.cells[owner] = {owner, bytes: [pair >> 8, pair & 255], fg: 11, bg: 0, blink: false};
        state.cells[owner + 1] = {owner, bytes: null, fg: 11, bg: 0, blink: false};
    });
    return Buffer.from(await renderer.exportPng(state)).toString("base64");
}

app.setPath("userData", fs.mkdtempSync(path.join(require("node:os").tmpdir(), "moeb5-welcome-render-")));
app.whenReady().then(async () => {
    const win = new BrowserWindow({show: false, webPreferences: {nodeIntegration: true, contextIsolation: false}});
    await win.loadURL("data:text/html,<title>Local welcome artwork render</title>");
    const data = await win.webContents.executeJavaScript(`(${render})(${JSON.stringify(root)})`);
    const destination = process.argv[2] || path.join(root, "app/img/welcome-art.png");
    fs.writeFileSync(destination, Buffer.from(data, "base64"));
    console.log(destination);
    app.exit(0);
}).catch(error => { console.error(error); app.exit(1); });
