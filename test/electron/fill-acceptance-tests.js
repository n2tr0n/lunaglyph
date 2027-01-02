const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {ipcRenderer}=require("electron"),{buildFillAcceptance}=require("../support/fill-acceptance"),{assertCaseState}=require("../support/assert-fill-acceptance");
const {encodeAnsi}=require("../../app/big5/ansi-write"),{importAnsi}=require("../../app/big5/import");
const {assertAnsiGrid}=require("../ansi-grid.cjs");
async function run({artifacts}){
    const ui=await require("../../app/big5/controller").ready;await ui.idle();
    const ok=async command=>{const r=await ui.command(command);assert.equal(r.ok,true,JSON.stringify(r));return r;};
    const context=()=>{const {state,cursor,selection,rectangle}=ui.session.snapshot();return {state,cursor,selection,rectangle};};
    const rgba=canvases=>Buffer.concat(canvases.map(c=>Buffer.from(c.getContext("2d").getImageData(0,0,c.width,c.height).data)));
    const pixels=()=>rgba([...document.querySelectorAll("#ice_color_container canvas")]);
    const notices=()=>[...document.getElementById("big5-notification-list").children];
    const expectedPixels=async state=>rgba((await ui.session.activeResources().renderer.render(state)).canvases);
    const resources=ui.session.activeResources(),{profile,rendering}=resources;
    const sheet=buildFillAcceptance(profile,rendering);
    const file=path.join(artifacts,"fill-acceptance.ans"),data=encodeAnsi(sheet.state,resources);
    const initial=importAnsi(data,profile,rendering);
    assert.deepEqual([initial.columns,initial.rows],[sheet.state.columns,sheet.state.rows]);
    assertAnsiGrid(sheet.state.cells,initial.cells);
    for(const item of sheet.cases)for(const mode of ["normal","bright"]){
        for(const {index,cell} of item[mode].expectedCells){
            if(cell.bytes?.[0]===32&&initial.cells[index].explicitSpace)cell.explicitSpace=true;
        }
    }
    fs.writeFileSync(file,data,{flag:"wx"});
    fs.writeFileSync(path.join(artifacts,"fill-acceptance.cases.json"),JSON.stringify({version:sheet.version,artworkSha256:crypto.createHash("sha256").update(data).digest("hex"),cases:sheet.cases},null,2),{flag:"wx"});
    await ok({type:"open",kind:"ansi",path:file});await ui.handleCommand({type:"actualSize"});
    const tool=()=>require("./tool-controls").selectTool("fill",{requestOnly:true});tool();await ui.idle();
    const png=await ok({type:"exportPng"});fs.writeFileSync(path.join(artifacts,"fill-acceptance.png"),png.bytes,{flag:"wx"});
    const click=async point=>{
        const viewport=document.getElementById("viewport");viewport.scrollTop=Math.max(0,point.y*20-viewport.clientHeight/2);viewport.scrollLeft=Math.max(0,point.x*10-viewport.clientWidth/2);
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const rect=document.getElementById("canvas_container").getBoundingClientRect(),s=ui.session.snapshot().state;
        const pixel=(origin,cell,n,size,scale)=>{const low=origin+(cell*size+n)*scale,high=low+scale,value=Math.ceil(low);assert.ok(value>=low&&value<high,"actual-size native pixel has an injectable integer coordinate");return value;};
        const coords={x:pixel(rect.left,point.x,point.pixelX,10,rect.width/(s.columns*10)),y:pixel(rect.top,point.y,point.pixelY,20,rect.height/(s.rows*20))};
        let hit=document.elementFromPoint(coords.x,coords.y);
        // The approved bottom stack overlays, rather than resizes, artwork.
        // Near the sheet's final rows there is no further scroll room: dismiss
        // an obstructing stack explicitly, as an artist would before painting.
        if(document.getElementById("big5-notifications").contains(hit)){
            document.getElementById("big5-dismiss-notifications").click();await ui.idle();
            hit=document.elementFromPoint(coords.x,coords.y);
        }
        assert.ok(document.getElementById("canvas_container").contains(hit),`Trusted Fill target must be artwork, not ${hit?.closest("[id]")?.id}`);
        for(const type of ["mouseDown","mouseUp"]){
            await ipcRenderer.invoke("fill_test_pointer",{type,...coords,button:"left",clickCount:1});
            await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await ui.idle();
        }
    };
    const nativeIds=["A01","A04","A05","A07","A08","A11","A12","A16","A17","A19","A20"];
    for(const c of sheet.cases.filter(c=>nativeIds.includes(c.id)))for(const mode of ["normal","bright"]){
        await ok({type:"setTypingColors",fg:mode==="normal"?1:10,bg:5});
        const before=context(),redo=ui.session.snapshot().canRedo,priorIds=new Set(notices().map(node=>node.dataset.notificationId));assert.deepEqual(before.state,initial);
        await click(c[mode].seed);const after=context();assertCaseState(before.state,after.state,c,mode);
        const added=notices().filter(node=>!priorIds.has(node.dataset.notificationId));
        assert.deepEqual({cursor:after.cursor,selection:after.selection,rectangle:after.rectangle},{cursor:before.cursor,selection:before.selection,rectangle:before.rectangle});
        assert.deepEqual(pixels(),await expectedPixels(after.state));
        if(c[mode].status==="changed"){
            assert.equal(ui.session.snapshot().dirty,true);await ok({type:"undo"});assert.deepEqual(context(),before);
            await ok({type:"redo"});assert.deepEqual(context(),after);await ok({type:"undo"});assert.deepEqual(context(),before);
        }else{
            assert.equal(ui.session.snapshot().dirty,false);assert.equal(ui.session.snapshot().canRedo,redo);
            const message=added.map(node=>node.textContent).join("\n");
            assert.equal(added.length,c[mode].status==="noop"?0:1,"Only this Fill outcome may add its notification; earlier messages need not clear");
            if(c[mode].status==="barrier")assert.match(message,/barriers.*unchanged/i);
            if(c[mode].status==="skipped")assert.match(message,/could not be represented safely.*Nothing was changed/);
            if(c[mode].status==="noop")assert.equal(message,"");
        }
        console.log(`PASS: Fill acceptance ${c.id} ${mode} ${c[mode].status}, authored targets/protection/isolation/pixels/history`);
    }
    for(const [id,n]of [["A12",0],["A13",6]])for(const color of [1,10]){
        const c=sheet.cases.find(c=>c.id===id),target=c.foregroundSeeds[n];await ok({type:"setTypingColors",fg:color,bg:5});
        const before=context(),want=structuredClone(before),owner=target.seed.y*80+target.seed.x;
        want.state.cells[owner].fg=color;
        await click(target.seed);assert.deepEqual(context(),want);assert.deepEqual(pixels(),await expectedPixels(want.state));
        await ok({type:"undo"});assert.deepEqual(context(),before);await ok({type:"redo"});assert.deepEqual(context(),want);await ok({type:"undo"});
        console.log(`PASS: Fill acceptance ${id} foreground ${target.glyph} colour${color}, selected colour only; glyph and other half preserved`);
    }
    for(const c of sheet.cases.filter(c=>["A08","A09","A12","A13"].includes(c.id))){
        // These four panels have no pre-existing bright-green pixels/helpers.
        // Retarget the authored black-space edits, never the untouched partials.
        const yellow=structuredClone(c);yellow.bright.color=14;
        for(const edit of yellow.bright.expectedCells)if(edit.cell.fg===10)edit.cell.fg=14;
        await ok({type:"setTypingColors",fg:14,bg:5});const before=context(),priorIds=new Set(notices().map(node=>node.dataset.notificationId));await click(yellow.bright.seed);const after=context();
        assertCaseState(before.state,after.state,yellow,"bright");assert.deepEqual(pixels(),await expectedPixels(after.state));
        const added=notices().filter(node=>!priorIds.has(node.dataset.notificationId));assert.equal(added.length,1);assert.match(added[0].textContent,/Fill applied.*left unchanged/);
        await ok({type:"undo"});assert.deepEqual(context(),before);await ok({type:"redo"});assert.deepEqual(context(),after);await ok({type:"undo"});
        console.log(`PASS: Fill acceptance ${c.id} bright yellow14, whole partial unchanged and safe background filled; exact Undo/Redo`);
    }
    const c=sheet.cases.find(c=>c.id==="A08");await ok({type:"setTypingColors",fg:10,bg:5});await click(c.bright.seed);const filled=context();assertCaseState(initial,filled.state,c,"bright");
    const saved=path.join(artifacts,"fill-acceptance-filled.ans");assert.equal(fs.existsSync(saved),false);await ok({type:"saveAs",destination:saved});
    const savedState=importAnsi(fs.readFileSync(saved),profile,rendering);
    assert.deepEqual([savedState.columns,savedState.rows],[filled.state.columns,filled.state.rows]);
    assertAnsiGrid(filled.state.cells,savedState.cells);
    await ok({type:"open",kind:"ansi",path:file});await ok({type:"open",kind:"ansi",path:saved});assert.deepEqual(ui.session.snapshot().state,savedState);
    const exported=await ok({type:"exportPng"}),UPNG=require("upng-js"),image=UPNG.decode(exported.bytes.buffer.slice(exported.bytes.byteOffset,exported.bytes.byteOffset+exported.bytes.byteLength));
    assert.deepEqual(Buffer.from(UPNG.toRGBA8(image)[0]),pixels());fs.writeFileSync(path.join(artifacts,"fill-acceptance-filled.png"),exported.bytes,{flag:"wx"});
    const continued=context(),want=structuredClone(continued),index=c.bright.seed.y*80+c.bright.seed.x,owner=continued.state.cells[index].owner;
    want.state.cells[owner].fg=want.state.cells[owner+1].fg=14;
    await ok({type:"colors",x:c.bright.seed.x,y:c.bright.seed.y,target:"whole",fg:14});assert.deepEqual(context(),want);
    await ok({type:"undo"});assert.deepEqual(context(),continued);await ok({type:"redo"});assert.deepEqual(context(),want);await ok({type:"undo"});
    await ok({type:"open",kind:"ansi",path:file});assert.deepEqual(ui.session.snapshot().state,initial);assert.deepEqual(fs.readFileSync(file),data,"pristine sheet remains unchanged");
    console.log("PASS: Fill acceptance genuine save/reopen, exported PNG equality and continued editing Undo/Redo; pristine sheet unchanged");
    return {file,cases:sheet.cases.length,nativeChecks:nativeIds.length*2+8};
}
module.exports={run};
