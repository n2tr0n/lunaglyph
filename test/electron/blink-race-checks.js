const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const gateScript = `(()=>{const original=Promise.resolve;let release;const promise=new Promise(r=>release=r);window.__blinkRaceGate={entered:false,release};Promise.resolve=function(value){if(new Error().stack.includes('/app/big5/renderer.js')){Promise.resolve=original;window.__blinkRaceGate.entered=true;return promise;}return original.call(Promise,value);};return true;})()`;

// Gate only the real renderer's asynchronous scheduling yield. Rasterization,
// controller/input/session queues and paired canvases remain production code.
async function run(win, controller, dir) {
    const js = code => win.webContents.executeJavaScript(code);
    const idle = () => js(`${controller}.then(ui=>ui.idle())`);
    const state = () => js(`${controller}.then(ui=>ui.session.snapshot().state)`);
    const frame = () => js("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))");
    const command = async code => { const result = await js(`${controller}.then(ui=>ui.command(${code})).then(r=>({ok:r.ok,error:r.error,canceled:r.canceled}))`); assert.equal(result.ok,true,JSON.stringify(result)); await idle(); return result; };
    const click = async selector => {
        const p = await js(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n||n.disabled)return null;const r=n.getBoundingClientRect();return{x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}})()`);
        assert.ok(p,selector);
        for(const type of ["mouseDown","mouseUp"])win.webContents.sendInputEvent({type,...p,button:"left",clickCount:1});
        await frame();
    };
    const pointer = async (type,x) => {
        const p = await js(`(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return{x:r.x+${x}*10+5,y:r.y+25}})()`);
        win.webContents.sendInputEvent({type,...p,button:"left",clickCount:1,...(type==="mouseMove"?{modifiers:["leftButtonDown"]}:{})});await frame();
    };
    const arm = () => js(gateScript);
    const entered = () => js(`(async()=>{for(let i=0;i<100;i++){if(window.__blinkRaceGate.entered)return true;await new Promise(r=>setTimeout(r,10));}throw Error('real renderer gate was not entered');})()`);
    const release = () => js("window.__blinkRaceGate.release();true");
    const pairMatches = () => js(`${controller}.then(async ui=>{const s=ui.session.snapshot().state,r=await ui.session.activeResources().renderer.render(s);for(const [id,canvases]of [['ice_color_container',r.canvases],['blink_off_container',r.hiddenCanvases||[]]]){const nodes=[...document.getElementById(id).querySelectorAll('canvas')];if(nodes.length!==canvases.length)return false;for(let i=0;i<nodes.length;i++){const a=nodes[i],b=canvases[i];if(a.width!==b.width||a.height!==b.height||!Buffer.from(a.getContext('2d').getImageData(0,0,a.width,a.height).data).equals(Buffer.from(b.getContext('2d').getImageData(0,0,b.width,b.height).data)))return false;}}return true;})`);
    const plain=path.join(dir,"race-plain.ans");fs.writeFileSync(plain,"A");
    await command(JSON.stringify({type:"open",kind:"ansi",path:plain}));
    for(const x of [0,1,2])await command(JSON.stringify({type:"place",x,y:1,bytes:[65],attrs:[{fg:14,bg:4}]}));
    await click("#big5-tool-draw");await idle();await click("#big5-draw-blink");await idle();
    const before=await state();
    await arm();await pointer("mouseDown",0);await entered();await pointer("mouseMove",1);
    // Both requests occur while begin is still rendering. Returning to the
    // already selected mode invalidates the older tool intent, not the stroke's
    // retired input ownership. No idle wait is permitted before releasing it.
    await click("#big5-draw-colorize");await click("#big5-draw-blink");
    await release();await idle();await pointer("mouseMove",2);await pointer("mouseUp",2);await idle();
    const prefix=structuredClone(before);prefix.cells[80].blink=true;prefix.cells[81].blink=true;
    assert.deepEqual(await state(),prefix,"delayed begin/tool round-trip retains queued prefix, never rearms late movement");
    assert.equal(await pairMatches(),true,"both displayed phases belong to the completed revision");
    await command("{type:'undo'}");assert.deepEqual(await state(),before);

    // Undo arrives while the begin render is held; it must drain the one stroke
    // and restore both phase collections, not just restore the model.
    await arm();await pointer("mouseDown",0);await entered();
    await js(`${controller}.then(ui=>{window.__blinkRaceUndo=ui.command({type:'undo'});return true;})`);
    await release();await js("window.__blinkRaceUndo.then(r=>{if(!r.ok)throw Error(r.error.message);return true;})");await idle();await pointer("mouseUp",0);
    assert.deepEqual(await state(),before);assert.equal(await pairMatches(),true);

    // A canceled close keeps the valid paired art and later editing available.
    await pointer("mouseDown",0);await pointer("mouseUp",0);await idle();const marked=await state();
    const canceled=await command("{type:'close',confirm:async()=> 'cancel'}");assert.equal(canceled.canceled,true);
    assert.deepEqual(await state(),marked);assert.equal(await pairMatches(),true);

    // Selection/paste candidate cancellation restores both committed phases.
    await command("{type:'selectRectangle',anchor:{x:0,y:1},focus:{x:1,y:1}}");
    await command("{type:'copySelection'}");await command("{type:'beginPaste'}");await command("{type:'positionPreview',x:4,y:1}");
    await command("{type:'cancelPreview'}");assert.deepEqual(await state(),marked);assert.equal(await pairMatches(),true);
    await command("{type:'deselect'}");

    // A replacement waiting on a real render must leave no old hidden image or
    // timer callback attached after the clean replacement wins.
    await arm();await js(`${controller}.then(ui=>{window.__blinkRaceEdit=ui.command({type:'colors',x:0,y:1,target:'whole',fg:13});return true;})`);await entered();
    await js(`${controller}.then(ui=>{window.__blinkRaceOpen=ui.command({type:'open',kind:'ansi',path:${JSON.stringify(plain)},confirm:async()=> 'discard'});return true;})`);
    await release();await js("Promise.all([window.__blinkRaceEdit,window.__blinkRaceOpen]).then(results=>{if(results.some(r=>!r.ok))throw Error(JSON.stringify(results));return true;})");await idle();
    assert.equal((await state()).cells.some(cell=>cell.blink),false);assert.equal(await pairMatches(),true);
    console.log("PASS delayed real raster/input tool round-trip, retained-prefix history, delayed Undo/replacement, canceled close and paired preview cancellation");
}
async function recovery(main,controller,dir,seed) {
    const original=path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json");
    const config=JSON.parse(fs.readFileSync(original));
    for(const key of ["profilePath","fontPath"])config[key]=path.resolve(path.dirname(original),config[key]);
    config.resourceConfigPaths=[];
    const configPath=path.join(dir,"recovery-config.json");fs.writeFileSync(configPath,JSON.stringify(config));
    const shipped=path.resolve("app/big5/data/default-config.json");
    const full=await require("../../app/big5/profile-config").loadLocalConfig(shipped);
    seed=structuredClone(seed);seed.profileId=full.profile.id;seed.profileHash=full.profile.fingerprint;
    seed.source.importProfileId=full.profile.id;seed.cells[0].blink=true;
    const project=path.join(dir,"recover-blink.mb5");fs.writeFileSync(project,require("../../app/big5/project").encodeProject(seed,full.profile));
    const win=await main.new_document_window({backend:"big5",configPath});
    const js=code=>win.webContents.executeJavaScript(code);
    try {
        await js(`${controller}.then(ui=>ui.idle())`);
        assert.equal(await js(`${controller}.then(ui=>ui.command(${JSON.stringify({type:"open",kind:"project",path:project})})).then(r=>r.ok)`),true);
        const blocked=await js(`${controller}.then(ui=>ui.session.snapshot())`);
        assert.ok(blocked.blockedReasons.includes("PROFILE_UNAVAILABLE"));assert.deepEqual(blocked.state,seed);
        assert.equal(await js("document.querySelectorAll('#ice_color_container canvas,#blink_off_container canvas').length"),0);
        const resourcePath=path.resolve("app/big5/resource-bundle.js");
        // Resolve the real exact bundle first; the held yield belongs to its
        // renderer, not to font acquisition or an alternate test rasterizer.
        await js(`(async()=>{window.__blinkRecoveredBundle=await require(${JSON.stringify(resourcePath)}).loadResourceBundle(${JSON.stringify(shipped)});return true;})()`);
        await js(gateScript);
        await js(`${controller}.then(ui=>{window.__blinkRecovery=ui.command({type:'resolveResources',bundle:window.__blinkRecoveredBundle});return true;})`);
        await js(`(async()=>{for(let i=0;i<100;i++){if(window.__blinkRaceGate.entered)return true;await new Promise(r=>setTimeout(r,10));}throw Error('recovery render gate not entered');})()`);
        assert.equal(await js("document.querySelectorAll('#ice_color_container canvas,#blink_off_container canvas').length"),0,"blocked artwork remains absent while recovery phases are pending");
        await js("window.__blinkRaceGate.release();true");
        assert.equal(await js("window.__blinkRecovery.then(r=>r.ok)"),true);await js(`${controller}.then(ui=>ui.idle())`);
        const recovered=await js(`${controller}.then(ui=>ui.session.snapshot())`);
        assert.deepEqual(recovered.blockedReasons,[]);assert.deepEqual(recovered.state,seed);assert.equal(recovered.dirty,false);
        assert.deepEqual(await js("['ice_color_container','blink_off_container'].map(id=>document.getElementById(id).querySelectorAll('canvas').length)"),[1,1]);
        console.log("PASS real exact-resource recovery retains blink and atomically installs paired canvases after delayed raster");
    } finally {win.destroy();}
}
module.exports={run,recovery};
