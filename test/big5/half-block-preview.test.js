"use strict";
const test=require('node:test'),assert=require('node:assert/strict');
let createHalfBlockView;
try {({createHalfBlockView}=require('../../app/big5/half-block-view'));}
catch(e){if(e.code!=='MODULE_NOT_FOUND'||!e.message.includes('../../app/big5/half-block-view'))throw e;}
// Minimal DOM data adapter; native canvas/pointer/render integration is exercised in Electron.
function node(){return {style:{},dataset:{},children:[],hidden:false,setAttribute(k,v){this[k]=v;},append(...children){this.children.push(...children);},replaceChildren(...children){this.children=children;},remove(){this.removed=true;}};}
const outcome={target:{x:0,hy:0},owner:0,status:'approximate',changed:false,approximateMask:1,reason:null,cells:[{owner:0,bytes:[32],fg:7,bg:0,blink:false},{owner:1,bytes:[32],fg:7,bg:0,blink:false}]};
test('preview renders only a bounded pair, discloses invisible approximation and retires delayed glyph work',async t=>{
    assert.equal(typeof createHalfBlockView,'function','Half Block preview absent');
    const prior=global.document;global.document={createElement:node};t.after(()=>{global.document=prior;});
    const layer=node(),statusRoot=node(),calls=[];let release,current=true;
    const renderer={render(){throw Error('artwork revision must not be used');},async renderGlyph(request){calls.push(request);if(release)await release.promise;return {canvas:node()};}};
    const view=createHalfBlockView({layer,statusRoot,profile:{},rendering:{},renderer,columns:2});
    await view.show({outcome,isCurrent:()=>current});await view.idle();
    assert.equal(calls.length,2);assert.match(statusRoot.children[0].textContent,/8.*0|approximat/i);
    assert.equal(layer.children[0].style.pointerEvents,'none');
    let done;release={promise:new Promise(r=>{done=r;})};
    const pending=view.show({outcome,isCurrent:()=>current});current=false;view.clear();done();await pending;
    assert.equal(layer.children[0].hidden,true);view.dispose();assert.equal(layer.children[0].removed,true);
});
