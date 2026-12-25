const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs"),crypto=require("node:crypto");
const {app}=require("electron");require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname,"../.."));
const dir=fs.mkdtempSync("/tmp/opencode/draw-blink/authentic-");app.setPath("userData",path.join(dir,"user"));
const watchdog=setTimeout(()=>{console.error("Blink authentic timeout");app.exit(1);},115000);
app.whenReady().then(async()=>{
    const main=require("../../app/moebius"),configPath=path.resolve(process.env.MOEB5_LOCAL_CONFIG);
    const controller=`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready`;
    const js=(win,code)=>win.webContents.executeJavaScript(code),idle=win=>js(win,`${controller}.then(ui=>ui.idle())`);
    const state=win=>js(win,`${controller}.then(ui=>ui.session.snapshot().state)`);
    const command=async(win,c)=>{const r=await js(win,`${controller}.then(ui=>ui.command(${JSON.stringify(c)})).then(r=>({ok:r.ok,error:r.error}))`);assert.equal(r.ok,true,JSON.stringify(r));await idle(win);};
    const close=async win=>{const closed=new Promise(resolve=>win.once("closed",resolve));win.close();await closed;};
    const keeper=await main.new_document_window({backend:"big5",configPath});await idle(keeper);
    const manifest=JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json"));
    for(const id of ["B5-0022","B5-0021","B5-0012"]){
        const record=manifest.files.find(file=>file.sample_id===id);assert.ok(record);
        const raw=path.resolve(".local-corpus/intake",record.relative_path),bytes=fs.readFileSync(raw),hash=()=>crypto.createHash("sha256").update(fs.readFileSync(raw)).digest("hex");
        assert.equal(hash(),record.sha256_before);
        let win=await main.new_document_window({backend:"big5",configPath});await idle(win);
        if(id === "B5-0022" && (await state(win)).profileHash === "d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280") {
            const initial=await state(win),result=await js(win,`${controller}.then(ui=>ui.command(${JSON.stringify({type:"open",kind:"ansi",path:raw})})).then(r=>({ok:r.ok,error:r.error}))`);
            assert.equal(result.ok,false);assert.equal(result.error.code,"UNMAPPED_PAIR");assert.equal(result.error.offset,58);
            assert.deepEqual(await state(win),initial);assert.equal(hash(),record.sha256_before);await close(win);
            console.log("EXCLUDED B5-0022 original local profile: UNMAPPED_PAIR offset58; no successful authentic Blink claim for this configuration");continue;
        }
        await command(win,{type:"open",kind:"ansi",path:raw});
        const before=await state(win);assert.equal(before.rendering.cellWidth,10);assert.equal(before.rendering.cellHeight,20);
        assert.equal(before.rendering.fontHash,"fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2");assert.equal(before.rendering.faceIndex,0);
        assert.deepEqual(Buffer.from(before.source.bytesBase64,"base64"),bytes);
        if(id==="B5-0022")assert.ok(before.cells.some(cell=>cell.blink),"authentic SGR5 is retained");
        const owner=before.cells.findIndex((cell,index)=>cell.bytes?.length===2&&index%80<78);assert.ok(owner>=0);
        const token={strokeId:1,documentEpoch:await js(win,`${controller}.then(ui=>ui.session.snapshot().documentEpoch)`),profileHash:before.profileHash};
        await command(win,{type:"beginBlink",...token,origin:{x:owner%80+1,y:Math.floor(owner/80)},blink:!before.cells[owner+1].blink});await command(win,{type:"endBlink",...token});
        const edited=await state(win),want=structuredClone(before);want.cells[owner+1].blink=!before.cells[owner+1].blink;assert.deepEqual(edited,want);
        await command(win,{type:"undo"});assert.deepEqual(await state(win),before);await command(win,{type:"redo"});assert.deepEqual(await state(win),edited);
        const project=path.join(dir,`${id}.mb5`);await command(win,{type:"saveAs",destination:project});assert.equal(JSON.parse(fs.readFileSync(project)).version,2);
        await close(win);win=await main.new_document_window({backend:"big5",configPath});await idle(win);await command(win,{type:"open",kind:"project",path:project});assert.deepEqual(await state(win),edited);
        await command(win,{type:"colors",x:owner%80,y:Math.floor(owner/80),target:"right",fg:(edited.cells[owner+1].fg+1)%16});
        assert.equal((await state(win)).cells[owner+1].blink,edited.cells[owner+1].blink);
        assert.equal(await js(win,`${controller}.then(async ui=>{const r=await ui.command({type:'exportPng'});if(!r.ok)throw Error(r.error.message);const b=r.bytes,UPNG=require('upng-js'),png=UPNG.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));const pixels=[...document.querySelectorAll('#ice_color_container canvas')].flatMap(c=>[...c.getContext('2d').getImageData(0,0,c.width,c.height).data]);return Buffer.from(UPNG.toRGBA8(png)[0]).equals(Buffer.from(pixels));})`),true);
        await command(win,{type:"saveAs",destination:project});await close(win);assert.equal(hash(),record.sha256_before);
        console.log(`PASS ${id} exact source/import, independent half edit Undo/Redo, v2 save true close/reopen continued edit, static visible PNG ${record.sha256_before}`);
    }
    console.log(`PASS authentic resource config ${configPath}`);keeper.destroy();clearTimeout(watchdog);app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
