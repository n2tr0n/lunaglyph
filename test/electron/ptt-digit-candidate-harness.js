const {app, BrowserWindow}=require("electron");
const path=require("node:path");
require("../../app/big5/runtime").configureSoftwareRuntime(app);

app.whenReady().then(async()=>{
    const config=process.argv[process.argv.indexOf("--config")+1];
    if (!process.argv.includes("--config") || !config) throw Error("Expected --config");
    const win=new BrowserWindow({show:false,webPreferences:{nodeIntegration:true,contextIsolation:false,sandbox:false}});
    await win.loadURL("data:text/html,<html></html>");
    const result=await win.webContents.executeJavaScript(`(${run})(${JSON.stringify(path.resolve(__dirname,"../.."))},${JSON.stringify(path.resolve(config))})`);
    console.log(result);win.destroy();app.quit();
}).catch(error=>{console.error(error);app.exit(1);});

async function run(root,config){
    const load=name=>require(`${root}/${name}`);
    const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os");
    const {loadResourceBundle}=load("app/big5/resource-bundle"),{createResourceRegistry}=load("app/big5/resources");
    const {createSession}=load("app/big5/session"),{createProjectIO}=load("app/big5/project-io");
    const {importAnsi}=load("app/big5/import"),{encodeProject}=load("app/big5/project");
    const {createCharacterCatalog}=load("app/big5/character-banks"),{hash}=load("app/big5/util");
    const {EXPANDED_POLICY_ID, SUPPLEMENT_POLICY_ID, observedPolicy}=load("app/big5/supplement-policy");
    const registryAt=defaultConfigPath=>createResourceRegistry({defaultConfigPath,loadBundle:loadResourceBundle});
    const registry=registryAt(config), candidate=await registry.defaultBundle();
    const dir=path.dirname(config), older=registryAt(path.join(dir,"review-config.json")), prior=await older.defaultBundle();
    const tracked=registryAt(`${root}/test/electron/fixtures/ptt-digits-default-config.json`);
    const plain=await loadResourceBundle(`${root}/app/big5/data/default-config.json`);
    assert.equal(plain.rendering.id,"converter-canvas-v1");
    assert.equal(plain.profile.lookup([0x98,0x44]).unicode,"➍");
    const {profile,renderer,rendering}=candidate;
    assert.equal(rendering.supplement.policyId,"observed-ptt-digits-65-v1");
    const catalog=createCharacterCatalog({profile,glyphStatus:renderer.glyphStatus});
    assert.equal(catalog.all.filter(e=>e.available).length,19201);
    const neutral=[{fg:15,bg:0},{fg:15,bg:0}];
    const pixels=c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data;
    for(const [a,b] of [...observedPolicy(EXPANDED_POLICY_ID).pairs,[0xa4,0x40],[0xa2,0x69]]){
        const bytes=[a,b];
        const x=await renderer.renderGlyph({bytes,rendering,attrs:neutral});
        const y=await prior.renderer.renderGlyph({bytes,rendering:prior.rendering,attrs:neutral});
        assert.deepEqual(pixels(x.canvas),pixels(y.canvas),bytes.join());
    }
    const fontBytes=fs.readFileSync("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf");
    assert.equal(hash(fontBytes),rendering.supplement.deJavu.fontHash);
    document.fonts.add(await new FontFace("candidate-test-reference",Uint8Array.from(fontBytes)).load());
    const source=path.join(dir,"candidate-circled-digits.ans"), raw=fs.readFileSync(source);
    assert.equal(hash(raw),"00be910d1a4d17c1eb494949206895e03c66c9679f858f723fb85aabe427d5ce");
    const sessionAt=async r=>createSession({defaultBundle:await r.defaultBundle(),resolveBundle:r.resolve,io:createProjectIO()});
    const send=async (s,c)=>{const r=await s.dispatch(c);assert.equal(r.ok,true,JSON.stringify(r.error));return r;};
    const session=await sessionAt(registry);
    await send(session,{type:"open",kind:"ansi",path:source});
    const state=session.snapshot().state;
    const {canvases:[art]}=await renderer.render(state),ctx=art.getContext("2d");
    for(const [i,u] of Array.from("❶❷❸❹❺❻❼❽❾❿").entries()){
        const bytes=[0x98,0x41+i], row=i+3, expectedKey=Buffer.from(bytes).toString("hex");
        assert.deepEqual(profile.encodeExact(u),bytes);
        const item=catalog.all.find(e=>e.key===expectedKey);
        assert.equal(item.unicode,u);assert.equal(item.available,true);
        assert.equal(prior.renderer.glyphStatus(bytes).available,false);
        const owners=state.cells.slice(row*80,(row+1)*80).filter(c=>c.bytes?.join()===bytes.join());
        assert.equal(owners.length,2);
        const split=owners.find(c=>c.fg===9),right=state.cells[split.owner+1];
        assert.deepEqual([split.bg,right.fg,right.bg,right.owner,right.bytes],[0,10,4,split.owner,null]);
        const pad=document.createElement("canvas");pad.width=64;pad.height=64;
        const g=pad.getContext("2d");g.font="20px candidate-test-reference";g.textBaseline="alphabetic";g.fillText(u,20,38);
        const a=pixels(pad), splitPixels=ctx.getImageData((split.owner%80)*10,row*20,20,20).data, ink=[0,0];
        for(let y=0;y<64;y++)for(let x=0;x<64;x++){
            const v=a[(y*64+x)*4+3];
            if(x<20||x>=40||y<20||y>=40){assert.equal(v,0,`${u} outside tile`);continue;}
            const j=((y-20)*20+x-20)*4;
            if(v)ink[x<30?0:1]++;
            assert.deepEqual([...splitPixels.slice(j,j+4)],x<30?[v,0,0,255]:[0,v,Math.round(128*(255-v)/255),255]);
        }
        assert.ok(ink.every(Boolean));
    }
    const scratch=fs.mkdtempSync(path.join(os.tmpdir(),"mb5-ptt-digits-"));
    try{
        const dest=path.join(scratch,"candidate.mb5");
        await send(session,{type:"saveAs",destination:dest});await send(session,{type:"close"});
        const reopened=await sessionAt(tracked);
        await send(reopened,{type:"open",kind:"project",path:dest});
        assert.deepEqual(reopened.snapshot().state,state);
        assert.deepEqual(Buffer.from(reopened.snapshot().state.source.bytesBase64,"base64"),raw);
        const png=(await send(reopened,{type:"exportPng"})).bytes, UPNG=load("node_modules/upng-js");
        assert.deepEqual(new Uint8Array(UPNG.toRGBA8(UPNG.decode(png.buffer.slice(png.byteOffset,png.byteOffset+png.byteLength)))[0]),Uint8Array.from(pixels(art)));
        const blocked=await sessionAt(older);
        await send(blocked,{type:"open",kind:"project",path:dest});
        assert.equal((await blocked.dispatch({type:"exportPng"})).error.code,"SESSION_BLOCKED");
        assert.deepEqual(blocked.snapshot().state,state);
        await send(blocked,{type:"resolveResources",bundle:await older.register(config)});
        const first=state.cells.find(c=>c.bytes?.join()==="152,65");
        assert.ok(first);
        await send(blocked,{type:"colors",x:first.owner%80,y:Math.floor(first.owner/80),target:"left",fg:11,bg:4});
        assert.equal(blocked.snapshot().state.cells[first.owner].fg,11);
        const corpus=`${root}/.local-corpus`;
        const legacyConfigs=[plain,prior,...await Promise.all([
            `${corpus}/moebius-experiment/profile-v1/config.json`,
            `${corpus}/moebius-experiment/profile-p1a-v1/config.json`,
            `${corpus}/font-recon/p51b-supplement/config.json`,
            `${dir}/config.json`
        ].map(loadResourceBundle))];
        for(const [index,legacy] of legacyConfigs.entries()){
            const policy=legacy.rendering.supplement?.policyId;
            const glyph=policy===SUPPLEMENT_POLICY_ID ? [0x93,0x49] : observedPolicy(policy)?.pairs[0]?.slice(0,2);
            // The un-supplemented base cannot draw the old digit glyph. Check
            // its mapping via the active profile without requiring new coverage.
            const raw=Buffer.from(glyph??[0xa4,0x40]);
            const state=importAnsi(raw,legacy.profile,legacy.rendering), file=path.join(scratch,`legacy-${index}.mb5`);
            fs.writeFileSync(file,encodeProject(state,legacy.profile),{flag:"wx"});
            const old=await sessionAt(tracked);
            const opened=await old.dispatch({type:"open",kind:"project",path:file});
            assert.equal(opened.ok,true,`${legacy.configPath}: ${JSON.stringify(opened.error)}`);
            assert.deepEqual(old.snapshot().state,state);
            assert.deepEqual((await send(old,{type:"exportPng"})).bytes,await legacy.renderer.exportPng(state));
            if (legacy===plain) {
                assert.equal(old.activeResources().profile.lookup([0x98,0x44]).unicode,"➍");
                await send(old,{type:"open",kind:"ansi",path:source});
                assert.equal(old.activeResources().profile.lookup([0x98,0x44]).unicode,"❹");
                assert.equal((await sessionAt(tracked)).snapshot().state.profileHash,profile.fingerprint);
            }
        }
    }finally{fs.rmSync(scratch,{recursive:true,force:true});}
    return "PASS: 55 unchanged glyphs, all ten PTT digits, exact split colours, PNG, old saves and candidate recovery";
}
