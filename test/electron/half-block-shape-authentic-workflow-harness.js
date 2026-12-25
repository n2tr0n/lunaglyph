const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {readBounded,parseJson,hash}=require('../../app/big5/util');
const {app}=require('electron');require('../../app/big5/runtime').configureSoftwareRuntime(app);
const {mode}=require('./half-block-shape-race-checks');
app.setAppPath(path.resolve(__dirname,'../..'));fs.mkdirSync('/tmp/opencode/half-block-shapes',{recursive:true});
const dir=fs.mkdtempSync('/tmp/opencode/half-block-shapes/authentic-');app.setPath('userData',path.join(dir,'user'));
const watchdog=setTimeout(()=>{console.error('Half Block shape authentic timeout');app.exit(1);},115000);
const context=s=>({state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle});
async function shapedClipboard(d,y){
    for(const [anchor,focus]of [[{x:0,y:y-1},{x:7,y:y-1}],[{x:76,y:y-1},{x:79,y}]]){
        await d.command({type:'selectRectangle',anchor,focus});await d.command({type:'clearSelection'});await d.command({type:'deselect'});
    }
    const base=await d.state();await d.command({type:'selectRectangle',anchor:{x:1,y:y-1},focus:{x:3,y}});const selected=await d.status();
    assert.deepEqual(selected.rectangle.footprint,{x:0,y:y-1,columns:5,rows:2,mask:[false,true,true,true,false,true,true,true,true,true]});
    await d.command({type:'copySelection'});await d.command({type:'beginPaste'});
    assert.deepEqual(await d.js(`${d.controller}.then(ui=>({reference:ui.session.snapshot().preview.block.reference,hole:ui.session.snapshot().preview.block.cells[0]}))`),{reference:{x:1,y:0},hole:null});
    await d.command({type:'positionPreview',x:79,y:y-1});await d.command({type:'placePreview'});
    const copied=structuredClone(base),top=(y-1)*80+79,bottom=y*80+78;
    copied.cells[top]={...base.cells[(y-1)*80+1],owner:top};copied.cells[bottom]={...base.cells[y*80],owner:bottom};copied.cells[bottom+1]={...base.cells[y*80+1],owner:bottom};
    assert.deepEqual(await d.state(),copied,'shaped clipped clipboard preserves complete shape units and holes');
    const afterCopy=context(await d.status());await d.command({type:'undo'});assert.deepEqual(context(await d.status()),context(selected));await d.command({type:'redo'});assert.deepEqual(context(await d.status()),afterCopy);await d.command({type:'undo'});
    await d.command({type:'beginMoveBlock'});await d.command({type:'positionPreview',x:2,y:y-1});await d.command({type:'placePreview'});
    const moved=structuredClone(base);
    for(const [row,left,right]of [[y-1,1,3],[y,0,4]])for(let x=left;x<=right;x++){const owner=row*80+x;moved.cells[owner]={owner,bytes:[32],fg:7,bg:0,blink:false};}
    for(const [row,left,right]of [[y-1,1,3],[y,0,4]])for(let x=left;x<=right;x++){const old=row*80+x;moved.cells[old+1]={...structuredClone(base.cells[old]),owner:base.cells[old].owner+1};}
    assert.deepEqual(await d.state(),moved,'shaped overlapping Move preserves captured shape units');
    const afterMove=context(await d.status());await d.command({type:'undo'});assert.deepEqual(context(await d.status()),context(selected));await d.command({type:'redo'});assert.deepEqual(context(await d.status()),afterMove);await d.command({type:'deselect'});
}
app.whenReady().then(async()=>{
    const main=require('../../app/moebius'),configPath=path.resolve(process.env.MOEB5_LOCAL_CONFIG),keeper=await main.new_document_window({backend:'big5',configPath});
    const create=async()=>{const win=await main.new_document_window({backend:'big5',configPath}),d=await require('./half-block-driver').createDriver(win);await d.idle();win.show();win.focus();return d;};
    const close=async d=>{const closed=new Promise(r=>d.win.once('closed',r));d.win.close();await closed;};
    const root=await fs.promises.realpath('.local-corpus/intake'),manifest=parseJson(await readBounded('.local-corpus/intake-manifest.json',16*1024*1024),16*1024*1024);let passed=0,excluded=0;
    for(const id of ['B5-0022','B5-0021','B5-0012']){
        const record=manifest.files.find(f=>f.sample_id===id);assert.ok(record);
        const raw=await fs.promises.realpath(path.resolve(root,record.relative_path)),relative=path.relative(root,raw);
        assert.ok(relative&&relative!=='..'&&!relative.startsWith(`..${path.sep}`)&&!path.isAbsolute(relative));
        const bytes=await readBounded(raw,2*1024*1024);assert.equal(hash(bytes),record.sha256_before);let d=await create();
        if(id==='B5-0022'&&(await d.state()).profileHash==='d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280'){
            const before=await d.state(),r=await d.js(`${d.controller}.then(ui=>ui.command(${JSON.stringify({type:'open',kind:'ansi',path:raw})})).then(r=>({ok:r.ok,error:r.error}))`);
            assert.equal(r.ok,false);assert.equal(r.error.code,'UNMAPPED_PAIR');assert.equal(r.error.offset,58);assert.deepEqual(await d.state(),before);await close(d);excluded++;console.log('EXCLUDED original-local B5-0022 UNMAPPED_PAIR byte58');continue;
        }
        await d.command({type:'open',kind:'ansi',path:raw});const imported=await d.state(),y=imported.rows-1;assert.deepEqual(Buffer.from(imported.source.bytesBase64,'base64'),bytes);
        // Clear four bounded rows in the editable copy, never the authentic file/source stream.
        await d.command({type:'selectRectangle',anchor:{x:0,y:y-3},focus:{x:79,y}});await d.command({type:'clearSelection'});await d.command({type:'deselect'});
        await d.js(`document.getElementById('viewport').scrollTop=${Math.max(0,y*20-110)};true`);await d.frame();
        for(const [family,fill,a,b,color]of [
            ['line','outline',[0,y*2],[0,y*2+1],14],
            ['rectangle','outline',[10,(y-2)*2],[12,(y-2)*2+2],1],['rectangle','filled',[16,(y-2)*2],[18,(y-2)*2+2],2],
            ['ellipse','outline',[24,(y-1)*2],[25,(y-1)*2+1],3],['ellipse','filled',[30,(y-1)*2],[31,(y-1)*2+1],4]]){
            await mode(d,family,fill);await d.colors(color,5);const before=context(await d.status());await d.stroke(a,b);const after=context(await d.status());assert.notDeepEqual(after.state,before.state);
            await d.command({type:'undo'});assert.deepEqual(context(await d.status()),before);await d.command({type:'redo'});assert.deepEqual(context(await d.status()),after);
        }
        assert.deepEqual((await d.state()).source,imported.source);assert.deepEqual((await d.state()).cells.slice(0,(y-3)*80),imported.cells.slice(0,(y-3)*80));
        assert.deepEqual((await d.state()).cells[y*80].bytes,[0xa2,0x69]);
        await d.command({type:'selectRectangle',anchor:{x:0,y},focus:{x:1,y}});await d.command({type:'copySelection'});await d.command({type:'beginPaste'});await d.command({type:'positionPreview',x:2,y});await d.command({type:'placePreview'});await d.command({type:'deselect'});
        await d.command({type:'selectRectangle',anchor:{x:2,y},focus:{x:3,y}});await d.command({type:'beginMoveBlock'});await d.command({type:'positionPreview',x:3,y});await d.command({type:'placePreview'});await d.command({type:'deselect'});
        await shapedClipboard(d,y);
        const project=path.join(dir,`${id}.mb5`);await d.command({type:'saveAs',destination:project});const saved=await d.state(),payload=JSON.parse(fs.readFileSync(project));assert.equal(payload.version,2);assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(project)).state,saved);
        await close(d);d=await create();await d.command({type:'open',kind:'project',path:project});assert.deepEqual(await d.state(),saved);assert.equal((await d.status()).canUndo,false);
        await d.js(`document.getElementById('viewport').scrollTop=${Math.max(0,y*20-110)};true`);await d.frame();await mode(d,'rectangle','filled');await d.colors(11,4);await d.stroke([40,y*2],[40,y*2+1]);assert.equal((await d.state()).cells[y*80+40].fg,11);
        await d.click('#big5-tool-draw');await d.click('#big5-draw-half-block');await d.stroke([42,y*2]);assert.equal((await d.state()).cells[y*80+42].bg,3);
        await d.click('#big5-draw-blink');await d.stroke([40,y*2]);
        for(const hidden of [false,true])assert.equal(await d.js(`${d.controller}.then(async ui=>{for(let i=0;i<40;i++){if((document.getElementById('blink_off_container').style.display!=='none')===${hidden})break;await new Promise(r=>setTimeout(r,50));}if((document.getElementById('blink_off_container').style.display!=='none')!==${hidden})throw Error('requested phase not observed');const r=await ui.command({type:'exportPng'});if(!r.ok)throw Error(r.error.message);const b=r.bytes,U=require('upng-js'),png=U.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),pixels=[...document.querySelectorAll('#ice_color_container canvas')].flatMap(c=>[...c.getContext('2d').getImageData(0,0,c.width,c.height).data]);return Buffer.from(U.toRGBA8(png)[0]).equals(Buffer.from(pixels));})`),true);
        await d.command({type:'saveAs',destination:project});await close(d);assert.equal(hash(await readBounded(raw,2*1024*1024)),record.sha256_before);passed++;
        console.log(`PASS ${id} ${record.sha256_before} all shape styles/full-context history, shaped clipped clipboard/overlap Move, v2 true close/reopen, continued shape/Draw, visible/hidden-start static PNG`);
    }
    keeper.destroy();console.log(`PASS shape authentic ${passed} passed / ${excluded} excluded; effective config ${configPath}`);clearTimeout(watchdog);app.exit(0);
}).catch(e=>{console.error(e);clearTimeout(watchdog);app.exit(1);});
