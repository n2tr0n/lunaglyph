const test=require("node:test"),assert=require("node:assert/strict");
const begin=()=>({type:"beginBlink",strokeId:1,documentEpoch:0,profileHash:"a".repeat(64),origin:{x:1,y:0},blink:true});
test("strict blink capture detaches and freezes physical coordinates and Boolean",()=>{
    const {captureBlinkCommand}=require("../../app/big5/blink-command"),input=begin(),out=captureBlinkCommand(input);
    input.origin.x=9;assert.equal(out.origin.x,1);assert.equal(Object.isFrozen(out.origin),true);assert.equal(out.blink,true);
});
test("blink command malformed/accessor/proxy/sparse metadata fails without traversal",()=>{
    const {captureBlinkCommand}=require("../../app/big5/blink-command");let reads=0;
    const getter=begin();Object.defineProperty(getter,"blink",{enumerable:true,get(){reads++;return true;}});
    const proxy=new Proxy(begin(),{ownKeys(){throw Error("proxy traversed");}});
    for(const command of [getter,proxy,{...begin(),blink:1},{...begin(),extra:true},{...begin(),origin:{x:-1,y:0}},
        {...begin(),profileHash:"no"},{...begin(),strokeId:0},{...begin(),documentEpoch:-1}])assert.throws(()=>captureBlinkCommand(command),{code:"INVALID_COMMAND"});
    assert.equal(reads,0);
    const token={strokeId:1,documentEpoch:0,profileHash:"a".repeat(64)};
    for(const targets of [[],new Array(1),Array(129).fill({x:0,y:0}),[{x:300,y:0}],[{x:0,y:1000}]])
        assert.throws(()=>captureBlinkCommand({type:"extendBlink",...token,targets}),{code:"INVALID_COMMAND"});
    assert.deepEqual(captureBlinkCommand({type:"endBlink",...token}),{type:"endBlink",...token});
});
