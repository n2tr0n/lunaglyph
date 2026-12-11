"use strict";
const test=require('node:test'),assert=require('node:assert/strict');
const {captureCandidateCommand:capture}=require('../../app/big5/line-command');
const token={lineId:1,documentEpoch:0,profileHash:'a'.repeat(64)};
test('Half Block shape commands strictly capture colour and half coordinates without widening ordinary modes',()=>{
    for(const family of ['Line','Rectangle','Ellipse']){
        const begin={type:`begin${family}`,...token,mode:'half-block',origin:{x:79,hy:599},color:14,...(family==='Line'?{}:{fill:'filled'})};
        assert.deepEqual(capture(begin),begin);const copied=capture(begin);begin.origin.x=0;assert.equal(copied.origin.x,79);
        assert.deepEqual(capture({type:`update${family}`,...token,endpoint:{x:2,hy:4}}).endpoint,{x:2,hy:4});
        for(const patch of [{color:16},{origin:{x:0,y:0}},{origin:{x:0,hy:2000}},{fg:1},{attrs:[]}])assert.throws(()=>capture({...copied,...patch}));
        assert.throws(()=>capture({...copied,mode:'character',bytes:[65]}));
    }
});
test('shape capturer rejects getter/proxy ingress with zero reads or traps',()=>{
    let reads=0;const getter={...token,get type(){reads++;return 'beginLine';}};
    assert.throws(()=>capture(getter));assert.equal(reads,0);
    const proxy=new Proxy({}, {get(){reads++;},ownKeys(){reads++;},getOwnPropertyDescriptor(){reads++;}});
    assert.throws(()=>capture(proxy));assert.equal(reads,0);
    assert.throws(()=>capture({type:'updateLine',...token,endpoint:{x:1,get hy(){reads++;return 0;}}}));assert.equal(reads,0);
    assert.throws(()=>capture({type:'updateLine',...token,endpoint:{x:1,y:1,hy:1}}));
});
