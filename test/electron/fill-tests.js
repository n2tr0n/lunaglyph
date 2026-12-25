const assert=require("node:assert/strict"),{ipcRenderer}=require("electron");
const fs=require("node:fs"),path=require("node:path");
const {openChooser, openManager} = require("./chooser-controls");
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
    tool("fill");await ui.idle();assert.equal($("big5-colorize-channels"),null);assert.equal($("big5-mode-guidance"),null,"Fill has no obsolete instruction block");assert.equal($("big5-info").textContent,"");
    const file=path.join(require("@electron/remote").app.getPath("userData"),"region.mb5"),state=structuredClone(ui.session.snapshot().state);
    // Literal ring encloses six connected spaces plus three protected hidden
    // non-space cells. Hidden glyphs cannot bridge to the outside.
    for(const [x,y] of [[0,0],[1,0],[2,0],[3,0],[4,0],[0,1],[4,1],[0,2],[4,2],[0,3],[4,3],[0,4],[1,4],[2,4],[3,4],[4,4]]){const i=y*80+x;state.cells[i]={blink: false, owner:i,bytes:[35],fg:7,bg:0};}
    state.cells[81]={blink: false, owner:81,bytes:[65],fg:0,bg:0};state.cells[82]={blink: false, owner:82,bytes:[32],fg:14,bg:0};
    const bytes=ui.session.activeResources().profile.lookup([162,204])?[162,204]:[162,98];state.cells[161]={blink: false, owner:161,bytes,fg:0,bg:0};state.cells[162]={blink: false, owner:161,bytes:null,fg:0,bg:0};
    fs.writeFileSync(file,JSON.stringify({format:"moeB5ius-experiment",version:2,state}));await ok({type:"open",path:file,kind:"project"});
    await ok({type:"setTypingColors",fg:3,bg:5});await tool('draw-colorize');await ui.idle();await require('./draw-controls').setColorizeChannels(true,false);tool("fill");await ui.idle();
    const b=context(ui.session.snapshot()),beforePixels=pixels(),historyBefore=ui.session.snapshot().canUndo;
    await event("mouseDown",2,2);await event("mouseUp",2,2);assert.deepEqual(context(ui.session.snapshot()),b,"trusted click on hidden Big5 continuation is a barrier");assert.deepEqual(pixels(),beforePixels);assert.equal(ui.session.snapshot().canUndo,historyBefore,"barrier adds no Undo entry");assert.match($("big5-error").textContent,/barriers.*unchanged/i);
    const w=structuredClone(b);for(const i of [82,83,163,241,242,243])w.state.cells[i].bg=3;
    await event("mouseDown",2,1);assert.deepEqual(context(ui.session.snapshot()),w);assert.deepEqual(pixels(),await renderedPixels(w.state));
    for(const i of [81,161,162])assert.deepEqual(ui.session.snapshot().state.cells[i],b.state.cells[i],`hidden protected cell ${i} remains exact`);
    await event("mouseMove",10,0,true);await event("mouseMove",20,1,true);await event("mouseUp",20,1);assert.deepEqual(context(ui.session.snapshot()),w,"held move never refills outside region");
    await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),b);assert.equal((await ok({type:"undo"})).changed,false);await ok({type:"redo"});assert.deepEqual(context(ui.session.snapshot()),w);await ok({type:"undo"});
    console.log("PASS: Fill hidden continuation barrier and trusted adjacent-space region/held-motion suppression/literal pixels/protected hidden units/one full-context Undo+Redo");
    for(const flags of [[false,false],[false,true],[true,true]]){await tool('draw-colorize');await ui.idle();await require('./draw-controls').setColorizeChannels(...flags);await tool('fill');await ui.idle();await event("mouseDown",2,1);await event("mouseUp",2,1);assert.deepEqual(context(ui.session.snapshot()),w);await ok({type:"undo"});}
    assert.equal(ui.session.snapshot().canRedo,true);const p=pixels();await event("mouseDown",0,0);await event("mouseUp",0,0);assert.deepEqual(context(ui.session.snapshot()),b);assert.deepEqual(pixels(),p);assert.equal(ui.session.snapshot().canRedo,true);assert.match($("big5-error").textContent,/barriers.*unchanged/i);
    await ok({type:"setTypingColors",fg:0,bg:5});await event("mouseDown",2,1);await event("mouseUp",2,1);assert.deepEqual(context(ui.session.snapshot()),b);assert.deepEqual(pixels(),p);assert.equal(ui.session.snapshot().canRedo,true);assert.equal(ui.session.snapshot().dirty,false);
    console.log("PASS: Fill ignores retained Colorize masks; barrier feedback and genuine same-colour space noop preserve Redo/checkpoint/display");
    await ok({type:"setTypingColors",fg:12,bg:3});
    for(const extra of [{button:"right"},{modifiers:["alt"]},{modifiers:["control"]},{modifiers:["meta"]},{modifiers:["shift"]}]){await event("mouseDown",2,1,false,true,extra);await event("mouseUp",2,1,false,true,extra);assert.deepEqual(context(ui.session.snapshot()),b);}
    await ok({type:"selectAll"});let guard=context(ui.session.snapshot());await event("mouseDown",2,1);await event("mouseUp",2,1);assert.deepEqual(context(ui.session.snapshot()),guard);await ok({type:"beginCopyBlock"});guard=context(ui.session.snapshot());await event("mouseDown",2,1);await event("mouseUp",2,1);assert.deepEqual(context(ui.session.snapshot()),guard);await ok({type:"cancelPreview"});await ok({type:"deselect"});
    tool("select");await ui.idle();openChooser(document);tool("fill");await ui.idle();assert.equal(document.querySelector("#big5-panel").dataset.activeTool,"select","modal denies Fill tool admission");guard=context(ui.session.snapshot());await event("mouseDown",2,1);await event("mouseUp",2,1);assert.deepEqual(context(ui.session.snapshot()),guard);document.querySelector("[data-chooser-cancel]").click();await ui.idle();tool("fill");await ui.idle();
    const nativeBefore=ui.session.snapshot(),nativePixels=pixels();
    const nativeFill=require("../../app/big5/fill-edit").captureFillInput({type:"fillColor",x:2,y:1,pixelX:5,pixelY:10,color:3,documentEpoch:nativeBefore.documentEpoch,profileHash:nativeBefore.state.profileHash});
    await ipcRenderer.invoke("fill_test_native",nativeFill);await ui.idle();assert.deepEqual(ui.session.snapshot(),nativeBefore,"valid native Fill targeting eligible space cannot edit artwork or history");assert.deepEqual(pixels(),nativePixels);
    console.log("PASS: Fill modifier/selection/clipboard/chooser guards and native Fill IPC refusal");
    await races(env);await isolated();
}
async function races({ui,$,ok,event,tool,pixels}){
    const faults=require("./freehand-faults");
    await ok({type:"setTypingColors",fg:3,bg:1});tool("fill");await ui.idle();let b=context(ui.session.snapshot()),w=structuredClone(b);for(const i of [82,83,163,241,242,243])w.state.cells[i].bg=3;
    const gate=faults.gateRender();await event("mouseDown",2,1,false,false);await gate.entered;await event("mouseUp",2,1,false,false);await event("mouseDown",10,0,false,false);await event("mouseUp",10,0,false,false);
    const mask=$("big5-draw-paint-bg").getAttribute('aria-pressed');
    $("big5-typing-palette").querySelector("[data-typing-color=\"5\"]").dispatchEvent(new MouseEvent("mousedown",{button:2,bubbles:true}));$("big5-typing-palette").querySelector("[data-typing-color=\"14\"]").click();$("big5-draw-paint-bg").click();gate.release();await ui.idle();assert.deepEqual(context(ui.session.snapshot()),w);assert.equal($("big5-draw-paint-bg").getAttribute('aria-pressed'),mask,'Inactive Draw cannot change the mask during Fill');assert.equal(ui.session.snapshot().typingColors.bg,5);await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),b);
    console.log("PASS: Fill gated repeat click refused; captured Typing FG survives colour/channel changes; one Undo");
    for(const reason of ["tool","chooser","native-open","fail"]){await ok({type:"setTypingColors",fg:3,bg:1});tool("fill");await ui.idle();b=context(ui.session.snapshot());const p=pixels(),g=faults.gateRender();await event("mouseDown",2,1,false,false);await g.entered;await event("mouseUp",2,1,false,false);
        if(reason==="tool")tool("stamp");else if(reason==="chooser"){await tool("select");await new Promise(r=>requestAnimationFrame(r));openChooser(document);}else if(reason==="native-open")await ipcRenderer.invoke("fill_test_native",{type:"open",kind:"project",path:"/tmp/opencode/colour-fill-missing.mb5"});else faults.failNextRender();g.release();await ui.idle();assert.deepEqual(context(ui.session.snapshot()),b,reason);assert.deepEqual(pixels(),p,reason);assert.equal(ui.session.snapshot().canRedo,true);if(reason==="chooser")document.querySelector("[data-chooser-cancel]").click();
    }
    console.log("PASS: Fill postrender tool/chooser/native replacement/render failure preserve state/Redo/display");
}
async function isolated(){
    const {createSession}=require("../../app/big5/session"),{bindInput}=require("../../app/big5/input"),{profile,rendering}=require("../big5/helpers"),p=profile();let tool="fill",blocked=false,owner=true,color=3;
    const s=createSession({profile:p,rendering:rendering(),io:{},renderer:{async render(state){return {state};},glyphStatus:()=>({available:true})}}),element=document.createElement("div");element.style.cssText="position:absolute;left:0;top:0;width:800px;height:460px;z-index:99999";document.body.appendChild(element);
    let hoverUpdates=0,pointerGate=null;const input=bindInput({element,snapshot:s.snapshot,hoverArtwork:()=>hoverUpdates++,command:async cmd=>{if(cmd.type==="moveCursor"&&pointerGate)await pointerGate;return s.dispatch(cmd);},getTool:()=>tool,getStampChoice:()=>({bytes:[65],fg:7,bg:0,profileHash:p.fingerprint}),artworkInputBlocked:()=>blocked,captureFill:()=>{const captured=color;return (cell,admitted)=>s.fillArtwork({type:"fillColor",...cell,color:captured,documentEpoch:s.snapshot().documentEpoch,profileHash:p.fingerprint},()=>owner&&admitted());}});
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
    const destination=continued?5:3;await ok({type:"setTypingColors",fg:destination,bg:1});tool("fill");await ui.idle();const b=context(ui.session.snapshot()),w=structuredClone(b);let seed;
    if(id==="B5-0021"){
        assert.deepEqual(b.state.cells[2],{blink: false, owner:2,bytes:[249,221],fg:8,bg:0});assert.deepEqual(b.state.cells[3],{blink: false, owner:2,bytes:null,fg:8,bg:0});
        if(!continued){for(const i of [27,28]){assert.deepEqual(b.state.cells[i],{blink: false, owner:i,bytes:[32],fg:0,bg:7,explicitSpace:true});w.state.cells[i].bg=destination;}seed=[27,0];}
        else {
            // Space72 connects upward to three grey lower-six-eighths blocks
            // at row16 x69..74, and left to the grey BG of row17's lower
            // one-eighth block at x70/71. Hidden A269 at73/74 is a barrier.
            assert.deepEqual(b.state.cells[1433],{blink: false, owner:1433,bytes:[162,105],fg:7,bg:7});assert.deepEqual(b.state.cells[1434],{blink: false, owner:1433,bytes:null,fg:7,bg:7});assert.deepEqual(b.state.cells[1432],{blink: false, owner:1432,bytes:[32],fg:0,bg:7,explicitSpace:true});
            const hiddenPixels=pixels();for(const x of [73,74]){await event("mouseDown",x,17);await event("mouseUp",x,17);assert.deepEqual(context(ui.session.snapshot()),b);assert.deepEqual(pixels(),hiddenPixels);assert.match($("big5-error").textContent,/barriers/i);}
            for(const owner of [1349,1351,1353]){assert.deepEqual(b.state.cells[owner],{blink:false,owner,bytes:[162,103],fg:7,bg:0});assert.deepEqual(b.state.cells[owner+1],{blink:false,owner,bytes:null,fg:7,bg:0});}
            assert.deepEqual(b.state.cells[1430],{blink:false,owner:1430,bytes:[162,98],fg:0,bg:7});assert.deepEqual(b.state.cells[1431],{blink:false,owner:1430,bytes:null,fg:0,bg:7});
            for(const i of [1349,1350,1351,1352,1353,1354])w.state.cells[i].fg=destination;
            for(const i of [1430,1431,1432])w.state.cells[i].bg=destination;seed=[72,17];
        }
    }else{
        assert.deepEqual(b.state.cells[91],{blink: false, owner:91,bytes:[162,171],fg:15,bg:0});assert.deepEqual(b.state.cells[92],{blink: false, owner:91,bytes:null,fg:8,bg:7});
        // Literal left exterior: eleven spaces on cap rows, nine on all 21
        // middle rows. The fully visible body separates it from right exterior.
        for(let y=0;y<23;y++)for(let x=0;x<(y===0||y===22?11:9);x++){const i=y*80+x;assert.deepEqual(b.state.cells[i].bytes,[32]);assert.equal(b.state.cells[i].bg,continued?3:0);w.state.cells[i].bg=destination;}seed=[0,0];
    }
    // Authentic ordinary and split barriers refuse either physical half.
    const barrier=id==="B5-0021"?[2,0]:[11,1],old=pixels();for(const x of [barrier[0],barrier[0]+1]){await event("mouseDown",x,barrier[1]);await event("mouseUp",x,barrier[1]);assert.deepEqual(context(ui.session.snapshot()),b);assert.deepEqual(pixels(),old);assert.match($("big5-error").textContent,/barriers/i);}
    await event("mouseDown",...seed);await event("mouseUp",...seed);assert.deepEqual(context(ui.session.snapshot()),w);assert.deepEqual(pixels(),await renderedPixels(w.state));await ok({type:"undo"});assert.deepEqual(context(ui.session.snapshot()),b);await ok({type:"redo"});assert.deepEqual(context(ui.session.snapshot()),w);await ok({type:"saveAs",destination:file});assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(file)).state,w.state);assert.deepEqual(w.state.source,b.state.source);assert.deepEqual(w.state.rendering,b.state.rendering);
    const png=await ok({type:"exportPng"}),UPNG=require("upng-js"),image=UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset,png.bytes.byteOffset+png.bytes.byteLength));assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])],pixels());assert.equal(image.width,800);assert.equal(image.height,460);
    console.log(`PASS: Fill authentic ${id} ${continued?"continued":"initial"} literal region/exact ordinary+split barriers/source/resources/full-context Undo+Redo/genuine save/artwork-only PNG canvas equality`);return w.state;
}
async function reopen({file,expected}){const {ui,ok}=await environment();await ok({type:"open",kind:"project",path:file});assert.deepEqual(ui.session.snapshot().state,expected);}
async function visibleProof({artifacts,userDemo=null}) {
    const {ui,$,ok,tool,pixels,renderedPixels}=await environment();
    const state=structuredClone(ui.session.snapshot().state);
    for(let i=0;i<state.cells.length;i++)state.cells[i]={blink: false, owner:i,bytes:[32],fg:7,bg:0};
    state.source=null;
    function text(x,y,value){for(const ch of value){const i=y*80+x++;state.cells[i]={blink: false, owner:i,bytes:[ch.charCodeAt(0)],fg:7,bg:0};}}
    function block(x,y,bytes,left={fg:2,bg:0},right=left){const i=y*80+x;state.cells[i]={blink: false, owner:i,bytes, ...left};state.cells[i+1]={blink: false, owner:i,bytes:null,...right};}
    text(4,1,"A: green space + solid block");state.cells[2*80+4].bg=2;block(5,2,[0xa2,0x69]);
    text(4,5,"B: green left, blue right");state.cells[6*80+4].bg=2;block(5,6,[0xa2,0x69],{fg:2,bg:0},{fg:4,bg:0});
    text(4,9,"C/D: partial block; right green is separate");state.cells[10*80+4].bg=2;block(5,10,[0xa2,0x6d]);state.cells[10*80+7].bg=2;
    text(4,13,"E: lower green, upper blue");block(5,14,[0xa2,0x65],{fg:2,bg:4});
    const file=path.join(artifacts,"visible-fill-demo.mb5");fs.writeFileSync(file,JSON.stringify({format:"moeB5ius-experiment",version:2,state}));
    await ok({type:"open",path:file,kind:"project"});await ok({type:"setTypingColors",fg:1,bg:5});tool("fill");await ui.idle();
    const before=context(ui.session),click=async(x,y,pixelX=5,pixelY=5)=>{
        const r=$("canvas_container").getBoundingClientRect(),s=ui.session.snapshot().state;
        const coords={x:Math.round(r.left+(x+(pixelX+.5)/10)*r.width/s.columns),y:Math.round(r.top+(y+(pixelY+.5)/20)*r.height/s.rows)};
        for(const type of ["mouseDown","mouseUp"])await ipcRenderer.invoke("fill_test_pointer",{type,...coords,button:"left",clickCount:1});
        await ui.idle();
    };
    for(const x of [4,5,6]){
        const w=structuredClone(before);w.state.cells[164].bg=1;w.state.cells[165].fg=w.state.cells[166].fg=1;
        await click(x,2);assert.deepEqual(context(ui.session),w,"connected space and full block use left FG, not selected BG");assert.deepEqual(pixels(),await renderedPixels(w.state));
        await ok({type:"undo"});assert.deepEqual(context(ui.session),before);await ok({type:"redo"});assert.deepEqual(context(ui.session),w);await ok({type:"undo"});
    }
    console.log("PASS: visible Fill proof A actual left click from space/both Big5 halves; literal state/native pixels and exact Undo/Redo");
    for(const [label,x,y,px,py,changes] of [
        ["B split",4,6,5,5,[[484,"bg"],[485,"fg"]]],
        ["C vertical FG",5,10,7,5,[[804,"bg"],[805,"fg"]]],
        ["D separate right",7,10,5,5,[[807,"bg"]]],
        ["E lower FG",5,14,5,15,[[1125,"fg"],[1126,"fg"]]]
    ]){
        const w=structuredClone(before);for(const [index,channel]of changes)w.state.cells[index][channel]=1;
        await click(x,y,px,py);assert.deepEqual(context(ui.session),w,label);assert.deepEqual(pixels(),await renderedPixels(w.state),label);
        await ok({type:"undo"});assert.deepEqual(context(ui.session),before,label);
        console.log(`PASS: visible Fill proof ${label}; literal attributes, original partial shape/other colours and native pixels`);
    }
    await ok({type:"setTypingColors",fg:10,bg:5});const oldPixels=pixels(),bright=structuredClone(before);
    bright.state.cells[163]={blink: false, owner:163,bytes:[0xa2,0x69],fg:0,bg:0};
    bright.state.cells[164]={blink: false, owner:163,bytes:null,fg:10,bg:2};bright.state.cells[165].fg=bright.state.cells[166].fg=10;
    await click(4,2);assert.deepEqual(context(ui.session),bright,"bright Fill converts a left helper/space pair and retains existing block identity");
    const brightPixels=pixels();assert.deepEqual(brightPixels,await renderedPixels(bright.state));
    fs.writeFileSync(path.join(artifacts,"visible-fill-bright.png"),Buffer.from(document.querySelector("#ice_color_container canvas").toDataURL("image/png").split(",")[1],"base64"));
    for(let y=40;y<60;y++){const start=(y*800+30)*4;assert.deepEqual(brightPixels.slice(start,start+40),oldPixels.slice(start,start+40),"black helper pixels remain identical");}
    await ok({type:"undo"});assert.deepEqual(context(ui.session),before);await ok({type:"redo"});assert.deepEqual(context(ui.session),bright);await ok({type:"undo"});
    console.log("PASS: visible Fill bright proof converts ASCII-space pair with exact helper pixels and one full-context Undo/Redo; existing block bytes/BG retained");
    await click(5,14,5,5);assert.deepEqual(context(ui.session),before);assert.deepEqual(pixels(),oldPixels);
    assert.match($("big5-error").textContent,/could not be represented safely.*Nothing was changed/);
    const partial=structuredClone(before);partial.state.cells[1125].fg=partial.state.cells[1126].fg=10;
    await click(5,14,5,15);assert.deepEqual(context(ui.session),partial);assert.deepEqual(pixels(),await renderedPixels(partial.state));
    fs.writeFileSync(path.join(artifacts,"visible-fill-partial.png"),Buffer.from(document.querySelector("#ice_color_container canvas").toDataURL("image/png").split(",")[1],"base64"));
    await ok({type:"undo"});assert.deepEqual(context(ui.session),before);await ok({type:"redo"});assert.deepEqual(context(ui.session),partial);await ok({type:"undo"});
    console.log("PASS: visible Fill unrepresentable partial BG stays exact; selected FG fills with original glyph/other colour and Undo/Redo");
    await click(0,0);const safeBlack=context(ui.session);assert.notDeepEqual(safeBlack,before);
    assert.deepEqual(safeBlack.state.cells[0],{blink: false, owner:0,bytes:[0xa2,0x69],fg:10,bg:0});
    for(const i of [85,86,87,165,166,805,806,1125,1126])assert.deepEqual(safeBlack.state.cells[i],before.state.cells[i],`protected or skipped cell${i}`);
    assert.match($("big5-error").textContent,/Fill applied.*left unchanged/);
    assert.deepEqual(pixels(),await renderedPixels(safeBlack.state));
    await ok({type:"undo"});assert.deepEqual(context(ui.session),before);await ok({type:"redo"});assert.deepEqual(context(ui.session),safeBlack);await ok({type:"undo"});
    console.log("PASS: visible Fill skips isolated label spaces, fills safe black background and retains protected artwork with exact Undo/Redo");
    // Genuine editable I/O and PNG use the same production partial conversion.
    await click(5,14,5,15);assert.deepEqual(context(ui.session),partial);
    const saved=path.join(artifacts,"partial-filled.mb5");await ok({type:"saveAs",destination:saved});
    assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(saved)).state,partial.state);
    await ok({type:"open",kind:"project",path:file});await ok({type:"open",kind:"project",path:saved});
    assert.deepEqual(ui.session.snapshot().state,partial.state);
    const png=await ok({type:"exportPng"}),UPNG=require("upng-js"),image=UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset,png.bytes.byteOffset+png.bytes.byteLength));
    assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])],pixels());
    fs.writeFileSync(path.join(artifacts,"partial-export.png"),png.bytes);
    console.log("PASS: partial Fill genuine save/reopen and exported PNG pixel equality");
    // A label-free demo isolates the approved black-background workflow from
    // unrelated unpairable one-cell spaces embedded in the explanatory labels.
    const blockDemo=structuredClone(state);
    for(let i=0;i<blockDemo.cells.length;i++)blockDemo.cells[i]={blink: false, owner:i,bytes:[32],fg:7,bg:0};
    const trails=[0x62,0x63,0x64,0x65,0x66,0x67,0x68,0x6a,0x6b,0x6c,0x6d,0x6e,0x6f,0x70];
    trails.forEach((trail,n)=>{const owner=2*80+5+4*n+(n%2);blockDemo.cells[owner]={blink: false, owner,bytes:[0xa2,trail],fg:7,bg:0};blockDemo.cells[owner+1]={blink: false, owner,bytes:null,fg:8,bg:0};});
    const blockFile=path.join(artifacts,"block-fill-demo.mb5");fs.writeFileSync(blockFile,JSON.stringify({format:"moeB5ius-experiment",version:2,state:blockDemo}));
    await ok({type:"open",kind:"project",path:blockFile});await ok({type:"setTypingColors",fg:10,bg:5});tool("fill");await ui.idle();
    await ok({type:"moveCursor",action:{type:"point",x:6,y:2}});await ok({type:"select",x:6,y:2});
    const blockBefore=context(ui.session),blockWant=structuredClone(blockBefore);
    const solid=owner=>{blockWant.state.cells[owner]={blink: false, owner,bytes:[0xa2,0x69],fg:10,bg:0};blockWant.state.cells[owner+1]={blink: false, owner,bytes:null,fg:10,bg:0};};
    for(let row=0;row<blockWant.state.rows;row++)if(row!==2)for(let x=0;x<80;x+=2)solid(row*80+x);
    for(const x of [0,2,7,15,23,31,39,47,55,60,62,64,66,68,70,72,74,76,78])solid(2*80+x);
    await click(0,0);assert.deepEqual(context(ui.session),blockWant);assert.deepEqual(pixels(),await renderedPixels(blockWant.state));
    await ok({type:"undo"});assert.deepEqual(context(ui.session),blockBefore);await ok({type:"redo"});assert.deepEqual(context(ui.session),blockWant);await ok({type:"undo"});
    console.log("PASS: label-free black-background fill preserves all14 odd/even grey partials and fills safe spaces with literal state/context/Undo/Redo equality");
    await click(0,0);assert.deepEqual(context(ui.session),blockWant);
    const pairedFile=path.join(artifacts,"repaired-fill.mb5");await ok({type:"saveAs",destination:pairedFile});
    assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(pairedFile)).state,blockWant.state);
    await ok({type:"open",kind:"project",path:blockFile});await ok({type:"open",kind:"project",path:pairedFile});
    assert.deepEqual(ui.session.snapshot().state,blockWant.state);assert.deepEqual(pixels(),await renderedPixels(blockWant.state));
    const pairedPng=await ok({type:"exportPng"}),pairedImage=UPNG.decode(pairedPng.bytes.buffer.slice(pairedPng.bytes.byteOffset,pairedPng.bytes.byteOffset+pairedPng.bytes.byteLength));
    assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(pairedImage)[0])],pixels());fs.writeFileSync(path.join(artifacts,"repaired-fill.png"),pairedPng.bytes);
    await ok({type:"setTypingColors",fg:14,bg:5});tool("fill");await ui.idle();
    const continued=context(ui.session),continuedWant=structuredClone(continued);for(const cell of continuedWant.state.cells)if(cell.fg===10)cell.fg=14;
    await click(0,0);assert.deepEqual(context(ui.session),continuedWant);assert.deepEqual(pixels(),await renderedPixels(continuedWant.state));
    await ok({type:"undo"});assert.deepEqual(context(ui.session),continued);await ok({type:"redo"});assert.deepEqual(context(ui.session),continuedWant);
    console.log("PASS: re-paired odd-column Fill genuine save/reopen, exported PNG and continued editing Undo/Redo");
    await ok({type:"undo"}); // Return to the saved checkpoint before opening the original demo.
    await ok({type:"open",kind:"project",path:file});
    await ok({type:"setTypingColors",fg:1,bg:5});await document.fonts.ready;await ui.idle();
    await spaceIdentityProof({artifacts});
    if(userDemo)await userDemoProof({file:userDemo,artifacts});
    return {file,state:before.state};
}
async function spaceIdentityProof({artifacts}){
    const {ui,$,ok,event,tool,pixels,renderedPixels}=await environment(),state=structuredClone(ui.session.snapshot().state);
    for(let i=0;i<state.cells.length;i++)state.cells[i]={blink: false, owner:i,bytes:[35],fg:7,bg:0};state.source=null;
    const seeds=[],protectedIndices=[];
    const put=(x,y,bytes,attrs,protect=true)=>{const owner=y*80+x;for(let half=0;half<bytes.length;half++){
        state.cells[owner+half]={blink: false, owner,bytes:half?null:bytes,...attrs[half]};if(protect){seeds.push([x+half,y]);protectedIndices.push(owner+half);}
    }};
    for(const [color,y] of [[0,2],[2,4]]){
        for(const x of [4,5,7,8,11,12])state.cells[y*80+x]={blink: false, owner:y*80+x,bytes:[32],fg:x===5?15:color,bg:color};
        put(6,y,[65],[{fg:color,bg:color}]);
        for(const [x,bytes]of [[9,[0xa2,0xcc]],[15,[0xa2,0x69]],[18,[0xa2,0x65]]])put(x,y,bytes,[{fg:color,bg:color},{fg:color,bg:color}]);
        put(21,y,[0xa2,0xcc],[{fg:0,bg:0},{fg:2,bg:2}]);
        put(25,y,[0xa2,0x65],[{fg:color,bg:color},{fg:4,bg:color}],false);
    }
    const file=path.join(artifacts,"space-identity-demo.mb5");fs.writeFileSync(file,JSON.stringify({format:"moeB5ius-experiment",version:2,state}));
    await ok({type:"open",kind:"project",path:file});await ok({type:"setTypingColors",fg:10,bg:5});tool("fill");await ui.idle();
    await ok({type:"colors",x:30,y:10,target:"whole",fg:6});await ok({type:"undo"});
    const before=context(ui.session),oldPixels=pixels(),canvases=[...document.querySelectorAll("#ice_color_container canvas")];
    const click=async(x,y)=>{await event("mouseDown",x,y);await event("mouseUp",x,y);};
    for(const [x,y]of seeds){
        await click(x,y);assert.deepEqual(context(ui.session),before);assert.deepEqual(pixels(),oldPixels);
        assert.equal(ui.session.snapshot().canRedo,true);assert.equal(ui.session.snapshot().dirty,false);
        assert.deepEqual([...document.querySelectorAll("#ice_color_container canvas")],canvases,"protected seeds never rerender artwork");
        assert.match($("big5-error").textContent,/barriers.*unchanged/i);
    }
    for(const [color,y]of [[0,2],[2,4]]){
        $("big5-dismiss-notifications").click();document.getElementById("big5-text-input").focus();assert.equal($("big5-error").textContent,"");
        const expected=structuredClone(before),owner=y*80+4;
        expected.state.cells[owner]={blink: false, owner,bytes:[0xa2,0x69],fg:10,bg:color};expected.state.cells[owner+1]={blink: false, owner,bytes:null,fg:10,bg:color};
        await click(4,y);assert.deepEqual(context(ui.session),expected,"actual spaces fill but hidden glyphs never bridge to other space islands");
        assert.equal($("big5-error").textContent,"");assert.deepEqual(pixels(),await renderedPixels(expected.state));
        await ok({type:"undo"});assert.deepEqual(context(ui.session),before);await ok({type:"redo"});assert.deepEqual(context(ui.session),expected);await ok({type:"undo"});
        await click(25,y);assert.deepEqual(context(ui.session),before,"unrepresentable mixed-partial BG skips the whole block");
        const mixed=structuredClone(before),mixedOwner=y*80+25;mixed.state.cells[mixedOwner+1].fg=10;
        await click(26,y);assert.deepEqual(context(ui.session),mixed,"mixed visible partial edits only the selected right foreground");
        await ok({type:"undo"});assert.deepEqual(context(ui.session),before);
    }
    await click(4,2);await click(4,4);const filled=context(ui.session);
    for(const i of protectedIndices)assert.deepEqual(filled.state.cells[i],before.state.cells[i],"protected encoded identities/attributes remain exact");
    const saved=path.join(artifacts,"space-identity-filled.mb5");await ok({type:"saveAs",destination:saved});assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(saved)).state,filled.state);
    await ok({type:"open",kind:"project",path:file});await ok({type:"open",kind:"project",path:saved});assert.deepEqual(ui.session.snapshot().state,filled.state);
    for(const i of protectedIndices)assert.deepEqual(ui.session.snapshot().state.cells[i],before.state.cells[i]);
    const png=await ok({type:"exportPng"}),UPNG=require("upng-js"),image=UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset,png.bytes.byteOffset+png.bytes.byteLength));
    assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])],pixels());fs.writeFileSync(path.join(artifacts,"space-identity-filled.png"),png.bytes);
    await ok({type:"setTypingColors",fg:14,bg:5});tool("fill");await ui.idle();const continued=context(ui.session),want=structuredClone(continued);want.state.cells[164].fg=want.state.cells[165].fg=14;
    await click(4,2);assert.deepEqual(context(ui.session),want);assert.deepEqual(pixels(),await renderedPixels(want.state));
    await ok({type:"undo"});assert.deepEqual(context(ui.session),continued);await ok({type:"redo"});assert.deepEqual(context(ui.session),want);await ok({type:"undo"});
    console.log("PASS: space identity trusted black/nonblack hidden glyph barriers; actual spaces and selected mixed-block FG fill; unrepresentable mixed BG skipped; state/context/pixels/Redo/Undo/save/reopen/PNG preserved");
}
async function userDemoProof({file,artifacts}){
    const {ui,$,ok,event,tool,pixels,renderedPixels}=await environment();
    const original=fs.readFileSync(file),hash=require("node:crypto").createHash("sha256").update(original).digest("hex");
    assert.equal(hash,"3c21a754c27fac47205917d3a512bcb8ee751bf278befb0a70c54cea3f454b27","exact supplied demo2 fixture, not a replacement demo");
    await ok({type:"open",kind:"project",path:file});await ok({type:"setTypingColors",fg:10,bg:5});tool("fill");await ui.idle();
    const before=context(ui.session);await event("mouseDown",0,0);await event("mouseUp",0,0);const after=context(ui.session);
    assert.deepEqual(after.state.cells[0],{blink: false, owner:0,bytes:[0xa2,0x69],fg:10,bg:0});
    for(const owner of [1564,1566,1568,1570,1572]){
        assert.deepEqual(after.state.cells[owner],before.state.cells[owner]);
        assert.deepEqual(after.state.cells[owner+1],before.state.cells[owner+1]);
    }
    for(const i of [85,86,87,165,166,1125,1126])assert.deepEqual(after.state.cells[i],before.state.cells[i]);
    for(let i=0;i<before.state.cells.length;i++){
        const c=before.state.cells[i];if(c.bytes?.length===1&&c.bytes[0]!==32)assert.deepEqual(after.state.cells[i],c,"all label letters remain exact");
    }
    assert.deepEqual(after.state.source,before.state.source);assert.deepEqual(after.state.rendering,before.state.rendering);
    assert.match($("big5-error").textContent,/Fill applied.*left unchanged/);assert.deepEqual(pixels(),await renderedPixels(after.state));
    await ok({type:"undo"});assert.deepEqual(context(ui.session),before);await ok({type:"redo"});assert.deepEqual(context(ui.session),after);
    const saved=path.join(artifacts,"user-demo2-filled.mb5");await ok({type:"saveAs",destination:saved});assert.deepEqual(require("../../app/big5/project").decodeProject(fs.readFileSync(saved)).state,after.state);
    await ok({type:"open",kind:"project",path:file});await ok({type:"open",kind:"project",path:saved});assert.deepEqual(ui.session.snapshot().state,after.state);
    const png=await ok({type:"exportPng"}),UPNG=require("upng-js"),image=UPNG.decode(png.bytes.buffer.slice(png.bytes.byteOffset,png.bytes.byteOffset+png.bytes.byteLength));
    assert.deepEqual([...new Uint8Array(UPNG.toRGBA8(image)[0])],pixels());fs.writeFileSync(path.join(artifacts,"user-demo2-filled.png"),png.bytes);
    const continued=context(ui.session),want=structuredClone(continued);want.state.cells[0].fg=11;
    await ok({type:"colors",x:0,y:0,target:"split",attrs:[{fg:11,bg:0},{fg:10,bg:0}]});assert.deepEqual(context(ui.session),want);
    await ok({type:"undo"});assert.deepEqual(context(ui.session),continued);await ok({type:"redo"});assert.deepEqual(context(ui.session),want);await ok({type:"undo"});
    assert.deepEqual(fs.readFileSync(file),original,"user's source file is never written");
    console.log(`PASS: exact user demo2 ${hash}: trusted bright-green Fill, grey blocks preserved, protected text/skipped cells, notice, exact Undo/Redo, save/reopen, PNG and continued edit; original unchanged`);
}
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
     assert.equal($("toolbar").getBoundingClientRect().height,58,"Fill shares the compact toolbar height with Line and Rectangle");
    const toolbar=$("toolbar").getBoundingClientRect(),fields=$("big5-fill-hover").getBoundingClientRect();
    assert.ok(Math.abs((fields.left+fields.right)/2-(toolbar.left+toolbar.right)/2)<1,"readout unit is centered within artwork toolbar");
    assert.ok(Math.abs((fields.top+fields.bottom)/2-(toolbar.top+toolbar.bottom)/2)<1,"readout vertically centered");
     await document.fonts.load('12px "MoeB5ius Bank Numerals"');
     assert.ok(document.fonts.check('12px "MoeB5ius Bank Numerals"'));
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
         assert.equal(getComputedStyle(value).fontSize,"12px");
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
    for(const id of ["big5-typing-controls","big5-personal-manage","big5-info"])assert.equal(visible($(id)),false,id);
    for(const id of ["big5-colors","big5-apply"])assert.equal($(id),null,id+' is absent');
    for(const id of ["big5-block-controls","big5-place-preview","big5-cancel-preview"])assert.equal($(id),null,id+" placement UI is absent");
    assert.equal($("big5-picker"),null,"obsolete top glyph row is absent");
    const before=structuredClone(ui.session.snapshot()),focus=document.activeElement,canvases=[...document.querySelectorAll("#ice_color_container canvas")];
    const motions=[],observeMotion=e=>motions.push({trusted:e.isTrusted,prevented:e.defaultPrevented});document.addEventListener("pointermove",observeMotion);
    const glyph=()=>$("big5-fill-hover-code-preview").querySelector("canvas"),rgba=c=>[...c.getContext("2d").getImageData(0,0,c.width,c.height).data];
    const checkGlyph=async(bytes,attrs)=>{await ui.idle();document.documentElement.style.setProperty("--big5-glyph-guide-width","1px");const c=glyph(),want=await ui.session.activeResources().renderer.renderGlyph({bytes,attrs,rendering:ui.session.snapshot().state.rendering});assert.ok(c,"actual renderer glyph is present");assert.equal(c.width,bytes.length*10);assert.equal(c.height,20);assert.deepEqual(rgba(c),rgba(want.canvas),"native glyph pixels retain both literal split attributes");const surround=$("big5-fill-hover-code-preview"),r=surround.getBoundingClientRect(),g=c.getBoundingClientRect();assert.equal(r.width,22);assert.equal(r.height,22);assert.equal(getComputedStyle(surround).backgroundColor,"rgb(0, 0, 0)");assert.equal(getComputedStyle(c).outlineColor,"rgb(176, 232, 255)");assert.equal(getComputedStyle(c).outlineWidth,"1px");assert.ok(Math.abs((r.left+r.right)/2-(g.left+g.right)/2)<.1);};
      const checkSwatches=(fg,bg)=>{for(const [name,index]of [["foreground",fg],["background",bg]]){const swatch=$("big5-fill-hover-"+name+"-preview"),probe=document.createElement("span");probe.style.backgroundColor="#"+ui.session.snapshot().state.rendering.palette[index];document.body.appendChild(probe);assert.equal(getComputedStyle(swatch).backgroundColor,getComputedStyle(probe).backgroundColor);probe.remove();assert.equal(swatch.getBoundingClientRect().width,22);assert.equal(swatch.getBoundingClientRect().height,22);assert.equal(getComputedStyle(swatch).borderTopWidth,"1px");assert.equal(getComputedStyle(swatch).borderTopColor,"rgba(0, 0, 0, 0)",name+" swatch has no visible decorative border");assert.equal(getComputedStyle(swatch).borderRadius,"0px");assert.equal(getComputedStyle(swatch).boxShadow,"none");}};
      for(const [width,expectedHeight] of [[1200,58],[800,58],[533,null]]){
         await ipcRenderer.invoke("fill_test_hover",{width});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
         const layout={toolbar:$('toolbar').getBoundingClientRect(),panel:$('big5-panel').getBoundingClientRect(),fields:$('big5-fill-hover').getBoundingClientRect(),overflow:$('big5-panel').scrollWidth>$('big5-panel').clientWidth};
         assert.ok(Math.abs(layout.toolbar.width-width)<1,`measured toolbar CSS width matches effective width ${width}: ${layout.toolbar.width}`);
         assert.equal(layout.overflow,false,`Fill readout stays reachable at effective width ${width}`);
         assert.ok(layout.fields.left>=layout.toolbar.left&&layout.fields.right<=layout.toolbar.right,`whole readout fits toolbar at ${width}: ${JSON.stringify({fields:layout.fields.toJSON(),toolbar:layout.toolbar.toJSON()})}`);
         if(expectedHeight!==null)assert.equal(layout.toolbar.height,expectedHeight);
          else assert.ok(layout.toolbar.height>=58,"narrow Fill toolbar keeps its compact minimum while allowing whole-field wrapping");
     }
     await ipcRenderer.invoke("fill_test_hover",{width:1280});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     for(const dark of [false,true]){
         await ipcRenderer.invoke("fill_test_hover",{dark});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
         for(const name of ["code","foreground","background"]){
             const ink=getComputedStyle($("big5-fill-hover-"+name)).color,caption=getComputedStyle($("big5-fill-hover-"+name+"-caption")).color;
             assert.equal(ink,caption,name+" value and subdued caption use exactly matching theme ink");
             assert.equal(ink,dark?"rgba(255, 255, 255, 0.45)":"rgba(0, 0, 0, 0.55)",name+" ink remains subdued and theme-appropriate");
         }
         assert.ok($("big5-fill-hover-code").title.includes("encoded bytes"),"code tooltip explains exact encoded-byte meaning");
     }
     await ipcRenderer.invoke("fill_test_hover",{dark:false});
     await move(0);assert.deepEqual(read(),["41","7","0"]);await checkGlyph([65],[{fg:7,bg:0}]);checkSwatches(7,0);await move(1);assert.deepEqual(read(),["A262","12","3"]);await checkGlyph([162,98],[{fg:12,bg:3},{fg:9,bg:5}]);checkSwatches(12,3);const fullGlyph=glyph();await move(2);await ui.idle();assert.deepEqual(read(),["A262","9","5"]);assert.equal(glyph(),fullGlyph,"crossing physical halves reuses identical full-glyph preview");checkSwatches(9,5);
    document.removeEventListener("pointermove",observeMotion);assert.ok(motions.length>=3,"trusted CDP pointer motions reached production artwork");assert.ok(motions.every(e=>e.trusted&&!e.prevented),"hover does not prevent native pointer default");
    assert.deepEqual(ui.session.snapshot(),before,"hover leaves entire session snapshot unchanged");assert.equal(document.activeElement,focus,"hover never steals focus");assert.deepEqual([...document.querySelectorAll("#ice_color_container canvas")],canvases,"hover does not rerender artwork");
     await ok({type:"colors",x:1,y:0,target:"split",attrs:[{fg:2,bg:1},{fg:4,bg:6}]});assert.deepEqual(read(),["A262","4","6"]);await checkGlyph([162,98],[{fg:2,bg:1},{fg:4,bg:6}]);await ok({type:"undo"});assert.deepEqual(read(),["A262","9","5"]);await checkGlyph([162,98],[{fg:12,bg:3},{fg:9,bg:5}]);await ok({type:"redo"});assert.deepEqual(read(),["A262","4","6"]);for(const [type,attrs,want] of [["undo",["9","5"],[{fg:12,bg:3},{fg:9,bg:5}]],["redo",["4","6"],[{fg:2,bg:1},{fg:4,bg:6}]]]){await ipcRenderer.invoke("fill_test_native",{type});await ui.idle();assert.deepEqual(read(),["A262",...attrs],"native history refreshes stationary hover");await checkGlyph([162,98],want);}
    // Alias identity must stay encoded, even when Unicode matches another entry.
    const profile=ui.session.activeResources().profile;
    const faults=require("./freehand-faults");
    await move(-1);const late=faults.gateGlyph();await move(0);await late.entered;await move(1);late.release();await ui.idle();await checkGlyph([162,98],[{fg:2,bg:1},{fg:4,bg:6}]);
    for(const reason of ["leave","tool","blur","chooser","failure"]){await move(-1);const gate=faults.gateGlyph();await move(0);await gate.entered;
        if(reason==="leave")await move(-1);
        if(reason==="tool")tool("select");
        if(reason==="blur")await ipcRenderer.invoke("fill_test_hover",{focus:false});
        if(reason==="chooser"){openChooser(document);assert.ok(document.querySelector("[data-chooser]:not([hidden])").getBoundingClientRect().height>200,"chooser remains usable above compact toolbar");}
        if(reason==="failure")faults.failNextGlyph();
        gate.release();await ui.idle();assert.equal(glyph(),null,"pending preview cannot survive "+reason);
        if(reason==="failure")assert.match($("big5-error").textContent,/preview/i);
        if(reason==="blur")await ipcRenderer.invoke("fill_test_hover",{focus:true});
        if(reason==="chooser")document.querySelector("[data-chooser-cancel]").click();
        tool("fill");await ui.idle();
    }
    console.log("PASS: Fill renderer preview latest-wins and pending leave/tool/blur/chooser/failure retirement");
    const logical=context(ui.session.snapshot()),artworkSize=[$("canvas_container").getBoundingClientRect().width,$("canvas_container").getBoundingClientRect().height];
     for(const name of ["select","stamp","freehand","draw-colorize","eyedropper","line-character","rectangle-colorize","ellipse-character"]){await tool(name);await ui.idle();const toolbar=$("toolbar").getBoundingClientRect();if(name==="select"){assert.equal(bank.dataset.compact,"true","Select opts into compact mode");assert.ok(toolbar.height>=58,name+" compact toolbar retains its minimum height");}else if(["stamp","freehand","draw-colorize","line-character","rectangle-colorize","ellipse-character"].includes(name)){assert.ok(toolbar.height>=58&&toolbar.height<180,name+" uses its migrated compact drawing bar");if(name==="ellipse-character")assert.equal($("big5-ellipse-controls").hidden,false);}else if(["fill","eyedropper"].includes(name)){assert.equal(toolbar.height,58,name+" uses the shared compact toolbar height");}else assert.fail('Unexpected tool '+name);assert.deepEqual(context(ui.session.snapshot()),logical);assert.deepEqual([$("canvas_container").getBoundingClientRect().width,$("canvas_container").getBoundingClientRect().height],artworkSize,"toolbar changes no artwork geometry");}
    await tool("fill");await ui.idle();await move(-1);const managerGate=faults.gateGlyph();await move(0);await managerGate.entered;
    await tool("select");openManager();await new Promise(r=>requestAnimationFrame(r));assert.equal(visible($("big5-personal-manager")),true,"manager opens independently of pending hover renderer");managerGate.release();await ui.idle();assert.equal(glyph(),null);$("big5-personal-manager").querySelector("[data-personal-close]").click();await ui.idle();tool("fill");await ui.idle();
     if(profile.lookup([162,204])){await ok({type:"place",x:4,y:0,bytes:[162,204]});await move(4);assert.equal(read()[0],"A2CC");await checkGlyph([162,204],[{fg:7,bg:0},{fg:7,bg:0}]);await move(5);assert.equal(read()[0],"A2CC");}
     await move(-1);assert.deepEqual(read(),["—","—","—"]);await move(2);assert.equal(read()[0],"A262");
     await ipcRenderer.invoke("fill_test_hover",{focus:false});assert.deepEqual(read(),["—","—","—"],"native window blur clears hover");await ipcRenderer.invoke("fill_test_hover",{focus:true});await move(2);assert.equal(read()[0],"A262",JSON.stringify(lastMove));
    await ok({type:"selectAll"});await ok({type:"beginCopyBlock"});const preview=ui.session.snapshot();await move(3,1);await ui.idle();assert.deepEqual(ui.session.snapshot(),preview,"Fill hover must not reposition clipboard preview");await ok({type:"cancelPreview"});await ok({type:"deselect"});
     tool("select");await ui.idle();assert.equal(bank.dataset.compact,"true","Select opts into compact mode");assert.ok($("toolbar").getBoundingClientRect().height>=58,"Select retains compact toolbar minimum height");assert.equal($("big5-bank-host"),bank);assert.equal(visible(bank),true);tool("fill");await ui.idle();assert.deepEqual(read(),["—","—","—"]);
    await move(2);await ipcRenderer.invoke("fill_test_native",{type:"open",kind:"project",path:"/tmp/opencode/fill-hover-missing.mb5"});await ui.idle();assert.deepEqual(read(),["—","—","—"]);assert.equal(visible($("big5-error")),true);assert.ok($("big5-error").textContent);
     await move(2);await ui.handleCommand({type:"actualSize"});await ui.handleCommand({type:"zoomIn"});$("viewport").scrollTop=20;$("viewport").scrollLeft=10;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await move(2,4);assert.deepEqual(read(),["A262","7","0"]);await ui.handleCommand({type:"actualSize"});$("viewport").scrollTop=0;$("viewport").scrollLeft=0;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     await ipcRenderer.invoke("fill_test_hover",{zoom:1.5});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));assert.ok($("big5-fill-hover").getBoundingClientRect().right<=$("toolbar").getBoundingClientRect().right);assert.equal($("big5-panel").scrollWidth<=$("big5-panel").clientWidth,true,"150% browser zoom keeps Fill fields reachable");await ipcRenderer.invoke("fill_test_hover",{zoom:1});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    tool("select");await ui.idle();openChooser(document);tool("fill");await ui.idle();assert.equal(visible(document.querySelector("[data-chooser-cancel]")),true,"modal recovery remains visible");assert.deepEqual(read(),["—","—","—"]);document.querySelector("[data-chooser-cancel]").click();await ui.idle();
    // Restore blank document through genuine open so existing fill oracles remain independent.
    tool("fill");await ui.idle();await move(-1);const epochGate=faults.gateGlyph();await move(0);await epochGate.entered;
    const state=require("../../app/big5/model").createBlank({columns:80,rows:23,profile,rendering:ui.session.snapshot().state.rendering}),file=path.join(require("@electron/remote").app.getPath("userData"),"hover-reset.mb5");fs.writeFileSync(file,JSON.stringify({format:"moeB5ius-experiment",version:2,state}));await ok({type:"open",path:file,kind:"project",confirm:async()=>"discard"});epochGate.release();await ui.idle();assert.deepEqual(read(),["—","—","—"]);assert.equal(glyph(),null,"pending old epoch cannot revive preview");
    tool("fill");await ui.idle();const retiredPreview=$("big5-fill-hover-code-preview"),retireGate=faults.gateGlyph();await move(0);await retireGate.entered;
    const retiredBank=$("big5-bank-host"),blocked=structuredClone(state);blocked.rendering.fontHash="0".repeat(64);const blockedFile=file.replace(".mb5","-blocked.mb5");fs.writeFileSync(blockedFile,JSON.stringify({format:"moeB5ius-experiment",version:2,state:blocked}));await ok({type:"open",path:blockedFile,kind:"project"});retireGate.release();await ui.idle();assert.equal(retiredPreview.querySelector("canvas"),null,"late resource completion cannot paint retired panel");assert.ok(ui.session.snapshot().blockedReasons.length);await move(0);assert.deepEqual(read(),["—","—","—"]);assert.ok(visible($("big5-info")),"blocked resource warning remains accessible");assert.equal(retiredBank.isConnected,false,"resource retirement removes old panel");await ok({type:"open",path:file,kind:"project"});assert.deepEqual(read(),["—","—","—"]);
     tool("fill");await ui.idle();await move(0);assert.equal(read()[0],"20");
    // A trusted composition start is unsupported input, not an IME support claim.
    // Chromium does not emit compositionend after our guarded sink rejects this
    // CDP composition, so the harness retires this dedicated window afterward.
    await ipcRenderer.invoke("fill_test_hover",{composition:"a"});await ui.idle();assert.deepEqual(read(),["—","—","—"]);await ipcRenderer.invoke("fill_test_hover",{composition:""});await move(2);assert.deepEqual(read(),["—","—","—"],"hover cannot clear composition quarantine");assert.ok(visible($("big5-notifications")));
    await ok({type:"close",confirm:async()=>"discard"});assert.equal(ui.session.snapshot().closed,true);await move(0);assert.deepEqual(read(),["—","—","—"],"closed documents reject later hover");
    document.removeEventListener("pointermove",traceMotion);
    console.log("PASS: Fill trusted CDP hover three read-only fields/exact bytes/split physical attrs/no session or focus or canvas mutation/stationary edit Undo Redo/outside/tool/modal/departure reset/zoom");
}
module.exports={interactions,authentic,reopen,hover,visibleProof};
