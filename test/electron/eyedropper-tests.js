const assert=require("node:assert/strict"),{ipcRenderer}=require("electron");
const {selectTool, activeTool} = require("./tool-controls");
const {openChooser} = require("./chooser-controls");
// Read the real Draw controls, including when Eyedropper temporarily hides them.
const drawState = (root=document) => {
    const $=id=>root.querySelector(`#${id}`),pressed=id=>$(id).getAttribute("aria-pressed")==="true";
    return {split:pressed("big5-drawing-split"),right:{fg:Number($("big5-drawing-right-fg").dataset.colorIndex),bg:Number($("big5-drawing-right-bg").dataset.colorIndex)},
        paintFg:pressed("big5-draw-paint-fg"),paintBg:pressed("big5-draw-paint-bg")};
};
function assertSampled(right,split) {
    const {split:actualSplit,right:actualRight}=drawState();assert.deepEqual({split:actualSplit,right:actualRight},{split,right});
}
async function run(fixtures) {
    const ui=await require("../../app/big5/controller").ready;await ui.idle();
    const $=id=>document.getElementById(id),ok=async cmd=>{const r=await ui.command(cmd);assert.equal(r.ok,true,JSON.stringify(r));return r;};
    // This suite exercises the existing sample-and-return workflow, now opt-out.
    await require("./tool-controls").setEyedropperReveal(ui, false);
    const event=async(type,x,y=0,held=false,idle=true,extra={})=>{const s=ui.session.snapshot(),r=$("canvas_container").getBoundingClientRect();await ipcRenderer.invoke("eyedropper_test_pointer",{type,x:Math.round(r.left+(x+.5)*r.width/s.state.columns),y:Math.round(r.top+(y+.5)*r.height/s.state.rows),button:"left",clickCount:1,...(held?{modifiers:["leftButtonDown"]}:{}),...extra});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(idle)await ui.idle();};
    const tool = (value, options) => selectTool(value, options);
    const brush=async bytes=>{
        const before=ui.session.snapshot(),previous=activeTool(),entry=ui.session.activeResources().profile.lookup(bytes);
        assert.ok(entry,`Expected brush is in active profile: ${Buffer.from(bytes).toString("hex")}`);
        const state=before.state,draw=drawState();let index=-1;
        for(let i=0;i<state.cells.length;i++)if(i%state.columns+entry.width<=state.columns&&state.cells[i].bytes?.length===1&&state.cells[i].bytes[0]===32&&
            (entry.width===1||state.cells[i+1].bytes?.length===1&&state.cells[i+1].bytes[0]===32)){index=i;break;}
        assert.ok(index>=0,"A blank cell span is available for a reversible real drawing check");
        await tool("stamp");await ui.idle();await event("mouseDown",index%state.columns,Math.floor(index/state.columns));await event("mouseUp",index%state.columns,Math.floor(index/state.columns));
        const drawn=ui.session.snapshot().state;assert.deepEqual(drawn.cells[index].bytes,bytes,"Stamp uses the retained exact brush bytes");
        assert.deepEqual({fg:drawn.cells[index].fg,bg:drawn.cells[index].bg},before.typingColors);
        if(entry.width===2)assert.deepEqual(drawn.cells[index+1],{blink: false, owner:index,bytes:null,...(draw.split?draw.right:before.typingColors)});
        await ok({type:"undo"});assert.deepEqual(ui.session.snapshot(),{...before,canRedo:true},"Probe Undo restores artwork, cursor, selection, colours and Undo context (probe leaves Redo available)");
        if(previous==="draw-colorize")$("big5-draw-colorize").click();else await tool(previous);
        await ui.idle();assert.equal(activeTool(),previous,"Drawing probe returns to the exact previous mode");
    };
    const chooseBrush=async bytes=>{
        const {profile,renderer,rendering}=ui.session.activeResources(),key=Buffer.from(bytes).toString("hex");
        const {builtInBank,createCharacterCatalog}=require("../../app/big5/character-banks");
        const entries=builtInBank(createCharacterCatalog({profile,glyphStatus:renderer.glyphStatus,rendering}),"all");
        const index=entries.findIndex(entry=>entry.key===key);
        assert.ok(index>=0,`Can choose exact brush bytes ${key}`);
        await require("./chooser-controls").openChooserReady($("big5-bank-host")); require("./chooser-controls").selectCollection("all", $("big5-bank-host"));
        const page=$("big5-bank-host").querySelector("[data-grid-page-input]");
        page.value=String(Math.floor(index/96)+1);page.dispatchEvent(new Event("change",{bubbles:true}));
        const glyph=$("big5-bank-host").querySelector(`[data-grid-entry][data-key="${key}"]`);assert.ok(glyph,`Chooser offers ${key}`);glyph.click();await ui.idle();
    };
    const controls=()=>({...drawState(),palette:["fg","bg"].map(c=>$("big5-typing-"+c).dataset.colorIndex)});
    const nav=()=>[...document.querySelectorAll("#big5-bank-host select")].map(n=>n.value);
    const unchanged=(before,colors=before.typingColors)=>assert.deepEqual(ui.session.snapshot(),{...before,typingColors:colors});
    tool("eyedropper");await ui.idle();
    await ok({type:"place",x:2,y:0,bytes:[162,98],attrs:[{fg:9,bg:4},{fg:14,bg:2}]});
    await ok({type:"place",x:10,y:0,bytes:[65]});await ok({type:"undo"});
    // Either physical half supplies the same complete brush. FG-only and BG-only
    // differences must each enable Split; equal pairs and ASCII must clear it.
    for(const {attrs,split} of [{attrs:[{fg:9,bg:4},{fg:14,bg:2}],split:true},{attrs:[{fg:9,bg:4},{fg:14,bg:4}],split:true},
        {attrs:[{fg:9,bg:4},{fg:9,bg:2}],split:true},{attrs:[{fg:9,bg:4},{fg:9,bg:4}],split:false}]) {
        await ok({type:"place",x:2,y:2,bytes:[162,98],attrs});
        for(const half of [0,1]) {
            await tool("freehand");await tool("eyedropper");const before=ui.session.snapshot(),masks=drawState();
            await event("mouseDown",2+half,2);await event("mouseUp",2+half,2);
            unchanged(before,attrs[0]);assertSampled(attrs[1],split);assert.equal(activeTool(),"freehand");
            assert.equal(drawState().paintFg,masks.paintFg);assert.equal(drawState().paintBg,masks.paintBg);
            await brush([162,98]);
        }
        await ok({type:"undo"});
    }
    await tool("freehand");$("big5-draw-colorize").click();await ui.idle();
    $("big5-draw-paint-fg").click();await ui.idle();$("big5-draw-paint-bg").click();await ui.idle();
    await tool("eyedropper");let colorizeBefore=ui.session.snapshot();await event("mouseDown",3);await event("mouseUp",3);
    unchanged(colorizeBefore,{fg:9,bg:4});assertSampled({fg:14,bg:2},true);assert.equal(activeTool(),"draw-colorize");
    assert.deepEqual(drawState(),{split:true,right:{fg:14,bg:2},paintFg:false,paintBg:true});
    await ok({type:"place",x:6,y:0,bytes:[65],attrs:[{fg:6,bg:3}]});
    await tool("eyedropper");colorizeBefore=ui.session.snapshot();await event("mouseDown",6);await event("mouseUp",6);
    unchanged(colorizeBefore,{fg:6,bg:3});assertSampled({fg:6,bg:3},false);assert.equal(activeTool(),"draw-colorize");
    assert.deepEqual(drawState(),{split:false,right:{fg:6,bg:3},paintFg:false,paintBg:true});
    await brush([65]);
    $("big5-draw-paint-fg").click();await ui.idle();$("big5-draw-paint-bg").click();await ui.idle();
    console.log("PASS: two-half FG/BG/FG-only/BG-only/equal/ASCII sampling, real subsequent Draw, draw-colorize return and masks");
    for(const previous of ["select","freehand","draw-colorize","fill"]) {
        await tool(previous);await tool("eyedropper");await ui.idle();const before=ui.session.snapshot(),split=controls(),banks=nav(),resources=ui.session.activeResources();
        await event("mouseDown",3);assert.equal(activeTool(),previous);unchanged(before,{fg:9,bg:4});assertSampled({fg:14,bg:2},true);
        await event("mouseMove",18,0,true);await event("mouseUp",18);unchanged(before,{fg:9,bg:4});
        assert.deepEqual(controls(),{...split,split:true,right:{fg:14,bg:2},palette:['9','4']},'Sampling updates retained pairs/palette but preserves channel masks');assert.deepEqual(nav(),banks);assert.equal(ui.session.activeResources(),resources);
        tool("eyedropper");await ui.idle();const left=ui.session.snapshot();await event("mouseDown",2);await event("mouseUp",2);unchanged(left,{fg:9,bg:4});
        tool("eyedropper");await ui.idle();const cancel=ui.session.snapshot();
        await ipcRenderer.invoke("eyedropper_test_pointer",{type:"keyDown",keyCode:"Escape"});await ui.idle();assert.equal(activeTool(),previous);unchanged(cancel);assert.equal($("big5-stamp-character"),null);
        await brush([162,98]);
    }
    // Both consumers of the sampled choice must receive the noncanonical alias.
    await tool("stamp");await tool("eyedropper");await ui.idle();await event("mouseDown",3);await event("mouseUp",3);
    await event("mouseDown",20);await event("mouseUp",20);assert.deepEqual(ui.session.snapshot().state.cells[20],{blink: false, owner:20,bytes:[162,98],fg:9,bg:4});assert.deepEqual(ui.session.snapshot().state.cells[21],{blink: false, owner:20,bytes:null,fg:14,bg:2});await ok({type:"undo"});
    await brush([162,98]);
    console.log("PASS: Eyedropper exact sampled bytes through retained Stamp tool, return tools/Escape/held suppression/context+Redo+resources+controls");
    await tool("eyedropper");await ui.idle();await ok({type:"selectAll"});let before=ui.session.snapshot();await event("mouseDown",3);await event("mouseUp",3);unchanged(before);assert.equal(activeTool(),"eyedropper");
    await ok({type:"beginCopyBlock"});before=ui.session.snapshot();await event("mouseDown",3);await event("mouseMove",8,0,true);await event("mouseUp",8);unchanged(before);
    await ok({type:"cancelPreview"});await ok({type:"deselect"});
    for(const extra of [{button:"right"},{modifiers:["alt"]},{modifiers:["control"]},{modifiers:["meta"]}]) {
        const before=ui.session.snapshot();await event("mouseDown",3,0,false,true,extra);await event("mouseUp",3,0,false,true,extra);unchanged(before);assert.equal(activeTool(),"eyedropper");
    }
    openChooser(document);before=ui.session.snapshot();await event("mouseDown",3);await event("mouseUp",3);unchanged(before);document.querySelector("[data-chooser-cancel]").click();
    const rect=$("canvas_container").getBoundingClientRect();before=ui.session.snapshot();$("canvas_container").dispatchEvent(new MouseEvent("mousedown",{button:0,buttons:1,clientX:rect.left+35,clientY:rect.top+5}));await ui.idle();unchanged(before);
    console.log("PASS: Eyedropper rectangle/preview/chooser/legacy mouse safeguards");
    await gated(ui,ok,event,tool,unchanged,brush,chooseBrush);
    await isolated(ui);
    if(ui.session.activeResources().profile.lookup([162,204])) {
        await ok({type:"place",x:50,y:0,bytes:[162,204],attrs:[{fg:10,bg:1},{fg:12,bg:5}]});
        for(const half of [0,1]) {await tool("freehand");await tool("eyedropper");await ui.idle();const before=ui.session.snapshot();
            await event("mouseDown",50+half);await event("mouseUp",50+half);unchanged(before,{fg:10,bg:1});assertSampled({fg:12,bg:5},true);await brush([162,204]);}
        await event("mouseDown",54);await event("mouseUp",54);assert.deepEqual(ui.session.snapshot().state.cells[54],{blink: false, owner:54,bytes:[162,204],fg:10,bg:1});assert.deepEqual(ui.session.snapshot().state.cells[55],{blink: false, owner:54,bytes:null,fg:12,bg:5});await ok({type:"undo"});
        console.log("PASS: Eyedropper noncanonical A2CC alias survives both halves and subsequent Freehand (never A451 reencoding)");
    }
    for(const f of fixtures) {
        await ok({type:"open",kind:"ansi",path:f.path,confirm:async()=>"discard"});assert.equal(activeTool(),"select");
        const ordinary=f.id==="B5-0021",x=ordinary?2:11,y=ordinary?0:1,bytes=ordinary?[249,221]:[162,171];
        const state=ui.session.snapshot().state,i=y*state.columns+x;
        assert.deepEqual(state.cells[i],{blink: false, owner:i,bytes,fg:ordinary?8:15,bg:0});assert.deepEqual(state.cells[i+1],{blink: false, owner:i,bytes:null,fg:8,bg:ordinary?0:7});
        for(const half of [0,1]) {await tool("freehand");await tool("eyedropper");await ui.idle();const before=ui.session.snapshot();
            await event("mouseDown",x+half,y);await event("mouseMove",x+6,y,true);await event("mouseUp",x+6,y);unchanged(before,{fg:ordinary?8:15,bg:0});assertSampled({fg:8,bg:ordinary?0:7},!ordinary);assert.equal(activeTool(),"freehand");await brush(bytes);}
        console.log(`PASS: Eyedropper authentic ${f.id} literal owner/continuation bytes+attributes and no artwork/source/history changes`);
    }
    await require('./eyedropper-hover-tests').run(ui);
}
async function gated(ui,ok,event,tool,unchanged,brush,chooseBrush) {
    const faults=require("./freehand-faults"),$=id=>document.getElementById(id);
    // Old stroke drains before sampling, preserving its single history item.
    await tool("draw-colorize");
    await require('./draw-controls').changeDrawingControl('big5-drawing-split',false);
    await require('./draw-controls').setColorizeChannels(true,false);
    await ui.idle();await ok({type:"setTypingColors",fg:6,bg:3});const gate=faults.gateRender();
    await event("mouseDown",30,0,false,false);await gate.entered;await event("mouseMove",34,0,true,false);void tool("eyedropper", {requestOnly: true});await event("mouseUp",34,0,false,false);
    await event("mouseDown",3,0,false,false);gate.release();await ui.idle();await event("mouseUp",3);
    assert.equal(activeTool(),"eyedropper", "Clicks during a drain are not admitted as future samples");
    await event("mouseDown",3);await event("mouseUp",3);await brush([162,98]);assert.equal(activeTool(),"draw-colorize");
    for(let x=30;x<=34;x++)assert.equal(ui.session.snapshot().state.cells[x].fg,6);await ok({type:"undo"});
    // Arm Eyedropper BEFORE gating a queued edit: otherwise the click is blocked
    // by the tool transition, and never exercises pending sample acceptance.
    for(const reason of ["accepted","escape","tool","chooser","document"]) {
        await tool("draw-colorize");await tool("eyedropper");await event("mouseDown",6);await event("mouseUp",6);
        await chooseBrush([65]);
        await tool("eyedropper");
        const gate=faults.gateRender(),placing=ui.command({type:"place",x:40,y:0,bytes:[66]});await gate.entered;
        const count=faults.sampleCount(),before=ui.session.snapshot(),draw=drawState();
        assert.deepEqual({split:draw.split,right:draw.right},{split:false,right:{fg:6,bg:3}});
        await event("mouseDown",3,0,false,false);
        assert.equal(faults.sampleCount(),count+1,`${reason}: real sample entered the session queue before invalidation`);
        if(reason==="escape")await ipcRenderer.invoke("eyedropper_test_pointer",{type:"keyDown",keyCode:"Escape"});
        if(reason==="tool")void tool("select", {requestOnly:true});
        if(reason==="chooser")openChooser(document);
        if(reason==="document") {
            await ipcRenderer.invoke("eyedropper_test_native",{type:"open",kind:"project",path:"/tmp/opencode/eyedropper-does-not-exist.mb5"});
            await event("mouseUp",3,0,false,false);await event("mouseDown",2,0,false,false);await event("mouseUp",2,0,false,false);
            assert.equal(faults.sampleCount(),count+1,"Pending document replacement also blocks fresh sample admission");
        }
        gate.release();await placing;await ui.idle();await event("mouseUp",3);
        const committed={...before,canRedo:false,state:{...before.state,cells:before.state.cells.map((cell,index)=>index===40?{...cell,bytes:[66]}:cell)}};
        unchanged(committed,reason==="accepted"?{fg:9,bg:4}:before.typingColors);
        if(reason==="accepted") {assertSampled({fg:14,bg:2},true);assert.equal(activeTool(),"draw-colorize");await brush([162,98]);}
        else {
            assert.deepEqual(drawState(),draw,`${reason}: neither pair, Split nor masks partially apply`);
            assert.equal(activeTool(),reason==="escape"?"draw-colorize":reason==="tool"?"select":"eyedropper");
            if(reason==="chooser")document.querySelector("[data-chooser-cancel]").click();
            await brush([65]);
        }
        await ok({type:"undo"});
    }
    console.log("PASS: Eyedropper gated stroke drain plus proven pending accepted/Escape/tool/chooser/document samples and atomic pair/Split/brush ownership");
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
    input.refreshHover();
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
    const root=[...document.querySelectorAll("#big5-panel")].at(-1),sidebar=[...document.querySelectorAll("#big5-toolbox")].at(-1),status=ui.session.snapshot();
    const arm=async()=>{panel.update(status);sidebar.querySelector("#big5-tool-eyedropper").click();await panel.idle();return panel.captureSample();};
    const sample={bytes:[162,98],profileHash:bundle.profile.fingerprint,attrs:[{fg:9,bg:4},{fg:14,bg:2}]};
    let apply=await arm();panel.update({...status,documentEpoch:status.documentEpoch+1});
    const activatedDraw=drawState(root),activatedChoice=panel.getDrawingChoice();
    assert.equal(apply(sample),false);assert.equal(panel.getTool(),"select");
    assert.deepEqual(drawState(root),activatedDraw);assert.deepEqual(panel.getDrawingChoice(),activatedChoice);
    apply=await arm();panel.dispose();assert.equal(apply(sample),false);
    let renders=0;
    const previewPanel=createPanel({profile:p,rendering:rendering(),revealSampledGlyph:()=>false,renderer:{glyphStatus:()=>({available:true,reason:null}),renderGlyph:()=>{renders++;throw Error("removed preview must not render");}},command:()=>Promise.resolve({ok:true})});
    const previewRoot=[...document.querySelectorAll("#big5-panel")].at(-1),previewSidebar=[...document.querySelectorAll("#big5-toolbox")].at(-1);previewPanel.update(s.snapshot());
    previewSidebar.querySelector("#big5-tool-eyedropper").click();
    await previewPanel.idle(); renders=0;
    assert.equal(previewPanel.captureSample()({bytes:[162,204],profileHash:p.fingerprint,attrs:[{fg:9,bg:4},{fg:14,bg:2}]}),true);
    assert.deepEqual(previewPanel.getStampChoice(),{bytes:[162,204],profileHash:p.fingerprint,fg:9,bg:4});assert.equal(previewRoot.querySelector("#big5-stamp-character"),null);assert.equal(renders,0);previewPanel.dispose();
    console.log("PASS: isolated Eyedropper blocked/missing/refused/composition/quarantine/disposed guards and stale epoch/panel acceptance");
    console.log("PASS: isolated Eyedropper sampled exact brush/colours without a separate preview");
}
