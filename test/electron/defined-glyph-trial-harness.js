const {app, BrowserWindow} = require("electron");
const path = require("node:path");
require("../../app/big5/runtime").configureSoftwareRuntime(app);

app.whenReady().then(async () => {
    const index = process.argv.indexOf("--config");
    if (index < 0 || !process.argv[index + 1]) throw Error("Expected --config");
    const win = new BrowserWindow({show: false, webPreferences: {nodeIntegration: true, contextIsolation: false, sandbox: false}});
    await win.loadURL("data:text/html,<html></html>");
    await win.webContents.executeJavaScript(`(${run})(${JSON.stringify(path.resolve(__dirname, "../.."))},${JSON.stringify(path.resolve(process.argv[index + 1]))})`);
    console.log("PASS: exact 396-pair coverage, pinned pixels, split colours, original bytes, v4 recovery, legacy reopen and PNG");
    app.exit(0);
}).catch(error => { console.error(error); app.exit(1); });

async function run(root, config) {
    const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), assert = require("node:assert/strict");
    const load = name => require(`${root}/app/big5/${name}`);
    const {loadResourceBundle} = load("resource-bundle"), {createResourceRegistry} = load("resources");
    const {createSession} = load("session"), {createProjectIO} = load("project-io");
    const {createCharacterCatalog} = load("character-banks"), {loadLocalConfig} = load("profile-config");
    const {importAnsi} = load("import"), {encodeProject} = load("project");
    const local = path.dirname(config);
    const manifest = fs.readFileSync(path.join(local, "moeb5ius-missing-glyph-manifest.json"));
    const ref = fs.readFileSync(path.join(local, "moeb5ius-defined-fit/fit-report.json"));
    const {hash} = load("util");
    assert.equal(hash(manifest), "f1934b79d08965ba2a8b0c3e3f274ec905b97c7a6e37dfe32febcecd3d717775");
    assert.equal(hash(ref), "b48384d0a9907405faee0083c732026d1aa26cd3b10974b6c6c644ebbaf830b3");
    const {rows} = JSON.parse(ref);
    const registryAt = defaultConfigPath => createResourceRegistry({defaultConfigPath, loadBundle: loadResourceBundle});
    const normalPath = `${root}/test/electron/fixtures/ptt-digits-default-config.json`;
    const trialRegistry = registryAt(config), normalRegistry = registryAt(normalPath);
    const trial = await trialRegistry.defaultBundle(), normal = await normalRegistry.defaultBundle();
    const {profile, renderer, rendering} = trial;
    assert.equal(profile.fingerprint, normal.profile.fingerprint);
    assert.equal(rendering.supplement.policyId, "observed-ptt-digits-defined-trial-v1");
    const catalog = bundle => createCharacterCatalog({profile: bundle.profile, glyphStatus: bundle.renderer.glyphStatus});
    const before = catalog(normal), after = catalog(trial);
    assert.equal(before.all.filter(x => x.available).length, 19201);
    assert.equal(after.all.filter(x => x.available).length, 19597);
    assert.deepEqual(after.all.filter((x, i) => x.available && !before.all[i].available).map(x => x.key),
        rows.map(row => row.input_hex.replaceAll(" ", "").toLowerCase()));
    assert.deepEqual(after.all.filter(x => !x.available).map(x => x.key),
        JSON.parse(manifest).pairs.filter(row => row.private_use).map(row => row.input_hex.replaceAll(" ", "").toLowerCase()));
    const data = canvas => canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    const attrs = [{fg:9,bg:0},{fg:10,bg:4}];
    const preview = async (bundle, bytes) => data((await bundle.renderer.renderGlyph({bytes, attrs, rendering: bundle.rendering})).canvas);
    const {observedPolicy} = load("supplement-policy");
    for (const [a,b] of [...observedPolicy(normal.rendering.supplement.policyId).pairs,[0xa4,0x40],[0xa2,0x69]]) {
        assert.deepEqual(await preview(trial,[a,b]), await preview(normal,[a,b]), `existing pixels ${a},${b}`);
    }
    const paths = (await loadLocalConfig(config)).observedGlyphFonts;
    const {extractFace} = load("font-resource");
    for (const [role,file] of Object.entries(paths)) {
        const bytes = fs.readFileSync(file), roleId = role.slice(0,-4);
        assert.equal(hash(bytes), rendering.supplement[roleId].fontHash);
        document.fonts.add(await new FontFace(`trial-reference-${roleId}`, Uint8Array.from(roleId === "serif" ? bytes : extractFace(bytes, 0).bytes)).load());
    }
    const pad = document.createElement("canvas"); pad.width = pad.height = 72;
    const ctx = pad.getContext("2d", {willReadFrequently:true}), expectedPixels = new Map();
    for (const row of rows) {
        const bytes = [...Buffer.from(row.input_hex.replaceAll(" ", ""), "hex")], {px, baseline, role, ink} = row.placement;
        if (row.input_hex === "91 F2") assert.deepEqual([role,px,baseline],["deJavu",19,15]);
        assert.equal(profile.lookup(bytes).unicode, row.char);
        ctx.clearRect(0,0,72,72); ctx.font = `${px}px "trial-reference-${role}"`;
        ctx.textBaseline = "alphabetic"; ctx.fillStyle = "#fff"; ctx.fillText(row.char,24,24+baseline);
        const padded = ctx.getImageData(0,0,72,72).data, expected = new Uint8ClampedArray(1600);
        let inkPixels = 0;
        for (let y=0;y<72;y++) for (let x=0;x<72;x++) {
            const alpha = padded[(y*72+x)*4+3];
            if (x<24 || x>=44 || y<24 || y>=44) { assert.equal(alpha,0,`${row.input_hex}: spill`); continue; }
            if (alpha) inkPixels++;
            expected.set(x<34?[alpha,0,0,255]:[0,alpha,Math.round(128*(255-alpha)/255),255], ((y-24)*20+x-24)*4);
        }
        assert.equal(inkPixels,ink,`${row.input_hex}: ink`);
        assert.deepEqual(await preview(trial,bytes),expected,row.input_hex);
        expectedPixels.set(row.input_hex,expected);
    }
    assert.deepEqual([...expectedPixels.get("C8 BE").slice(40,44)],[0,0,128,255]);
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(),"mb5-defined-trial-"));
    const sessionAt = async registry => createSession({defaultBundle: await registry.defaultBundle(), resolveBundle:registry.resolve, io:createProjectIO()});
    const send = async (session, command) => {
        const result = await session.dispatch(command);
        assert.equal(result.ok,true,JSON.stringify(result.error));
        return result;
    };
    try {
        const fixture = path.join(local,"defined-glyph-trial.ans"), raw = fs.readFileSync(fixture);
        const current = await sessionAt(trialRegistry);
        await send(current,{type:"open",kind:"ansi",path:fixture});
        const source = current.snapshot().state;
        assert.deepEqual(Buffer.from(source.source.bytesBase64,"base64"),raw);
        const {canvases:[art]} = await renderer.render(source);
        for (const [i,key] of ["81 73","C8 BE","9D 45","9D 49","91 F2","9B DA","9B DB","9B DC","9B E2","A0 FE"].entries()) {
            const at = i*source.columns+10, [left,right] = source.cells.slice(at,at+2);
            assert.deepEqual([left.bytes,left.owner,left.fg,left.bg,right.bytes,right.owner,right.fg,right.bg],
                [[...Buffer.from(key.replace(" ",""),"hex")],at,1,0,null,at,2,4]);
            // Promote split foregrounds without changing placement, then compare
            // independently computed pixels from the per-pair preview check.
            await send(current,{type:"colors",x:10,y:i,target:"left",fg:9,bg:0});
            await send(current,{type:"colors",x:11,y:i,target:"right",fg:10,bg:4});
        }
        const saved = current.snapshot().state, painted = (await renderer.render(saved)).canvases[0];
        assert.notDeepEqual(data(painted),data(art));
        for (const [i,key] of ["81 73","C8 BE","9D 45","9D 49","91 F2","9B DA","9B DB","9B DC","9B E2","A0 FE"].entries()) {
            assert.deepEqual(painted.getContext("2d").getImageData(100,i*20,20,20).data,expectedPixels.get(key));
        }
        const dest = path.join(scratch,"trial.mb5");
        await send(current,{type:"saveAs",destination:dest});
        assert.equal(JSON.parse(fs.readFileSync(dest)).version,4);
        await send(current,{type:"close"});
        const fresh = await sessionAt(registryAt(config));
        await send(fresh,{type:"open",kind:"project",path:dest});
        assert.deepEqual(fresh.snapshot().state,saved);
        const png = (await send(fresh,{type:"exportPng"})).bytes, UPNG = require(`${root}/node_modules/upng-js`);
        assert.deepEqual(new Uint8ClampedArray(UPNG.toRGBA8(UPNG.decode(png.buffer.slice(png.byteOffset,png.byteOffset+png.byteLength)))[0]),data(painted));
        await send(fresh,{type:"colors",x:10,y:0,target:"left",fg:11,bg:0});
        assert.equal(fresh.snapshot().state.cells[10].fg,11);
        const blocked = await sessionAt(normalRegistry);
        await send(blocked,{type:"open",kind:"project",path:dest});
        assert.deepEqual(blocked.snapshot().state,saved);
        assert.equal((await blocked.dispatch({type:"exportPng"})).error.code,"SESSION_BLOCKED");
        await send(blocked,{type:"resolveResources",bundle:await normalRegistry.register(config)});
        assert.deepEqual((await send(blocked,{type:"exportPng"})).bytes,png);
        const legacyPaths = [normalPath,...normal.resourceConfigPaths];
        const oldRoot = registryAt(normalPath);
        for (const [i,file] of legacyPaths.entries()) {
            const old = await loadResourceBundle(file);
            const sample = importAnsi(Buffer.of(0xa4,0x40),old.profile,old.rendering);
            const oldFile = path.join(scratch,`old-${i}.mb5`);
            fs.writeFileSync(oldFile,encodeProject(sample,old.profile));
            for (const registry of [oldRoot,trialRegistry]) {
                const session = await sessionAt(registry);
                await send(session,{type:"open",kind:"project",path:oldFile});
                assert.deepEqual(session.snapshot().state,sample);
                assert.deepEqual((await send(session,{type:"exportPng"})).bytes,await old.renderer.exportPng(sample));
            }
        }
    } finally {
        fs.rmSync(scratch,{recursive:true,force:true});
    }
}
