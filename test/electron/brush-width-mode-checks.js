const assert=require("node:assert/strict"),path=require("node:path");
const context=s=>({state:s.state,cursor:s.cursor,selection:s.selection,rectangle:s.rectangle});
async function run(d,{family:requested}){
    const {js,click,idle,state,status,command,stroke,colors,pointer}=d;
    const value=()=>js("Number(document.getElementById('big5-draw-brush-number').textContent)");
    const size=async n=>{while(await value()!==n)await click("#big5-draw-brush-"+(await value()<n?"larger":"smaller"));};
    const choose=async key=>{
        await click("#big5-tool-draw");await click("#big5-draw-glyph");
        await js(`require(${JSON.stringify(path.resolve("test/electron/chooser-controls.js"))}).commitCollection('all',document,${JSON.stringify(key)})`);
        await idle();
    };
    const split=async enabled=>{if((await js("document.getElementById('big5-drawing-split').getAttribute('aria-pressed')")==="true")!==enabled)await click("#big5-drawing-split");};
    const cases=[[2,[49,50],[4,5]],[3,[49,50,51],[4,5,6]],[9,[46,47,48,49,50,51,52,53,54],[1,2,3,4,5,6,7,8,9]]];
    for(const key of ["41","a2cc"])for(const family of ["colorize","replace","blink"].filter(f=>f===requested)){
        await choose(key);await split(false);await click("#big5-draw-"+family);await colors(6,0);
        for(const [n,xs,ys]of cases){
            console.log("Brush width mode case",key,family,n);
            await size(n);const before=await status(),want=structuredClone(context(before));
            for(const y of ys)for(const x of xs){
                const c=want.state.cells[y*80+x];
                if(family==="colorize")c.fg=6;
                else if(family==="blink")c.blink=true;
                else{if(c.fg===0)c.fg=6;if(c.bg===0)c.bg=6;}
            }
            await stroke([50,10]);const after=await status();
            assert.deepEqual(context(after),want,`${key} ${family} size${n} uses physical cell footprint`);
            await command({type:"undo"});assert.deepEqual(context(await status()),context(before));
            await command({type:"redo"});assert.deepEqual(context(await status()),context(after));
            if(family==="blink"){
                await stroke([50,10],[50,10],"right");
                assert.deepEqual(context(await status()),context(before),"right Blink removes same physical footprint");
                await command({type:"undo"});assert.deepEqual(context(await status()),context(after));
            }
            // Leave one unrelated operation in Redo, then reapply identical state.
            await command({type:"place",x:70,y:16,bytes:[66],attrs:[{fg:7,bg:0}]});
            const marker=await status();await command({type:"undo"});
            await stroke([50,10]);assert.deepEqual(context(await status()),context(after));assert.equal((await status()).canRedo,true);
            await command({type:"redo"});assert.deepEqual(context(await status()),context(marker));
            await command({type:"undo"});await command({type:"undo"});
            assert.deepEqual(context(await status()),context(before));
        }
    }
    if(requested==="colorize"){
    // Split Colorize expands a continuation-only boundary to its complete owner.
    await choose("41");await colors(6,3);await click("#big5-draw-colorize");await size(2);await split(true);
    await click("#big5-drawing-right-fg");await click('[data-draw-color="12"]');
    await click("#big5-drawing-right-bg");await click('[data-draw-color="5"]');
    await command({type:"place",x:48,y:4,bytes:[162,98],attrs:[{fg:9,bg:4},{fg:14,bg:2}]});
    let before=await status(),want=structuredClone(context(before));
    want.state.cells[4*80+48].fg=6;want.state.cells[4*80+49].fg=12;
    for(const [x,y]of[[50,4],[49,5],[50,5]])want.state.cells[y*80+x].fg=6;
    await stroke([50,10]);assert.deepEqual(context(await status()),want,"Split recolours outside nominal footprint only through existing whole-owner semantics; unchecked BG preserved");
    await command({type:"undo"});assert.deepEqual(context(await status()),context(before));
    await split(false);
    }

    // Half Block footprints are verified against native pixels, not a solver-derived expected state.
    const pixels=async()=>Buffer.from(await js("(()=>{const nodes=[...document.querySelectorAll('#ice_color_container canvas')];return Buffer.concat(nodes.map(c=>Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data))).toString('base64')})()"),"base64");
    const paintPixels=(base,xs,hys,color)=>{
        const out=Buffer.from(base),rgb=Buffer.from(color,"hex");
        for(const hy of hys)for(const x of xs)for(let dy=0;dy<10;dy++)for(let dx=0;dx<10;dx++){
            const at=((hy*10+dy)*800+x*10+dx)*4;
            for(let c=0;c<3;c++)out[at+c]=rgb[c];
        }
        return out;
    };
    if(requested==="half-block")for(const key of ["41","a2cc"])for(const button of ["left","right"]){
        await choose(key);await click("#big5-draw-half-block");await colors(6,3);
        for(const [n,xs,hys]of[[2,[49,50],[9,10]],[3,[49,50,51],[9,10,11]],[9,[46,47,48,49,50,51,52,53,54],[6,7,8,9,10,11,12,13,14]]]){
            console.log("Brush width Half Block case",key,button,n);
            await size(n);before=await status();const base=await pixels();
            await stroke([50,10],[50,10],button);const after=await status();
            assert.deepEqual(await pixels(),paintPixels(base,xs,hys,before.state.rendering.palette[button==="left"?6:3]),`${key} Half Block size${n} pixels`);
            await command({type:"undo"});assert.deepEqual(context(await status()),context(before));
            await command({type:"redo"});assert.deepEqual(context(await status()),context(after));
            await command({type:"undo"});
        }
    }
    console.log("PASS brush width",requested,"sizes2/3/9, glyph independence, masks, buttons, footprints and exact history");
}
module.exports={run};
