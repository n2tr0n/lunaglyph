const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), crypto = require('node:crypto');
const {app} = require('electron'); require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname,'../..')); fs.mkdirSync('/tmp/opencode/shape-blink',{recursive:true});
const dir = fs.mkdtempSync('/tmp/opencode/shape-blink/authentic-'); app.setPath('userData',path.join(dir,'user'));
const watchdog = setTimeout(()=>{console.error('Shape Blink authentic timeout');app.exit(1);},115000);
app.whenReady().then(async()=>{
    const main = require('../../app/moebius'), configPath = path.resolve(process.env.MOEB5_LOCAL_CONFIG);
    const keeper = await main.new_document_window({backend:'big5',configPath});
    const create = async () => { const win = await main.new_document_window({backend:'big5',configPath}),d = await require('./shape-blink-driver').createDriver(win); await d.idle(); win.show(); win.focus(); return d; };
    const close = async d => { const closed = new Promise(r=>d.win.once('closed',r)); d.win.close(); await closed; };
    const manifest = JSON.parse(fs.readFileSync('.local-corpus/intake-manifest.json'));
    for(const [id,family] of [['B5-0022','line'],['B5-0021','rectangle'],['B5-0012','ellipse']]) {
        const record = manifest.files.find(f=>f.sample_id===id); assert.ok(record);
        const raw = path.resolve('.local-corpus/intake',record.relative_path), bytes = fs.readFileSync(raw), hash = () => crypto.createHash('sha256').update(fs.readFileSync(raw)).digest('hex');
        assert.equal(hash(),record.sha256_before); let d = await create();
        if(id==='B5-0022' && (await d.state()).profileHash==='d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280') {
            const before = await d.state(), result = await d.js(`${d.controller}.then(ui=>ui.command(${JSON.stringify({type:'open',kind:'ansi',path:raw})})).then(r=>({ok:r.ok,error:r.error}))`);
            assert.equal(result.ok,false); assert.equal(result.error.code,'UNMAPPED_PAIR'); assert.equal(result.error.offset,58); assert.deepEqual(await d.state(),before); await close(d);
            assert.equal(hash(),record.sha256_before); console.log('EXCLUDED B5-0022 original-local profile: UNMAPPED_PAIR byte58; no successful-import claim'); continue;
        }
        await d.command({type:'open',kind:'ansi',path:raw}); const before = await d.state();
        assert.equal(before.rendering.cellWidth,10); assert.equal(before.rendering.cellHeight,20); assert.equal(before.rendering.faceIndex,0);
        assert.equal(before.rendering.fontHash,'fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2'); assert.deepEqual(Buffer.from(before.source.bytesBase64,'base64'),bytes);
        const owner = before.cells.findIndex((c,i)=>c.bytes?.length===2&&i%80<78); assert.ok(owner>=0);
        const x = owner%80, y = Math.floor(owner/80);
        await d.shape(family);
        await d.js(`document.getElementById('viewport').scrollTop=${Math.max(0,y*20-40)};true`); await d.frame();
        await d.stroke([x+1,y],[x+1,y],before.cells[owner+1].blink?'right':'left');
        const edited = structuredClone(before); edited.cells[owner+1].blink=!before.cells[owner+1].blink; assert.deepEqual(await d.state(),edited);
        await d.command({type:'undo'}); assert.deepEqual(await d.state(),before); await d.command({type:'redo'}); assert.deepEqual(await d.state(),edited);
        const project = path.join(dir,`${id}.mb5`); await d.command({type:'saveAs',destination:project}); assert.equal(JSON.parse(fs.readFileSync(project)).version,2);
        await close(d); d = await create(); await d.command({type:'open',kind:'project',path:project}); assert.deepEqual(await d.state(),edited);
        const nextFamily = family==='ellipse'?'line':'ellipse'; await d.shape(nextFamily);
        await d.js(`document.getElementById('viewport').scrollTop=${Math.max(0,y*20-40)};true`); await d.frame();
        await d.stroke([x,y],[x,y],edited.cells[owner].blink?'right':'left'); const continued = structuredClone(edited); continued.cells[owner].blink=!edited.cells[owner].blink; assert.deepEqual(await d.state(),continued);
        await d.stroke([x+1,y]); continued.cells[owner+1].blink=true; assert.deepEqual(await d.state(),continued);
        // Export while production clock is actually hidden; compare to visible, artwork-only canvases.
        assert.equal(await d.js(`${d.controller}.then(async ui=>{for(let i=0;i<30;i++){if(document.getElementById('blink_off_container').style.display!=='none')break;await new Promise(r=>setTimeout(r,50));}if(document.getElementById('blink_off_container').style.display==='none')throw Error('hidden phase not observed');const r=await ui.command({type:'exportPng'});if(!r.ok)throw Error(r.error.message);const b=r.bytes,U=require('upng-js'),png=U.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));const pixels=[...document.querySelectorAll('#ice_color_container canvas')].flatMap(c=>[...c.getContext('2d').getImageData(0,0,c.width,c.height).data]);return Buffer.from(U.toRGBA8(png)[0]).equals(Buffer.from(pixels));})`),true);
        await d.command({type:'saveAs',destination:project}); await close(d); assert.equal(hash(),record.sha256_before);
        console.log(`PASS ${id} ${family} trusted half Blink, exact Undo/Redo, v2 save true close/reopen, ${nextFamily} continued edit and hidden-start static PNG ${record.sha256_before}`);
    }
    keeper.destroy(); console.log(`PASS Shape Blink authentic config ${configPath}`); clearTimeout(watchdog); app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
