const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const {app}=require("electron"),{readBounded,parseJson,hash}=require("../../app/big5/util");
require("../../app/big5/runtime").configureSoftwareRuntime(app);app.setAppPath(path.resolve(__dirname,"../.."));
const dir=fs.mkdtempSync("/tmp/opencode/brush-width-authentic-");app.setPath("userData",path.join(dir,"user"));
const watchdog=setTimeout(()=>{console.error("Brush width authentic timeout");app.exit(1);},115000);
const context=s=>({state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle});
app.whenReady().then(async()=>{
    const main=require("../../app/moebius"),configPath=path.resolve(process.env.MOEB5_LOCAL_CONFIG);
    const keeper=await main.new_document_window({backend:"big5",configPath});
    const create=async()=>{
        const win=await main.new_document_window({backend:"big5",configPath});win.setContentSize(1450,950);win.show();win.focus();
        const d=await require("./half-block-driver").createDriver(win);await d.idle();return d;
    };
    const close=async d=>{const done=new Promise(r=>d.win.once("closed",r));d.win.close();await done;};
    const root=await fs.promises.realpath(".local-corpus/intake"),manifest=parseJson(await readBounded(".local-corpus/intake-manifest.json",16*1024*1024),16*1024*1024);
    for(const id of ["B5-0021","B5-0012"]){
        const record=manifest.files.find(f=>f.sample_id===id);assert.ok(record);
        const raw=await fs.promises.realpath(path.resolve(root,record.relative_path)),relative=path.relative(root,raw);
        assert.ok(relative&&relative!==".."&&!relative.startsWith(`..${path.sep}`)&&!path.isAbsolute(relative));
        const bytes=await readBounded(raw,2*1024*1024);assert.equal(hash(bytes),record.sha256_before);
        let d=await create();await d.command({type:"open",kind:"ansi",path:raw});
        const imported=await d.state(),row=imported.rows-4;
        assert.ok(row>=1);assert.deepEqual(Buffer.from(imported.source.bytesBase64,"base64"),bytes);
        // Controlled strip is authored in the editable copy, never the raw source.
        await d.command({type:"selectRectangle",anchor:{x:0,y:row},focus:{x:79,y:row+3}});
        await d.command({type:"clearSelection"});await d.command({type:"deselect"});
        const scroll=async()=>{await d.js(`document.getElementById('viewport').scrollTop=${Math.max(0,(row-2)*20)};true`);await d.frame();};
        const size=async n=>{while(await d.js("Number(document.getElementById('big5-draw-brush-number').textContent)")!==n){
            const current=await d.js("Number(document.getElementById('big5-draw-brush-number').textContent)");
            await d.click("#big5-draw-brush-"+(current<n?"larger":"smaller"));
        }};
        const roundtrip=async(want,action,label)=>{
            const before=await d.status();await action();const after=await d.status();
            assert.deepEqual(context(after),{...context(before),state:want},label);
            await d.command({type:"undo"});assert.deepEqual(context(await d.status()),context(before),label+" Undo");
            await d.command({type:"redo"});assert.deepEqual(context(await d.status()),context(after),label+" Redo");
        };
        await d.click("#big5-tool-draw");await d.click("#big5-draw-glyph");
        await d.js(`require(${JSON.stringify(path.resolve("test/electron/chooser-controls.js"))}).commitCollection('all',document,'a262')`);await d.idle();
        await size(3);await d.colors(6,0);await d.click("#big5-drawing-split");
        await d.click("#big5-drawing-right-fg");await d.click('[data-draw-color="3"]');
        await d.click("#big5-drawing-right-bg");await d.click('[data-draw-color="5"]');
        await scroll();
        let want=structuredClone(await d.state());
        for(const y of [row,row+1,row+2])for(const x of [8,10,12]){
            const owner=y*80+x;
            want.cells[owner]={owner,bytes:[162,98],fg:6,bg:0,blink:false};
            want.cells[owner+1]={owner,bytes:null,fg:3,bg:5,blink:false};
        }
        await roundtrip(want,()=>d.stroke([10,(row+1)*2]),id+" size3 Split character");
        await d.click("#big5-draw-colorize");await d.colors(14,0);
        await d.click("#big5-drawing-right-fg");await d.click('[data-draw-color="12"]');
        want=structuredClone(await d.state());
        for(const y of [row,row+1,row+2])for(const x of [8,10]){want.cells[y*80+x].fg=14;want.cells[y*80+x+1].fg=12;}
        await roundtrip(want,()=>d.stroke([10,(row+1)*2]),id+" size3 whole-owner Split Colorize");
        await d.click("#big5-draw-replace");await d.colors(12,0);want=structuredClone(await d.state());
        for(const y of [row,row+1,row+2])for(const x of [28,30]){
            const owner=y*80+x;want.cells[owner]={owner,bytes:[162,105],fg:x===28?0:12,bg:x===28?0:4,blink:false};
            want.cells[owner+1]={owner,bytes:null,fg:12,bg:4,blink:false};
        }
        await roundtrip(want,()=>d.stroke([30,(row+1)*2]),id+" size3 bright Replace and outside-footprint helper protection");
        await d.click("#big5-draw-blink");await size(2);want=structuredClone(await d.state());
        for(const y of [row,row+1])for(const x of [9,10])want.cells[y*80+x].blink=true;
        await roundtrip(want,()=>d.stroke([10,(row+1)*2]),id+" size2 physical Blink");
        await d.click("#big5-draw-half-block");await d.colors(6,3);want=structuredClone(await d.state());
        const owner=(row+1)*80+40;
        want.cells[owner]={owner,bytes:[162,105],fg:6,bg:0,blink:false};want.cells[owner+1]={owner,bytes:null,fg:6,bg:0,blink:false};
        await roundtrip(want,()=>d.stroke([41,(row+1)*2+1]),id+" size2 complete Half Block pair");
        const edited=await d.state();
        assert.deepEqual(edited.source,imported.source);assert.deepEqual(edited.cells.slice(0,row*80),imported.cells.slice(0,row*80));
        const project=path.join(dir,id+".mb5");await d.command({type:"saveAs",destination:project});
        const payload=JSON.parse(fs.readFileSync(project));assert.ok(Object.keys(payload).every(key=>["format","state","version","explicitSpaces","legacyAnsiPadding"].includes(key)));
        assert.ok(["format","state","version"].every(key=>Object.hasOwn(payload,key)));
        assert.equal(Object.hasOwn(payload.state,"brushSize"),false);assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(project)).state,edited);
        await close(d);d=await create();await d.command({type:"open",kind:"project",path:project});
        assert.deepEqual(await d.state(),edited);assert.equal((await d.status()).canUndo,false);
        await d.click("#big5-tool-draw");assert.equal(await d.js("document.getElementById('big5-draw-brush-number').textContent"),"1");
        await d.click("#big5-draw-blink");await size(3);await scroll();want=structuredClone(await d.state());
        for(const y of [row,row+1,row+2])for(const x of [59,60,61])want.cells[y*80+x].blink=true;
        await roundtrip(want,()=>d.stroke([60,(row+1)*2]),id+" continued size3 Blink after genuine reopen");
        for(const hidden of [false,true]){
            const equal=await d.js(`${d.controller}.then(async ui=>{
                for(let i=0;i<40;i++){if((document.getElementById('blink_off_container').style.display!=='none')===${hidden})break;await new Promise(r=>setTimeout(r,50));}
                if((document.getElementById('blink_off_container').style.display!=='none')!==${hidden})throw Error('requested display phase not observed');
                const r=await ui.command({type:'exportPng'});if(!r.ok)throw Error(r.error.message);
                const U=require('upng-js'),b=r.bytes,png=U.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
                const pixels=Buffer.concat([...document.querySelectorAll('#ice_color_container canvas')].map(c=>Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data)));
                return Buffer.from(U.toRGBA8(png)[0]).equals(pixels);
            })`);
            assert.equal(equal,true,id+" static artwork-only PNG from either actual Blink phase");
        }
        await d.command({type:"saveAs",destination:project});await close(d);
        assert.equal(hash(await readBounded(raw,2*1024*1024)),record.sha256_before);
        console.log("PASS brush width",id,"five modes literal states/history, unchanged raw",record.sha256_before,"genuine Close/reopen, continued edit and both-phase-start static PNG");
    }
    keeper.destroy();clearTimeout(watchdog);app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
