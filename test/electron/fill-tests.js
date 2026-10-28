const assert=require("node:assert/strict"),{ipcRenderer}=require("electron");
const fs=require("node:fs"),path=require("node:path");
const context=s=>{const {state,cursor,selection,rectangle}=typeof s.snapshot==="function"?s.snapshot():s;return {state,cursor,selection,rectangle};};
async function environment(){
    const ui=await require("../../app/big5/controller").ready;await ui.idle();const $=id=>document.getElementById(id);
    const ok=async cmd=>{const r=await ui.command(cmd);assert.equal(r.ok,true,JSON.stringify(r));return r;};
    const event=async(type,x,y=0,held=false,idle=true,extra={})=>{const s=ui.session.snapshot(),r=$("canvas_container").getBoundingClientRect();await ipcRenderer.invoke("fill_test_pointer",{type,x:Math.round(r.left+(x+.5)*r.width/s.state.columns),y:Math.round(r.top+(y+.5)*r.height/s.state.rows),button:"left",clickCount:1,...(held?{modifiers:["leftButtonDown"]}:{}),...extra});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(idle)await ui.idle();};
    const tool = value => require("./tool-controls").selectTool(value, {requestOnly: true});
    const pixels=()=>[...document.querySelectorAll("#ice_color_container canvas")].flatMap(c=>[...c.getContext("2d").getImageData(0,0,c.width,c.height).data]);
    const renderedPixels=async state=>(await ui.session.activeResources().renderer.render(state)).canvases.flatMap(c=>[...c.getContext("2d").getImageData(0,0,c.width,c.height).data]);
    return {ui,$,ok,event,tool,pixels,renderedPixels};
}
async function interactions(){
    const env=await environment(),{ui,$,ok,event,tool,pixels,renderedPixels}=env;
    tool("fill");await ui.idle();assert.equal($("big5-colorize-channels").hidden,true);assert.match($("big5-mode-guidance").textContent,/spaces\/invisible.*Typing BG/);
    const file=path.join(require("@electron/remote").app.getPath("userData"),"region.mb5"),state=structuredClone(ui.session.snapshot().state);
    // Literal ring encloses nine physical cells; top/left connect only via
    // different halves of the hidden Big5 bridge. Outside is disconnected.
    for(const [x,y] of [[0,0],[1,0],[2,0],[3,0],[4,0],[0,1],[4,1],[0,2],[4,2],[0,3],[4,3],[0,4],[1,4],[2,4],[3,4],[4,4]]){const i=y*80+x;state.cells[i]={owner:i,bytes:[35],fg:7,bg:0};}
    state.cells[81]={owner:81,bytes:[65],fg:0,bg:0};state.cells[82]={owner:82,bytes:[32],fg:14,bg:0};
    const bytes=ui.session.activeResources().profile.lookup([162,204])?[162,204]:[162,98];state.cells[161]={owner:161,bytes,fg:0,bg:0};state.cells[162]={owner:161,bytes:null,fg:0,bg:0};
    fs.writeFileSync(file,JSON.stringify({format:"moeB5ius-experiment",version:1,state}));await ok({type:"open",path:file,kind:"project"});
    await ok({type:"setTypingColors",fg:12,bg:3});tool("fill");$("big5-colorize-fg").checked=true;$("big5-colorize-bg").checked=false;await ui.idle();
    const b=context(ui.session.snapshot()),w=structuredClone(b);for(const i of [81,82,83,161,162,163,241,242,243]){w.state.cells[i].bg=3;if([81,161,162].includes(i))w.state.cells[i].fg=3;}
    await event("mouseDown",2,2);assert.deepEqual(context(ui.session.snapshot()),w);assert.deepEqual(pixels(),await renderedPixels(w.state));await event("mouseMove",10,0,true);await event("mouseMove",20,1,true);await event("mouseUp",20,1);assert.deepEqual(context(ui.session.snapshot()),w,"held move never refills outside region");
    await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),b);assert.equal((await ok({type:"undo"})).changed,false);await ok({type:"redo"});assert.deepEqual(context(ui.session.snapshot()),w);await ok({type:"undo"});
    console.log("PASS: Fill trusted click/held motion independent literal region pixels/hidden alias whole unit/space FG/one full-context Undo+Redo");
    for(const flags of [[false,false],[false,true],[true,true]]){$("big5-colorize-fg").checked=flags[0];$("big5-colorize-bg").checked=flags[1];await event("mouseDown",1,2);await event("mouseUp",1,2);assert.deepEqual(context(ui.session.snapshot()),w);await ok({type:"undo"});}
    assert.equal(ui.session.snapshot().canRedo,true);const p=pixels();await event("mouseDown",0,0);await event("mouseUp",0,0);assert.deepEqual(context(ui.session.snapshot()),b);assert.deepEqual(pixels(),p);assert.equal(ui.session.snapshot().canRedo,true);assert.match($("big5-error").textContent,/barriers.*unchanged/i);
    await ok({type:"setTypingColors",fg:15,bg:0});await event("mouseDown",1,1);await event("mouseUp",1,1);assert.deepEqual(context(ui.session.snapshot()),b);assert.equal(ui.session.snapshot().canRedo,true);assert.equal(ui.session.snapshot().dirty,false);
    console.log("PASS: Fill ignores all FG/channel combinations; barrier feedback and same-colour noop preserve Redo/checkpoint/display");
    await ok({type:"setTypingColors",fg:12,bg:3});
    for(const extra of [{button:"right"},{modifiers:["alt"]},{modifiers:["control"]},{modifiers:["meta"]},{modifiers:["shift"]}]){await event("mouseDown",1,1,false,true,extra);await event("mouseUp",1,1,false,true,extra);assert.deepEqual(context(ui.session.snapshot()),b);}
    await ok({type:"selectAll"});let guard=context(ui.session.snapshot());await event("mouseDown",1,1);await event("mouseUp",1,1);assert.deepEqual(context(ui.session.snapshot()),guard);await ok({type:"beginCopyBlock"});guard=context(ui.session.snapshot());await event("mouseDown",1,1);await event("mouseUp",1,1);assert.deepEqual(context(ui.session.snapshot()),guard);await ok({type:"cancelPreview"});await ok({type:"deselect"});
    tool("select");await ui.idle();document.querySelector("[data-chooser-open]").click();tool("fill");await ui.idle();assert.equal(document.querySelector("#big5-panel").dataset.activeTool,"select","modal denies Fill tool admission");guard=context(ui.session.snapshot());await event("mouseDown",1,1);await event("mouseUp",1,1);assert.deepEqual(context(ui.session.snapshot()),guard);document.querySelector("[data-chooser-cancel]").click();await ui.idle();tool("fill");await ui.idle();
    await ipcRenderer.invoke("fill_test_native",{type:"fillColor",x:1,y:1,bg:3,documentEpoch:ui.session.snapshot().documentEpoch,profileHash:state.profileHash});await ui.idle();assert.deepEqual(context(ui.session.snapshot()),guard,"no native Fill command");
    console.log("PASS: Fill modifier/selection/clipboard/chooser guards and native Fill IPC refusal");
    await races(env);await isolated();
}
async function races({ui,$,ok,event,tool,pixels}){
    const faults=require("./freehand-faults");
    await ok({type:"setTypingColors",fg:12,bg:3});tool("fill");await ui.idle();let b=context(ui.session.snapshot()),w=structuredClone(b);for(const i of [81,82,83,161,162,163,241,242,243]){w.state.cells[i].bg=3;if([81,161,162].includes(i))w.state.cells[i].fg=3;}
    const gate=faults.gateRender();await event("mouseDown",1,1,false,false);await gate.entered;await event("mouseUp",1,1,false,false);await event("mouseDown",10,0,false,false);await event("mouseUp",10,0,false,false);
    $("big5-typing-palette").querySelector("[data-typing-color=\"5\"]").dispatchEvent(new MouseEvent("mousedown",{button:2,bubbles:true}));$("big5-typing-palette").querySelector("[data-typing-color=\"14\"]").click();$("big5-colorize-bg").checked=true;$("big5-colorize-bg").dispatchEvent(new Event("change"));gate.release();await ui.idle();assert.deepEqual(context(ui.session.snapshot()),w);assert.equal(ui.session.snapshot().typingColors.bg,5);await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),b);
    console.log("PASS: Fill gated repeat click refused; captured Typing BG survives colour/channel changes; one Undo");
    for(const reason of ["tool","chooser","native-open","fail"]){await ok({type:"setTypingColors",fg:12,bg:3});tool("fill");await ui.idle();b=context(ui.session.snapshot());const p=pixels(),g=faults.gateRender();await event("mouseDown",1,1,false,false);await g.entered;await event("mouseUp",1,1,false,false);
        if(reason==="tool")tool("stamp");else if(reason==="chooser"){await tool("select");await new Promise(r=>requestAnimationFrame(r));document.querySelector("[data-chooser-open]").click();}else if(reason==="native-open")await ipcRenderer.invoke("fill_test_native",{type:"open",kind:"project",path:"/tmp/opencode/colour-fill-missing.mb5"});else faults.failNextRender();g.release();await ui.idle();assert.deepEqual(context(ui.session.snapshot()),b,reason);assert.deepEqual(pixels(),p,reason);assert.equal(ui.session.snapshot().canRedo,true);if(reason==="chooser")document.querySelector("[data-chooser-cancel]").click();
    }
    console.log("PASS: Fill postrender tool/chooser/native replacement/render failure preserve state/Redo/display");
}
async function isolated(){
    const {createSession}=require("../../app/big5/session"),{bindInput}=require("../../app/big5/input"),{profile,rendering}=require("../big5/helpers"),p=profile();let tool="fill",blocked=false,owner=true,bg=3;
    const s=createSession({profile:p,rendering:rendering(),io:{},renderer:{async render(state){return {state};},glyphStatus:()=>({available:true})}}),element=document.createElement("div");element.style.cssText="position:absolute;left:0;top:0;width:800px;height:460px;z-index:99999";document.body.appendChild(element);
    let hoverUpdates=0,pointerGate=null;const input=bindInput({element,snapshot:s.snapshot,hoverArtwork:()=>hoverUpdates++,command:async cmd=>{if(cmd.type==="moveCursor"&&pointerGate)await pointerGate;return s.dispatch(cmd);},getTool:()=>tool,getStampChoice:()=>({bytes:[65],fg:7,bg:0,profileHash:p.fingerprint}),artworkInputBlocked:()=>blocked,captureFill:()=>{const captured=bg;return (cell,admitted)=>s.fillArtwork({type:"fillColor",...cell,bg:captured,documentEpoch:s.snapshot().documentEpoch,profileHash:p.fingerprint},()=>owner&&admitted());}});
    const pointer=(type,x,extra={})=>element.dispatchEvent(new PointerEvent(type,{button:0,buttons:1,pointerId:17,pointerType:"mouse",clientX:x*10+5,clientY:5,...extra}));
    try{const b=context(s.snapshot());pointer("pointerdown",0);pointer("pointerup",0);await input.idle();assert.ok(s.snapshot().state.cells.every(c=>c.bg===3));tool="stamp";element.dispatchEvent(new MouseEvent("mousedown",{button:0,buttons:1,clientX:15,clientY:5}));await input.idle();assert.deepEqual(s.snapshot().state.cells[1].bytes,[32],"following synthetic legacy Stamp suppressed exactly once");element.dispatchEvent(new MouseEvent("mousedown",{button:0,buttons:1,clientX:15,clientY:5}));await input.idle();assert.deepEqual(s.snapshot().state.cells[1].bytes,[65]);await s.dispatch({type:"undo"});await s.dispatch({type:"undo"});assert.deepEqual(context(s),b);
        let release;pointerGate=new Promise(r=>release=r);tool="select";pointer("pointerdown",0);pointer("pointerup",0);tool="fill";pointer("pointerdown",0);pointer("pointerup",0);await s.dispatch({type:"place",x:20,y:0,bytes:[65]});const changed=context(s);release();await input.idle();pointerGate=null;assert.deepEqual(context(s),changed,"queued click cannot fill artwork changed since pointer receipt");await s.dispatch({type:"undo"});assert.deepEqual(context(s),b);
        tool="fill";for(const reason of ["blocked","owner","quarantine","disposed"]){if(reason==="blocked")blocked=true;else if(reason==="owner")owner=false;else if(reason==="quarantine"){input.focus();document.activeElement.dispatchEvent(new CompositionEvent("compositionstart"));}else input.dispose();pointer("pointerdown",0);pointer("pointerup",0);await input.idle();assert.deepEqual(context(s),b);blocked=false;owner=true;if(reason==="quarantine"){document.activeElement.dispatchEvent(new CompositionEvent("compositionend"));document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}));await input.idle();await s.dispatch({type:"moveCursor",action:{type:"point",x:0,y:0}});}}
        const retiredUpdates=hoverUpdates;input.refreshHover();input.clearHover();assert.equal(hoverUpdates,retiredUpdates,"retired lifecycle callbacks cannot publish hover");
        console.log("PASS: isolated Fill synthetic following-Stamp suppression exactly once; blocked/owner/quarantine/disposal guards; retired hover callbacks inert");
    }finally{input.dispose();element.remove();}
}
async function authentic({rawPath,file,id,expected,continued=false}){
    const {ui,$,ok,event,tool,pixels,renderedPixels}=await environment();await ok({type:"open",kind:expected?"project":"ansi",path:expected?file:rawPath});if(expected)assert.deepEqual(ui.session.snapshot().state,expected);
    const bg=continued?5:3;await ok({type:"setTypingColors",fg:14,bg});tool("fill");await ui.idle();const b=context(ui.session.snapshot()),w=structuredClone(b);let seed;
    if(id==="B5-0021"){
        assert.deepEqual(b.state.cells[2],{owner:2,bytes:[249,221],fg:8,bg:0});assert.deepEqual(b.state.cells[3],{owner:2,bytes:null,fg:8,bg:0});
        if(!continued){for(const i of [27,28]){assert.deepEqual(b.state.cells[i],{owner:i,bytes:[32],fg:0,bg:7});w.state.cells[i].bg=bg;}seed=[27,0];}
        else {
            // Manually inspected isolated row-17 component: space 72, hidden
            // A269 at 73/74. Visible neighbours at 71, row16 and row18, BG0 at75.
            assert.deepEqual(b.state.cells[1433],{owner:1433,bytes:[162,105],fg:7,bg:7});assert.deepEqual(b.state.cells[1434],{owner:1433,bytes:null,fg:7,bg:7});assert.deepEqual(b.state.cells[1432],{owner:1432,bytes:[32],fg:0,bg:7});
            for(const i of [1432,1433,1434]){w.state.cells[i].bg=bg;if(i!==1432)w.state.cells[i].fg=bg;}seed=[74,17];
        }
    }else{
        assert.deepEqual(b.state.cells[91],{owner:91,bytes:[162,171],fg:15,bg:0});assert.deepEqual(b.state.cells[92],{owner:91,bytes:null,fg:8,bg:7});
        // Literal left exterior: eleven spaces on cap rows, nine on all 21
        // middle rows. The fully visible body separates it from right exterior.
        for(let y=0;y<23;y++)for(let x=0;x<(y===0||y===22?11:9);x++){const i=y*80+x;assert.deepEqual(b.state.cells[i].bytes,[32]);assert.equal(b.state.cells[i].bg,continued?3:0);w.state.cells[i].bg=bg;}seed=[0,0];
    }
    // Authentic ordinary and split barriers refuse either physical half.
    const barrier=id==="B5-0021"?[2,0]:[11,1],old=pixels();for(const x of [barrier[0],barrier[0]+1]){await event("mouseDown",x,barrier[1]);await event("mouseUp",x,barrier[1]);assert.deepEqual(context(ui.session.snapshot()),b);assert.deepEqual(pixels(),old);assert.match($("big5-error").textContent,/barriers/i);}
    await event("mouseDown",...seed);await event("mouseUp",...seed);assert.deepEqual(context(ui.session.snapshot()),w);assert.deepEqual(pixels(),await renderedPixels(w.state));await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),b);await ok({type:"redo"});assert.deepEqual(context(ui.session.snapshot()),w);await ok({type:"saveAs",destination:file});assert.deepEqual(JSON.parse(fs.readFileSync(file)).state,w.state);assert.deepEqual(w.state.source,b.state.source);assert.deepEqual(w.state.rendering,b.state.rendering);
    const png=await ok({type:"exportPng"}),UPNG=require("upng-js"),image=UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset,png.bytes.byteOffset+png.bytes.byteLength));assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])],pixels());assert.equal(image.width,800);assert.equal(image.height,460);
    console.log(`PASS: Fill authentic ${id} ${continued?"continued":"initial"} literal region/exact ordinary+split barriers/source/resources/full-context Undo+Redo/genuine save/artwork-only PNG canvas equality`);return w.state;
}
async function reopen({file,expected}){const {ui,ok}=await environment();await ok({type:"open",kind:"project",path:file});assert.deepEqual(ui.session.snapshot().state,expected);}
async function hover(){
    // Catches missing Fill-only presentation, Unicode/ordinal substitution,
    // owner-half colour confusion, hover mutation, and stale lifecycle readouts.
    const {ui,$,ok,tool}=await environment(),visible=e=>!!e?.getClientRects().length;
    let lastMove,lastMotion;const traceMotion=e=>{lastMotion={x:e.clientX,y:e.clientY,trusted:e.isTrusted};};document.addEventListener("pointermove",traceMotion);
    const move=async(x,y=0)=>{const r=$("canvas_container").getBoundingClientRect(),s=ui.session.snapshot(),coords={x:r.left+(x+.5)*r.width/s.state.columns,y:r.top+(y+.5)*r.height/s.state.rows};await ipcRenderer.invoke("fill_test_hover",coords);await new Promise(r=>requestAnimationFrame(r));lastMove={coords,actual:lastMotion,rect:$("canvas_container").getBoundingClientRect().toJSON(),scroll:[$("viewport").scrollLeft,$("viewport").scrollTop]};};
    const read=()=>["code","foreground","background"].map(id=>$("big5-fill-hover-"+id)?.textContent);
    const bank=$("big5-bank-host");
    await ok({type:"place",x:0,y:0,bytes:[65]});await ok({type:"place",x:1,y:0,bytes:[162,98]});await ok({type:"place",x:1,y:4,bytes:[162,98]});await ok({type:"colors",x:1,y:0,target:"split",attrs:[{fg:12,bg:3},{fg:9,bg:5}]});
    tool("fill");await ui.idle();
    assert.equal($("toolbar").getBoundingClientRect().height,48,"Fill releases viewport space with a compact toolbar");
    const toolbar=$("toolbar").getBoundingClientRect(),fields=$("big5-fill-hover").getBoundingClientRect();
    assert.ok(Math.abs((fields.left+fields.right)/2-(toolbar.left+toolbar.right)/2)<1,"readout unit is centered within artwork toolbar");
    assert.ok(Math.abs((fields.top+fields.bottom)/2-(toolbar.top+toolbar.bottom)/2)<1,"readout vertically centered");
    await document.fonts.load('14px "MoeB5ius Bank Numerals"');
    assert.ok(document.fonts.check('14px "MoeB5ius Bank Numerals"'));
    const baselineY=element=>{
        const probe=document.createElement("span");
        probe.style.cssText="display:inline-block;width:0;height:0;padding:0;margin:0;border:0;vertical-align:baseline";
        element.appendChild(probe);
        try{return probe.getBoundingClientRect().top;}finally{probe.remove();}
    };
    const layout=[];
    for(const name of ["code","foreground","background"]){
        const caption=$("big5-fill-hover-"+name+"-caption"),value=$("big5-fill-hover-"+name),preview=$("big5-fill-hover-"+name+"-preview");
        const cr=caption.getBoundingClientRect(),vr=value.getBoundingClientRect(),pr=preview.getBoundingClientRect();
        const captionBaseline=baselineY(caption),valueBaseline=baselineY(value);
        const textTop=Math.min(cr.top,vr.top),textBottom=Math.max(cr.bottom,vr.bottom),previewCenter=(pr.top+pr.bottom)/2;
        const geometry=JSON.stringify({name,caption:cr.toJSON(),value:vr.toJSON(),preview:pr.toJSON(),captionBaseline,valueBaseline,textCenter:(textTop+textBottom)/2,previewCenter});
        assert.ok(Math.abs(captionBaseline-valueBaseline)<1,name+" caption/value share text baseline: "+geometry);
        assert.equal(getComputedStyle(value).fontFamily,'"MoeB5ius Bank Numerals"');
        assert.equal(getComputedStyle(value).fontSize,"14px");
        assert.equal(getComputedStyle(caption).fontFamily,'"MoeB5ius Bank Numerals"');
        assert.equal(getComputedStyle(caption).fontSize,"12px");
        // Center the preview beside the whole text pair; the value box may
        // contain the smaller caption box, so their centers need not differ.
        assert.ok(Math.abs(previewCenter-(textTop+textBottom)/2)<1,name+" preview centered beside text pair: "+geometry);
        assert.ok(Math.abs(previewCenter-(toolbar.top+toolbar.bottom)/2)<1,name+" visible field vertically centered in toolbar");
        assert.ok(cr.right<=vr.left&&vr.left<=pr.left,name+" caption-value-preview order");
        assert.ok(Math.abs(vr.left-cr.right-6)<1&&Math.abs(pr.left-vr.right-6)<1,name+" retains 6px internal gaps");
        layout.push({caption:cr,preview:pr});
        console.log("PASS: Fill typography geometry "+geometry);
    }
    for(let i=1;i<layout.length;i++){const expectedGap=i===1?48:24;assert.ok(layout[i-1].preview.right<layout[i].caption.left&&Math.abs(layout[i].caption.left-layout[i-1].preview.right-expectedGap)<1,expectedGap+"px gap between adjacent field groups");}assert.ok(Math.abs((layout[0].caption.left+layout[2].preview.right)/2-(toolbar.left+toolbar.right)/2)<1,"visible inline fields are horizontally centered in toolbar");
    assert.equal(visible($("big5-bank-host")),false,"Fill hides shared bank without unmounting it");
    assert.equal(visible($("big5-fill-hover")),true,"Fill exposes read-only readout");
    assert.equal($("big5-fill-hover").children.length,3);
    assert.deepEqual([...$("big5-fill-hover").querySelectorAll("label")].map(e=>e.firstChild.textContent),["Code: ","Foreground: ","Background: "]);
    assert.equal($("big5-fill-hover").querySelectorAll("input,select,button").length,0);
    for(const id of ["big5-typing-controls","big5-colors","big5-apply","big5-personal-manage","big5-block-controls","big5-info","big5-picker"])assert.equal(visible($(id)),false,id);
    const before=structuredClone(ui.session.snapshot()),focus=document.activeElement,canvases=[...document.querySelectorAll("#ice_color_container canvas")];
    const motions=[],observeMotion=e=>motions.push({trusted:e.isTrusted,prevented:e.defaultPrevented});document.addEventListener("pointermove",observeMotion);
    const glyph=()=>$("big5-fill-hover-code-preview").querySelector("canvas"),rgba=c=>[...c.getContext("2d").getImageData(0,0,c.width,c.height).data];
    const checkGlyph=async(bytes,attrs)=>{await ui.idle();document.documentElement.style.setProperty("--big5-glyph-guide-width","1px");const c=glyph(),want=await ui.session.activeResources().renderer.renderGlyph({bytes,attrs,rendering:ui.session.snapshot().state.rendering});assert.ok(c,"actual renderer glyph is present");assert.equal(c.width,bytes.length*10);assert.equal(c.height,20);assert.deepEqual(rgba(c),rgba(want.canvas),"native glyph pixels retain both literal split attributes");const surround=$("big5-fill-hover-code-preview"),r=surround.getBoundingClientRect(),g=c.getBoundingClientRect();assert.equal(r.width,22);assert.equal(r.height,22);assert.equal(getComputedStyle(surround).backgroundColor,"rgb(0, 0, 0)");assert.equal(getComputedStyle(c).outlineColor,"rgb(176, 232, 255)");assert.equal(getComputedStyle(c).outlineWidth,"1px");assert.ok(Math.abs((r.left+r.right)/2-(g.left+g.right)/2)<.1);};
     const checkSwatches=(fg,bg)=>{for(const [name,index]of [["foreground",fg],["background",bg]]){const swatch=$("big5-fill-hover-"+name+"-preview"),probe=document.createElement("span");probe.style.backgroundColor="#"+ui.session.snapshot().state.rendering.palette[index];document.body.appendChild(probe);assert.equal(getComputedStyle(swatch).backgroundColor,getComputedStyle(probe).backgroundColor);probe.remove();assert.equal(swatch.getBoundingClientRect().width,22);assert.equal(swatch.getBoundingClientRect().height,22);assert.equal(getComputedStyle(swatch).borderTopWidth,"1px");assert.equal(getComputedStyle(swatch).borderTopColor,"rgba(0, 0, 0, 0)",name+" swatch has no visible decorative border");}};
    await move(0);assert.deepEqual(read(),["0x41","7","0"]);await checkGlyph([65],[{fg:7,bg:0}]);checkSwatches(7,0);await move(1);assert.deepEqual(read(),["0xA262","12","3"]);await checkGlyph([162,98],[{fg:12,bg:3},{fg:9,bg:5}]);checkSwatches(12,3);const fullGlyph=glyph();await move(2);await ui.idle();assert.deepEqual(read(),["0xA262","9","5"]);assert.equal(glyph(),fullGlyph,"crossing physical halves reuses identical full-glyph preview");checkSwatches(9,5);
    document.removeEventListener("pointermove",observeMotion);assert.ok(motions.length>=3,"trusted CDP pointer motions reached production artwork");assert.ok(motions.every(e=>e.trusted&&!e.prevented),"hover does not prevent native pointer default");
    assert.deepEqual(ui.session.snapshot(),before,"hover leaves entire session snapshot unchanged");assert.equal(document.activeElement,focus,"hover never steals focus");assert.deepEqual([...document.querySelectorAll("#ice_color_container canvas")],canvases,"hover does not rerender artwork");
    await ok({type:"colors",x:1,y:0,target:"split",attrs:[{fg:2,bg:1},{fg:4,bg:6}]});assert.deepEqual(read(),["0xA262","4","6"]);await checkGlyph([162,98],[{fg:2,bg:1},{fg:4,bg:6}]);await ok({type:"undo"});assert.deepEqual(read(),["0xA262","9","5"]);await checkGlyph([162,98],[{fg:12,bg:3},{fg:9,bg:5}]);await ok({type:"redo"});assert.deepEqual(read(),["0xA262","4","6"]);for(const [type,attrs,want] of [["undo",["9","5"],[{fg:12,bg:3},{fg:9,bg:5}]],["redo",["4","6"],[{fg:2,bg:1},{fg:4,bg:6}]]]){await ipcRenderer.invoke("fill_test_native",{type});await ui.idle();assert.deepEqual(read(),["0xA262",...attrs],"native history refreshes stationary hover");await checkGlyph([162,98],want);}
    // Alias identity must stay encoded, even when Unicode matches another entry.
    const profile=ui.session.activeResources().profile;
    const faults=require("./freehand-faults");
    await move(-1);const late=faults.gateGlyph();await move(0);await late.entered;await move(1);late.release();await ui.idle();await checkGlyph([162,98],[{fg:2,bg:1},{fg:4,bg:6}]);
    for(const reason of ["leave","tool","blur","chooser","failure"]){await move(-1);const gate=faults.gateGlyph();await move(0);await gate.entered;
        if(reason==="leave")await move(-1);
        if(reason==="tool")tool("select");
        if(reason==="blur")await ipcRenderer.invoke("fill_test_hover",{focus:false});
        if(reason==="chooser"){document.querySelector("[data-chooser-open]").click();assert.ok(document.querySelector("[data-chooser]:not([hidden])").getBoundingClientRect().height>200,"chooser remains usable above compact toolbar");}
        if(reason==="failure")faults.failNextGlyph();
        gate.release();await ui.idle();assert.equal(glyph(),null,"pending preview cannot survive "+reason);
        if(reason==="failure")assert.match($("big5-error").textContent,/preview/i);
        if(reason==="blur")await ipcRenderer.invoke("fill_test_hover",{focus:true});
        if(reason==="chooser")document.querySelector("[data-chooser-cancel]").click();
        tool("fill");await ui.idle();
    }
    console.log("PASS: Fill renderer preview latest-wins and pending leave/tool/blur/chooser/failure retirement");
    const logical=context(ui.session.snapshot()),artworkSize=[$("canvas_container").getBoundingClientRect().width,$("canvas_container").getBoundingClientRect().height];
    for(const name of ["select","stamp","freehand","colorize","eyedropper","line-character","rectangle-colorize","ellipse-character"]){await tool(name);await ui.idle();assert.equal($("toolbar").getBoundingClientRect().height,264,name+" retains non-Fill toolbar");assert.deepEqual(context(ui.session.snapshot()),logical);assert.deepEqual([$("canvas_container").getBoundingClientRect().width,$("canvas_container").getBoundingClientRect().height],artworkSize,"toolbar changes no artwork geometry");}
    await tool("fill");await ui.idle();await move(-1);const managerGate=faults.gateGlyph();await move(0);await managerGate.entered;
    await tool("select");$("big5-personal-manage").click();await new Promise(r=>requestAnimationFrame(r));assert.equal(visible($("big5-personal-manager")),true,"manager opens independently of pending hover renderer");managerGate.release();await ui.idle();assert.equal(glyph(),null);$("big5-personal-manager").querySelector("[data-personal-close]").click();await ui.idle();tool("fill");await ui.idle();
    if(profile.lookup([162,204])){await ok({type:"place",x:4,y:0,bytes:[162,204]});await move(4);assert.equal(read()[0],"0xA2CC");await checkGlyph([162,204],[{fg:7,bg:0},{fg:7,bg:0}]);await move(5);assert.equal(read()[0],"0xA2CC");}
    await move(-1);assert.deepEqual(read(),["—","—","—"]);await move(2);assert.equal(read()[0],"0xA262");
    await ipcRenderer.invoke("fill_test_hover",{focus:false});assert.deepEqual(read(),["—","—","—"],"native window blur clears hover");await ipcRenderer.invoke("fill_test_hover",{focus:true});await move(2);assert.equal(read()[0],"0xA262",JSON.stringify(lastMove));
    await ok({type:"selectAll"});await ok({type:"beginCopyBlock"});const preview=ui.session.snapshot();await move(3,1);await ui.idle();assert.deepEqual(ui.session.snapshot(),preview,"Fill hover must not reposition clipboard preview");await ok({type:"cancelPreview"});await ok({type:"deselect"});
    tool("select");await ui.idle();assert.equal($("toolbar").getBoundingClientRect().height,264,"other tools retain original height");assert.equal($("big5-bank-host"),bank);assert.equal(visible(bank),true);tool("fill");await ui.idle();assert.deepEqual(read(),["—","—","—"]);
    await move(2);await ipcRenderer.invoke("fill_test_native",{type:"open",kind:"project",path:"/tmp/opencode/fill-hover-missing.mb5"});await ui.idle();assert.deepEqual(read(),["—","—","—"]);assert.equal(visible($("big5-error")),true);assert.ok($("big5-error").textContent);
    await move(2);await ui.handleCommand({type:"actualSize"});await ui.handleCommand({type:"zoomIn"});$("viewport").scrollTop=20;$("viewport").scrollLeft=10;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await move(2,4);assert.deepEqual(read(),["0xA262","7","0"]);await ui.handleCommand({type:"actualSize"});$("viewport").scrollTop=0;$("viewport").scrollLeft=0;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    tool("select");await ui.idle();document.querySelector("[data-chooser-open]").click();tool("fill");await ui.idle();assert.equal(visible(document.querySelector("[data-chooser-cancel]")),true,"modal recovery remains visible");assert.deepEqual(read(),["—","—","—"]);document.querySelector("[data-chooser-cancel]").click();await ui.idle();
    // Restore blank document through genuine open so existing fill oracles remain independent.
    tool("fill");await ui.idle();await move(-1);const epochGate=faults.gateGlyph();await move(0);await epochGate.entered;
    const state=require("../../app/big5/model").createBlank({columns:80,rows:23,profile,rendering:ui.session.snapshot().state.rendering}),file=path.join(require("@electron/remote").app.getPath("userData"),"hover-reset.mb5");fs.writeFileSync(file,JSON.stringify({format:"moeB5ius-experiment",version:1,state}));await ok({type:"open",path:file,kind:"project",confirm:async()=>"discard"});epochGate.release();await ui.idle();assert.deepEqual(read(),["—","—","—"]);assert.equal(glyph(),null,"pending old epoch cannot revive preview");
    tool("fill");await ui.idle();const retiredPreview=$("big5-fill-hover-code-preview"),retireGate=faults.gateGlyph();await move(0);await retireGate.entered;
    const retiredBank=$("big5-bank-host"),blocked=structuredClone(state);blocked.rendering.fontHash="0".repeat(64);const blockedFile=file.replace(".mb5","-blocked.mb5");fs.writeFileSync(blockedFile,JSON.stringify({format:"moeB5ius-experiment",version:1,state:blocked}));await ok({type:"open",path:blockedFile,kind:"project"});retireGate.release();await ui.idle();assert.equal(retiredPreview.querySelector("canvas"),null,"late resource completion cannot paint retired panel");assert.ok(ui.session.snapshot().blockedReasons.length);await move(0);assert.deepEqual(read(),["—","—","—"]);assert.ok(visible($("big5-info")),"blocked resource warning remains accessible");assert.equal(retiredBank.isConnected,false,"resource retirement removes old panel");await ok({type:"open",path:file,kind:"project"});assert.deepEqual(read(),["—","—","—"]);
    tool("fill");await ui.idle();await move(0);assert.equal(read()[0],"0x20");
    // A trusted composition start is unsupported input, not an IME support claim.
    // Chromium does not emit compositionend after our guarded sink rejects this
    // CDP composition, so the harness retires this dedicated window afterward.
    await ipcRenderer.invoke("fill_test_hover",{composition:"a"});await ui.idle();assert.deepEqual(read(),["—","—","—"]);await ipcRenderer.invoke("fill_test_hover",{composition:""});await move(2);assert.deepEqual(read(),["—","—","—"],"hover cannot clear composition quarantine");assert.ok(visible($("big5-input-warnings")));
    await ok({type:"close",confirm:async()=>"discard"});assert.equal(ui.session.snapshot().closed,true);await move(0);assert.deepEqual(read(),["—","—","—"],"closed documents reject later hover");
    document.removeEventListener("pointermove",traceMotion);
    console.log("PASS: Fill trusted CDP hover three read-only fields/exact bytes/split physical attrs/no session or focus or canvas mutation/stationary edit Undo Redo/outside/tool/modal/departure reset/zoom");
}
module.exports={interactions,authentic,reopen,hover};
