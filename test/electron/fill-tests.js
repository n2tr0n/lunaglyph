const assert=require("node:assert/strict"),{ipcRenderer}=require("electron");
const fs=require("node:fs"),path=require("node:path");
const context=s=>{const {state,cursor,selection,rectangle}=typeof s.snapshot==="function"?s.snapshot():s;return {state,cursor,selection,rectangle};};
async function environment(){
    const ui=await require("../../app/big5/controller").ready;await ui.idle();const $=id=>document.getElementById(id);
    const ok=async cmd=>{const r=await ui.command(cmd);assert.equal(r.ok,true,JSON.stringify(r));return r;};
    const event=async(type,x,y=0,held=false,idle=true,extra={})=>{const s=ui.session.snapshot(),r=$("canvas_container").getBoundingClientRect();await ipcRenderer.invoke("fill_test_pointer",{type,x:Math.round(r.left+(x+.5)*r.width/s.state.columns),y:Math.round(r.top+(y+.5)*r.height/s.state.rows),button:"left",clickCount:1,...(held?{modifiers:["leftButtonDown"]}:{}),...extra});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(idle)await ui.idle();};
    const tool=value=>{assert.ok([...$("big5-tool-mode").options].some(o=>o.value===value),"First colour Fill offered in production dropdown");$("big5-tool-mode").value=value;$("big5-tool-mode").dispatchEvent(new Event("change",{bubbles:true}));};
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
    document.querySelector("[data-chooser-open]").click();guard=context(ui.session.snapshot());await event("mouseDown",1,1);await event("mouseUp",1,1);assert.deepEqual(context(ui.session.snapshot()),guard);document.querySelector("[data-chooser-cancel]").click();await ui.idle();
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
        if(reason==="tool")tool("stamp");else if(reason==="chooser")document.querySelector("[data-chooser-open]").click();else if(reason==="native-open")await ipcRenderer.invoke("fill_test_native",{type:"open",kind:"project",path:"/tmp/opencode/colour-fill-missing.mb5"});else faults.failNextRender();g.release();await ui.idle();assert.deepEqual(context(ui.session.snapshot()),b,reason);assert.deepEqual(pixels(),p,reason);assert.equal(ui.session.snapshot().canRedo,true);if(reason==="chooser")document.querySelector("[data-chooser-cancel]").click();
    }
    console.log("PASS: Fill postrender tool/chooser/native replacement/render failure preserve state/Redo/display");
}
async function isolated(){
    const {createSession}=require("../../app/big5/session"),{bindInput}=require("../../app/big5/input"),{profile,rendering}=require("../big5/helpers"),p=profile();let tool="fill",blocked=false,owner=true,bg=3;
    const s=createSession({profile:p,rendering:rendering(),io:{},renderer:{async render(state){return {state};},glyphStatus:()=>({available:true})}}),element=document.createElement("div");element.style.cssText="position:absolute;left:0;top:0;width:800px;height:460px;z-index:99999";document.body.appendChild(element);
    let pointerGate=null;const input=bindInput({element,snapshot:s.snapshot,command:async cmd=>{if(cmd.type==="moveCursor"&&pointerGate)await pointerGate;return s.dispatch(cmd);},getTool:()=>tool,getStampChoice:()=>({bytes:[65],fg:7,bg:0,profileHash:p.fingerprint}),artworkInputBlocked:()=>blocked,captureFill:()=>{const captured=bg;return (cell,admitted)=>s.fillArtwork({type:"fillColor",...cell,bg:captured,documentEpoch:s.snapshot().documentEpoch,profileHash:p.fingerprint},()=>owner&&admitted());}});
    const pointer=(type,x,extra={})=>element.dispatchEvent(new PointerEvent(type,{button:0,buttons:1,pointerId:17,pointerType:"mouse",clientX:x*10+5,clientY:5,...extra}));
    try{const b=context(s.snapshot());pointer("pointerdown",0);pointer("pointerup",0);await input.idle();assert.ok(s.snapshot().state.cells.every(c=>c.bg===3));tool="stamp";element.dispatchEvent(new MouseEvent("mousedown",{button:0,buttons:1,clientX:15,clientY:5}));await input.idle();assert.deepEqual(s.snapshot().state.cells[1].bytes,[32],"following synthetic legacy Stamp suppressed exactly once");element.dispatchEvent(new MouseEvent("mousedown",{button:0,buttons:1,clientX:15,clientY:5}));await input.idle();assert.deepEqual(s.snapshot().state.cells[1].bytes,[65]);await s.dispatch({type:"undo"});await s.dispatch({type:"undo"});assert.deepEqual(context(s),b);
        let release;pointerGate=new Promise(r=>release=r);tool="select";pointer("pointerdown",0);pointer("pointerup",0);tool="fill";pointer("pointerdown",0);pointer("pointerup",0);await s.dispatch({type:"place",x:20,y:0,bytes:[65]});const changed=context(s);release();await input.idle();pointerGate=null;assert.deepEqual(context(s),changed,"queued click cannot fill artwork changed since pointer receipt");await s.dispatch({type:"undo"});assert.deepEqual(context(s),b);
        tool="fill";for(const reason of ["blocked","owner","quarantine","disposed"]){if(reason==="blocked")blocked=true;else if(reason==="owner")owner=false;else if(reason==="quarantine"){input.focus();document.activeElement.dispatchEvent(new CompositionEvent("compositionstart"));}else input.dispose();pointer("pointerdown",0);pointer("pointerup",0);await input.idle();assert.deepEqual(context(s),b);blocked=false;owner=true;if(reason==="quarantine"){document.activeElement.dispatchEvent(new CompositionEvent("compositionend"));document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}));await input.idle();await s.dispatch({type:"moveCursor",action:{type:"point",x:0,y:0}});}}
        console.log("PASS: isolated Fill synthetic following-Stamp suppression exactly once; blocked/owner/quarantine/disposal guards");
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
module.exports={interactions,authentic,reopen};
