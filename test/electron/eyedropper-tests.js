const assert=require("node:assert/strict"),{ipcRenderer}=require("electron");
async function run(fixtures) {
    const ui=await require("../../app/big5/controller").ready;await ui.idle();
    const $=id=>document.getElementById(id),ok=async cmd=>{const r=await ui.command(cmd);assert.equal(r.ok,true,JSON.stringify(r));return r;};
    const event=async(type,x,y=0,held=false,idle=true,extra={})=>{const s=ui.session.snapshot(),r=$("canvas_container").getBoundingClientRect();await ipcRenderer.invoke("eyedropper_test_pointer",{type,x:Math.round(r.left+(x+.5)*r.width/s.state.columns),y:Math.round(r.top+(y+.5)*r.height/s.state.rows),button:"left",clickCount:1,...(held?{modifiers:["leftButtonDown"]}:{}),...extra});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(idle)await ui.idle();};
    const tool=value=>{assert.ok([...$("big5-tool-mode").options].some(o=>o.value===value),"Eyedropper offered in existing Artwork tool dropdown");$("big5-tool-mode").value=value;$("big5-tool-mode").dispatchEvent(new Event("change",{bubbles:true}));};
    const brush=bytes=>assert.ok($("big5-stamp-character").textContent.includes(Buffer.from(bytes).toString("hex").toUpperCase()),"Brush retains exact encoded identity");
    const controls=()=>["big5-split","big5-left-fg","big5-left-bg","big5-right-fg","big5-right-bg","big5-colorize-fg","big5-colorize-bg"].map(id=>[$(id).value,$(id).checked]);
    const nav=()=>[...document.querySelectorAll("#big5-bank-host select")].map(n=>n.value);
    const unchanged=(before,colors=before.typingColors)=>assert.deepEqual(ui.session.snapshot(),{...before,typingColors:colors});
    tool("eyedropper");await ui.idle();
    await ok({type:"place",x:2,y:0,bytes:[162,98],attrs:[{fg:9,bg:4},{fg:14,bg:2}]});
    await ok({type:"place",x:10,y:0,bytes:[65]});await ok({type:"undo"});
    for(const previous of ["select","stamp","freehand","colorize"]) {
        tool(previous);tool("eyedropper");await ui.idle();const before=ui.session.snapshot(),split=controls(),banks=nav(),resources=ui.session.activeResources();
        await event("mouseDown",3);brush([162,98]);assert.equal($("big5-tool-mode").value,previous);unchanged(before,{fg:14,bg:2});
        await event("mouseMove",18,0,true);await event("mouseUp",18);unchanged(before,{fg:14,bg:2});
        assert.deepEqual(controls(),split);assert.deepEqual(nav(),banks);assert.equal(ui.session.activeResources(),resources);
        tool("eyedropper");await ui.idle();const left=ui.session.snapshot();await event("mouseDown",2);await event("mouseUp",2);unchanged(left,{fg:9,bg:4});
        tool("eyedropper");await ui.idle();const cancel=ui.session.snapshot(),label=$("big5-stamp-character").textContent;
        await ipcRenderer.invoke("eyedropper_test_pointer",{type:"keyDown",keyCode:"Escape"});await ui.idle();assert.equal($("big5-tool-mode").value,previous);unchanged(cancel);assert.equal($("big5-stamp-character").textContent,label);
    }
    // Both consumers of the sampled choice must receive the noncanonical alias.
    tool("stamp");tool("eyedropper");await ui.idle();await event("mouseDown",3);await event("mouseUp",3);
    await event("mouseDown",20);await event("mouseUp",20);assert.deepEqual(ui.session.snapshot().state.cells[20],{owner:20,bytes:[162,98],fg:14,bg:2});await ok({type:"undo"});
    $("big5-stamp").click();await ui.idle();assert.deepEqual(ui.session.snapshot().state.cells[0].bytes,[162,98]);await ok({type:"undo"});
    await ok({type:"select",x:2,y:0});await ok({type:"replace",x:2,y:0,bytes:[162,101]});$("big5-replace").click();await ui.idle();assert.deepEqual(ui.session.snapshot().state.cells[2].bytes,[162,98]);await ok({type:"undo"});await ok({type:"undo"});
    console.log("PASS: Eyedropper trusted both halves/exact bytes/all return tools/Escape/held suppression/legacy+pointer consumers/context+Redo+resources+controls");
    tool("eyedropper");await ui.idle();await ok({type:"selectAll"});let before=ui.session.snapshot();await event("mouseDown",3);await event("mouseUp",3);unchanged(before);assert.equal($("big5-tool-mode").value,"eyedropper");
    await ok({type:"beginCopyBlock"});before=ui.session.snapshot();await event("mouseDown",3);await event("mouseMove",8,0,true);await event("mouseUp",8);unchanged(before);
    await ok({type:"cancelPreview"});await ok({type:"deselect"});
    for(const extra of [{button:"right"},{modifiers:["alt"]},{modifiers:["control"]},{modifiers:["meta"]}]) {
        const before=ui.session.snapshot();await event("mouseDown",3,0,false,true,extra);await event("mouseUp",3,0,false,true,extra);unchanged(before);assert.equal($("big5-tool-mode").value,"eyedropper");
    }
    document.querySelector("[data-chooser-open]").click();before=ui.session.snapshot();await event("mouseDown",3);await event("mouseUp",3);unchanged(before);document.querySelector("[data-chooser-cancel]").click();
    const rect=$("canvas_container").getBoundingClientRect();before=ui.session.snapshot();$("canvas_container").dispatchEvent(new MouseEvent("mousedown",{button:0,buttons:1,clientX:rect.left+35,clientY:rect.top+5}));await ui.idle();unchanged(before);
    console.log("PASS: Eyedropper rectangle/preview/chooser/legacy mouse safeguards");
    await gated(ui,ok,event,tool,unchanged,brush);
    await isolated(ui);
    if(ui.session.activeResources().profile.lookup([162,204])) {
        await ok({type:"place",x:50,y:0,bytes:[162,204],attrs:[{fg:10,bg:1},{fg:12,bg:5}]});
        for(const half of [0,1]) {tool("freehand");tool("eyedropper");await ui.idle();const before=ui.session.snapshot();
            await event("mouseDown",50+half);await event("mouseUp",50+half);brush([162,204]);unchanged(before,{fg:half?12:10,bg:half?5:1});}
        await event("mouseDown",54);await event("mouseUp",54);assert.deepEqual(ui.session.snapshot().state.cells[54],{owner:54,bytes:[162,204],fg:12,bg:5});await ok({type:"undo"});
        console.log("PASS: Eyedropper noncanonical A2CC alias survives both halves and subsequent Freehand (never A451 reencoding)");
    }
    for(const f of fixtures) {
        await ok({type:"open",kind:"ansi",path:f.path,confirm:async()=>"discard"});assert.equal($("big5-tool-mode").value,"select");
        const ordinary=f.id==="B5-0021",x=ordinary?2:11,y=ordinary?0:1,bytes=ordinary?[249,221]:[162,171];
        const state=ui.session.snapshot().state,i=y*state.columns+x;
        assert.deepEqual(state.cells[i],{owner:i,bytes,fg:ordinary?8:15,bg:0});assert.deepEqual(state.cells[i+1],{owner:i,bytes:null,fg:8,bg:ordinary?0:7});
        for(const half of [0,1]) {tool("freehand");tool("eyedropper");await ui.idle();const before=ui.session.snapshot();
            await event("mouseDown",x+half,y);await event("mouseMove",x+6,y,true);await event("mouseUp",x+6,y);brush(bytes);unchanged(before,{fg:ordinary?8:half?8:15,bg:!ordinary&&half?7:0});assert.equal($("big5-tool-mode").value,"freehand");}
        console.log(`PASS: Eyedropper authentic ${f.id} literal owner/continuation bytes+attributes and no artwork/source/history changes`);
    }
}
async function gated(ui,ok,event,tool,unchanged,brush) {
    const faults=require("./freehand-faults"),$=id=>document.getElementById(id);
    // Old stroke drains before sampling, preserving its single history item.
    tool("colorize");await ok({type:"setTypingColors",fg:6,bg:3});const gate=faults.gateRender();
    await event("mouseDown",30,0,false,false);await gate.entered;await event("mouseMove",34,0,true,false);tool("eyedropper");await event("mouseUp",34,0,false,false);
    await event("mouseDown",3,0,false,false);gate.release();await ui.idle();await event("mouseUp",3);brush([162,98]);assert.equal($("big5-tool-mode").value,"colorize");
    for(let x=30;x<=34;x++)assert.equal(ui.session.snapshot().state.cells[x].fg,6);await ok({type:"undo"});
    // A pending sample must not outlive Escape or a different tool selection.
    for(const reason of ["escape","tool"]) {
        const gate=faults.gateRender(),placing=ui.command({type:"place",x:40,y:0,bytes:[66]});await gate.entered;
        tool("eyedropper");await event("mouseDown",3,0,false,false);
        if(reason==="escape")await ipcRenderer.invoke("eyedropper_test_pointer",{type:"keyDown",keyCode:"Escape"});else tool("stamp");
        const colors=ui.session.snapshot().typingColors,label=$("big5-stamp-character").textContent;gate.release();await placing;await ui.idle();await event("mouseUp",3);
        assert.deepEqual(ui.session.snapshot().typingColors,colors);assert.equal($("big5-stamp-character").textContent,label);assert.equal($("big5-tool-mode").value,reason==="escape"?"colorize":"stamp");await ok({type:"undo"});
    }
    const gateReplace=faults.gateRender(),placing=ui.command({type:"place",x:40,y:0,bytes:[66]});await gateReplace.entered;
    tool("eyedropper");await event("mouseDown",3,0,false,false);
    await ipcRenderer.invoke("eyedropper_test_native",{type:"open",kind:"project",path:"/tmp/opencode/eyedropper-does-not-exist.mb5"});
    await event("mouseUp",3,0,false,false);await event("mouseDown",2,0,false,false);await event("mouseUp",2,0,false,false);
    const colors=ui.session.snapshot().typingColors,label=$("big5-stamp-character").textContent,epoch=ui.session.snapshot().documentEpoch;
    gateReplace.release();await placing;await ui.idle();assert.equal(ui.session.snapshot().documentEpoch,epoch);
    assert.deepEqual(ui.session.snapshot().typingColors,colors);assert.equal($("big5-stamp-character").textContent,label);assert.equal($("big5-tool-mode").value,"eyedropper");await ok({type:"undo"});
    console.log("PASS: Eyedropper gated existing-stroke drain and stale Escape/tool admission");
    console.log("PASS: Eyedropper pending native failed replacement rejects queued and fresh clicks without return or colour/choice changes");
}
module.exports={run};

