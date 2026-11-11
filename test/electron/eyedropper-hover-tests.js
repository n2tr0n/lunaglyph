const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{ipcRenderer}=require('electron');
const {selectTool}=require('./tool-controls'),{openChooser}=require('./chooser-controls');
// Catches Fill-only hover admission, physical-half order loss, Unicode alias
// substitution, stale async publication/warnings, and dishonest cursor ownership.
async function run(ui) {
    const $=id=>document.getElementById(id),faults=require('./freehand-faults');
    const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const ok=async cmd=>{const r=await ui.command(cmd);assert.equal(r.ok,true,JSON.stringify(r));return r;};
    const tool=async name=>{await selectTool(name);await ui.idle();};
    const read=()=>['code','foreground','background'].map(k=>$('big5-eyedropper-'+k+'-value').textContent);
    const glyph=()=>$('big5-eyedropper-code-glyph').querySelector('canvas');
    const cursor=()=>getComputedStyle($('canvas_container')).cursor;
    let fillCursor;
    const plus=()=>{const viewport=getComputedStyle($('viewport')).cursor;assert.match(viewport,/crosshair\.png.*1dppx.*crosshair_2x\.png.*2dppx\) 15 15, crosshair/,'Fill plus uses both resolutions and its 15,15 hotspot: '+viewport);assert.equal(cursor(),fillCursor,'Eyedropper reuses the actual Fill plus cursor');};
    const move=async(x,y=0,idle=true)=>{const s=ui.session.snapshot(),r=$('canvas_container').getBoundingClientRect();await ipcRenderer.invoke('eyedropper_test_pointer',{type:'mouseMove',x:Math.round(r.left+(x+.5)*r.width/s.state.columns),y:Math.round(r.top+(y+.5)*r.height/s.state.rows)});await frame();if(idle)await ui.idle();};
    const pixels=c=>[...c.getContext('2d').getImageData(0,0,c.width,c.height).data];
    const checkGlyph=async(bytes,attrs)=>{await ui.idle();const c=glyph(),want=await ui.session.activeResources().renderer.renderGlyph({bytes,attrs,rendering:ui.session.snapshot().state.rendering});assert.ok(c,'hover renders a native full glyph');assert.deepEqual([c.width,c.height],[bytes.length*10,20]);assert.deepEqual(pixels(c),pixels(want.canvas),'full glyph retains exact split pixels');const r=c.getBoundingClientRect(),w=$('big5-eyedropper-code-glyph').getBoundingClientRect();assert.deepEqual([r.width,r.height],[bytes.length*10,20]);assert.deepEqual([w.width,w.height],[22,22]);assert.ok(Math.abs((r.left+r.right)-(w.left+w.right))<.2,'native glyph centered in well');};
    const checkWells=(attrs)=>{const [left,right=left]=attrs;for(const [name,k]of [['foreground','fg'],['background','bg']]){const w=$('big5-eyedropper-'+name+'-colour'),style=getComputedStyle(w),palette=ui.session.snapshot().state.rendering.palette;const color=i=>{const p=document.createElement('span');p.style.backgroundColor='#'+palette[i];document.body.appendChild(p);const c=getComputedStyle(p).backgroundColor;p.remove();return c;};if(left[k]===right[k]){assert.equal(style.backgroundImage,'none',name+' uniform channel has no split');assert.equal(style.backgroundColor,color(left[k]));}else{assert.match(style.backgroundImage,/linear-gradient\(to right/);assert.ok(style.backgroundImage.includes(color(left[k]))&&style.backgroundImage.includes(color(right[k])),'physical left/right palette colours');assert.match(style.backgroundImage,/50%/);}assert.deepEqual([w.getBoundingClientRect().width,w.getBoundingClientRect().height],[22,22]);}};
    const checkWellPixels=async expected=>{await frame();const points=['foreground','background'].flatMap(name=>{const r=$('big5-eyedropper-'+name+'-colour').getBoundingClientRect();return [{x:r.left+5,y:r.top+11},{x:r.right-5,y:r.top+11}];});assert.deepEqual(await ipcRenderer.invoke('eyedropper_test_pixels',points),expected,'composited well pixels retain physical left/right channel colours');};
    await ok({type:'place',x:0,y:0,bytes:[65],attrs:[{fg:6,bg:3}]});
    await ok({type:'place',x:2,y:0,bytes:[162,98],attrs:[{fg:9,bg:4},{fg:14,bg:2}]});
     await tool('fill');fillCursor=cursor();await tool('eyedropper');await move(-1);assert.deepEqual(read(),['—','—','—']);plus();
    const before=structuredClone(ui.session.snapshot()),focus=document.activeElement,canvases=[...document.querySelectorAll('#ice_color_container canvas')];
    const controls=[...document.querySelectorAll('#big5-panel input,#big5-panel select,#big5-typing-palette button')].map(n=>[n.value,n.checked,n.getAttribute('aria-pressed')]);
    const motions=[],observe=e=>motions.push({trusted:e.isTrusted,prevented:e.defaultPrevented});document.addEventListener('pointermove',observe);
     await move(0);assert.deepEqual(read(),['41','6','3']);plus();await checkGlyph([65],[{fg:6,bg:3}]);checkWells([{fg:6,bg:3}]);
    await move(2);assert.deepEqual(read(),['A262','9 / 14','4 / 2']);await checkGlyph([162,98],[{fg:9,bg:4},{fg:14,bg:2}]);checkWells([{fg:9,bg:4},{fg:14,bg:2}]);const full=glyph();await move(3);assert.deepEqual(read(),['A262','9 / 14','4 / 2']);assert.equal(glyph(),full,'crossing halves reuses the same whole glyph');
    await checkWellPixels([[255,0,0],[0,255,255],[0,0,128],[0,128,0]]);
    document.removeEventListener('pointermove',observe);assert.ok(motions.length>=3&&motions.every(e=>e.trusted&&!e.prevented),'trusted hover never prevents pointer default');assert.deepEqual(ui.session.snapshot(),before);assert.equal(document.activeElement,focus);assert.deepEqual([...document.querySelectorAll('#ice_color_container canvas')],canvases);assert.deepEqual([...document.querySelectorAll('#big5-panel input,#big5-panel select,#big5-typing-palette button')].map(n=>[n.value,n.checked,n.getAttribute('aria-pressed')]),controls,'hover leaves sidebar/right/Split/masks unchanged');
    for(const [attrs,want]of [[[{fg:9,bg:4},{fg:14,bg:4}],['A262','9 / 14','4']],[[{fg:9,bg:4},{fg:9,bg:2}],['A262','9','4 / 2']],[[{fg:9,bg:4},{fg:9,bg:4}],['A262','9','4']]]){await ok({type:'colors',x:2,y:0,target:'split',attrs});assert.deepEqual(read(),want,'stationary hover refreshes per-channel readout');checkWells(attrs);await checkGlyph([162,98],attrs);}
    await checkWellPixels([[255,0,0],[255,0,0],[0,0,128],[0,0,128]]);
    for(const [type,want]of [['undo',['A262','9','4 / 2']],['redo',['A262','9','4']]]){await ipcRenderer.invoke('eyedropper_test_native',{type});await ui.idle();assert.deepEqual(read(),want,'native history refreshes stationary hover');}
    if(ui.session.activeResources().profile.lookup([162,204])){await ok({type:'place',x:5,y:0,bytes:[162,204]});for(const x of [5,6]){await move(x);assert.equal(read()[0],'A2CC','alias is not canonicalized to A451');}await checkGlyph([162,204],[{fg:7,bg:0},{fg:7,bg:0}]);}
    await move(-1);const late=faults.gateGlyph();await move(0,0,false);await late.entered;await move(2,0,false);late.release();await ui.idle();assert.equal(read()[0],'A262');await checkGlyph([162,98],[{fg:9,bg:4},{fg:9,bg:4}]);
    for(const reason of ['leave','tool','blur','chooser','settings','failure']){
        await move(-1);const gate=faults.gateGlyph();await move(0,0,false);await gate.entered;
        if(reason==='leave')await move(-1,0,false);
        if(reason==='tool')await selectTool('select',{requestOnly:true});
        if(reason==='blur')await ipcRenderer.invoke('eyedropper_test_focus',false);
        if(reason==='chooser')openChooser(document);
        if(reason==='settings'){await ui.command({type:'showSettings'});for(let i=0;i<100&&!$('big5-settings-modal');i++)await frame();assert.ok($('big5-settings-modal'));}
        if(reason==='failure')faults.failNextGlyph();
        const warnings=$('big5-notifications').textContent;
        gate.release(reason==='failure'?undefined:Error('Retired preview must not warn'));await ui.idle();assert.equal(glyph(),null,'late glyph retired by '+reason);
        if(reason==='failure'){assert.deepEqual(read(),['41','6','3'],'render failure preserves accurate values');checkWells([{fg:6,bg:3}]);assert.match($('big5-notifications').textContent,/Glyph preview unavailable/);plus();}
        else{assert.deepEqual(read(),['—','—','—']);assert.equal($('big5-notifications').textContent,warnings,'retired work cannot warn');}
        if(reason==='blur')await ipcRenderer.invoke('eyedropper_test_focus',true);
        if(reason==='chooser')document.querySelector('[data-chooser-cancel]').click();
        if(reason==='settings'){$('big5-settings-modal').querySelector('[data-settings-close]').click();for(let i=0;i<100&&$('big5-settings-modal');i++)await frame();assert.equal($('big5-settings-modal'),null);}
        await tool('eyedropper');
    }
    console.log('PASS: Eyedropper trusted exact-byte/pair/channel-well/native-glyph hover, no mutation, history, latest-wins, lifecycle and current failure');
    await move(2);await ipcRenderer.invoke('eyedropper_test_dialog','arm');
    const dialog=ui.handleCommand({type:'exportPng'});
    await ipcRenderer.invoke('eyedropper_test_dialog','entered');
     try{assert.deepEqual(read(),['—','—','—'],'native dialog immediately clears stationary hover');plus();await move(0);assert.deepEqual(read(),['—','—','—'],'native dialog rejects new hover');plus();}
    finally{await ipcRenderer.invoke('eyedropper_test_dialog','release');await dialog;}
     plus();assert.deepEqual(read(),['—','—','—'],'canceling native dialog does not revive retired hover');
    // Real document and resource replacement while a glyph request is suspended.
    const resources=ui.session.activeResources(),state=require('../../app/big5/model').createBlank({columns:80,rows:23,profile:resources.profile,rendering:resources.rendering});
    const file=path.join(require('@electron/remote').app.getPath('userData'),'eyedropper-hover-reset.mb5');fs.writeFileSync(file,JSON.stringify({format:'moeB5ius-experiment',version:2,state}));
     await move(-1);const epoch=faults.gateGlyph();await move(0,0,false);await epoch.entered;await ok({type:'open',path:file,kind:'project',confirm:async()=>'discard'});epoch.release();await ui.idle();assert.deepEqual(read(),['—','—','—']);assert.equal(glyph(),null);plus();
    await tool('eyedropper');await move(-1);const retire=faults.gateGlyph(),old=$('big5-eyedropper-code-glyph');await move(0,0,false);await retire.entered;
     const blocked=structuredClone(state);blocked.rendering.fontHash='0'.repeat(64);const blockedFile=file.replace('.mb5','-blocked.mb5');fs.writeFileSync(blockedFile,JSON.stringify({format:'moeB5ius-experiment',version:2,state:blocked}));await ok({type:'open',path:blockedFile,kind:'project'});retire.release();await ui.idle();assert.equal(old.isConnected,false);assert.equal(old.querySelector('canvas'),null);await move(0);assert.deepEqual(read(),['—','—','—']);plus();await ok({type:'open',path:file,kind:'project'});
     await tool('eyedropper');await move(0);assert.equal(read()[0],'20');plus();
     const sink=$('big5-text-input');sink.dispatchEvent(new CompositionEvent('compositionstart'));await ui.idle();assert.deepEqual(read(),['—','—','—']);plus();sink.dispatchEvent(new CompositionEvent('compositionend'));await move(2);assert.deepEqual(read(),['—','—','—']);plus();
     await ok({type:'close',confirm:async()=>'discard'});await move(0);assert.deepEqual(read(),['—','—','—']);plus();
    console.log('PASS: Eyedropper pending document/resource retirement, blocker, quarantine, closed-state cursor admission');
}
module.exports={run};
