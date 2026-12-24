const {app,BrowserWindow,ipcMain}=require("electron"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
require("../../app/big5/runtime").configureSoftwareRuntime(app);app.setAppPath(path.resolve(__dirname,"../.."));
app.setPath("userData",fs.mkdtempSync("/tmp/opencode/colour-fill-"));
const args=process.argv.slice(2),hoverOnly=args.includes("--hover-only"),configArgs=args.filter(arg=>arg!=="--hover-only");assert.ok(configArgs.length===0||configArgs.length===2&&configArgs[0]==="--config");
const configPath=path.resolve(configArgs[1]||process.env.MOEB5_LOCAL_CONFIG);
const watchdog=setTimeout(()=>{console.error("Fill timeout; STOP, no retry");app.exit(1);},120000);
let completed=false;app.on("before-quit",event=>{if(!completed)event.preventDefault();});
app.whenReady().then(async()=>{
    const Module=require("node:module"),load=Module._load;
    Module._load=function(request,parent,...args){const result=load.call(this,request,parent,...args);if(request!=="electron"||parent?.filename!==path.resolve("app/window.js"))return result;
        return {...result,BrowserWindow:class extends BrowserWindow{constructor(options){super({...options,webPreferences:{...options.webPreferences,preload:path.resolve(__dirname,"freehand-fault-preload.js")}});}}};};
    let main;try{main=require("../../app/moebius");}finally{Module._load=load;}
    const owned=new Set();
    const finish=async mode=>{for(const win of [...owned]){if(!win.isDestroyed()){const closed=new Promise(resolve=>win.once("closed",resolve));win.destroy();await closed;}owned.delete(win);}completed=true;console.log(`PASS: Fill ${mode} mode complete`);clearTimeout(watchdog);app.quit();};
    const create=async()=>{const win=await main.new_document_window({backend:"big5",configPath});owned.add(win);win.focus();win.webContents.on("console-message",(event,level,message)=>{if(message.startsWith("PASS:"))console.log(message);});return win;};
    for(const [channel,handler] of [["fill_test_pointer",(sender,input)=>sender.sendInputEvent(input)],["fill_test_native",(sender,cmd)=>sender.send("big5_command",cmd)]])ipcMain.handle(channel,async(event,input)=>{
        assert.ok(owned.has(BrowserWindow.fromWebContents(event.sender)));assert.equal(event.senderFrame,event.sender.mainFrame);
        if(channel==="fill_test_pointer")assert.equal(BrowserWindow.fromWebContents(event.sender).isFocused(),true);handler(event.sender,input);await event.sender.executeJavaScript("void 0");
    });
    const invoke=(win,method,args)=>win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname,"fill-tests.js"))})[${JSON.stringify(method)}](${JSON.stringify(args)})`);
    const close=async win=>{const done=new Promise(r=>win.once("closed",r));win.close();await done;owned.delete(win);};
    const keeper=await create();
    const identity=await keeper.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready.then(ui=>({profileHash:ui.session.snapshot().state.profileHash,rendering:ui.session.snapshot().state.rendering}))`);
    assert.equal(identity.profileHash,JSON.parse(fs.readFileSync(configPath)).profileHash);assert.equal(identity.rendering.fontHash,"fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2");assert.equal(identity.rendering.faceIndex,0);assert.equal(identity.rendering.runtimeFingerprint,"linux-electron-45.8.2-chrome-156.0.8078.159-software");console.log(`PASS: Fill pinned resource identity ${JSON.stringify(identity)}`);
    const config=JSON.parse(fs.readFileSync(configPath));assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.resolve(path.dirname(configPath),config.fontPath))).digest("hex"),config.fontHash);
    assert.equal(identity.rendering.cellWidth,10);assert.equal(identity.rendering.cellHeight,20);assert.deepEqual(identity.rendering.palette,require("../big5/helpers").palette);
    ipcMain.handle("fill_test_hover",async(event,{x,y,composition,focus,dark,width,zoom})=>{
        const win=BrowserWindow.fromWebContents(event.sender);
        assert.ok(owned.has(win));assert.equal(event.senderFrame,event.sender.mainFrame);
        if(dark!==undefined){ await event.sender.executeJavaScript(`document.body.classList.toggle('dark',${!!dark})`);return; }
        if(width!==undefined){ const win=BrowserWindow.fromWebContents(event.sender);win.setContentSize(Number(width)+348,900);return; }
        if(zoom!==undefined){event.sender.setZoomFactor(Number(zoom));return;}
        if(focus!==undefined){
            const settled=win.isFocused()===focus?Promise.resolve():new Promise(resolve=>win.once(focus?"focus":"blur",resolve));
            if(focus)win.focus();else win.blur();await settled;
            // Refocus also emits native motion at the desktop pointer position.
            // Let it settle before injecting the next deliberate CDP movement.
            // A blurred renderer can suspend rAF; fence its event delivery only.
            await event.sender.executeJavaScript(focus?"new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))":"void 0");
            return;
        }
        const contents=event.sender;if(!contents.debugger.isAttached())contents.debugger.attach("1.3");
        if(composition!==undefined)await contents.debugger.sendCommand("Input.imeSetComposition",{text:composition,selectionStart:0,selectionEnd:composition.length});
        else await contents.debugger.sendCommand("Input.dispatchMouseEvent",{type:"mouseMoved",x,y});
    });
    if(process.env.MOEB5_FILL_ACCEPTANCE==="1"){
        const artifacts=path.resolve(process.env.MOEB5_FILL_ARTIFACTS||".superpowers/sdd/2026-10-29-fill-acceptance/artifacts");fs.mkdirSync(artifacts,{recursive:true});
        const result=await keeper.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname,"fill-acceptance-tests.js"))}).run(${JSON.stringify({artifacts})})`);
        console.log(`PASS: Fill acceptance complete ${JSON.stringify(result)}`);await finish("acceptance");return;
    }
    if(process.env.MOEB5_FILL_PROOF==="1"){
        const artifacts=path.resolve(process.env.MOEB5_FILL_ARTIFACTS||".superpowers/sdd/2026-10-28-visible-colour-fill/proof");fs.mkdirSync(artifacts,{recursive:true});
        const result=await invoke(keeper,"visibleProof",{artifacts,userDemo:process.env.MOEB5_FILL_USER_DEMO||null});
        fs.writeFileSync(path.join(artifacts,"visible-fill-demo.png"),(await keeper.webContents.capturePage()).toPNG());
        console.log(`PASS: visible Fill proof complete ${JSON.stringify({file:result.file,profileHash:result.state.profileHash})}`);
        await finish("proof");return;
    }
    const hoverWindow=hoverOnly?keeper:await create();await invoke(hoverWindow,"hover");if(hoverOnly){await finish("hover-only");return;}hoverWindow.destroy();owned.delete(hoverWindow);keeper.focus();
    await invoke(keeper,"interactions");
    const manifest=JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json")),hash=file=>crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
    for(const id of ["B5-0021","B5-0012"]){const r=manifest.files.find(r=>r.sample_id===id),rawPath=path.resolve(".local-corpus/intake",r.relative_path),file=path.join(app.getPath("userData"),`${id}.mb5`);assert.equal(hash(rawPath),r.sha256_before);
        const first=await create(),expected=await invoke(first,"authentic",{rawPath,file,id});await close(first);const second=await create(),saved=await invoke(second,"authentic",{rawPath,file,id,expected,continued:true});await close(second);const last=await create();await invoke(last,"reopen",{file,expected:saved});await close(last);assert.equal(hash(rawPath),r.sha256_before);console.log(`PASS: Fill ${id} genuine two Close/reopen cycles/continued editing and raw SHA256 ${r.sha256_before}`);
    }
    await finish("full");
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
