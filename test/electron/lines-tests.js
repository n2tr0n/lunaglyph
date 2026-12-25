const assert=require("node:assert/strict"),{ipcRenderer}=require("electron");
const {openChooser} = require("./chooser-controls");
const context=s=>({state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle});
async function environment(){
    const ui=await require("../../app/big5/controller").ready;await ui.idle();const $=id=>document.getElementById(id);
    const ok=async cmd=>{const r=await ui.command(cmd);assert.equal(r.ok,true,JSON.stringify(r));return r;};
    const event=async(type,x,y=0,held=false,idle=true,extra={})=>{const s=ui.session.snapshot(),r=$("canvas_container").getBoundingClientRect();await ipcRenderer.invoke("lines_test_pointer",{type,x:Math.round(r.left+(x+.5)*r.width/s.state.columns),y:Math.round(r.top+(y+.5)*r.height/s.state.rows),button:"left",clickCount:1,...(held?{modifiers:["leftButtonDown"]}:{}),...extra});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(idle)await ui.idle();};
    const tool = value => require("./tool-controls").selectTool(value, {requestOnly: true});
    const choose=async bytes=>{const key=Buffer.from(bytes).toString("hex"),entries=ui.session.activeResources().profile.entries(),index=entries.findIndex(e=>Buffer.from(e.bytes).toString("hex")===key);assert.ok(index>=0);
        await require("./chooser-controls").openChooserReady();require("./chooser-controls").selectCollection("all");
        const page=document.querySelector("[data-grid-page-input]");page.value=String(Math.floor(index/96)+1);page.dispatchEvent(new Event("change",{bubbles:true}));const entry=document.querySelector(`[data-grid-entry][data-key="${key}"]`);assert.ok(entry&&!entry.disabled);entry.click();await ui.idle();};
    const pixels=()=>[...document.querySelectorAll("#ice_color_container canvas")].flatMap(c=>[...c.getContext("2d").getImageData(0,0,c.width,c.height).data]);
    return {ui,$,ok,event,tool,choose,pixels};
}
async function interactions(){
    const {ui,$,ok,event,tool,choose,pixels}=await environment();await tool("line-character");await ui.idle();await tool("line-colorize");await ui.idle();
    assert.equal($("big5-line-colorize").getAttribute('aria-pressed'),'true');await tool("line-character");await ui.idle();
    const bytes=ui.session.activeResources().profile.lookup([162,204])?[162,204]:[162,98];await choose(bytes);await ok({type:"setTypingColors",fg:6,bg:3});
    await ok({type:"place",x:2,y:0,bytes:[164,64],attrs:[{fg:9,bg:4},{fg:14,bg:2}]});
    const before=context(ui.session.snapshot()),basePixels=pixels(),want=structuredClone(before);want.state.cells[2]={blink: false, owner:2,bytes:[32],fg:9,bg:4};
    for(const x of [3,5,7]){want.state.cells[x]={blink: false, owner:x,bytes,fg:6,bg:3};want.state.cells[x+1]={blink: false, owner:x,bytes:null,fg:6,bg:3};}
    await event("mouseDown",3);await event("mouseMove",7,0,true);assert.deepEqual(context(ui.session.snapshot()),before);assert.notDeepEqual(pixels(),basePixels,"Held candidate artwork visible");
    assert.deepEqual(ui.session.snapshot().line.render.canvases.map(c=>c.width),[800]);
    await event("mouseMove",3,2,true);assert.deepEqual(context(ui.session.snapshot()),before);await event("mouseMove",7,0,true);await event("mouseUp",7);
    assert.deepEqual(context(ui.session.snapshot()),want);assert.equal(ui.session.snapshot().line,null);await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),before);await ok({type:"redo"});assert.deepEqual(context(ui.session.snapshot()),want);
    console.log("PASS: Lines trusted endpoint-only held artwork / exact alias bytes / physical overlap / uniform halves / one context Undo+Redo");
    let pointerId;$("canvas_container").addEventListener("pointerdown",e=>{pointerId=e.pointerId;});
    for(const reason of ["escape","blur","leave","tool","colors","chooser","pointercancel","captureloss"]){tool("line-character");await ui.idle();const b=context(ui.session.snapshot()),p=pixels();await event("mouseDown",21,1);await event("mouseMove",25,1,true);
        if(reason==="escape")await ipcRenderer.invoke("lines_test_pointer",{type:"keyDown",keyCode:"Escape"});
        else if(reason==="blur")window.dispatchEvent(new Event("blur"));
        else if(reason==="leave")await event("mouseMove",80,1,true);
        else if(reason==="tool")tool("select");
        else if(reason==="colors"){$("big5-typing-palette").querySelector("[data-typing-color=\"14\"]").click();}
        else if(reason==="chooser")openChooser(document);
        else {assert.ok(Number.isInteger(pointerId));console.log(`PASS: Lines simulated ${reason} uses observed trusted pointer ID ${pointerId}`);$("canvas_container").dispatchEvent(new PointerEvent(reason==="pointercancel"?"pointercancel":"lostpointercapture",{pointerId}));}
        await ui.idle();assert.equal(ui.session.snapshot().line,null,reason);assert.deepEqual(context(ui.session.snapshot()),b);assert.deepEqual(pixels(),p);await event("mouseMove",29,1,true);await event("mouseUp",29,1);assert.deepEqual(context(ui.session.snapshot()),b);
        if(reason==="chooser")document.querySelector("[data-chooser-cancel]").click();await ok({type:"setTypingColors",fg:6,bg:3});
    }
    console.log("PASS: Lines Escape/blur/leave/tool/colors/chooser/pointercancel/capture-loss discard previews and late events");
    tool("line-colorize");await ui.idle();const colorBefore=context(ui.session.snapshot()),cw=structuredClone(colorBefore);for(const x of [3,4,5,6])cw.state.cells[x].fg=6;
    await ok({type:"setTypingColors",fg:12,bg:5});for(const x of [3,4,5,6])cw.state.cells[x].fg=12;
    await event("mouseDown",3);await event("mouseMove",5,0,true);assert.deepEqual(context(ui.session.snapshot()),colorBefore);await event("mouseUp",5);assert.deepEqual(context(ui.session.snapshot()),cw);await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),colorBefore);
    $("big5-line-paint-fg").click();await ui.idle();$("big5-line-paint-bg").click();await ui.idle();const bgBefore=context(ui.session.snapshot()),bw=structuredClone(bgBefore);bw.state.cells[3].bg=bw.state.cells[4].bg=5;
    await event("mouseDown",3);await event("mouseUp",3);assert.deepEqual(context(ui.session.snapshot()),bw);await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),bgBefore);
    console.log("PASS: Lines Colorize independent FG/BG flags / whole-owner bytes preservation / click one placement");
    tool("line-character");await ui.idle();await ok({type:"selectAll"});let guard=context(ui.session.snapshot());await event("mouseDown",3);await event("mouseUp",3);assert.deepEqual(context(ui.session.snapshot()),guard);
    await ok({type:"beginCopyBlock"});guard=context(ui.session.snapshot());await event("mouseDown",3);await event("mouseUp",3);assert.deepEqual(context(ui.session.snapshot()),guard);await ok({type:"cancelPreview"});await ok({type:"deselect"});
    guard=context(ui.session.snapshot());const rect=$("canvas_container").getBoundingClientRect();$("canvas_container").dispatchEvent(new MouseEvent("mousedown",{button:0,buttons:1,clientX:rect.left+35,clientY:rect.top+5}));await ui.idle();assert.deepEqual(context(ui.session.snapshot()),guard);
    for(const extra of [{button:"right"},{modifiers:["alt"]},{modifiers:["control"]},{modifiers:["meta"]},{modifiers:["shift"]}]){await event("mouseDown",3,0,false,true,extra);await event("mouseUp",3,0,false,true,extra);assert.deepEqual(context(ui.session.snapshot()),guard);}
    await event("mouseDown",79);assert.ok($("big5-error").textContent.includes("LINE_NO_FIT"));await event("mouseUp",79);assert.deepEqual(context(ui.session.snapshot()),guard);
    console.log("PASS: Lines rectangle/clipboard preview/synthetic legacy mouse/modifier guards and no-fit warning");
    await races({ui,$,ok,event,tool,pixels});
    await isolated();
}
async function races({ui,$,ok,event,tool,pixels}){
    const faults=require("./freehand-faults"),path=require("node:path"),fs=require("node:fs"),file=path.join(require("@electron/remote").app.getPath("userData"),"preview.mb5");
    tool("line-character");await ui.idle();const releaseBefore=context(ui.session.snapshot()),releaseWant=structuredClone(releaseBefore),gateRelease=faults.gateRender();
    await event("mouseDown",51,1,false,false);await gateRelease.entered;await event("mouseMove",55,1,true,false);await event("mouseUp",55,1,false,false);
    // Normal implicit capture loss and unheld motion after release must not cancel
    // an already released line whose valid candidate is still rendering.
    await event("mouseMove",59,1,false,false);gateRelease.release();await ui.idle();
    for(const x of [51,53,55]){releaseWant.state.cells[80+x]={blink: false, owner:80+x,bytes:[...releaseBefore.state.cells[3].bytes],fg:12,bg:5};releaseWant.state.cells[80+x+1]={blink: false, owner:80+x,bytes:null,fg:12,bg:5};}
    assert.deepEqual(context(ui.session.snapshot()),releaseWant,"Gated normal release commits final endpoint despite implicit capture loss and subsequent unheld movement");await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),releaseBefore);
    let pointerId;const remember=e=>{pointerId=e.pointerId;};$("canvas_container").addEventListener("pointerdown",remember);
    try {
        for(const replay of ["duplicate-late-pointerup","rejected-second-press"]){
            const before=context(ui.session.snapshot()),want=structuredClone(before),gate=faults.gateRender();
            await event("mouseDown",51,1,false,false);await gate.entered;await event("mouseUp",55,1,false,false);
            if(replay==="rejected-second-press"){await event("mouseDown",63,1,false,false);await event("mouseUp",67,1,false,false);}
            else {const rect=$("canvas_container").getBoundingClientRect();assert.ok(Number.isInteger(pointerId));$("canvas_container").dispatchEvent(new PointerEvent("pointerup",{pointerId,pointerType:"mouse",button:0,buttons:0,clientX:rect.left+67.5*rect.width/80,clientY:rect.top+1.5*rect.height/before.state.rows}));}
            gate.release();await ui.idle();
            for(const x of [51,53,55]){want.state.cells[80+x]={blink: false, owner:80+x,bytes:[...before.state.cells[3].bytes],fg:12,bg:5};want.state.cells[80+x+1]={blink: false, owner:80+x,bytes:null,fg:12,bg:5};}
            assert.deepEqual(context(ui.session.snapshot()),want,`${replay}: first release freezes literal endpoint 55; no cells through 67`);
            await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),before,"Exactly one Undo restores the entire released line");
            await ok({type:"redo"});assert.deepEqual(context(ui.session.snapshot()),want);assert.equal((await ok({type:"redo"})).changed,false,"Replay creates no second transaction");
            await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),before);
        }
        const canceled=context(ui.session.snapshot()),gate=faults.gateRender();await event("mouseDown",51,1,false,false);await gate.entered;await event("mouseUp",55,1,false,false);
        tool("select");gate.release();await ui.idle();assert.deepEqual(context(ui.session.snapshot()),canceled);assert.equal(ui.session.snapshot().line,null,"Tool changes still cancel a released pending line");tool("line-character");await ui.idle();
        console.log("PASS: Lines gated first release freezes endpoint against rejected second down/up and duplicate late pointerup; exactly one Undo/Redo; post-release tool cancellation retained");
    } finally {$("canvas_container").removeEventListener("pointerdown",remember);}
    for(const type of ["saveAs","exportPng","open","tool"]){tool("line-character");await ui.idle();const before=context(ui.session.snapshot()),p=pixels(),gate=faults.gateRender();await event("mouseDown",31,1,false,false);await gate.entered;
        await event("mouseMove",39,1,true,false);let action;
        if(type==="tool")tool("select");else if(type==="open")await ipcRenderer.invoke("lines_test_native",{type:"open",kind:"project",path:"/tmp/opencode/lines-missing.mb5"});
        else action=ui.command(type==="saveAs"?{type,destination:file}:{type});
        await event("mouseUp",39,1,false,false);gate.release();if(action)assert.equal((await action).ok,true);await ui.idle();assert.deepEqual(context(ui.session.snapshot()),before);assert.deepEqual(pixels(),p);assert.equal(ui.session.snapshot().line,null);
        if(type==="saveAs")assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(file)).state,before.state);
    }
    tool("line-character");await ui.idle();const before=context(ui.session.snapshot()),p=pixels();await event("mouseDown",31,1);faults.failNextRender();await event("mouseMove",39,1,true);await event("mouseUp",39,1);assert.deepEqual(context(ui.session.snapshot()),before);assert.deepEqual(pixels(),p);assert.ok($("big5-error").textContent.includes("LINE_FAILED"));
    console.log("PASS: Lines gated native replacement/Save/PNG/tool cancellation and render failure preserve document/history/display");
}
async function authentic({rawPath,file,id,expected,continued=false}){
    const {ui,ok,event,tool,choose,pixels}=await environment();await ok({type:"open",kind:expected?"project":"ansi",path:expected?file:rawPath});if(expected)assert.deepEqual(ui.session.snapshot().state,expected);
    await choose([65]);tool("line-character");await ok({type:"setTypingColors",fg:continued?14:6,bg:3});const before=context(ui.session.snapshot()),want=structuredClone(before),x=id==="B5-0021"?3:12,y=id==="B5-0021"?0:1;
    if(!continued){const i=y*80+x-1;assert.deepEqual(before.state.cells[i].bytes,id==="B5-0021"?[249,221]:[162,171]);assert.equal(before.state.cells[i+1].fg,8);assert.equal(before.state.cells[i+1].bg,id==="B5-0021"?0:7);}
    for(let col=x;col<=x+2;col++){const k=y*80+col,owner=before.state.cells[k].owner,w=before.state.cells[owner].bytes.length;for(let j=owner;j<owner+w;j++)if(j<y*80+x||j>y*80+x+2)want.state.cells[j]={blink: false, owner:j,bytes:[32],fg:before.state.cells[j].fg,bg:before.state.cells[j].bg};want.state.cells[k]={blink: false, owner:k,bytes:[65],fg:continued?14:6,bg:3};}
    const b=pixels();await event("mouseDown",x,y);await event("mouseMove",x+2,y,true);assert.deepEqual(context(ui.session.snapshot()),before);assert.notDeepEqual(pixels(),b);await event("mouseUp",x+2,y);assert.deepEqual(context(ui.session.snapshot()),want);
    await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),before);await ok({type:"redo"});assert.deepEqual(context(ui.session.snapshot()),want);await ok({type:"saveAs",destination:file});assert.deepEqual(require("../../app/big5/project").decodeProject(require("node:fs").readFileSync(file)).state,want.state);assert.deepEqual(want.state.source,before.state.source);assert.deepEqual(want.state.rendering,before.state.rendering);
    const png=await ok({type:"exportPng"}),UPNG=require("upng-js"),image=UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset,png.bytes.byteOffset+png.bytes.byteLength));assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])],pixels());assert.equal(image.width,80*10);assert.equal(image.height,before.state.rows*20);
    await event("mouseDown",x+7,y);await event("mouseMove",x+9,y,true);assert.deepEqual((await ok({type:"exportPng"})).bytes,png.bytes);await event("mouseUp",x+9,y);assert.deepEqual(context(ui.session.snapshot()),want);
    console.log(`PASS: Lines authentic ${id} ${continued?"continued":"initial"} full-state exact overlap/Undo/Redo/save/artwork-only PNG excludes held preview`);return want.state;
}
async function reopen({file,expected}){const {ui,ok}=await environment();await ok({type:"open",kind:"project",path:file});assert.deepEqual(ui.session.snapshot().state,expected);}
async function isolated(){
    const {createSession}=require("../../app/big5/session"),{bindInput}=require("../../app/big5/input"),{profile,rendering}=require("../big5/helpers"),p=profile();
    let tool="line-character",blocked=false,owner=true,input;const choice={bytes:[162,204],profileHash:p.fingerprint,fg:6,bg:3};
    const s=createSession({profile:p,rendering:rendering(),io:{},lineInputAllowed:token=>input.ownsLine(token),renderer:{glyphStatus:()=>({available:true}),async render(state){return {state};}}});
    const element=document.createElement("div");element.style.cssText="position:absolute;left:0;top:0;width:800px;height:460px;z-index:99999";document.body.appendChild(element);
    input=bindInput({element,snapshot:s.snapshot,command:s.dispatch,getTool:()=>tool,getStampChoice:()=>choice,artworkInputBlocked:()=>blocked,captureLineOwner:()=>()=>owner});
    const pointer=(type,x,y=0,extra={})=>element.dispatchEvent(new PointerEvent(type,{button:0,buttons:1,pointerId:17,pointerType:"mouse",clientX:x*10+5,clientY:y*20+5,...extra}));
    try{
        const before=context(s);pointer("pointerdown",3);await input.idle();element.dispatchEvent(new MouseEvent("mousemove",{buttons:1,clientX:75,clientY:5}));await input.idle();
        const preview=s.snapshot().line.render;assert.deepEqual(context(s),before);for(const x of [3,5,7])assert.deepEqual(preview.state.cells[x],{blink: false, owner:x,bytes:[162,204],fg:6,bg:3});
        pointer("pointermove",7);await input.idle();assert.equal(s.snapshot().line.render,preview,"Pointer duplicate of guarded mousemove does not render twice");
        pointer("lostpointercapture",7,0,{pointerId:99});await input.idle();assert.notEqual(s.snapshot().line,null,"Unrelated capture loss does not cancel owning line");
        pointer("pointerup",7,0,{buttons:0});await input.idle();await s.dispatch({type:"undo"});assert.deepEqual(context(s),before);
        for(const reason of ["choice","owner","blocked","quarantine","disposed"]){pointer("pointerdown",21);await input.idle();assert.notEqual(s.snapshot().line,null);
            if(reason==="choice")choice.bytes=[65];else if(reason==="owner")owner=false;else if(reason==="blocked")blocked=true;
            else if(reason==="quarantine"){input.focus();document.activeElement.dispatchEvent(new CompositionEvent("compositionstart"));}else input.dispose();
            pointer("pointermove",25);pointer("pointerup",25,0,{buttons:0});await input.idle();assert.deepEqual(context(s),before);assert.equal(s.snapshot().line,null);
            if(reason==="quarantine"){document.activeElement.dispatchEvent(new CompositionEvent("compositionend"));await input.idle();const q=context(s);pointer("pointerdown",31);pointer("pointerup",31,0,{buttons:0});await input.idle();assert.deepEqual(context(s),q);assert.equal(s.snapshot().line,null);input.resetForDocument();
                // A fresh artwork key releases the existing quarantine, not a line press.
                input.focus();document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}));await input.idle();await s.dispatch({type:"moveCursor",action:{type:"point",x:0,y:0}});
            }
            choice.bytes=[162,204];owner=true;blocked=false;
        }
        console.log("PASS: isolated Lines held mouse fallback/duplicate route/unrelated capture loss/exact alias/choice+panel-owner+blocked+composition/quarantine/disposal safeguards");
    }finally{input.dispose();element.remove();}
}
module.exports={interactions,authentic,reopen};
