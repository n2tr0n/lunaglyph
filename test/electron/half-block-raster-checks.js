const assert=require('node:assert/strict'),path=require('node:path');
async function run(d){
    const {controller,js,command,click,colors,stroke,pointer,idle,state}=d;
    await click('#big5-tool-draw');await click('#big5-draw-half-block');
    const source=await state();
    // Every requested image is authored from literal quarter colours, not the resolver.
    const cases=[{color:1,mask:4,want:[0,0,1,0]},{color:2,mask:12,want:[0,0,2,2]},
        {color:14,mask:5,want:[14,0,14,0]},{color:11,mask:1,want:[3,0,0,0]},
        {color:14,mask:1,want:[6,0,0,0]},{color:8,mask:1,want:[0,0,0,0]},
        {color:8,mask:7,want:[0,0,8,0]},{color:2,mask:9,want:[2,0,0,2]}];
    for(let c=0;c<cases.length;c++){
        const {color,mask,want}=cases[c],owner=10+c*2,y=2,hy=4;
        // With lower-block ink, both requested top quarters need unavailable BG8;
        // they are uniformly dark0, while the requested bottom-left remains FG8.
        await colors(color,0);
        const points=[0,1,2,3].filter(q=>mask&(1<<q)).map(q=>[owner+q%2,hy+(q>>1)]);
        await pointer('mousePressed',...points[0]);for(const point of points.slice(1))await pointer('mouseMoved',...point);
        await pointer('mouseReleased',...points.at(-1));await idle();
        const pixels=await js(`${controller}.then(async ui=>{const r=ui.session.activeResources(),s=ui.session.snapshot().state;
            const result=await r.renderer.render(s),canvas=result.canvases[0];
            const data=[...canvas.getContext('2d').getImageData(${owner*10},${y*20},20,20).data];
            const png=Buffer.from(await r.renderer.exportPng(s)),image=require(${JSON.stringify(require.resolve('upng-js'))}).decode(png),rgba=Buffer.from(require(${JSON.stringify(require.resolve('upng-js'))}).toRGBA8(image)[0]);
            for(let py=0;py<20;py++)for(let px=0;px<20;px++)for(let k=0;k<4;k++)if(data[(py*20+px)*4+k]!==rgba[((${y*20}+py)*image.width+${owner*10}+px)*4+k])throw Error('static PNG differs');
            return {data,palette:s.rendering.palette,profileHash:s.profileHash,rendering:s.rendering};})`);
        for(let py=0;py<20;py++)for(let px=0;px<20;px++){
            const colorIndex=want[(px<10?0:1)+(py<10?0:2)],hex=pixels.palette[colorIndex],offset=(py*20+px)*4;
            assert.deepEqual(pixels.data.slice(offset,offset+4),[...Buffer.from(hex,'hex'),255],`case${c} ${px},${py}`);
        }
        console.log('PASS Half Block literal native/PNG quarter case',c,JSON.stringify({profileHash:pixels.profileHash,rendering:pixels.rendering}));
    }
    // Text remains protected even when its pixels are invisible; hovering is view-only.
    await command({type:'place',x:30,y:2,bytes:[65],attrs:[{fg:0,bg:0}]});const before=await state();await colors(14,0);
    await pointer('mouseMoved',30,4,'left',0);await idle();
    assert.match(await js("document.getElementById('big5-half-block-status').textContent"),/skipped/);
    await stroke([30,4]);assert.deepEqual(await state(),before);
    assert.equal(await js("document.getElementById('big5-half-block-preview').style.pointerEvents"),'none');
    // Hover uses visible-phase renderGlyph, not an artwork render revision. Its
    // exact projected pixels must become the published pair on a single tip.
    await pointer('mouseMoved',32,4,'left',0);await idle();
    const hoverPixels=await js("(()=>{const p=document.querySelector('.big5-half-block-pair'),c=document.createElement('canvas');c.width=c.height=20;let x=0;for(const child of p.querySelectorAll('canvas')){c.getContext('2d').drawImage(child,x,0);x+=child.width;}if(x!==20)throw Error('pair preview missing');return Buffer.from(c.getContext('2d').getImageData(0,0,20,20).data).toString('base64');})()");
    await stroke([32,4]);assert.equal(await js("Buffer.from(document.querySelector('#ice_color_container canvas').getContext('2d').getImageData(320,40,20,20).data).toString('base64')"),hoverPixels);
    // Lower-block left Blink: changing its BG would damage untargeted hidden
    // bottom pixels, even though a visible-only solver could invert the glyph.
    await command({type:'place',x:40,y:3,bytes:[0xa2,0x65],attrs:[{fg:1,bg:4},{fg:2,bg:3}]});
    await click('#big5-draw-blink');await stroke([40,6]);await click('#big5-draw-half-block');await colors(6,0);
    const blinking=await state();assert.equal(blinking.cells[280].blink,true);
    await stroke([40,6]);assert.deepEqual(await state(),blinking,'top BG conversion refuses both-phase damage');
    await stroke([40,7]);const retained=await state();assert.equal(retained.cells[280].fg,6);assert.equal(retained.cells[280].bg,4);assert.equal(retained.cells[280].blink,true);assert.deepEqual(retained.cells[281],blinking.cells[281]);
    const phases=await js("(()=>{const visible=document.querySelector('#ice_color_container canvas'),hidden=document.querySelector('#blink_off_container canvas');return [visible,hidden].map(c=>[...c.getContext('2d').getImageData(400,60,20,20).data]);})()");
    for(let py=0;py<20;py++)for(let px=0;px<20;px++){
        const offset=(py*20+px)*4,visible=px<10?(py<10?4:6):(py<10?3:2),hidden=px<10?4:visible;
        for(const [phase,index]of [[0,visible],[1,hidden]])assert.deepEqual(phases[phase].slice(offset,offset+4),[...Buffer.from(retained.rendering.palette[index],'hex'),255]);
    }
    console.log('PASS Half Block actual hover/publication equality and literal native visible/hidden Blink preservation/refusal');
    await command({type:'place',x:51,y:3,bytes:[0xa2,0x65],attrs:[{fg:2,bg:4},{fg:3,bg:5}]});const oddBase=await state();
    await colors(1,0);await stroke([52,7]);const odd=await state();assert.equal(odd.cells[292].owner,291);assert.deepEqual(odd.cells[291],oddBase.cells[291]);assert.equal(odd.cells[292].fg,1);assert.deepEqual(odd.cells[290],oddBase.cells[290]);assert.deepEqual(odd.cells[293],oddBase.cells[293]);
    for(const [x,fg,bg]of [[54,13,2],[55,11,3]])await command({type:'place',x,y:3,bytes:[32],attrs:[{fg,bg}]});
    await colors(6,0);await stroke([54,6],[54,7]);const helper=await state();assert.deepEqual(helper.cells[294],{owner:294,bytes:[0xa2,0x69],fg:6,bg:2,blink:false});assert.deepEqual(helper.cells[295],{owner:294,bytes:null,fg:3,bg:3,blink:false});
    const aliases=await js(`${controller}.then(ui=>{const p=ui.session.activeResources().profile,entries=p.entries().filter(e=>e.width===2&&e.unicode.codePointAt(0)>=0x2581&&e.unicode.codePointAt(0)<=0x258f);return entries.filter(e=>entries.some(other=>other.unicode===e.unicode&&Buffer.compare(Buffer.from(other.bytes),Buffer.from(e.bytes))<0)).map(e=>e.bytes);})`);
    for(const bytes of aliases){
        await command({type:'place',x:58,y:3,bytes,attrs:[{fg:2,bg:2},{fg:2,bg:2}]});
        await colors(2,0);await stroke([58,6]);const aliasResult=await state();
        // A request equal to existing pixels must not silently normalize an alias.
        if(aliasResult.cells[298].bytes.join(',')!==bytes.join(','))throw Error('original rectangular alias normalized');
    }
    console.log(`PASS Half Block odd-origin pair and helper unused-channel preference; ${aliases.length} active rectangular aliases (synthetic aliases covered by public core)`);
    await cadence(d);
    console.log('PASS Half Block protected invisible text, readable hover and no overlay document mutation');
}
async function cadence(d){
    const {js,controller,pointer,idle,stroke}=d;
    d.win.show();d.win.focus();
    await js("(async()=>{for(let i=0;i<100;i++){if(document.hasFocus())return true;await new Promise(r=>setTimeout(r,10));}throw Error('cadence fixture requires focused production window');})()");
    // Stop the pre-existing real-time clock through an actual supported edit.
    // Dispatching a synthetic blur does not change document.hasFocus(), so it
    // cannot establish a fresh fake-time epoch for an already running clock.
    await d.click('#big5-draw-blink');await stroke([40,6],[40,6],'right');
    assert.equal((await d.state()).cells.some(c=>c.blink),false,'authored cadence sheet has no remaining real-time Blink clock');
    await js(`(()=>{const original=document.hasFocus.bind(document),trace=window.__halfCadenceTrace=[],listener=e=>trace.push({event:e.type,target:e.target.id||e.target.nodeName,time:window.__halfCadence?.time});window.__halfCadenceTraceRestore=()=>{delete document.hasFocus;for(const event of ['focus','blur','focusin','focusout'])window.removeEventListener(event,listener,true);};document.hasFocus=()=>{const result=original();trace.push({event:'hasFocus',result,time:window.__halfCadence?.time});return result;};for(const event of ['focus','blur','focusin','focusout'])window.addEventListener(event,listener,true);return true;})()`);
    await js(`(()=>{const original=window.setTimeout,now=Object.getOwnPropertyDescriptor(performance,'now'),realNow=performance.now.bind(performance);const c=window.__halfCadence={time:0,tasks:[],ids:[],restore(){window.setTimeout=original;if(now)Object.defineProperty(performance,'now',now);else delete performance.now;for(const id of c.ids)clearTimeout(id);},advance(time){c.time=time;for(const task of c.tasks.filter(t=>!t.ran&&t.due<=time)){task.ran=true;task.callback();}}};Object.defineProperty(performance,'now',{configurable:true,value:()=>new Error().stack.includes('/app/big5/blink-clock.js')?c.time:realNow()});window.setTimeout=function(callback,delay,...args){if(new Error().stack.includes('/app/big5/blink-clock.js')){const id=original(()=>{},60000);c.ids.push(id);c.tasks.push({callback,due:c.time+delay,ran:false});return id;}return original(callback,delay,...args);};window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'));return true;})()`);
    try{
        await stroke([40,6]);await d.click('#big5-draw-half-block');
        await js('window.__halfCadence.advance(500);true');assert.equal(await js("document.getElementById('blink_off_container').style.display"),'block',`initial hidden cadence: ${JSON.stringify(await js('window.__halfCadenceTrace'))}`);
        await js('window.__halfCadence.advance(600);true');await pointer('mouseMoved',62,6,'left',0);await idle();
        assert.equal(await js("document.getElementById('blink_off_container').style.display"),'block','hover does not restart Blink');
        await stroke([62,7]);assert.equal(await js("document.getElementById('blink_off_container').style.display"),'block',`prefix publication does not restart Blink: ${JSON.stringify(await js('window.__halfCadenceTrace'))}`);
        const ticks=await js(`${controller}.then(ui=>{const before=ui.session.snapshot(),put=CanvasRenderingContext2D.prototype.putImageData;let writes=0;CanvasRenderingContext2D.prototype.putImageData=function(...a){writes++;return put.apply(this,a);};try{window.__halfCadence.advance(999);const hidden999=document.getElementById('blink_off_container').style.display==='block';window.__halfCadence.advance(1000);return {hidden999,visible1000:document.getElementById('ice_color_container').style.display==='block',writes,same:require('node:util').isDeepStrictEqual(before,ui.session.snapshot()),tasks:window.__halfCadence.tasks.map(t=>({due:t.due,ran:t.ran})),trace:window.__halfCadenceTrace};}finally{CanvasRenderingContext2D.prototype.putImageData=put;}})`);
        assert.deepEqual({hidden999:ticks.hidden999,visible1000:ticks.visible1000,writes:ticks.writes,same:ticks.same},{hidden999:true,visible1000:true,writes:0,same:true},`original cadence boundary and view-only ticks: ${JSON.stringify(ticks)}`);
    }finally{await js("window.dispatchEvent(new Event('blur'));window.__halfCadence.restore();window.dispatchEvent(new Event('focus'));window.__halfCadenceTraceRestore();true");}
    console.log('PASS Half Block hover/prefix keeps deterministic Blink cadence500/1000 and view-only ticks');
}
module.exports={run};
