"use strict";
const test=require('node:test'),assert=require('node:assert/strict');let createHalfBlockShapeView;
try{({createHalfBlockShapeView}=require('../../app/big5/half-block-shape-view'));}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
function node(){return {style:{},children:[],hidden:false,setAttribute(k,v){this[k]=v;},append(...nodes){this.children.push(...nodes);},remove(){this.removed=true;},
    getContext(){return {clearRect(){},strokeRect(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},setLineDash(){}};}};}
test('shape markers replace counts, explain invisible approximation and never raster artwork',async t=>{
    assert.equal(typeof createHalfBlockShapeView,'function','whole-shape feedback view absent');
    const prior=global.document;global.document={createElement:node};t.after(()=>{global.document=prior;});
    const layer=node(),statusRoot=node(),viewport={scrollTop:0,clientHeight:60};
    const view=createHalfBlockShapeView({layer,statusRoot,columns:80,viewport});
    const outcomes=[{target:{x:0,hy:0},owner:0,status:'approximate',approximateMask:1},{target:{x:2,hy:0},owner:null,status:'refused',reason:'PROTECTED_CONTENT'}];
    view.show({outcomes,summary:{approximated:1,skipped:1},color:8,isCurrent:()=>true});await view.idle();
    assert.match(statusRoot.children[0].textContent,/8.*0/);assert.match(statusRoot.children[0].textContent,/1.*skipped/i);assert.equal(layer.children[0].style.pointerEvents,'none');
    assert.equal(layer.children[0].height,10,"raster covers marked rows only");
    view.refreshViewport(10,70);assert.equal(layer.children[0].hidden,true);
    view.show({outcomes:[],summary:{approximated:0,skipped:0},color:8,isCurrent:()=>true});assert.doesNotMatch(statusRoot.children[0].textContent,/skipped|approximat/i);
    view.clear();assert.equal(layer.children[0].hidden,true);view.dispose();assert.equal(layer.children[0].removed,true);
});
