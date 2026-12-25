const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {mode}=require('./half-block-shape-race-checks');
async function pixels(d,hidden=false){return d.js(`(()=>{const c=document.createElement('canvas'),s=document.querySelectorAll('#${hidden?'blink_off_container':'ice_color_container'} canvas');if(!s.length)throw Error('phase canvas missing');c.width=s[0].width;c.height=[...s].reduce((n,v)=>n+v.height,0);let y=0;for(const part of s){c.getContext('2d').drawImage(part,0,y);y+=part.height;}return {width:c.width,height:c.height,data:Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data).toString('base64')};})()`);}
async function png(d){return d.js(`${d.controller}.then(async ui=>{const r=await ui.command({type:'exportPng'});if(!r.ok)throw Error(r.error.message);const U=require('upng-js'),b=r.bytes,p=U.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));return {width:p.width,height:p.height,data:Buffer.from(U.toRGBA8(p)[0]).toString('base64')};})`);}
async function run(d){
    const file=path.join('/tmp/opencode/half-block-shapes',`raster-${process.pid}.ans`);fs.writeFileSync(file,' ');
    const reset=async()=>d.command(`{type:'open',kind:'ansi',path:${JSON.stringify(file)},confirm:async()=> 'discard'}`);
    const cases=[
        {family:'line',a:[2,2],b:[4,4],targets:[[2,2],[3,3],[4,4]],color:1},
        {family:'rectangle',a:[2,2],b:[4,4],targets:[[2,2],[3,2],[4,2],[2,3],[4,3],[2,4],[3,4],[4,4]],color:2},
        {family:'rectangle',fill:'filled',a:[2,2],b:[4,4],targets:[[2,2],[3,2],[4,2],[2,3],[3,3],[4,3],[2,4],[3,4],[4,4]],color:3},
        {family:'ellipse',a:[4,4],b:[5,5],targets:[[4,3],[3,4],[5,4],[4,5]],color:4},
        {family:'ellipse',fill:'filled',a:[4,4],b:[5,5],targets:[[4,3],[3,4],[4,4],[5,4],[4,5]],color:5},
        {family:'ellipse',a:[0,2],b:[1,3],targets:[[0,1],[1,2],[0,3]],color:6},
        {family:'line',a:[2,2],b:[2,3],targets:[[2,2],[2,3]],color:14},
        {family:'line',a:[2,2],b:[2,2],targets:[[2,2]],color:14,actual:6},
        {family:'rectangle',fill:'filled',a:[2,2],b:[2,2],targets:[[2,2]],color:11,actual:3},
        {family:'ellipse',a:[2,2],b:[2,2],targets:[[2,2]],color:8,actual:0},
        {family:'line',a:[2,2],b:[2,3],targets:[[2,2],[2,3]],color:2,right:true}
    ];
    for(const [index,c] of cases.entries()){
        await reset();await mode(d,c.family,c.fill||'outline');await d.colors(c.right?1:c.color,c.right?c.color:0);
        const base=await pixels(d),expected=Buffer.from(base.data,'base64'),palette=(await d.state()).rendering.palette;
        for(const [x,hy]of c.targets)for(let py=hy*10;py<(hy+1)*10;py++)for(let px=x*10;px<(x+1)*10;px++){
            const offset=(py*base.width+px)*4;Buffer.from([...Buffer.from(palette[c.actual??c.color],'hex'),255]).copy(expected,offset);
        }
        const button=c.right?'right':'left';await d.pointer('mousePressed',...c.a,button);await d.pointer('mouseMoved',...c.b,button);await d.idle();
        const held=await pixels(d);assert.equal(Buffer.from(held.data,'base64').equals(expected),true,`literal ${index} preview pixels`);
        await d.pointer('mouseReleased',...c.b,button);await d.idle();assert.equal(Buffer.from((await pixels(d)).data,'base64').equals(Buffer.from(held.data,'base64')),true,`literal ${index} preview equals commit`);
        assert.equal(Buffer.from((await png(d)).data,'base64').equals(Buffer.from(held.data,'base64')),true,`literal ${index} artwork-only static PNG`);
    }
    await reset();await mode(d);await d.colors(6,0);
    for(let flags=0;flags<4;flags++){
        await d.command({type:'selectRectangle',anchor:{x:20,y:2},focus:{x:21,y:2}});await d.command({type:'clearSelection'});await d.command({type:'deselect'});
        await d.command({type:'place',x:20,y:2,bytes:[0xa2,0x65],attrs:[{fg:1,bg:4},{fg:2,bg:3}]});
        // New-glyph placement intentionally clears Blink. Author flags through
        // the accepted physical-cell Blink tool rather than assuming attrs apply it.
        await d.click('#big5-line-blink');
        if(flags&1)await d.stroke([20,4]);if(flags&2)await d.stroke([21,4]);
        await mode(d);
        assert.deepEqual((await d.state()).cells.slice(180,182).map(c=>c.blink),[!!(flags&1),!!(flags&2)],'literal Blink fixture established');
        const before=await d.state();await d.stroke([20,5]);const after=await d.state();
        assert.equal(after.cells[180].fg,6);assert.equal(after.cells[180].bg,4);assert.deepEqual(after.cells[181],before.cells[181]);
        assert.deepEqual(after.cells.slice(180,182).map(c=>c.blink),[!!(flags&1),!!(flags&2)]);
        const visible=Buffer.from((await pixels(d)).data,'base64'),hidden=flags?Buffer.from((await pixels(d,true)).data,'base64'):visible;
        for(let y=40;y<60;y++)for(let x=200;x<220;x++){
            const v=x<210?(y<50?4:6):(y<50?3:2),h=x<210&&(flags&1)?4:x>=210&&(flags&2)?3:v;
            for(const [buffer,color]of [[visible,v],[hidden,h]])assert.deepEqual([...buffer.subarray((y*800+x)*4,(y*800+x)*4+4)],[...Buffer.from(after.rendering.palette[color],'hex'),255]);
        }
    }
    await d.command({type:'place',x:25,y:2,bytes:[0xa2,0x65],attrs:[{fg:2,bg:4},{fg:3,bg:5}]});const odd=await d.state();await d.stroke([26,5]);
    assert.equal((await d.state()).cells[186].owner,185);assert.deepEqual((await d.state()).cells[185],odd.cells[185]);
    await d.command({type:'place',x:30,y:2,bytes:[65],attrs:[{fg:0,bg:0}]});const text=await d.state();await d.stroke([30,4]);assert.deepEqual(await d.state(),text);
    const aliases=await d.js(`${d.controller}.then(ui=>{const entries=ui.session.activeResources().profile.entries().filter(e=>e.width===2&&e.unicode.codePointAt(0)>=0x2581&&e.unicode.codePointAt(0)<=0x258f);return entries.filter(e=>entries.some(a=>a.unicode===e.unicode&&Buffer.compare(Buffer.from(a.bytes),Buffer.from(e.bytes))<0)).map(e=>e.bytes);})`);
    for(const bytes of aliases){await d.command({type:'selectRectangle',anchor:{x:32,y:2},focus:{x:33,y:2}});await d.command({type:'clearSelection'});await d.command({type:'deselect'});await d.command({type:'place',x:32,y:2,bytes,attrs:[{fg:2,bg:2},{fg:2,bg:2}]});await d.colors(2,0);await d.stroke([32,4]);assert.deepEqual((await d.state()).cells[192].bytes,bytes);}
    console.log(`PASS shape ${cases.length} literal preview/commit/PNG cases; four Blink combinations, odd owners, protected text, ${aliases.length} active aliases; profile ${(await d.state()).profileHash}`);
}
module.exports={run};
