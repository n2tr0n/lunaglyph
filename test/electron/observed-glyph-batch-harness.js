const {app,BrowserWindow}=require("electron");
const path=require("node:path");
require("../../app/big5/runtime").configureSoftwareRuntime(app);

app.whenReady().then(async()=>{
    const config=process.argv[process.argv.indexOf("--config")+1];
    if (!process.argv.includes("--config") || !config) throw Error("Expected --config");
    const win=new BrowserWindow({show:false,webPreferences:{nodeIntegration:true,contextIsolation:false,sandbox:false}});
    await win.loadURL("data:text/html,<html><body>Observed glyph batch verification</body></html>");
    const result=await win.webContents.executeJavaScript(`(${run})(${JSON.stringify(path.resolve(__dirname,"../.."))},${JSON.stringify(path.resolve(config))})`);
    console.log(result);win.destroy();app.quit();
}).catch(error=>{console.error(error);app.exit(1);});

async function run(root,config) {
    const load=name=>require(`${root}/${name}`);
    const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os");
    const {loadResourceBundle}=load("app/big5/resource-bundle");
    const {createResourceRegistry}=load("app/big5/resources");
    const {createSession}=load("app/big5/session"),{createProjectIO}=load("app/big5/project-io");
    const {encodeProject,decodeProject}=load("app/big5/project");
    const {importAnsi}=load("app/big5/import"),{createRenderer}=load("app/big5/renderer");
    const {createCharacterCatalog}=load("app/big5/character-banks"),{hash}=load("app/big5/util");
    const basePath=`${root}/app/big5/data/default-config.json`;
    const registryAt=defaultConfigPath=>createResourceRegistry({defaultConfigPath,loadBundle:loadResourceBundle});
    const registry=registryAt(config), bundle=await registry.defaultBundle();
    const baseOnly=registryAt(basePath), base=await baseOnly.defaultBundle();
    const sansPath=bundle.resourceConfigPaths[0], sansRegistry=registryAt(sansPath), sans=await sansRegistry.defaultBundle();
    if(bundle.rendering.supplement.policyId==="observed-screened-55-v1"){
        const {createCharacterCatalog}=load("app/big5/character-banks");
        const {loadObservedGlyphFonts}=load("app/big5/supplement-font");
        const {observedPolicy,observedGlyphFor}=load("app/big5/supplement-policy");
        const settings=JSON.parse(fs.readFileSync(config));
        const fonts=await loadObservedGlyphFonts(Object.fromEntries(Object.entries(settings.observedGlyphFonts)
            .map(([k,v])=>[k,path.resolve(path.dirname(config),v)])));
        const {profile,renderer,rendering}=bundle, policy=observedPolicy(rendering.supplement.policyId);
        const catalog=createCharacterCatalog({profile,glyphStatus:renderer.glyphStatus});
        assert.equal(catalog.all.filter(e=>e.available).length,19191);
        const originalPath=bundle.resourceConfigPaths.at(-1),original=await loadResourceBundle(originalPath);
        const production=load("app/big5/supplement-policy");
        const repeated=new Map();
        const neutral=[{fg:15,bg:0},{fg:15,bg:0}];
        for(const [a,b,u] of policy.pairs){
            const bytes=[a,b],{face,baselinePx}=observedGlyphFor(bytes,policy.pairs), f=fonts[face];
            const pad=document.createElement("canvas");pad.width=64;pad.height=64;
            const g=pad.getContext("2d");g.font=`20px "${f.family}"`;g.textBaseline="alphabetic";g.fillText(u,20,20+baselinePx);
            const rgba=g.getImageData(0,0,64,64).data, expected=[];
            let ink=0;
            for(let y=0;y<64;y++)for(let x=0;x<64;x++){
                const value=rgba[(y*64+x)*4+3];
                if(y>=20&&y<40&&x>=20&&x<40){expected.push(value);ink+=value;}
                else assert.equal(value,0,`clipping: ${u}`);
            }
            assert.ok(ink,`missing ink: ${u}`);
            const glyph=await renderer.renderGlyph({bytes,rendering,attrs:neutral});
            const actual=glyph.canvas.getContext("2d").getImageData(0,0,20,20).data;
            assert.deepEqual([...actual].filter((_,i)=>i%4===0),expected);
            repeated.set(bytes.join(),{expected,count:0});
        }
        for(const bytes of [[0x98,0x44],[0x98,0x45],[0x98,0x48],[0x98,0x49],[0x82,0x64]]) assert.equal(renderer.glyphStatus(bytes).available,false);
        const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mb5-observed-expanded-"));
        try{
            for(const [index,count] of [[1,17],[2,16],[3,16]]){
                const source=path.join(path.dirname(config),`review-0${index}.ans`);
                const session=createSession({defaultBundle:bundle,resolveBundle:registry.resolve,io:createProjectIO()});
                const opened=await session.dispatch({type:"open",kind:"ansi",path:source});
                assert.equal(opened.ok,true,JSON.stringify(opened.error));
                const state=session.snapshot().state;
                assert.deepEqual(state.source.diagnostics,[]);
                const {canvases:[canvas]}=await renderer.render(state);
                const crop=canvas.getContext("2d");
                let splitCount=0;
                for(const [i,cell] of state.cells.entries()){
                    const sample=cell.bytes&&repeated.get(cell.bytes.join());
                    if(!sample)continue;
                    sample.count++;
                    if(cell.fg!==9)continue;
                    const right=state.cells[i+1];
                    assert.deepEqual([cell.fg,cell.bg,right.fg,right.bg,right.owner],[9,0,10,4,i]);
                    const pixels=crop.getImageData((i%80)*10,Math.floor(i/80)*20,20,20).data;
                    for(const [j,v] of sample.expected.entries())assert.deepEqual([...pixels.slice(j*4,j*4+4)],
                        j%20<10?[v,0,0,255]:[0,v,Math.round(128*(255-v)/255),255]);
                    splitCount++;
                }
                assert.equal(splitCount,count);
                const destination=path.join(dir,`review-${index}.mb5`);
                assert.equal((await session.dispatch({type:"saveAs",destination})).ok,true);
                assert.equal((await session.dispatch({type:"close"})).ok,true);
                const reopened=createSession({defaultBundle:bundle,resolveBundle:registry.resolve,io:createProjectIO()});
                assert.equal((await reopened.dispatch({type:"open",kind:"project",path:destination})).ok,true);
                assert.deepEqual(reopened.snapshot().state,state);
                const png=await reopened.dispatch({type:"exportPng"});assert.equal(png.ok,true);
                const UPNG=load("node_modules/upng-js"), data=png.bytes;
                const decoded=UPNG.toRGBA8(UPNG.decode(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)))[0];
                assert.deepEqual(new Uint8Array(decoded),Uint8Array.from(crop.getImageData(0,0,canvas.width,canvas.height).data));
                assert.equal(await registryAt(originalPath).resolve(state),null);
            }
        }finally{fs.rmSync(dir,{recursive:true,force:true});}
        const initial=new Set(production.OBSERVED_PAIRS.map(([a,b])=>[a,b].join()));
        for(const [key,row] of repeated)assert.equal(row.count,initial.has(key)?0:2,key);
        const old=importAnsi(Buffer.of(0x9d,0x77),profile,original.rendering);
        const resolved=await registry.resolve(old);
        assert.equal(resolved.rendering.supplement.policyId,"observed-six-pairs-v1");
        assert.deepEqual(await resolved.renderer.exportPng(old),await original.renderer.exportPng(old));
        return "PASS: 55 exact fits, 49 new pairs in three real app opens, split pixels, PNG, save/reopen, legacy six-pair isolation";
    }
    const {profile,renderer,rendering}=bundle, expected=[["9DDE","♥","serif"],["C8E8","ﾉ","serif"],["9D77","❏","deJavu"],
        ["9DBA","☁","serif"],["9DBC","☂","serif"],["9349","戦","serif"]];
    const serde=rendering.supplement;
    assert.equal(rendering.id,"converter-canvas-observed-v1");
    const cast=hex=>[...Buffer.from(hex,"hex")];
    const catalogue=createCharacterCatalog({profile,glyphStatus:renderer.glyphStatus});
    assert.equal(catalogue.all.filter(x=>x.available).length,19142);
    for(const k of ["C8BE","9844","8264"]) assert.equal(renderer.glyphStatus(cast(k)).available,false);
    for(const b of [base,sans]) {
        assert.equal(createCharacterCatalog({profile:b.profile,glyphStatus:b.renderer.glyphStatus}).all.filter(x=>x.available).length,b===base?19136:19138);
    }
    const fontPaths=JSON.parse(fs.readFileSync(config)).observedGlyphFonts;
    const faces={};
    for(const [role,key] of [["serif","serifPath"],["deJavu","deJavuPath"]]){
        const bytes=fs.readFileSync(path.resolve(path.dirname(config),fontPaths[key]));
        assert.equal(hash(bytes),serde[role].fontHash);
        const face=await new FontFace(`observed-reference-${role}`,Uint8Array.from(bytes)).load();
        document.fonts.add(face);faces[role]=face.family;
    }
    const pixels=c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data;
    const neutral=[{fg:15,bg:0},{fg:15,bg:0}];
    const masks=new Map();
    for(const [hex,glyph,role] of expected){
        const bytes=cast(hex);
        assert.equal(profile.lookup(bytes).unicode,glyph);
        assert.equal(renderer.glyphStatus(bytes).available,true);
        const pad=document.createElement("canvas");pad.width=64;pad.height=64;
        const g=pad.getContext("2d");g.font=`20px ${faces[role]}`;g.textBaseline="alphabetic";g.fillText(glyph,20,38);
        const data=pixels(pad);
        masks.set(hex,Uint8Array.from({length:400},(_,i)=>data[((20+Math.floor(i/20))*64+20+i%20)*4+3]));
        let ink=0;
        for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(data[(y*64+x)*4+3]){
            assert.ok(x>=20&&x<40&&y>=20&&y<40,`clipping: ${hex}`);ink++;
        }
        assert.ok(ink);
        const shown=await renderer.renderGlyph({bytes,rendering,attrs:neutral});
        assert.equal(shown.width,20);assert.equal(shown.height,20);
        const rgba=pixels(shown.canvas);
        for(let y=0;y<20;y++)for(let x=0;x<20;x++){
            assert.equal(rgba[(y*20+x)*4],data[((y+20)*64+x+20)*4+3],hex);
            if (hex==="C8E8" && x>=10) assert.equal(rgba[(y*20+x)*4],0);
        }
    }
    for(const bytes of [[0xa4,0x40],[0xa2,0x69]]){
        const a=await renderer.renderGlyph({bytes,rendering,attrs:neutral});
        const b=await base.renderer.renderGlyph({bytes,rendering:base.rendering,attrs:neutral});
        assert.deepEqual(pixels(a.canvas),pixels(b.canvas));
    }
    const hit=[0x9d,0xde], alias=[0x82,0x64];
    const aliasProfile={...profile,lookup:bytes=>profile.lookup(bytes.join()===alias.join()?hit:bytes)};
    const {loadObservedGlyphFonts}=load("app/big5/supplement-font");
    const fontInputs=Object.fromEntries(Object.entries(fontPaths).map(([k,v])=>[k,path.resolve(path.dirname(config),v)]));
    await assert.rejects(loadObservedGlyphFonts({...fontInputs,deJavuPath:fontInputs.serifPath}),{code:"RESOURCE_MISMATCH"});
    const observedGlyphFonts=await loadObservedGlyphFonts(fontInputs);
    const aliasRenderer=createRenderer({profile:aliasProfile,font:bundle.font,observedGlyphFonts});
    await aliasRenderer.renderGlyph({bytes:hit,rendering,attrs:neutral});
    await assert.rejects(aliasRenderer.renderGlyph({bytes:alias,rendering,attrs:neutral}),{code:"MISSING_GLYPH"});

    const fixtures=[
        ["1214",3632,3640,"c81b5b313b34376de8","3bfaa878de722542f679f56a716368f2e288ae989a0d10e97f7e1914f44f4b82","\x1b[37;40m",[[7,0],[15,7]]],
        ["5728",4191,4197,"9d1b5b33376d77","838850613bf72625027889f0d379fe696ad3d79e51e0f8bf5e3d19268bb02aa7","\x1b[1;30;47m",[[8,7],[15,7]]],
        ["5547",3048,3054,"9d1b5b33316dbc","5b0e5f1e7be3b1cd71e912097619a58cbd6b9c40639574bb0e6aed89d55e962b","\x1b[33;41m",[[3,1],[1,1]]]
    ];
    const raw=Buffer.concat(fixtures.map(([id,start,end,hex,sha,prefix])=>{
        const b=fs.readFileSync(`${root}/.local-corpus/full-set-ptt-ansi-7k/${id}.ans`),crop=b.subarray(start,end+1);
        assert.equal(hash(b),sha);assert.equal(crop.toString("hex"),hex);
        return Buffer.concat([Buffer.from("\x1b[0m"+prefix),crop,Buffer.from("\n")]);
    }));
    const create=async reg=>createSession({defaultBundle:await reg.defaultBundle(),resolveBundle:reg.resolve,io:createProjectIO()});
    const send=async (session,command)=>{
        const result=await session.dispatch(command);assert.equal(result.ok,true,JSON.stringify(result.error));return result;
    };
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mb5-observed-"));
    try {
        const input=path.join(dir,"screened-crops.ans"),destination=path.join(dir,"observed.mb5");
        fs.writeFileSync(input,raw,{flag:"wx"});
        const session=await create(registry);
        await send(session,{type:"open",kind:"ansi",path:input});
        const imported=session.snapshot().state;
        const rendered=await renderer.render(imported);
        const rgb={0:[0,0,0],1:[128,0,0],3:[128,128,0],7:[192,192,192],8:[128,128,128],15:[255,255,255]};
        for(const [i,f] of fixtures.entries()){
            const a=imported.cells.slice(i*80,i*80+2);
            assert.deepEqual(a.map(({fg,bg})=>[fg,bg]),f[6]);
            const mask=masks.get(Buffer.from(a[0].bytes).toString("hex").toUpperCase());
            const actual=rendered.canvases[0].getContext("2d").getImageData(0,i*20,20,20).data;
            for(const [j,alpha] of mask.entries()){
                const [fg,bg]=f[6][j%20<10?0:1];
                const expected=rgb[fg].map((channel,k)=>Math.round((channel*alpha+rgb[bg][k]*(255-alpha))/255));
                assert.deepEqual([...actual.slice(j*4,j*4+4)],[...expected,255],`${f[0]} pixel ${j}`);
            }
        }
        const {createCharacterBankView}=load("app/big5/character-bank-view");
        const {selectCollection}=load("test/electron/chooser-controls");
        const host=document.body.appendChild(document.createElement("div"));
        let activation,x;
        const view=createCharacterBankView({root:host,catalog:catalogue,renderGlyph:renderer.renderGlyph,rendering,
            getTypingColors:()=>({fg:7,bg:0}),onActivate:choice=>{
                activation=send(session,{type:"stampEncoded",x,y:4,bytes:choice.bytes,fg:7,bg:0,
                    documentEpoch:session.snapshot().documentEpoch,profileHash:choice.profileHash});
            }});
        for(const [i,[hex]] of expected.entries()){
            const key=hex.toLowerCase(),index=catalogue.all.findIndex(e=>e.key===key);
            assert.ok(index>=0);
            const chooser=selectCollection("all",host);
            const page=chooser.querySelector("[data-grid-page-input]");
            page.value=String(Math.floor(index/96)+1);page.dispatchEvent(new Event("change",{bubbles:true}));
            const choice=chooser.querySelector(`[data-grid-entry][data-key="${key}"]`);
            assert.ok(choice&&!choice.disabled);
            choice.click();
            const button=host.querySelector(`[data-glyph][data-key="${key}"]`);
            assert.ok(button&&!button.disabled);
            activation=null;x=i*2;button.click();
            assert.ok(activation,`picker click did not activate ${hex}`);
            await activation;
        }
        view.dispose?.();host.remove();
        const saved=session.snapshot().state;
        for(const [i,[hex]] of expected.entries()){
            const index=320+i*2;
            assert.deepEqual(saved.cells[index].bytes,cast(hex));
            assert.equal(saved.cells[index+1].owner,index);
        }
        await send(session,{type:"saveAs",destination});
        await send(session,{type:"close"});
        const bytes=fs.readFileSync(destination);
        assert.equal(JSON.parse(bytes).version,4);
        assert.deepEqual(Buffer.from(decodeProject(bytes).state.source.bytesBase64,"base64"),raw);
        const reopened=await create(registry);
        await send(reopened,{type:"open",kind:"project",path:destination});
        assert.deepEqual(reopened.snapshot().state,saved);
        const png=(await send(reopened,{type:"exportPng"})).bytes, UPNG=load("node_modules/upng-js");
        const rgba=UPNG.toRGBA8(UPNG.decode(png.buffer.slice(png.byteOffset,png.byteOffset+png.byteLength)))[0];
        assert.deepEqual(new Uint8Array(rgba),Uint8Array.from(pixels((await renderer.render(saved)).canvases[0])));
        for(const older of [base,sans]){
            const state=importAnsi(older===base?Buffer.from("base"):Buffer.of(0xc8,0xbe),older.profile,older.rendering);
            const resolved=await registry.resolve(state);
            assert.equal(resolved.rendering.id,older.rendering.id);
            const originalPng=await older.renderer.exportPng(state),encoded=encodeProject(state,older.profile);
            assert.equal(JSON.parse(encoded).version,older===base?2:3);
            for(const version of older===base?[1,2]:[3]){
                const project=JSON.parse(encoded);
                if(version===1){project.version=1;for(const cell of project.state.cells)delete cell.blink;}
                const file=path.join(dir,`previous-v${version}.mb5`);
                fs.writeFileSync(file,JSON.stringify(project),{flag:"wx"});
                const previous=await create(registry);
                await send(previous,{type:"open",kind:"project",path:file});
                assert.deepEqual(previous.snapshot().state,state);
                assert.deepEqual((await send(previous,{type:"exportPng"})).bytes,originalPng);
            }
        }
        assert.equal(await sansRegistry.resolve(saved),null);
        const blocked=await create(sansRegistry);
        await send(blocked,{type:"open",kind:"project",path:destination});
        assert.deepEqual(blocked.snapshot().state,saved);
        assert.equal((await blocked.dispatch({type:"exportPng"})).error.code,"SESSION_BLOCKED");
        assert.equal((await blocked.dispatch({type:"resolveResources",bundle:sans})).error.code,"RESOURCE_MISMATCH");
        await send(blocked,{type:"resolveResources",bundle:await sansRegistry.register(config)});
        await send(blocked,{type:"colors",x:0,y:4,target:"left",fg:10,bg:2});
        assert.equal(blocked.snapshot().state.cells[320].fg,10);
    } finally {fs.rmSync(dir,{recursive:true,force:true});}
    return "PASS: six exact glyphs, three authentic split-byte crops, frozen old pixels, PNG, v4 save/reopen and recovery";
}
