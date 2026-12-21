const {app, BrowserWindow} = require("electron");
const path = require("node:path");
require("../../app/big5/runtime").configureSoftwareRuntime(app);

app.whenReady().then(async () => {
    const win = new BrowserWindow({show:false,webPreferences:{nodeIntegration:true,contextIsolation:false,sandbox:false}});
    await win.loadURL("data:text/html,<html></html>");
    await win.webContents.executeJavaScript(`(${run})(${JSON.stringify(path.resolve(__dirname,"../.."))})`);
    console.log("PASS: 151 exact blank slots, picker placement, split backgrounds, Undo/Redo, original bytes, exact v4 reopen, explicit older-resource recovery and PNG");
    app.exit(0);
}).catch(error=>{console.error(error);app.exit(1);});

async function run(root) {
    const fs=require("node:fs"), os=require("node:os"), path=require("node:path"), assert=require("node:assert/strict");
    const load=name=>require(`${root}/app/big5/${name}`);
    const {createResourceRegistry}=load("resources"), {loadResourceBundle}=load("resource-bundle");
    const {createSession}=load("session"), {createProjectIO}=load("project-io");
    const {createCharacterCatalog}=load("character-banks"), {createCharacterBankView}=load("character-bank-view");
    const {importAnsi}=load("import"), {encodeProject}=load("project");
    const config=name=>name === "private-slots-default-config"
        ? `${root}/app/big5/data/${name}.json`
        : `${root}/test/electron/fixtures/${name}.json`;
    const {fontPath,observedGlyphFonts,resourceConfigPaths}=await load("profile-config").loadLocalConfig(config("private-slots-default-config"));
    assert.deepEqual(resourceConfigPaths,[],"The normal-launch setup must not auto-load auxiliary configurations");
    assert.deepEqual([fontPath,...Object.values(observedGlyphFonts)],[
        "uming.ttc","NotoSerifCJKtc-Regular.otf","DejaVuSans.ttf","DejaVuSansMono.ttf","LXGWWenKaiMonoTC-Light.ttf"
    ].map(file=>path.join(root,"assets","fonts",file)), "The normal-launch fonts resolve inside the checkout");
    const registryAt=name=>createResourceRegistry({defaultConfigPath:config(name),loadBundle:loadResourceBundle});
    const current=registryAt("private-slots-default-config"), previous=registryAt("defined-glyph-resource-config");
    const bundle=await current.defaultBundle(), legacy=await previous.defaultBundle();
    const catalogFor=({profile,renderer,rendering})=>createCharacterCatalog({profile,glyphStatus:renderer.glyphStatus,rendering});
    const catalog=catalogFor(bundle), oldCatalog=catalogFor(legacy), {renderer,rendering,profile}=bundle;
    assert.equal(catalog.privateSlots.length,151);
    assert.equal(catalog.all.filter(x=>x.available&&!x.privateSlot).length,19597);
    assert.equal(oldCatalog.privateSlots.length,0);
    assert.deepEqual(catalog.all.map(x=>x.key),oldCatalog.all.map(x=>x.key));
    assert.equal(rendering.faceIndex,0,"Normal Big5 still loads the base face in the shared collection");
    assert.equal(Object.hasOwn(rendering.supplement,"umingHK"),false);
    const keys=catalog.privateSlots.map(x=>x.key);
    const retired=catalog.all.filter(entry=>!entry.available);
    const retiredKeys=retired.map(entry=>entry.key);
    require(`${root}/test/big5/helpers`).assertRetiredPrivateKeys(retiredKeys);
    assert.equal(keys[0],"8264");
    assert.deepEqual(oldCatalog.all.filter(e=>!e.available).map(e=>e.key),[...keys,...retiredKeys].sort());
    const attrs=[{fg:15,bg:1},{fg:14,bg:4}];
    const pixels=canvas=>canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
    const expected=Uint8ClampedArray.from({length:1600},(_,i)=>[[128,0,0,255],[0,0,128,255]][(i/4|0)%20<10?0:1][i%4]);
    for (const {bytes} of [...catalog.privateSlots,...retired]) {
        const preview=await renderer.renderGlyph({bytes,attrs,rendering});
        assert.equal(preview.width,20);assert.equal(preview.height,20);
        assert.deepEqual(pixels(preview.canvas),expected,Buffer.from(bytes).toString("hex"));
    }
    await assert.rejects(legacy.renderer.renderGlyph({bytes:[0x82,0x64],attrs,rendering:legacy.rendering}),{code:"MISSING_GLYPH"});
    for (const bytes of [[0xa4,0x40],[0xa2,0x69],[0x98,0x41],[0x91,0xf2],[0x9d,0x45]]) {
        const paint=async b=>pixels((await b.renderer.renderGlyph({bytes,attrs,rendering:b.rendering})).canvas);
        assert.deepEqual(await paint(bundle),await paint(legacy),bytes.join());
    }
    const host=document.createElement("div");document.body.append(host);
    let choice;
    const {emptyPersonalProfile}=load("personal-banks");
    const viewFor=(b,c,personalState)=>createCharacterBankView({root:host,catalog:c,rendering:b.rendering,
        renderGlyph:b.renderer.renderGlyph,personalState,onSelect:value=>{choice=value;}});
    const view=viewFor(bundle,catalog);
    const type=()=>host.querySelector("[data-script-filter]");
    const filter=value=>{type().value=value;type().dispatchEvent(new Event("change",{bubbles:true}));};
    const tiles=()=>[...host.querySelectorAll("[data-grid-entry]")];
    await view.requestChooser();
    assert.equal(type().querySelector('option[value="uming-hk"]'),null);
    filter("decorative");
    assert.equal(tiles()[0].dataset.key,"91f3");
    const decorativeRow=tiles().slice(0,12).map(t=>t.dataset.key);
    tiles()[0].click();
    assert.deepEqual(view.getBankSlot(0)?.bytes,[0x91,0xf3],"First Decorative symbol is F1");
    assert.deepEqual([...host.querySelectorAll("[data-glyph]")].map(t=>t.dataset.key),decorativeRow);
    for (const id of [...Object.keys(catalog.chooserGroups), "all", "private-slots"]) {
        const stripBeforeChoice=view.snapshot().group, before=choice;
        await view.requestChooser();filter(id);
        const page=tiles(), index=page.findIndex(t=>!t.disabled);
        assert.ok(index>=0,id);
        assert.equal(view.snapshot().group,stripBeforeChoice);
        assert.equal(choice,before);
        page[index].click();
        const row=page.slice(index-index%12,index-index%12+12);
        assert.equal(view.snapshot().group,id);
        assert.deepEqual([...host.querySelectorAll("[data-glyph]")].map(t=>t.dataset.key),row.map(t=>t.dataset.key),id);
        assert.deepEqual(view.getBankSlot(index%12).bytes,[...Buffer.from(page[index].dataset.key,"hex")],id);
    }
    await view.requestChooser();
    assert.equal(type().querySelector('option[value="drawing"]')?.textContent, "Drawing glyphs");
    for (const id of ["blocks","lines","triangles","symbols"]) assert.equal(type().querySelector(`option[value="${id}"]`),null);
    const beforeDrawing=view.snapshot();
    filter("arrows");
    assert.equal(type().selectedOptions[0].textContent,"Arrows & pointers");
    assert.ok(tiles().some(tile=>tile.dataset.key==="9d41"));
    assert.ok(tiles().some(tile=>tile.dataset.key==="a1f7"));
    filter("drawing");
    assert.deepEqual(tiles().map(t=>t.dataset.key),catalog.chooserGroups.drawing.slice(0,96).map(e=>e.key));
    host.querySelector("[data-chooser-cancel]").click();
    assert.deepEqual({...view.snapshot(),chooserOpen:true},beforeDrawing);
    for (const position of [11,12]) {
        await view.requestChooser();filter("drawing");
        tiles()[position].click();
        const chosen=catalog.chooserGroups.drawing[position];
        assert.deepEqual(choice.bytes,chosen.bytes);
        assert.equal(view.snapshot().group,"drawing");
        assert.equal(view.snapshot().pages.drawing,Math.floor(position/12));
        assert.deepEqual(view.getBankSlot(position%12).bytes,chosen.bytes);
        assert.equal(host.querySelector("[data-glyph].chosen").dataset.key,chosen.key);
    }
    const checkOrdinaryGrid=()=>{
        const count=Number(host.querySelector("[data-grid-counts]").textContent.split(" ")[0]);
        assert.ok(tiles().every(t=>!keys.includes(t.dataset.key)));
        return count;
    };
    assert.equal(view.openAssignmentChooser({initialKey:"82e6",onChoose(){}}),true);
    assert.ok(tiles().some(t=>t.dataset.key==="82e6"&&t.classList.contains("chosen")));
    host.querySelector("[data-chooser-cancel]").click();
    assert.equal(view.openAssignmentChooser({initialKey:keys.at(-1),onChoose(){}}),true);
    assert.equal(type().value,"private-slots");
    assert.ok(tiles().some(t=>t.dataset.key===keys.at(-1)&&t.classList.contains("chosen")));
    host.querySelector("[data-chooser-cancel]").click();
    view.update({documentEpoch:1});await view.requestChooser();
    filter("all");assert.equal(checkOrdinaryGrid(),19597);
    filter("other");assert.equal(checkOrdinaryGrid(),catalog.chooserGroups.other.length);
    filter("private-slots");
    assert.equal(type().selectedOptions[0].textContent,"Private-use slots");
    assert.deepEqual(tiles().map(t=>t.dataset.key),keys.slice(0,96));
    host.querySelector("[data-grid-next]").click();assert.deepEqual(tiles().map(t=>t.dataset.key),keys.slice(96));
    assert.equal(host.querySelector("[data-grid-page-input]").value,"2");
    assert.equal(host.querySelector("[data-grid-page-input]").getAttribute("aria-label"),"Chooser page number, 2 of 2");
    host.querySelector("[data-grid-previous]").click();
    const tile=tiles()[0];
    assert.equal(tile.title,"Private-use slot · Big5 82 64. Normally appears blank. A compatible font may display a glyph.");
    assert.equal(tile.querySelector(".big5-private-slot-icon").textContent,"?");
    assert.equal(tile.disabled,false);tile.click();
    assert.deepEqual(choice,{bytes:[0x82,0x64],profileHash:profile.fingerprint});
    await view.requestChooser();filter("private-slots");
    view.update({documentEpoch:2});assert.equal(view.snapshot().chooserOpen,false);
    view.dispose();const oldView=viewFor(legacy,oldCatalog);await oldView.requestChooser();
    assert.equal(type().querySelector('option[value="private-slots"]'),null);oldView.dispose();

    const personal=viewFor(bundle,catalog,{...emptyPersonalProfile(),favourites:[keys[0],"41"]});
    await personal.requestChooser();
    const collection=host.querySelector("[data-bank-group]");
    collection.value="personal:favourites";collection.dispatchEvent(new Event("change",{bubbles:true}));
    assert.equal(type().disabled,true,"The Type filter applies only to the built-in collection");
    assert.deepEqual(tiles().map(t=>t.dataset.key),[keys[0],"41"],"Saved private Favorites remain in the personal collection");
    tiles()[0].click();
    assert.deepEqual(personal.getBankSlot(0).bytes,[0x82,0x64],"Saved private Favorites remain available on their F-key slot");
    personal.dispose();

    const retained=viewFor(bundle,catalog);
    const position=catalog.chooserGroups.fullwidth.findIndex(e=>e.key==="a2cf");
    assert.ok(position>=0);
    const pages=require(`${root}/test/big5/bank-page-fixture`);
    await retained.requestChooser();
    assert.equal(retained.restoreNavigation({group:"decorative",pages:pages({decorative:1})}),true);
    host.querySelector("[data-chooser-cancel]").click();
    assert.equal(retained.snapshot().group,"decorative","Cancel preserves navigation restored while the picker was open");
    assert.equal(retained.restoreNavigation({group:"fullwidth",pages:pages({fullwidth:Math.floor(position/12)})}),true);
    host.querySelector(`[data-bank-slot="${position%12}"] [data-slot-label]`).click();
    assert.ok(tiles().some(t=>t.dataset.key==="a2cf"&&t.classList.contains("chosen")),"Opening a fixed slot reveals its exact glyph in the same category");
    retained.dispose();

    const scratch=fs.mkdtempSync(path.join(os.tmpdir(),"mb5-private-slots-"));
    const at=async registry=>createSession({defaultBundle:await registry.defaultBundle(),resolveBundle:registry.resolve,io:createProjectIO()});
    const send=async(session,command)=>{const r=await session.dispatch(command);assert.equal(r.ok,true,JSON.stringify(r.error));return r;};
    try {
        const session=await at(current);
        await send(session,{type:"stampEncoded",...choice,documentEpoch:session.snapshot().documentEpoch,x:0,y:0,attrs});
        const drawn=session.snapshot().state;
        assert.deepEqual(drawn.cells.slice(0,2).map(c=>[c.owner,c.bytes,c.bg]),[[0,choice.bytes,1],[0,null,4]]);
        await send(session,{type:"undo"});assert.notDeepEqual(session.snapshot().state,drawn);
        await send(session,{type:"redo"});assert.deepEqual(session.snapshot().state,drawn);
        const file=path.join(scratch,"slot.mb5");
        await send(session,{type:"saveAs",destination:file});
        const reopenRegistry=registryAt("private-slots-default-config");
        const reopened=await at(reopenRegistry);
        await send(reopened,{type:"open",kind:"project",path:file});assert.deepEqual(reopened.snapshot().state,drawn);
        const {bytes:png}=await send(reopened,{type:"exportPng"}), UPNG=require(`${root}/node_modules/upng-js`);
        const decoded=UPNG.decode(png.buffer.slice(png.byteOffset,png.byteOffset+png.byteLength));
        const data=new Uint8ClampedArray(UPNG.toRGBA8(decoded)[0]);
        for(let y=0;y<20;y++)assert.deepEqual(data.slice(y*decoded.width*4,y*decoded.width*4+80),expected.slice(y*80,y*80+80));
        const oldSession=await at(previous);await send(oldSession,{type:"open",kind:"project",path:file});
        assert.equal((await oldSession.dispatch({type:"exportPng"})).error.code,"SESSION_BLOCKED");
        const raw=Buffer.from("1b5b34316d821b5b34346d64","hex"), ansi=path.join(scratch,"slot.ans");
        fs.writeFileSync(ansi,raw);
        await send(reopened,{type:"open",kind:"ansi",path:ansi});
        const imported=reopened.snapshot().state;
        assert.deepEqual(Buffer.from(imported.source.bytesBase64,"base64"),raw);
        assert.deepEqual(imported.cells.slice(0,2).map(c=>[c.owner,c.bytes,c.bg]),[[0,choice.bytes,1],[0,null,4]]);
        const retiredRaw=Buffer.from("1b5b34316d901b5b34346dfa","hex"), retiredAnsi=path.join(scratch,"retired.ans");
        fs.writeFileSync(retiredAnsi,retiredRaw);
        await send(reopened,{type:"open",kind:"ansi",path:retiredAnsi});
        const retiredState=reopened.snapshot().state;
        assert.deepEqual(Buffer.from(retiredState.source.bytesBase64,"base64"),retiredRaw);
        assert.deepEqual(retiredState.cells.slice(0,2).map(c=>[c.owner,c.bytes,c.bg]),[[0,[0x90,0xfa],1],[0,null,4]]);
        const blockedStamp=await reopened.dispatch({type:"stampEncoded",bytes:[0x90,0xfa],profileHash:profile.fingerprint,
            documentEpoch:reopened.snapshot().documentEpoch,x:0,y:0,attrs});
        assert.equal(blockedStamp.error.code,"MISSING_GLYPH");
        const retiredPng=(await send(reopened,{type:"exportPng"})).bytes;
        const retiredDecoded=UPNG.decode(retiredPng.buffer.slice(retiredPng.byteOffset,retiredPng.byteOffset+retiredPng.byteLength));
        const retiredPixels=new Uint8ClampedArray(UPNG.toRGBA8(retiredDecoded)[0]);
        for(let y=0;y<20;y++)assert.deepEqual(retiredPixels.slice(y*retiredDecoded.width*4,y*retiredDecoded.width*4+80),expected.slice(y*80,y*80+80));
        for(const [i,name] of ["defined-glyph-resource-config","ptt-digits-default-config"].entries()){
            const configPath=config(name), old=await loadResourceBundle(configPath);
            const state=importAnsi(Buffer.from([[0x91,0xf2],[0x98,0x41]][i]),old.profile,old.rendering);
            const mb5=path.join(scratch,`old-${i}.mb5`);fs.writeFileSync(mb5,encodeProject(state,old.profile));
            await send(reopened,{type:"open",kind:"project",path:mb5});
            assert.deepEqual(reopened.snapshot().state,state);
            assert.ok(reopened.snapshot().blockedReasons.length,`${name} must not resolve automatically under the current default`);
            assert.equal((await reopened.dispatch({type:"exportPng"})).error.code,"SESSION_BLOCKED");
            const wrong=await reopened.dispatch({type:"resolveResources",bundle:await reopenRegistry.defaultBundle()});
            assert.equal(wrong.error.code,"RESOURCE_MISMATCH");
            assert.ok(reopened.snapshot().blockedReasons.length);
            await send(reopened,{type:"resolveResources",bundle:await reopenRegistry.register(configPath)});
            assert.deepEqual(reopened.snapshot().blockedReasons,[]);
            assert.deepEqual(reopened.snapshot().state,state);
            assert.deepEqual((await send(reopened,{type:"exportPng"})).bytes,await old.renderer.exportPng(state));
        }
    }finally{fs.rmSync(scratch,{recursive:true,force:true});}
}
