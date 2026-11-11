const test = require("node:test"), assert = require("node:assert/strict");
const {createRenderer} = require("../../app/big5/renderer");
const {profile,rendering} = require("./helpers");
const renderer=createRenderer({profile:profile(),font:{fontHash:"0".repeat(64),faceIndex:0},canvasFactory:()=>{throw Error("painting");}});
test("preview canonical attrs reject malformed blink and accessors before painting",async()=>{
    let reads=0;
    const getter={fg:1,bg:0};Object.defineProperty(getter,"blink",{enumerable:true,get(){reads++;return true;}});
    for(const a of [{fg:1,bg:0,blink:1},{fg:1,bg:0,blink:null},{fg:1,bg:0,blink:false,extra:1},getter])
        await assert.rejects(renderer.renderGlyph({bytes:[65],attrs:[a],rendering:rendering()}),{code:"INVALID_INPUT"});
    assert.equal(reads,0);
});
