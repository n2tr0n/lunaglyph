const {app,BrowserWindow,ipcMain}=require("electron"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
require("../../app/big5/runtime").configureSoftwareRuntime(app);app.setAppPath(path.resolve(__dirname,"../.."));
app.setPath("userData",fs.mkdtempSync("/tmp/opencode/eyedropper-"));
const args=process.argv.slice(2);assert.ok(args.length===0||args.length===2&&args[0]==="--config");
const configPath=path.resolve(args[1]||process.env.MOEB5_LOCAL_CONFIG);
const watchdog=setTimeout(()=>{console.error("Eyedropper timeout; STOP, no retry");app.exit(1);},120000);
app.whenReady().then(async()=>{
    const Module=require("node:module"),load=Module._load;
    Module._load=function(request,parent,...args){const result=load.call(this,request,parent,...args);if(request!=="electron"||parent?.filename!==path.resolve("app/window.js"))return result;
        return {...result,BrowserWindow:class extends BrowserWindow{constructor(options){super({...options,webPreferences:{...options.webPreferences,preload:path.resolve(__dirname,"freehand-fault-preload.js")}});}}};};
    let main;try{main=require("../../app/moebius");}finally{Module._load=load;}
    const win=await main.new_document_window({backend:"big5",configPath});win.focus();
    win.webContents.on("console-message",(event,level,message)=>{if(message.startsWith("PASS:")||message.startsWith("FIXTURE:"))console.log(message);});
    ipcMain.handle("eyedropper_test_pointer",async(event,input)=>{assert.equal(event.sender,win.webContents);assert.equal(event.senderFrame,event.sender.mainFrame);assert.equal(win.isFocused(),true);event.sender.sendInputEvent(input);await event.sender.executeJavaScript("void 0");});
    ipcMain.handle("eyedropper_test_native",async(event,command)=>{assert.equal(event.sender,win.webContents);assert.equal(event.senderFrame,event.sender.mainFrame);event.sender.send("big5_command",command);await event.sender.executeJavaScript("void 0");});
    ipcMain.handle("eyedropper_test_focus",async(event,focused)=>{assert.equal(event.sender,win.webContents);if(focused)win.focus();else win.blur();await event.sender.executeJavaScript("void 0");});
    ipcMain.handle('eyedropper_test_pixels',async(event,points)=>{
        assert.equal(event.sender,win.webContents);assert.equal(event.senderFrame,win.webContents.mainFrame);
        const debuggerClient=win.webContents.debugger;
        debuggerClient.attach('1.3');
        try{
            const captured=await debuggerClient.sendCommand('Page.captureScreenshot',{format:'png',fromSurface:true});
            const image=require('electron').nativeImage.createFromBuffer(Buffer.from(captured.data,'base64')),size=image.getSize(),bitmap=image.toBitmap();
            return points.map(({x,y})=>{const i=(Math.round(y)*size.width+Math.round(x))*4;return [bitmap[i+2],bitmap[i+1],bitmap[i]];});
        }finally{debuggerClient.detach();}
    });
    let heldDialog;
    ipcMain.handle('eyedropper_test_dialog',async(event,action)=>{
        assert.equal(event.sender,win.webContents);
        const dialog=require('electron').dialog;
        if(action==='arm'){
            assert.equal(heldDialog,undefined);let enter,release;
            const entered=new Promise(r=>{enter=r;}),wait=new Promise(r=>{release=r;});
            heldDialog={original:dialog.showSaveDialog,entered,release};
            dialog.showSaveDialog=async()=>{enter();await wait;return {canceled:true};};
        }else if(action==='entered')await heldDialog.entered;
        else if(action==='release'){dialog.showSaveDialog=heldDialog.original;heldDialog.release();heldDialog=undefined;}
        else assert.fail('unknown dialog action');
    });
    const identity=await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready.then(ui=>({profileHash:ui.session.snapshot().state.profileHash,rendering:ui.session.snapshot().state.rendering}))`);
    assert.equal(identity.profileHash,JSON.parse(fs.readFileSync(configPath)).profileHash);
    assert.equal(identity.rendering.fontHash,"fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2");assert.equal(identity.rendering.faceIndex,0);
    assert.equal(identity.rendering.runtimeFingerprint,"linux-electron-45.8.2-chrome-156.0.8078.159-software");console.log(`PASS: Eyedropper pinned resource identity ${JSON.stringify(identity)}`);
    const manifest=JSON.parse(fs.readFileSync(".local-corpus/intake-manifest.json"));
    const fixtures=["B5-0021","B5-0012"].map(id=>{const r=manifest.files.find(r=>r.sample_id===id);return {id,path:path.resolve(".local-corpus/intake",r.relative_path),hash:r.sha256_before};});
    const hash=file=>crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");for(const f of fixtures)assert.equal(hash(f.path),f.hash);
    await win.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname,"eyedropper-tests.js"))}).run(${JSON.stringify(fixtures)})`);
    for(const f of fixtures)assert.equal(hash(f.path),f.hash);console.log("PASS: Eyedropper authentic original source hashes unchanged");
    win.destroy();clearTimeout(watchdog);app.quit();
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
