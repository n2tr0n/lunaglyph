const assert = require("node:assert/strict"), path = require("node:path"), fs = require("node:fs");
const {readBounded, parseJson, hash} = require("../../app/big5/util");
const {app} = require("electron"); require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, "../.."));
const args = process.argv.slice(2), family = args[1];
assert.ok((args.length === 2 || args.length === 4 && args[2] === "--config") && args[0] === "--family" && ["line", "rectangle", "ellipse"].includes(family));
const configPath = path.resolve(args[3] || process.env.MOEB5_LOCAL_CONFIG);
const dir = fs.mkdtempSync("/tmp/opencode/shape-replace-authentic-"); app.setPath("userData", path.join(dir, "user"));
const watchdog = setTimeout(() => { console.error("Shape Replace authentic timeout"); app.exit(1); }, 115000);
const context = s => ({state: s.state, cursor: s.cursor, selection: s.selection, rectangle: s.rectangle});
async function pairMatches(d, want) {
    return d.js(`${d.controller}.then(async ui=>{const r=await ui.session.activeResources().renderer.render(${JSON.stringify(want)});for(const [id,canvases]of [['ice_color_container',r.canvases],['blink_off_container',r.hiddenCanvases]]){const nodes=[...document.getElementById(id).querySelectorAll('canvas')];if(nodes.length!==canvases.length)return false;for(let i=0;i<nodes.length;i++){const a=nodes[i],b=canvases[i];if(a.width!==b.width||a.height!==b.height||!Buffer.from(a.getContext('2d').getImageData(0,0,a.width,a.height).data).equals(Buffer.from(b.getContext('2d').getImageData(0,0,b.width,b.height).data)))return false;}}return true;})`);
}
async function pngMatches(d, hidden) {
    return d.js(`${d.controller}.then(async ui=>{for(let i=0;i<40;i++){if((document.getElementById('blink_off_container').style.display!=='none')===${hidden})break;await new Promise(r=>setTimeout(r,50));}if((document.getElementById('blink_off_container').style.display!=='none')!==${hidden})throw Error('requested Blink phase not observed');const r=await ui.command({type:'exportPng'});if(!r.ok)throw Error(r.error.message);const b=r.bytes,U=require('upng-js'),png=U.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),pixels=[...document.querySelectorAll('#ice_color_container canvas')].flatMap(c=>[...c.getContext('2d').getImageData(0,0,c.width,c.height).data]);return Buffer.from(U.toRGBA8(png)[0]).equals(Buffer.from(pixels));})`);
}
app.whenReady().then(async () => {
    const main = require("../../app/moebius"), config = JSON.parse(fs.readFileSync(configPath));
    const mapping = JSON.parse(fs.readFileSync(path.resolve(path.dirname(configPath), config.profilePath)));
    const keeper = await main.new_document_window({backend: "big5", configPath});
    const create = async () => { const win = await main.new_document_window({backend: "big5", configPath}), d = await require("./half-block-driver").createDriver(win); await d.idle(); win.show(); win.focus(); return d; };
    const close = async d => { const closed = new Promise(r => d.win.once("closed", r)); d.win.close(); await closed; };
    const root = await fs.promises.realpath(".local-corpus/intake");
    const manifest = parseJson(await readBounded(".local-corpus/intake-manifest.json", 16 * 1024 * 1024), 16 * 1024 * 1024);
    for (const id of ["B5-0021", "B5-0012"]) {
        const record = manifest.files.find(r => r.sample_id === id); assert.ok(record);
        const raw = await fs.promises.realpath(path.resolve(root, record.relative_path)), relative = path.relative(root, raw);
        assert.ok(relative && relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
        const bytes = await readBounded(raw, 2 * 1024 * 1024); assert.equal(hash(bytes), record.sha256_before);
        let d = await create();
        await d.command({type: "open", kind: "ansi", path: raw}); const imported = await d.state();
        assert.equal(imported.profileHash, config.profileHash); assert.equal(imported.rendering.cellWidth, 10); assert.equal(imported.rendering.cellHeight, 20);
        assert.equal(imported.rendering.fontHash, "fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2");
        assert.equal(imported.rendering.faceIndex, 0); assert.equal(imported.rendering.runtimeFingerprint, "linux-electron-45.8.2-chrome-156.0.8078.159-software");
        assert.deepEqual(Buffer.from(imported.source.bytesBase64, "base64"), bytes);
        console.log("PASS shape Replace authentic identity", family, id, configPath, imported.profileHash);
        const scroll = async row => { await d.js(`document.getElementById('viewport').scrollTop=${Math.max(0, row * 20 - 60)};true`); await d.frame(); };
        const replace = async () => { await d.click(`#big5-tool-${family}`); await d.click(`#big5-${family}-replace`); };
        const owner = imported.cells.findIndex((c, i) => {
            const cp = c.bytes?.length === 2 && mapping.pairs[Buffer.from(c.bytes).toString("hex")]?.codePointAt(0);
            return cp && !(cp >= 0x2581 && cp <= 0x258f) && i % 80 < 77;
        }); assert.ok(owner >= 0);
        const x = owner % 80 + 1, y = Math.floor(owner / 80), index = owner + 1;
        // Establish one physical Blink flag through the retained production tool.
        await d.click("#big5-tool-draw"); await d.click("#big5-draw-blink"); await scroll(y); await d.stroke([x, y * 2]);
        const marked = await d.state(), markWant = structuredClone(imported); markWant.cells[index].blink = true; assert.deepEqual(marked, markWant);
        const from = marked.cells[index].bg, to = 8 + (from + 1) % 8;
        await d.colors(to, from); await replace(); await scroll(y); const before = await d.status(); await d.stroke([x, y * 2]);
        let want = structuredClone(marked); want.cells[index].bg = (from + 1) % 8; if (marked.cells[index].fg === from) want.cells[index].fg = to;
        assert.deepEqual(await d.state(), want, "authentic partial owner keeps untargeted half and source context exact");
        assert.equal(await pairMatches(d, want), true);
        const edited = context(await d.status()); await d.command({type: "undo"}); assert.deepEqual(context(await d.status()), context(before));
        await d.command({type: "redo"}); assert.deepEqual(context(await d.status()), edited);
        const space = (s, i) => s.cells[i]?.owner === i && s.cells[i].bytes?.length === 1 && s.cells[i].bytes[0] === 32;
        const pair = want.cells.findIndex((c, i) => i % 80 % 2 === 0 && i % 80 < 78 && space(want, i) && space(want, i + 1) && !c.blink && i !== owner && i + 1 !== owner);
        assert.ok(pair >= 0, "original independent spaces exist");
        const px = pair % 80, py = Math.floor(pair / 80);
        await d.click("#big5-tool-draw"); await d.click("#big5-draw-blink"); await scroll(py); await d.stroke([px + 1, py * 2]);
        want.cells[pair + 1].blink = true; assert.deepEqual(await d.state(), want);
        const sourceBg = want.cells[pair].bg, bright = sourceBg + 8, conversionBefore = await d.status();
        await d.colors(bright, sourceBg); await replace(); await scroll(py); await d.stroke([px, py * 2]);
        want.cells[pair] = {owner: pair, bytes: [0xa2, 0x69], fg: bright, bg: sourceBg, blink: false};
        want.cells[pair + 1] = {owner: pair, bytes: null, fg: want.cells[pair + 1].bg, bg: want.cells[pair + 1].bg, blink: true};
        assert.deepEqual(await d.state(), want, "authentic one-cell shape converts with protected mixed-Blink helper");
        assert.equal(await pairMatches(d, want), true);
        const tile = await d.js(`(()=>{let y=${py * 20};for(const c of document.querySelectorAll('#ice_color_container canvas')){if(y<c.height)return [...c.getContext('2d').getImageData(${px * 10},y,10,20).data];y-=c.height;}throw Error('missing tile');})()`);
        const rgb = want.rendering.palette[bright].match(/../g).map(h => parseInt(h, 16));
        assert.deepEqual(tile, Array.from({length: 200}, () => [...rgb, 255]).flat());
        const converted = context(await d.status()); await d.command({type: "undo"}); assert.deepEqual(context(await d.status()), context(conversionBefore));
        await d.command({type: "redo"}); assert.deepEqual(context(await d.status()), converted);
        await d.colors(2, bright); await d.stroke([px, py * 2]); want.cells[pair].fg = 2; assert.deepEqual(await d.state(), want, "bright source matches actual foreground only");
        for (const hidden of [false, true]) assert.equal(await pngMatches(d, hidden), true);
        const file = path.join(dir, `${id}.mb5`); await d.command({type: "saveAs", destination: file}); assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(file)).state, want);
        await close(d); d = await create(); await d.command({type: "open", kind: "project", path: file});
        assert.deepEqual(await d.state(), want); assert.equal((await d.status()).canUndo, false);
        await replace(); await d.colors(15, (from + 1) % 8); await scroll(y); const reopened = await d.status(); await d.stroke([x, y * 2]);
        const continued = structuredClone(want); if (want.cells[index].fg === (from + 1) % 8) continued.cells[index].fg = 15; continued.cells[index].bg = 7;
        assert.deepEqual(await d.state(), continued);
        const continuedContext = context(await d.status()); await d.command({type: "undo"}); assert.deepEqual(context(await d.status()), context(reopened));
        await d.command({type: "redo"}); assert.deepEqual(context(await d.status()), continuedContext);
        await d.command({type: "saveAs", destination: file}); await close(d);
        d = await create(); await d.command({type: "open", kind: "project", path: file}); assert.deepEqual(await d.state(), continued);
        assert.equal(await pairMatches(d, continued), true);
        for (const hidden of [false, true]) assert.equal(await pngMatches(d, hidden), true);
        await close(d); assert.equal(hash(await readBounded(raw, 2 * 1024 * 1024)), record.sha256_before);
        console.log("PASS shape Replace authentic history/two Close-reopen/continued editing/paired pixels/both-phase-start PNG/source", family, id, record.sha256_before);
    }
    keeper.destroy(); console.log("SHAPE_REPLACE_AUTHENTIC_COMPLETE", family, config.profileHash); clearTimeout(watchdog); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(watchdog); app.exit(1); });
