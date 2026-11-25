const {app, BrowserWindow} = require("electron");
const path = require("node:path");
require("../../app/big5/runtime").configureSoftwareRuntime(app);

app.whenReady().then(async () => {
    const index = process.argv.indexOf("--config");
    if (index < 0 || !process.argv[index + 1]) throw Error("Expected --config");
    const win = new BrowserWindow({show:false,webPreferences:{nodeIntegration:true,contextIsolation:false,sandbox:false}});
    await win.loadURL("data:text/html,<html></html>");
    await win.webContents.executeJavaScript(`(${run})(${JSON.stringify(path.resolve(__dirname,"../.."))},${JSON.stringify(path.resolve(process.argv[index+1]))})`);
    console.log("PASS: 129 HK keys, Type pages, 258 ordinary/split instances, exact rendering, PNG and v4 policy recovery");
    app.exit(0);
}).catch(error=>{console.error(error);app.exit(1);});

async function run(root, configPath) {
    const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), assert = require("node:assert/strict");
    const load = name => require(`${root}/app/big5/${name}`);
    const {loadResourceBundle} = load("resource-bundle"), {createResourceRegistry} = load("resources");
    const {createSession} = load("session"), {createProjectIO} = load("project-io");
    const {createCharacterCatalog} = load("character-banks"), {createCharacterBankView} = load("character-bank-view");
    const {loadLocalConfig} = load("profile-config"), {extractFace} = load("font-resource"), {hash} = load("util");
    const {importAnsi} = load("import"), {encodeProject} = load("project");
    const dir = path.dirname(configPath), fixture = path.join(dir,"uming-hk-129-review.ans"), raw = fs.readFileSync(fixture);
    assert.equal(hash(raw),"91435d2826da2366629d2efff3c5821b50c06a437e576896b638f46e02a9d0de");
    const fit = JSON.parse(fs.readFileSync(path.join(dir,"uming-hk-fit.json")));
    const registryAt = defaultConfigPath => createResourceRegistry({defaultConfigPath,loadBundle:loadResourceBundle});
    const trackedPath = `${root}/app/big5/data/expanded-glyph-default-config.json`;
    const registry = registryAt(trackedPath), oldRegistry = registryAt(path.join(dir,"trial-config.json"));
    const hk = await registry.defaultBundle(), prior = await oldRegistry.defaultBundle();
    const optIn = await loadResourceBundle(configPath);
    assert.deepEqual(hk.rendering,optIn.rendering);
    assert.equal(hk.profile.fingerprint,prior.profile.fingerprint);
    assert.deepEqual(hk.rendering.supplement.umingHK,{fontHash:hk.font.fontHash,faceIndex:1});
    const catalog = bundle => createCharacterCatalog({profile:bundle.profile,glyphStatus:bundle.renderer.glyphStatus,rendering:bundle.rendering});
    const before = catalog(prior), after = catalog(hk), keys = fit.map(r=>Buffer.from(r.bytes).toString("hex"));
    assert.equal(before.all.filter(e=>e.available).length,19597);
    assert.equal(after.all.filter(e=>e.available).length,19726);
    assert.deepEqual(after.umingHK.map(e=>e.key),keys);
    assert.deepEqual(after.all.filter((e,i)=>e.available&&!before.all[i].available).map(e=>e.key),keys);
    assert.deepEqual(after.scripts.other.map(e=>e.key),before.scripts.other.map(e=>e.key));
    const host = document.createElement("div"); document.body.append(host);
    const viewAt = (bundle,catalog) => createCharacterBankView({root:host,catalog,rendering:bundle.rendering,renderGlyph:bundle.renderer.renderGlyph,
        personalState:{...load("personal-banks").emptyPersonalProfile(),favourites:[keys[0],"a440"]}});
    const view = viewAt(hk,after);
    const query = selector => host.querySelector(selector);
    const select = (selector,value) => {const el=query(selector); el.value=value; el.dispatchEvent(new Event("change",{bubbles:true}));};
    const visible = () => [...host.querySelectorAll("[data-grid-entry]")].map(e=>e.dataset.key);
    view.update({documentEpoch:1}); await view.requestChooser();
    assert.equal(query('[data-script-filter] option[value="uming-hk"]').textContent,"UMing HK glyphs");
    select("[data-script-filter]","uming-hk");
    assert.deepEqual(visible(),keys.slice(0,96));
    query("[data-grid-next]").click(); assert.deepEqual(visible(),keys.slice(96));
    select("[data-bank-group]","personal:favourites"); select("[data-script-filter]","uming-hk");
    assert.deepEqual(visible(),[keys[0]]);
    view.update({documentEpoch:2}); assert.equal(view.snapshot().chooserOpen,false);
    view.dispose(); const oldView = viewAt(prior,before); await oldView.requestChooser();
    assert.equal(query('[data-script-filter] option[value="uming-hk"]'),null);
    assert.notEqual(query("[data-script-filter]").value,"uming-hk"); oldView.dispose();
    const config = await loadLocalConfig(trackedPath);
    const reference = new FontFace("hk-reference",Uint8Array.from(extractFace(fs.readFileSync(config.fontPath),1).bytes));
    document.fonts.add(await reference.load());
    const pad = document.createElement("canvas");pad.width=pad.height=72;
    const g = pad.getContext("2d",{willReadFrequently:true});
    const sessionAt = async r=>createSession({defaultBundle:await r.defaultBundle(),resolveBundle:r.resolve,io:createProjectIO()});
    const send = async (s,c)=>{const result=await s.dispatch(c);assert.equal(result.ok,true,JSON.stringify(result.error));return result;};
    const trial = await sessionAt(registryAt(configPath));
    await send(trial,{type:"open",kind:"ansi",path:fixture});
    const original = trial.snapshot().state, {canvases:[art]} = await hk.renderer.render(original);
    assert.deepEqual(Buffer.from(original.source.bytesBase64,"base64"),raw);
    const owners=original.cells.filter(c=>c.bytes?.length===2);
    assert.equal(owners.length,258);
    const canvasPixels=canvas=>canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
    for(const [i,row] of fit.entries()){
        const [px,baseline,leftInk,rightInk]=row.placement;
        g.clearRect(0,0,72,72);g.font=`${px}px "hk-reference"`;g.textBaseline="alphabetic";g.fillStyle="#fff";g.fillText(row.char,24,24+baseline);
        const padded=canvasPixels(pad);
        for(const [isSplit,cell] of [false,true].map((s,j)=>[s,owners[i*2+j]])){
            const right=original.cells[cell.owner+1];
            assert.deepEqual(cell.bytes,row.bytes);assert.deepEqual([right.owner,right.bytes],[cell.owner,null]);
            const attrs=[cell.fg,cell.bg,right.fg,right.bg];
            assert.deepEqual(attrs,isSplit?[1,0,2,4]:[7,0,7,0]);
            const expected=new Uint8ClampedArray(1600), ink=[0,0];
            for(let y=0;y<72;y++)for(let x=0;x<72;x++){
                const a=padded[(y*72+x)*4+3];
                if(x<24||x>=44||y<24||y>=44){assert.equal(a,0,row.input_hex);continue;}
                const half=x<34?0:1;if(a)ink[half]++;
                const c=Math.round(128*a/255), normal=Math.round(192*a/255);
                expected.set(isSplit?(half?[0,c,128-c,255]:[c,0,0,255]):[normal,normal,normal,255],((y-24)*20+x-24)*4);
            }
            assert.deepEqual(ink,[leftInk,rightInk]);
            assert.deepEqual(art.getContext("2d").getImageData((cell.owner%original.columns)*10,Math.floor(cell.owner/original.columns)*20,20,20).data,expected,row.input_hex);
        }
    }
    const scratch=fs.mkdtempSync(path.join(os.tmpdir(),"mb5-hk-trial-"));
    try{
        const dest=path.join(scratch,"hk.mb5");
        await send(trial,{type:"saveAs",destination:dest});
        assert.equal(JSON.parse(fs.readFileSync(dest)).version,4);
        await send(trial,{type:"close"});
        const reopened=await sessionAt(registryAt(trackedPath));
        await send(reopened,{type:"open",kind:"project",path:dest});
        assert.deepEqual(reopened.snapshot().state,original);
        const png=(await send(reopened,{type:"exportPng"})).bytes, UPNG=require(`${root}/node_modules/upng-js`);
        assert.deepEqual(new Uint8ClampedArray(UPNG.toRGBA8(UPNG.decode(png.buffer.slice(png.byteOffset,png.byteOffset+png.byteLength)))[0]),canvasPixels(art));
        await send(reopened,{type:"colors",x:5,y:0,target:"left",fg:11,bg:0});
        assert.equal(reopened.snapshot().state.cells[5].fg,11);
        const blocked=await sessionAt(oldRegistry);await send(blocked,{type:"open",kind:"project",path:dest});
        assert.equal((await blocked.dispatch({type:"exportPng"})).error.code,"SESSION_BLOCKED");
        await send(blocked,{type:"resolveResources",bundle:await oldRegistry.register(configPath)});
        assert.deepEqual((await send(blocked,{type:"exportPng"})).bytes,png);
        for(const [i,file] of prior.resourceConfigPaths.concat(path.join(dir,"trial-config.json")).entries()){
            const old=await loadResourceBundle(file);
            const policy=old.rendering.supplement?.policyId;
            const bytes=policy==="observed-ptt-digits-defined-trial-v1"?[0x91,0xf2]:
                policy==="observed-ptt-digits-65-v1"?[0x98,0x41]:[0xa4,0x40];
            const sample=importAnsi(Buffer.from(bytes),old.profile,old.rendering), save=path.join(scratch,`old-${i}.mb5`);
            fs.writeFileSync(save,encodeProject(sample,old.profile));
            const session=await sessionAt(registry);await send(session,{type:"open",kind:"project",path:save});
            assert.deepEqual(session.snapshot().state,sample);
            assert.deepEqual((await send(session,{type:"exportPng"})).bytes,await old.renderer.exportPng(sample));
            if(policy==="observed-ptt-digits-defined-trial-v1" || policy==="observed-ptt-digits-65-v1"){
                const attrs=[{fg:7,bg:0},{fg:7,bg:0}];
                const preview=async bundle=>canvasPixels((await bundle.renderer.renderGlyph({bytes,attrs,rendering:bundle.rendering})).canvas);
                assert.deepEqual(await preview(old),await preview(hk));
            }
        }
    }finally{fs.rmSync(scratch,{recursive:true,force:true});}
}
