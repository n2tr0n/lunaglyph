const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {readBounded,parseJson,hash}=require('../../app/big5/util');
const {app}=require('electron');require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname,'../..'));fs.mkdirSync('/tmp/opencode/replace-bright-bg-2026-11-14',{recursive:true});
const dir=fs.mkdtempSync('/tmp/opencode/replace-bright-bg-2026-11-14/authentic-');app.setPath('userData',path.join(dir,'user'));
const watchdog=setTimeout(()=>{console.error('Replace authentic timeout');app.exit(1);},115000);
const context=s=>({state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle});
async function pairMatches(d,want){
    return d.js(`${d.controller}.then(async ui=>{const r=await ui.session.activeResources().renderer.render(${JSON.stringify(want)});for(const [id,canvases]of [['ice_color_container',r.canvases],['blink_off_container',r.hiddenCanvases]]){const nodes=[...document.getElementById(id).querySelectorAll('canvas')];if(nodes.length!==canvases.length)return false;for(let i=0;i<nodes.length;i++){const a=nodes[i],b=canvases[i];if(a.width!==b.width||a.height!==b.height||!Buffer.from(a.getContext('2d').getImageData(0,0,a.width,a.height).data).equals(Buffer.from(b.getContext('2d').getImageData(0,0,b.width,b.height).data)))return false;}}return true;})`);
}
async function pngMatches(d,hidden){
    return d.js(`${d.controller}.then(async ui=>{for(let i=0;i<40;i++){if((document.getElementById('blink_off_container').style.display!=='none')===${hidden})break;await new Promise(r=>setTimeout(r,50));}if((document.getElementById('blink_off_container').style.display!=='none')!==${hidden})throw Error('requested Blink phase not observed');const r=await ui.command({type:'exportPng'});if(!r.ok)throw Error(r.error.message);const b=r.bytes,U=require('upng-js'),png=U.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),pixels=[...document.querySelectorAll('#ice_color_container canvas')].flatMap(c=>[...c.getContext('2d').getImageData(0,0,c.width,c.height).data]);return Buffer.from(U.toRGBA8(png)[0]).equals(Buffer.from(pixels));})`);
}
app.whenReady().then(async()=>{
    const main=require('../../app/moebius'),arg=process.argv.indexOf('--config'),configPath=path.resolve(arg>=0?process.argv[arg+1]:process.env.MOEB5_LOCAL_CONFIG);
    const config=JSON.parse(fs.readFileSync(configPath)),mapping=JSON.parse(fs.readFileSync(path.resolve(path.dirname(configPath),config.profilePath))),keeper=await main.new_document_window({backend:'big5',configPath});
    const create=async()=>{const win=await main.new_document_window({backend:'big5',configPath}),d=await require('./half-block-driver').createDriver(win);await d.idle();win.show();win.focus();return d;};
    const close=async d=>{const closed=new Promise(r=>d.win.once('closed',r));d.win.close();await closed;};
    const root=await fs.promises.realpath('.local-corpus/intake'),manifest=parseJson(await readBounded('.local-corpus/intake-manifest.json',16*1024*1024),16*1024*1024);
    for(const id of ['B5-0021','B5-0012']){
        const record=manifest.files.find(f=>f.sample_id===id);assert.ok(record);
        const raw=await fs.promises.realpath(path.resolve(root,record.relative_path)),relative=path.relative(root,raw);
        assert.ok(relative&&relative!=='..'&&!relative.startsWith(`..${path.sep}`)&&!path.isAbsolute(relative));
        const bytes=await readBounded(raw,2*1024*1024);assert.equal(hash(bytes),record.sha256_before);let d=await create();
        await d.command({type:'open',kind:'ansi',path:raw});const imported=await d.state();
        assert.equal(imported.profileHash,config.profileHash);assert.equal(imported.rendering.cellWidth,10);assert.equal(imported.rendering.cellHeight,20);
        assert.equal(imported.rendering.faceIndex,0);assert.equal(imported.rendering.fontHash,'fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2');
        assert.equal(imported.rendering.runtimeFingerprint,'linux-electron-28.0.0-chrome-120.0.6099.56-software');
        assert.deepEqual(Buffer.from(imported.source.bytesBase64,'base64'),bytes);
        const owner=imported.cells.findIndex((c,i)=>{const cp=c.bytes?.length===2&&mapping.pairs[Buffer.from(c.bytes).toString('hex')]?.codePointAt(0);return cp&&!(cp>=0x2581&&cp<=0x258f)&&i%80<77;});assert.ok(owner>=0,'authentic protected non-rectangular character exists');
        const x=owner%80+1,y=Math.floor(owner/80),index=owner+1;
        await d.click('#big5-tool-draw');await d.click('#big5-draw-blink');
        await d.js(`document.getElementById('viewport').scrollTop=${Math.max(0,y*20-60)};true`);await d.frame();await d.stroke([x,y*2]);
        const marked=await d.state(),markWant=structuredClone(imported);markWant.cells[index].blink=true;assert.deepEqual(marked,markWant);
        const from=marked.cells[index].bg,to=8+(from+1)%8;
        await d.colors(to,from);await d.click('#big5-draw-replace');const before=await d.status();await d.stroke([x,y*2]);
        let want=structuredClone(marked);want.cells[index].bg=(from+1)%8;if(marked.cells[index].fg===from)want.cells[index].fg=to;
        assert.deepEqual(await d.state(),want,'authentic continuation only changes exact matching channels');assert.deepEqual(want.cells[owner],marked.cells[owner]);
        assert.equal(await pairMatches(d,want),true,'paired publication agrees with exact expected state');
        // A hidden blinking half is the literal destination BG, not bright BG or black.
        const pixel=await d.js(`(()=>{let y=${y*20+5};for(const c of document.querySelectorAll('#blink_off_container canvas')){if(y<c.height)return [...c.getContext('2d').getImageData(${x*10+5},y,1,1).data];y-=c.height;}throw Error('missing hidden pixel');})()`);
        const hex=want.rendering.palette[(from+1)%8];assert.deepEqual(pixel,[parseInt(hex.slice(0,2),16),parseInt(hex.slice(2,4),16),parseInt(hex.slice(4,6),16),255]);
        const edited=context(await d.status());await d.command({type:'undo'});assert.deepEqual(context(await d.status()),context(before));await d.command({type:'redo'});assert.deepEqual(context(await d.status()),edited);
        // Convert retained original spaces, not an inserted synthetic replacement
        // for the corpus. Mark only the helper to exercise mixed physical Blink.
        const space=(s,i)=>s.cells[i]?.owner===i&&s.cells[i].bytes?.length===1&&s.cells[i].bytes[0]===32;
        const pair=want.cells.findIndex((c,i)=>i%80%2===0&&i%80<78&&space(want,i)&&space(want,i+1)&&!c.blink&&i!==owner&&i+1!==owner);
        assert.ok(pair>=0,'authentic independent space pair exists');const px=pair%80,py=Math.floor(pair/80);
        const scroll=async row=>{await d.js(`document.getElementById('viewport').scrollTop=${Math.max(0,row*20-60)};true`);await d.frame();};
        await d.click('#big5-draw-blink');await scroll(py);await d.stroke([px+1,py*2]);want.cells[pair+1].blink=true;assert.deepEqual(await d.state(),want);
        const conversionBefore=await d.status(),sourceBg=want.cells[pair].bg,bright=8+sourceBg;
        await d.colors(bright,sourceBg);await d.click('#big5-draw-replace');await d.stroke([px,py*2]);
        want.cells[pair]={owner:pair,bytes:[0xa2,0x69],fg:bright,bg:sourceBg,blink:false};
        want.cells[pair+1]={owner:pair,bytes:null,fg:want.cells[pair+1].bg,bg:want.cells[pair+1].bg,blink:true};
        assert.deepEqual(await d.state(),want,'authentic space conversion preserves helper colour and mixed flags');
        const tile=await d.js(`(()=>{let y=${py*20};for(const c of document.querySelectorAll('#ice_color_container canvas')){if(y<c.height)return [...c.getContext('2d').getImageData(${px*10},y,10,20).data];y-=c.height;}throw Error('missing tile');})()`);
        const rgb=want.rendering.palette[bright].match(/../g).map(h=>parseInt(h,16));assert.deepEqual(tile,Array.from({length:200},()=>[...rgb,255]).flat());
        const converted=context(await d.status());await d.command({type:'undo'});assert.deepEqual(context(await d.status()),context(conversionBefore));await d.command({type:'redo'});assert.deepEqual(context(await d.status()),converted);
        // Exact bright-source selection must affect the real foreground only.
        await d.colors(2,bright);await d.stroke([px,py*2]);want.cells[pair].fg=2;assert.deepEqual(await d.state(),want);
        const authored=want.cells.findIndex((c,i)=>space(want,i)&&i%80<76&&space(want,i+1)&&space(want,i+2)&&space(want,i+3)&&Math.floor(i/80)+1<want.rows&&[0,1,2,3].every(k=>space(want,i+80+k)));
        assert.ok(authored>=0,'authentic empty area fits character and clipboard cases');const ax=authored%80,ay=Math.floor(authored/80);
        await d.click('#big5-tool-draw');await d.click('#big5-draw-glyph');await d.js(`require(${JSON.stringify(path.resolve('test/electron/chooser-controls.js'))}).commitCollection('all',document,'41')`);await d.idle();
        await d.colors(14,12);await scroll(ay);await d.stroke([ax,ay*2]);want.cells[authored]={owner:authored,bytes:[65],fg:14,bg:4,blink:true};assert.deepEqual(await d.state(),want);
        await d.click('#big5-draw-colorize');await d.colors(3,10);await d.stroke([ax,ay*2]);want.cells[authored].fg=3;assert.deepEqual(await d.state(),want,'FG-only does not take selected bright BG');
        await d.click('#big5-draw-paint-bg');await d.stroke([ax,ay*2]);want.cells[authored].bg=2;assert.deepEqual(await d.state(),want);
        await d.colors(3,1);await d.stroke([ax,ay*2]);want.cells[authored].bg=1;assert.deepEqual(await d.state(),want,'normal BG retains old Blink');
        // Real isolated-display clipboard roundtrip preserves artwork attrs despite
        // a conflicting bright selection; external text authors Blink, padding not.
        await d.click('#big5-tool-select');await d.command({type:'selectRectangle',anchor:{x:ax,y:ay},focus:{x:ax,y:ay}});await d.command({type:'copySelection'});await d.command({type:'deselect'});
        await d.colors(14,12);await d.command({type:'beginPaste'});await d.command({type:'positionPreview',x:ax+1,y:ay});await d.command({type:'placePreview'});await d.command({type:'deselect'});
        want.cells[authored+1]={...want.cells[authored],owner:authored+1};assert.deepEqual(await d.state(),want,'internal paste ignores palette');
        await d.js("require('electron').clipboard.write({text:'AB\\nC',html:''});true");
        await d.command({type:'beginPaste'});await d.command({type:'positionPreview',x:ax+2,y:ay});await d.command({type:'placePreview'});await d.command({type:'deselect'});
        for(const [offset,byte,blink]of [[2,65,true],[3,66,true],[82,67,true],[83,32,false]])want.cells[authored+offset]={owner:authored+offset,bytes:[byte],fg:14,bg:4,blink};
        assert.deepEqual(await d.state(),want,'external paste distinguishes authored text from padding');assert.equal(await pairMatches(d,want),true);
        for(const hidden of [false,true])assert.equal(await pngMatches(d,hidden),true,'static visible PNG is independent of displayed Blink phase');
        const project=path.join(dir,`${id}.mb5`);await d.command({type:'saveAs',destination:project});assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(project)).state,want);
        await close(d);d=await create();await d.command({type:'open',kind:'project',path:project});assert.deepEqual(await d.state(),want);assert.equal((await d.status()).canUndo,false);
        await d.click('#big5-tool-draw');await d.click('#big5-draw-replace');await d.colors(15,(from+1)%8);
        await d.js(`document.getElementById('viewport').scrollTop=${Math.max(0,y*20-60)};true`);await d.frame();await d.stroke([x,y*2]);
        const continued=structuredClone(want);if(want.cells[index].fg===(from+1)%8)continued.cells[index].fg=15;continued.cells[index].bg=7;
        assert.deepEqual(await d.state(),continued);assert.equal(await pairMatches(d,continued),true);
        await d.command({type:'saveAs',destination:project});await close(d);assert.equal(hash(await readBounded(raw,2*1024*1024)),record.sha256_before);
        console.log(`PASS Replace ${id} source ${record.sha256_before}; authentic conversion/protected fallback, bright source, mixed flags, character/Colorize/clipboard, full-context UndoRedo, paired pixels, true Close/reopen, continued edit and both-phase-start PNG`);
    }
    keeper.destroy();console.log('DRAW_REPLACE_AUTHENTIC_COMPLETE',config.profileHash);clearTimeout(watchdog);app.exit(0);
}).catch(e=>{console.error(e);clearTimeout(watchdog);app.exit(1);});
