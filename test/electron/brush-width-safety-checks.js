const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const context=s=>({state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle});
async function run(d,{family,dir}){
    const {js,click,idle,state,status,command,stroke,colors,pointer}=d;
    const size=async n=>{while(await js("Number(document.getElementById('big5-draw-brush-number').textContent)")!==n){
        const current=await js("Number(document.getElementById('big5-draw-brush-number').textContent)");await click("#big5-draw-brush-"+(current<n?"larger":"smaller"));
    }};
    const faults=JSON.stringify(path.resolve("test/electron/freehand-faults.js"));
    const arm=()=>js(`window.widthSafetyGate=require(${faults}).gateRender();void 0`);
    const entered=()=>js("window.widthSafetyGate.entered"),release=()=>js("window.widthSafetyGate.release()");
    await click("#big5-draw-"+family);
    if(family==="replace"){
        // A continuation on a protected triangle gets physical attrs only.
        await command({type:"place",x:48,y:4,bytes:[162,168],attrs:[{fg:9,bg:1,blink:true},{fg:1,bg:1,blink:true}]});
        await size(2);await colors(12,1);
        let before=await status(),want=structuredClone(context(before));want.state.cells[4*80+49].fg=12;want.state.cells[4*80+49].bg=4;
        await stroke([50,10]);assert.deepEqual(context(await status()),want,"size2 Replace protects outside triangle half, bytes and both Blink phases");
        assert.deepEqual(await js(`${d.controller}.then(ui=>ui.session.snapshot().inputFeedback.at(-1).diagnostics[0])`),{code:"REPLACE_DARKENED",cells:1,convertedPairs:0});
        await command({type:"undo"});assert.deepEqual(context(await status()),context(before));
        // Size9 horizontal sweep spans several batches; rightmost helper45 is unbrushed.
        await colors(12,0);await size(9);before=await status();want=structuredClone(context(before));
        for(const y of [6,7,8,9,10,11,12,13,14])for(let x=6;x<=44;x+=2){
            const owner=y*80+x;
            want.state.cells[owner]={owner,bytes:[162,105],fg:12,bg:4,blink:false};
            want.state.cells[owner+1]={owner,bytes:null,fg:x===44?0:12,bg:x===44?0:4,blink:false};
        }
        await js(`require(${faults}).takeCommands();true`);await arm();
        await pointer("mousePressed",10,20);await entered();await pointer("mouseMoved",40,20);await pointer("mouseReleased",40,20);
        await js("document.getElementById('big5-draw-brush-smaller').click();true");
        await pointer("mousePressed",70,20);await pointer("mouseReleased",70,20);
        await release();await idle();
        const after=await status();assert.deepEqual(context(after),want,"queued size9 Replace remains source-bound and captured after size8 intent: "+JSON.stringify(after.state.cells.flatMap((cell,i)=>JSON.stringify(cell)!==JSON.stringify(want.state.cells[i])?[{i,actual:cell,want:want.state.cells[i]}]:[]).slice(0,3)));
        const trace=await js(`require(${faults}).takeCommands()`);
        assert.ok(trace.filter(t=>t==="extendReplace").length>=3);assert.equal(trace.filter(t=>t==="endReplace").length,1);
        await command({type:"undo"});assert.deepEqual(context(await status()),context(before));
        await command({type:"redo"});assert.deepEqual(context(await status()),context(after));await command({type:"undo"});
        await size(9);await arm();await pointer("mousePressed",10,20);await entered();await pointer("mouseMoved",40,20);
        await js("document.getElementById('big5-tool-select').click();true");
        await pointer("mouseMoved",60,20);await release();await idle();await pointer("mouseReleased",60,20);await idle();
        assert.deepEqual(context(await status()),want,"tool retirement drains admitted Replace rectangle but rejects late tail");
        await command({type:"undo"});assert.deepEqual(context(await status()),context(before));
    }else{
        // Literal size2 raster: bright lower tips are exact, upper tips darken uniformly.
        await size(2);await colors(14,0);
        const before=await status();await stroke([50,10]);
        const pixels=await js("(()=>{const c=document.querySelector('#ice_color_container canvas');return Buffer.from(c.getContext('2d').getImageData(480,80,40,40).data).toString('base64')})()");
        const data=Buffer.from(pixels,"base64"),palette=before.state.rendering.palette;
        for(let y=0;y<40;y++)for(let x=0;x<40;x++){
            const desired=(x>=10&&x<30&&y>=10&&y<20)?14:(x>=10&&x<30&&y>=20&&y<30)?6:0;
            assert.deepEqual([...data.subarray((y*40+x)*4,(y*40+x)*4+4)],[...Buffer.from(palette[desired],"hex"),255]);
        }
        assert.deepEqual(await js(`${d.controller}.then(ui=>ui.session.snapshot().inputFeedback.at(-1).diagnostics)`),[{code:"HALF_BLOCK_APPROXIMATED",count:2}]);
        await command({type:"undo"});assert.deepEqual(context(await status()),context(before));
        await colors(6,0);
        await command({type:"place",x:60,y:5,bytes:[162,101],attrs:[{fg:1,bg:4,blink:true},{fg:2,bg:3}]});
        let base=await status(),want=structuredClone(context(base)),owner=4*80+60;
        want.state.cells[owner]={owner,bytes:[162,101],fg:6,bg:0,blink:false};
        want.state.cells[owner+1]={owner,bytes:null,fg:6,bg:0,blink:false};want.state.cells[5*80+61].bg=6;
        await stroke([61,10]);assert.deepEqual(context(await status()),want,"size2 retains unrepresentable blinking quarter while applying independent safe tips");
        assert.deepEqual(await js(`${d.controller}.then(ui=>ui.session.snapshot().inputFeedback.at(-1).diagnostics)`),[{code:"HALF_BLOCK_SKIPPED",count:1}]);
        await command({type:"undo"});assert.deepEqual(context(await status()),context(base));
        await command({type:"selectRectangle",anchor:{x:60,y:5},focus:{x:61,y:5}});
        await command({type:"clearSelection"});await command({type:"deselect"});
        await command({type:"place",x:60,y:5,bytes:[65],attrs:[{fg:0,bg:0}]});
        base=await status();want=structuredClone(context(base));owner=4*80+60;
        want.state.cells[owner]={owner,bytes:[162,101],fg:6,bg:0,blink:false};want.state.cells[owner+1]={owner,bytes:null,fg:6,bg:0,blink:false};
        await stroke([61,10]);assert.deepEqual(context(await status()),want,"size2 cannot consume invisible text or its protected partner");
        await command({type:"undo"});
        // Begin-render gate plus a released drag must fully drain the captured large brush.
        const allPixels=async()=>Buffer.from(await js("Buffer.concat([...document.querySelectorAll('#ice_color_container canvas')].map(c=>Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data))).toString('base64')"),"base64");
        await size(9);base=await status();const expectedPixels=await allPixels(),rgb=Buffer.from(base.state.rendering.palette[6],"hex");
        for(const hy of [16,17,18,19,20,21,22,23,24])for(let x=6;x<=44;x++)for(let y=0;y<10;y++)for(let px=0;px<10;px++){
            const index=((hy*10+y)*800+x*10+px)*4;for(let c=0;c<3;c++)expectedPixels[index+c]=rgb[c];
        }
        await js(`require(${faults}).takeCommands();true`);await arm();
        await pointer("mousePressed",10,20);await entered();await pointer("mouseMoved",40,20);await pointer("mouseReleased",40,20);
        await js("document.getElementById('big5-draw-brush-smaller').click();true");
        await pointer("mousePressed",70,20);await pointer("mouseReleased",70,20);
        await release();await idle();
        const finished=await status();
        const trace=await js(`require(${faults}).takeCommands()`);
        assert.deepEqual(await allPixels(),expectedPixels,"large released stroke drains exactly its captured half-cell rectangle: "+JSON.stringify(trace));
        assert.ok(trace.filter(t=>t==="extendHalfBlock").length>=3);assert.equal(trace.filter(t=>t==="endHalfBlock").length,1);
        await command({type:"undo"});assert.deepEqual(context(await status()),context(base));
        await command({type:"redo"});assert.deepEqual(context(await status()),context(finished));await command({type:"undo"});
        // Retire while a >128-target extension render is waiting; keep only published prefix.
        await size(9);await pointer("mousePressed",10,20);await idle();const prefix=await status();
        await arm();await pointer("mouseMoved",40,20);await entered();
        await js("window.dispatchEvent(new Event('blur'));true");await release();await idle();
        await pointer("mouseMoved",60,20);await pointer("mouseReleased",60,20);await idle();
        assert.deepEqual(context(await status()),context(prefix),"large Half Block interruption discards unpublished and late tails");
        await command({type:"undo"});assert.deepEqual(context(await status()),context(base));
        // Odd-column document: size3 reaches an unpairable final column without shifting inward.
        const file=path.join(dir,"odd-width.mb5");
        const encoded=await js(`${d.controller}.then(ui=>{const s=ui.session.snapshot().state,p=ui.session.activeResources().profile;return require(${JSON.stringify(path.resolve("app/big5/project.js"))}).encodeProject(require(${JSON.stringify(path.resolve("app/big5/model.js"))}).createBlank({columns:79,rows:23,profile:p,rendering:s.rendering}),p)})`);
        fs.writeFileSync(file,encoded);await command(`{type:"open",kind:"project",path:${JSON.stringify(file)},confirm:async()=>"discard"}`);
        await click("#big5-tool-draw");await click("#big5-draw-half-block");await size(3);await colors(6,0);base=await status();
        await stroke([78,10]);const edge=await state();
        assert.deepEqual(edge.cells[4*79+78],base.state.cells[4*79+78]);assert.deepEqual(edge.cells[5*79+78],base.state.cells[5*79+78]);
        assert.notDeepEqual(edge.cells[5*79+77],base.state.cells[5*79+77]);
        assert.deepEqual(await js(`${d.controller}.then(ui=>ui.session.snapshot().inputFeedback.at(-1).diagnostics)`),[{code:"HALF_BLOCK_SKIPPED",count:3}]);
        await command({type:"undo"});assert.deepEqual(context(await status()),context(base));
    }
    console.log("PASS brush width",family,"protected/bright/pair safety, captured multi-batch history and late-tail retirement");
}
module.exports={run};
