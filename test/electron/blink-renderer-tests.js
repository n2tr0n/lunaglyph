const assert = require("node:assert/strict");
const {createBlank} = require("../../app/big5/model");
const {applyOperation} = require("../../app/big5/operations");
const {createRenderer} = require("../../app/big5/renderer");
const {loadLocalConfig} = require("../../app/big5/profile-config");
const {loadFontResource} = require("../../app/big5/font-resource");
const {profile,rendering} = require("../big5/helpers");
const UPNG = require("upng-js");
const pixels = canvas => canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
async function run() {
    const config = await loadLocalConfig(process.env.MOEB5_LOCAL_CONFIG), font = await loadFontResource(config);
    const p = profile(), r = {...rendering(),fontHash:font.fontHash,faceIndex:font.faceIndex};
    const renderer = createRenderer({profile:p,font});
    assert.equal(font.faceName,"AR PL UMing CN");
    const base = createBlank({columns:4,rows:101,profile:p,rendering:r});
    const plain = await renderer.render(base);
    assert.equal(plain.hasBlink,false);assert.equal(plain.hiddenCanvases,null);
    let count = 0;
    for (const bytes of [[0xa4,0x40],[0xa2,0x69],[0xa2,0xab]]) for (const flags of [[true,true],[true,false],[false,true]]) {
        let state = applyOperation(base,{type:"place",x:0,y:99,bytes,attrs:[{fg:14,bg:4},{fg:15,bg:2}]},p).state;
        state = applyOperation(state,{type:"place",x:0,y:100,bytes:[0xa2,0x69],attrs:[{fg:9,bg:3},{fg:10,bg:5}]},p).state;
        state = structuredClone(state);
        state.cells[396].blink = flags[0];state.cells[397].blink=flags[1];state.cells[400].blink=true;
        const result = await renderer.render(state);
        assert.equal(result.hasBlink,true);
        assert.deepEqual(result.hiddenCanvases.map(c=>[c.width,c.height]),[[40,2000],[40,20]]);
        for (let chunk=0;chunk<2;chunk++) {
            const visible=pixels(result.canvases[chunk]),hidden=pixels(result.hiddenCanvases[chunk]);
            for(let i=0;i<visible.length;i+=4) {
                const pixel=i/4,x=pixel%40,y=Math.floor(pixel/40)+chunk*2000;
                const cell=state.cells[Math.floor(y/20)*4+Math.floor(x/10)];
                const want=cell.blink?[0,2,4].map(offset=>parseInt(r.palette[cell.bg].slice(offset,offset+2),16)).concat(255):Array.from(visible.slice(i,i+4));
                assert.deepEqual(Array.from(hidden.slice(i,i+4)),want);
                assert.equal(visible[i+3],255);
            }
        }
        const pngBytes=await renderer.exportPng(state),png=UPNG.decode(pngBytes.buffer.slice(pngBytes.byteOffset,pngBytes.byteOffset+pngBytes.byteLength));
        assert.deepEqual(new Uint8Array(UPNG.toRGBA8(png)[0]),Uint8Array.from(result.canvases.flatMap(c=>Array.from(pixels(c)))));
        const preview=await renderer.renderGlyph({bytes,attrs:[{fg:14,bg:4,blink:true},{fg:15,bg:2,blink:true}],rendering:r});
        const unmarked=await renderer.renderGlyph({bytes,attrs:[{fg:14,bg:4},{fg:15,bg:2}],rendering:r});
        assert.deepEqual(pixels(preview.canvas),pixels(unmarked.canvas)); count++;
    }
    const max=structuredClone(createBlank({columns:80,rows:300,profile:p,rendering:r}));max.cells[23999].blink=true;
    const start=performance.now(),result=await renderer.render(max),durationMs=performance.now()-start;
    assert.equal(result.canvases.length,3);assert.equal(result.hiddenCanvases.length,3);
    return {pass:count,maximum:{grid:"80x300",durationMs,canvasBytes:80*10*300*20*4*2},fontHash:font.fontHash,faceIndex:font.faceIndex};
}
module.exports={run};
