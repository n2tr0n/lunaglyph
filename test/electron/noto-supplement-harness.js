const {app, BrowserWindow}=require("electron");
const path=require("node:path");
require("../../app/big5/runtime").configureSoftwareRuntime(app);

app.whenReady().then(async ()=>{
    const args=process.argv.slice(2);
    const config=args[args.indexOf("--config")+1];
    if (!args.includes("--config") || !config) throw Error("Expected --config");
    const win=new BrowserWindow({show:false,webPreferences:{nodeIntegration:true,contextIsolation:false,sandbox:false}});
    win.webContents.on("console-message", (_event, _level, message) => console.log(message));
    await win.loadURL("data:text/html,<html><body>Supplement verification</body></html>");
    await win.webContents.executeJavaScript(`(${run})(${JSON.stringify(path.resolve(__dirname,"../.."))},${JSON.stringify(path.resolve(config))})`);
    console.log("PASS: exact supplement, authentic import, glyph coverage, split colors and project/PNG round trip");
    win.destroy();app.quit();
}).catch(error=>{console.error(error);app.exit(1);});

async function run(root,config) {
    const load=relative=>require(`${root}/${relative}`);
    const assert=require("node:assert/strict"), fs=require("node:fs");
    const {loadResourceBundle}=load("app/big5/resource-bundle");
    const {verifySupplement}=load("test/electron/character-bank-renderer-tests");
    const baseline=await loadResourceBundle(`${root}/app/big5/data/default-config.json`);
    const bundle=await loadResourceBundle(config);
    assert.equal(bundle.rendering.id,"converter-canvas-noto-v1");
    const {profile,rendering,renderer}=bundle;
    await verifySupplement(baseline,bundle.supplement,rendering);
    const {importAnsi}=load("app/big5/import");
    const {hash}=load("app/big5/util");
    const {encodeProject,decodeProject}=load("app/big5/project");
    const {createResourceRegistry,codecResources}=load("app/big5/resources");
    const {createSession}=load("app/big5/session"), {createProjectIO}=load("app/big5/project-io");
    const os=require("node:os"),path=require("node:path");
    const rawPath=`${root}/.local-corpus/intake/ANS/3.ans`;
    const raw=fs.readFileSync(rawPath);
    assert.equal(hash(raw),"28cf262e67a98008a163c6a85211cc68d5d4fea7289fa52859b0de223da4f278");
    const original=importAnsi(raw,profile,rendering);
    await assert.rejects(baseline.renderer.render({...original,rendering:baseline.rendering}),{code:"MISSING_GLYPH"});
    const registry=createResourceRegistry({defaultConfigPath:config,loadBundle:loadResourceBundle});
    const newSession=async reg=>createSession({defaultBundle:await reg.defaultBundle(),resolveBundle:reg.resolve,io:createProjectIO()});
    const session=await newSession(registry);
    const send=async (s,command)=>{
        console.log(`STAGE: ${command.type}${command.kind ? ` ${command.kind}` : ""}`);
        const result=await s.dispatch(command);assert.equal(result.ok,true,JSON.stringify(result.error));return result;
    };
    await send(session,{type:"open",path:rawPath,kind:"ansi"});
    await send(session,{type:"colors",x:19,y:1,target:"right",fg:10,bg:4});
    const {createCharacterCatalog}=load("app/big5/character-banks");
    const catalog=createCharacterCatalog({profile,glyphStatus:renderer.glyphStatus});
    for(const [key,x] of [["c8be",76],["9349",78]]){
        const entry=catalog.all.find(e=>e.key===key);
        assert.equal(entry.available,true);
        await send(session,{type:"stampEncoded",documentEpoch:session.snapshot().documentEpoch,profileHash:profile.fingerprint,
            x,y:44,bytes:entry.bytes,fg:7,bg:0});
    }
    const state=session.snapshot().state;
    assert.deepEqual(state.cells[98].bytes,[0x93,0x49]);
    assert.equal(state.cells[99].bg,4);
    assert.deepEqual(state.cells[44*80+76].bytes,[0xc8,0xbe]);
    assert.deepEqual(state.cells[44*80+78].bytes,[0x93,0x49]);
    assert.deepEqual(state.source.diagnostics,["INCOMPLETE_ESCAPE_TAIL at byte offset 9092: retained incomplete final escape; not rendered"]);
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),"noto-project-"));
    const destination=path.join(dir,"supplement.mb5");
    try {
    await send(session,{type:"saveAs",destination});
    await send(session,{type:"close"});
    const reopened=await newSession(registry);
    await send(reopened,{type:"open",path:destination,kind:"project"});
    assert.deepEqual(reopened.snapshot().state,state);
    const bytes=fs.readFileSync(destination);
    assert.deepEqual(bytes,encodeProject(state,profile));
    const exact=await registry.resolve(state);
    const saved=decodeProject(bytes,()=>codecResources(exact));
    assert.deepEqual(saved.blockedReasons,[]);
    assert.deepEqual(saved.state,state);
    assert.deepEqual(Buffer.from(saved.state.source.bytesBase64,"base64"),raw);
    const legacy=importAnsi(Buffer.from("base"),profile,baseline.rendering);
    assert.equal((await registry.resolve(legacy)).rendering.id,"converter-canvas-v1");
    const noAux=path.join(dir,"supplement-no-aux.json");
    const local=JSON.parse(fs.readFileSync(config,"utf8"));
    for (const key of ["fontPath","profilePath","supplementFontPath"]) local[key]=path.resolve(path.dirname(config),local[key]);
    local.resourceConfigPaths=[];
    fs.writeFileSync(noAux,JSON.stringify(local),{flag:"wx"});
    const minimal=createResourceRegistry({defaultConfigPath:noAux,loadBundle:loadResourceBundle});
    const expectedLegacyPng=await baseline.renderer.exportPng(legacy);
    for (const version of [1,2]) {
        const file=path.join(dir,`legacy-v${version}.mb5`), project=JSON.parse(encodeProject(legacy,profile));
        if (version===1) {
            project.version=1;
            for (const cell of project.state.cells) delete cell.blink;
        }
        fs.writeFileSync(file,JSON.stringify(project),{flag:"wx"});
        const existing=await newSession(minimal);
        await send(existing,{type:"open",path:file,kind:"project"});
        assert.deepEqual((await send(existing,{type:"exportPng"})).bytes,expectedLegacyPng);
    }
    for (const oldConfig of baseline.resourceConfigPaths) {
        const old=await loadResourceBundle(oldConfig);
        const oldState=importAnsi(Buffer.from("base"),old.profile,old.rendering);
        const exactOld=await registry.resolve(oldState);
        assert.equal(exactOld?.configPath,old.configPath);
        const [expected,actual]=await Promise.all([old.renderer.exportPng(oldState),exactOld.renderer.exportPng(oldState)]);
        assert.deepEqual(actual,expected);
    }
    const baseOnly=createResourceRegistry({defaultConfigPath:`${root}/app/big5/data/default-config.json`,loadBundle:loadResourceBundle});
    assert.equal(await baseOnly.resolve(saved.state),null);
    assert.deepEqual(decodeProject(bytes,()=>codecResources(baseline)).blockedReasons,["FONT_UNAVAILABLE"]);
    const blocked=await newSession(baseOnly);
    await send(blocked,{type:"open",path:destination,kind:"project"});
    assert.deepEqual(blocked.snapshot().state,state);
    assert.equal((await blocked.dispatch({type:"exportPng"})).error.code,"SESSION_BLOCKED");
    assert.equal((await blocked.dispatch({type:"save",destination})).error.code,"SESSION_BLOCKED");
    const png=(await send(reopened,{type:"exportPng"})).bytes, UPNG=load("node_modules/upng-js");
    const rgba=UPNG.toRGBA8(UPNG.decode(png.buffer.slice(png.byteOffset,png.byteOffset+png.byteLength)))[0];
    const {canvases:[canvas]}=await renderer.render(saved.state);
    assert.deepEqual(new Uint8Array(rgba),Uint8Array.from(canvas.getContext("2d").getImageData(0,0,800,900).data));
    await send(reopened,{type:"colors",x:18,y:1,target:"left",fg:15,bg:0});
    assert.equal(reopened.snapshot().state.cells[98].fg,15);
    } finally {fs.rmSync(dir,{recursive:true,force:true});}
}