// Isolated real input/session/panel coverage; these simulated lifecycle events
// are not native desktop acceptance. Trusted CDP mouse presses remain real.
async function isolated(ui) {
    const {createSession}=require("../../app/big5/session"),{bindInput}=require("../../app/big5/input"),{createPanel}=require("../../app/big5/panel");
    const {profile,rendering}=require("../big5/helpers"),p=profile();let blocked=false,tool="eyedropper",missing=false,accept=true;
    const s=createSession({profile:p,rendering:rendering(),io:{},renderer:{glyphStatus:()=>({available:!missing}),async render(){return {};}}});
    await s.dispatch({type:"place",x:2,y:0,bytes:[162,204],attrs:[{fg:9,bg:4},{fg:14,bg:2}]});
    const element=document.createElement("div");element.style.cssText="position:absolute;left:0;top:0;width:800px;height:460px;z-index:99999";document.body.appendChild(element);
    const input=bindInput({element,snapshot:s.snapshot,command:s.dispatch,getTool:()=>tool,artworkInputBlocked:()=>blocked,
        captureSample:()=>{const epoch=s.snapshot().documentEpoch;return (cell,guard)=>s.sampleArtwork({...cell,documentEpoch:epoch,profileHash:p.fingerprint},sample=>guard()&&accept);},cancelEyedropper:()=>{tool="freehand";return true;}});
    const press=async()=>{for(const type of ["mouseDown","mouseUp"]) {await ipcRenderer.invoke("eyedropper_test_pointer",{type,x:35,y:5,button:"left",clickCount:1});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await input.idle();}};
    try {
        for(const reason of ["blocked","missing","refused","composition","quarantine","disposed"]) {
            blocked=reason==="blocked";missing=reason==="missing";accept=reason!=="refused";
            if(reason==="composition") {input.focus();[...document.querySelectorAll("#big5-text-input")].at(-1).dispatchEvent(new CompositionEvent("compositionstart"));await input.idle();}
            if(reason==="quarantine") {[...document.querySelectorAll("#big5-text-input")].at(-1).dispatchEvent(new CompositionEvent("compositionend"));await input.idle();}
            if(reason==="disposed")input.dispose();
            const before=s.snapshot();await press();assert.deepEqual(s.snapshot(),before,`${reason} sampling changes nothing`);assert.equal(tool,"eyedropper");
        }
    }finally{input.dispose();element.remove();}
    const bundle=ui.session.activeResources(),panel=createPanel({profile:bundle.profile,rendering:bundle.rendering,renderer:bundle.renderer,command:()=>Promise.resolve({ok:true})});
    const root=[...document.querySelectorAll("#big5-panel")].at(-1),select=root.querySelector("#big5-tool-mode"),status=ui.session.snapshot();
    const arm=()=>{panel.update(status);select.value="eyedropper";select.dispatchEvent(new Event("change"));return panel.captureSample();};
    const sample={bytes:[162,98],profileHash:bundle.profile.fingerprint,fg:14,bg:2};
    let apply=arm();panel.update({...status,documentEpoch:status.documentEpoch+1});assert.equal(apply(sample),false);assert.equal(panel.getTool(),"select");
    apply=arm();panel.dispose();assert.equal(apply(sample),false);
    const previews=[];
    const previewPanel=createPanel({profile:p,rendering:rendering(),renderer:{glyphStatus:()=>({available:true,reason:null}),renderGlyph:({bytes})=>new Promise((resolve,reject)=>previews.push({bytes,resolve,reject}))},command:()=>Promise.resolve({ok:true})});
    const previewRoot=[...document.querySelectorAll("#big5-panel")].at(-1);previewPanel.update(s.snapshot());
    const previewTool=previewRoot.querySelector("#big5-tool-mode");previewTool.value="eyedropper";previewTool.dispatchEvent(new Event("change"));
    await Promise.resolve();const oldPreview=previews.find(p=>p.bytes.length===1&&p.bytes[0]===35);assert.ok(oldPreview);assert.equal(previewPanel.captureSample()({bytes:[162,204],profileHash:p.fingerprint,fg:14,bg:2}),true);
    await Promise.resolve();const newPreview=previews.find(p=>p.bytes[0]===162&&p.bytes[1]===204);assert.ok(newPreview);assert.notEqual(newPreview,oldPreview);
    const canvas=document.createElement("canvas");canvas.dataset.sampled="true";newPreview.resolve(canvas);await Promise.resolve();await Promise.resolve();
    oldPreview.reject(Error("stale preview failure"));await Promise.resolve();await Promise.resolve();await Promise.resolve();
    assert.deepEqual(previewPanel.getStampChoice(),{bytes:[162,204],profileHash:p.fingerprint,fg:14,bg:2});assert.equal(previewRoot.querySelector("[data-sampled]")?.dataset.sampled,"true");previewPanel.dispose();
    console.log("PASS: isolated Eyedropper blocked/missing/refused/composition/quarantine/disposed guards and stale epoch/panel acceptance");
    console.log("PASS: isolated Eyedropper stale asynchronous old-preview failure cannot erase sampled exact brush/colours");
}
