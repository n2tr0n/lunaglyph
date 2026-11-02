// Local mockup support: read production resources and capture glyph pixels only.
const {app, BrowserWindow} = require('electron');
const fs = require('node:fs');
const root = '/home/me/repo/moeB5ius';
require(root + '/app/big5/runtime').configureSoftwareRuntime(app);
const guard = setTimeout(() => app.exit(1), 60000);
app.whenReady().then(async () => {
    const win = new BrowserWindow({show: false, webPreferences: {nodeIntegration: true, contextIsolation: false, sandbox: false}});
    await win.loadFile(root + '/app/html/connecting.html');
    const data = await win.webContents.executeJavaScript(`(async () => {
        const bundle = await require(${JSON.stringify(root + '/app/big5/resource-bundle')}).loadResourceBundle(${JSON.stringify(root + '/app/big5/data/default-config.json')});
        const catalog = require(${JSON.stringify(root + '/app/big5/character-banks')}).createCharacterCatalog({profile: bundle.profile, glyphStatus: bundle.renderer.glyphStatus});
        const sources = {...catalog.groups, blocks: catalog.blockBanks.flat()};
        const groups = {}, glyphs = {};
        for (const [name, entries] of Object.entries(sources)) {
            groups[name] = {total: name === 'blocks' ? catalog.blockBanks.length : Math.ceil(entries.length / 12), entries: []};
            for (const entry of entries.slice(0, name === 'ascii' ? 95 : 24)) {
                if (!entry) { groups[name].entries.push(null); continue; }
                groups[name].entries.push({key: entry.key, unicode: entry.unicode, width: entry.width, available: entry.available});
                if (entry.available && !glyphs[entry.key]) {
                    const result = await bundle.renderer.renderGlyph({bytes: entry.bytes, rendering: bundle.rendering, attrs: Array.from({length: entry.width}, () => ({fg: 7, bg: 0}))});
                    glyphs[entry.key] = {src: result.canvas.toDataURL('image/png'), width: entry.width * 10};
                }
            }
        }
        const samples = {};
        for (const [name, bytes, attrs] of [
            ['uniform', [0xa4,0xa4], [{fg:7,bg:0},{fg:7,bg:0}]],
            ['split', [0xa4,0xa4], [{fg:9,bg:2},{fg:12,bg:4}]],
            ['single', [65], [{fg:7,bg:0}]]
        ]) {
            const result = await bundle.renderer.renderGlyph({bytes, rendering: bundle.rendering, attrs});
            samples[name] = {src: result.canvas.toDataURL('image/png'), width: bytes.length * 10};
        }
        return {groups, glyphs, samples, profile: bundle.profile.id, rendering: bundle.rendering};
    })()`);
    fs.writeFileSync(__dirname + '/../content/app-previews.json', JSON.stringify(data));
    console.log(JSON.stringify({groups: Object.keys(data.groups), glyphs: Object.keys(data.glyphs).length, profile: data.profile}));
    clearTimeout(guard); win.destroy(); app.quit();
}).catch(error => {console.error(error); clearTimeout(guard); app.exit(1);});
