// Regenerate the bundled Help PNGs from their editable Big5 ANSI sources.
const {app, BrowserWindow} = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
require("../app/big5/runtime").configureSoftwareRuntime(app);

async function render(root) {
    const {loadResourceBundle} = require(`${root}/app/big5/resource-bundle`);
    const {importAnsi} = require(`${root}/app/big5/import`);
    const {readFileSync} = require("node:fs");
    const {profile, rendering, renderer} = await loadResourceBundle(`${root}/app/big5/data/private-slots-default-config.json`);
    // This font's ASCII brackets start 18 pixels above the baseline; keep
    // both strokes inside each 20-pixel cell without changing editor settings.
    const shortcutRendering = {...rendering, baselinePx: 18};
    const assets = [
        ...["drawing", "editing", "floating", "workspace", "dialogs", "studio"].map(name => [`shortcuts/${name}`, 80, 28]),
        ["help/acknowledgements", 64, 30],
        ["help/about", 36, 1]
    ];
    const pages = [];
    for (const [name, columns, rows] of assets) {
        const source = readFileSync(`${root}/assets/ansi/${name}.ans`);
        const state = importAnsi(source, profile, shortcutRendering);
        if (state.columns !== columns || state.rows !== rows || state.source.diagnostics.length) {
            throw new Error(`Invalid Help artwork: ${name}.ans (${state.columns}×${state.rows}; ${state.source.diagnostics.join("; ")})`);
        }
        pages.push([name, Buffer.from(await renderer.exportPng(state)).toString("base64")]);
    }
    return pages;
}

app.setPath("userData", fs.mkdtempSync(path.join(require("node:os").tmpdir(), "lunaglyph-shortcut-render-")));
app.whenReady().then(async () => {
    const win = new BrowserWindow({show: false, webPreferences: {nodeIntegration: true, contextIsolation: false}});
    await win.loadURL("data:text/html,<title>Render LunaGlyph Help artwork</title>");
    const pages = await win.webContents.executeJavaScript(`(${render})(${JSON.stringify(root)})`);
    for (const [name, data] of pages) {
        const file = path.join(root, "app/img", `${name}.png`);
        fs.mkdirSync(path.dirname(file), {recursive: true});
        fs.writeFileSync(file, Buffer.from(data, "base64"));
        console.log(file);
    }
    app.exit(0);
}).catch(error => { console.error(error); app.exit(1); });
