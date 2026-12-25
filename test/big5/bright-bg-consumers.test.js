const test=require('node:test'),assert=require('node:assert/strict');
const {profile,rendering}=require('./helpers'),{createBlank}=require('../../app/big5/model'),{createEditorSnapshot}=require('../../app/big5/edit-cursor');
const {captureDrawingAttrs,uniformDrawingAttrs}=require('../../app/big5/drawing-attributes');
const {planTextEdit}=require('../../app/big5/text-edit'),{planFreehandBatch}=require('../../app/big5/stroke-edit');
const {applyOperation}=require('../../app/big5/operations'),{planColorizeBatch}=require('../../app/big5/colorize-edit');
const {decodeClipboard,encodeClipboard}=require('../../app/big5/clipboard-codec');
const p=profile();
function base(){return createEditorSnapshot(createBlank({columns:6,rows:2,profile:p,rendering:rendering()}),{},p);}
// Catches dropping canonical Blink at drawing ingress, and accepting raw bright BG there.
test('canonical drawing attributes retain independently captured Blink and default legacy pairs false',()=>{
    const a=[{fg:14,bg:4,blink:true},{fg:2,bg:1,blink:false}],r=captureDrawingAttrs(a,2);a[0].blink=false;
    assert.deepEqual(r,[{fg:14,bg:4,blink:true},{fg:2,bg:1,blink:false}]);
    assert.deepEqual(uniformDrawingAttrs(14,4,1),[{fg:14,bg:4,blink:false}]);
    for(const bad of [{fg:14,bg:12,blink:true},{fg:14,bg:4,blink:1},{fg:14,bg:4,blink:undefined}])assert.throws(()=>captureDrawingAttrs([bad],1),{code:'INVALID_COMMAND'});
});
// Catches raw palette leakage into stored BG, missing creation Blink and blinking cleanup.
test('text bright BG authors blinking characters while Delete and overlap cleanup remain nonblinking',()=>{
    const original=base(),r=planTextEdit(original,{type:'type',bytes:[0xa2,0xcc],fg:14,bg:12},p);
    assert.deepEqual(r.snapshot.state.cells.slice(0,2),[{owner:0,bytes:[0xa2,0xcc],fg:14,bg:4,blink:true},{owner:0,bytes:null,fg:14,bg:4,blink:true}]);
    const back=createEditorSnapshot(r.snapshot.state,{},p),normal=planTextEdit(back,{type:'type',bytes:[65],fg:2,bg:4},p);
    assert.deepEqual(normal.snapshot.state.cells.slice(0,2),[{owner:0,bytes:[65],fg:2,bg:4,blink:false},{owner:1,bytes:[32],fg:14,bg:4,blink:false}]);
    const deleted=planTextEdit(back,{type:'delete',fg:14,bg:12},p);
    assert.deepEqual(deleted.snapshot.state.cells.slice(4,6),[{owner:4,bytes:[32],fg:14,bg:4,blink:false},{owner:5,bytes:[32],fg:14,bg:4,blink:false}]);
});
test('place and freehand honour independent canonical Blink, without blinking overlap leftovers',()=>{
    const attrs=[{fg:14,bg:4,blink:true},{fg:3,bg:2,blink:false}],original=base();
    const placed=applyOperation(original.state,{type:'place',x:0,y:0,bytes:[0xa2,0xcc],attrs},p).state;
    assert.deepEqual(placed.cells.slice(0,2),[{owner:0,bytes:[0xa2,0xcc],...attrs[0]},{owner:0,bytes:null,...attrs[1]}]);
    const r=planFreehandBatch(createEditorSnapshot(placed,{},p),{brush:{bytes:[65],attrs:[attrs[0]]},targets:[{x:0,y:0}]},p);
    assert.deepEqual(r.snapshot.state.cells.slice(0,2),[{owner:0,bytes:[65],...attrs[0]},{owner:1,bytes:[32],fg:3,bg:2,blink:false}]);
});
test('Colorize bright BG sets Blink only with BG enabled, normal BG preserves existing Blink',()=>{
    for(const oldBlink of [false,true])for(const bg of [4,12])for(const paintFg of [false,true])for(const paintBg of [false,true]){
        const s=structuredClone(base());s.state.cells[0].blink=oldBlink;
        const r=planColorizeBatch(s,{brush:{fg:14,bg,paintFg,paintBg},targets:[{x:0,y:0}]},p);
        assert.deepEqual(r.snapshot.state.cells[0],{owner:0,bytes:[32],fg:paintFg?14:7,bg:paintBg?4:0,blink:paintBg?(oldBlink||bg===12):oldBlink});
    }
});
test('external clipboard text resolves bright BG but padding does not blink; internal artwork ignores palette',()=>{
    const {block}=decodeClipboard({text:'AB\nC',html:''},p,{fg:14,bg:12});
    assert.deepEqual(block.cells,[{owner:0,bytes:[65],fg:14,bg:4,blink:true},{owner:1,bytes:[66],fg:14,bg:4,blink:true},{owner:2,bytes:[67],fg:14,bg:4,blink:true},{owner:3,bytes:[32],fg:14,bg:4,blink:false}]);
    assert.deepEqual(decodeClipboard(encodeClipboard(block,p),p,{fg:2,bg:10}).block,block);
});
test('session captures raw selection synchronously and typing resolves it without persisting palette state',async()=>{
    const {createSession}=require('../../app/big5/session');
    const s=createSession({profile:p,rendering:rendering(),io:{},renderer:{async render(){return {canvases:[]};},glyphStatus(){return {available:true};}}});
    const original=s.snapshot().state,cmd={type:'setTypingColors',fg:14,bg:12},pending=s.dispatch(cmd);cmd.bg=2;
    assert.equal((await pending).ok,true);assert.deepEqual(s.snapshot().typingColors,{fg:14,bg:12});assert.deepEqual(s.snapshot().state,original);assert.equal(s.snapshot().canUndo,false);
    assert.equal((await s.dispatch({type:'typeEncoded',bytes:[65],documentEpoch:s.snapshot().documentEpoch,profileHash:p.fingerprint})).ok,true);
    assert.deepEqual(s.snapshot().state.cells[0],{owner:0,bytes:[65],fg:14,bg:4,blink:true});
    const stamped=await s.dispatch({type:'stampEncoded',bytes:[0xa2,0xcc],documentEpoch:s.snapshot().documentEpoch,profileHash:p.fingerprint,x:4,y:0,attrs:[{fg:14,bg:4,blink:true},{fg:2,bg:1,blink:false}]});
    assert.equal(stamped.ok,true);assert.deepEqual(s.snapshot().state.cells.slice(4,6),[{owner:4,bytes:[0xa2,0xcc],fg:14,bg:4,blink:true},{owner:4,bytes:null,fg:2,bg:1,blink:false}]);
    let reads=0;const bad={type:'setTypingColors',fg:7};Object.defineProperty(bad,'bg',{enumerable:true,get(){reads++;return 12;}});
    assert.equal((await s.dispatch(bad)).error.code,'INVALID_COMMAND');assert.equal(reads,0);
    assert.equal((await s.dispatch({type:'setTypingColors',fg:7,bg:12,extra:1})).error.code,'INVALID_COMMAND');
});
test('all sixteen raw BG choices and split Right pass colour command ingress, canonical character alternatives stay low-BG',()=>{
    const {captureColorizeCommand}=require('../../app/big5/colorize-command'),{captureCandidateCommand}=require('../../app/big5/line-command');
    const identity={documentEpoch:0,profileHash:p.fingerprint};
    for(let bg=0;bg<16;bg++){
        const raw={type:'beginColorize',strokeId:1,...identity,origin:{x:0,y:0},fg:14,bg,paintFg:false,paintBg:false,right:{fg:2,bg:15-bg}};
        assert.deepEqual(captureColorizeCommand(raw).right,{fg:2,bg:15-bg});
        for(const family of ['Line','Rectangle','Ellipse']){
            const shape={type:`begin${family}`,lineId:1,...identity,origin:{x:0,y:0},mode:'colorize',fg:14,bg,paintFg:false,paintBg:true,right:{fg:2,bg:15-bg},...(family==='Line'?{}:{fill:'outline'})};
            assert.equal(captureCandidateCommand(shape).bg,bg);assert.deepEqual(captureCandidateCommand(shape).right,{fg:2,bg:15-bg});
        }
    }
    const {captureStampInput}=require('../../app/big5/stamp-input'),{captureFreehandCommand}=require('../../app/big5/freehand-command');
    assert.throws(()=>captureStampInput({type:'stampEncoded',...identity,bytes:[65],x:0,y:0,fg:14,bg:12}),{code:'INVALID_COMMAND'});
    assert.throws(()=>captureFreehandCommand({type:'beginFreehand',...identity,strokeId:1,origin:{x:0,y:0},bytes:[65],fg:14,bg:12}),{code:'INVALID_COMMAND'});
    let reads=0;
    const getter=Object.defineProperty({fg:14,bg:4},'blink',{enumerable:true,get(){reads++;return true;}});
    const proxy=new Proxy({fg:14,bg:4,blink:true},{getPrototypeOf(){reads++;return Object.prototype;}});
    for(const a of [getter,proxy,{fg:14,bg:4,blink:true,extra:1}])assert.throws(()=>captureDrawingAttrs([a],1),{code:'INVALID_COMMAND'});
    assert.equal(reads,0);
});
test('split Colorize resolves each physical half while retaining original bytes and separate flags',()=>{
    const s=base(),state=applyOperation(s.state,{type:'place',x:0,y:0,bytes:[0xa2,0xcc],attrs:[{fg:9,bg:1,blink:false},{fg:3,bg:2,blink:true}]},p).state;
    const before=createEditorSnapshot(state,{},p),r=planColorizeBatch(before,{brush:{fg:14,bg:12,paintFg:false,paintBg:true,right:{fg:2,bg:4}},targets:[{x:1,y:0}]},p);
    assert.deepEqual(r.snapshot.state.cells.slice(0,2),[{owner:0,bytes:[0xa2,0xcc],fg:9,bg:4,blink:false},{owner:0,bytes:null,fg:3,bg:4,blink:true}]);
    assert.deepEqual(r.transaction.before,before);
});
test('split Colorize saves steady yellow on dark red between Big5 bytes', () => {
    const {createProfile} = require('../../app/big5/profile');
    const {profileData} = require('./helpers');
    const {importAnsi} = require('../../app/big5/import');
    const {encodeAnsi} = require('../../app/big5/ansi-write');
    const data = profileData();
    const profile = createProfile({...data, pairs: {...data.pairs, a4eb: '月', afbe: '紋'}});
    const settings = rendering();
    const source = Buffer.from('\xa4\xeb\r\n\xaf\xbe', 'latin1');
    const before = createEditorSnapshot(importAnsi(source, profile, settings), {}, profile);
    const {snapshot} = planColorizeBatch(before, {
        brush: {fg: 0, bg: 1, paintFg: true, paintBg: true, right: {fg: 11, bg: 9}},
        targets: [{x: 0, y: 0}, {x: 1, y: 1}]
    }, profile);
    const saved = encodeAnsi(snapshot.state, {profile, rendering: settings});
    assert.ok(saved.includes(Buffer.from('\xa4\x1b[0;1;33;41m\xeb', 'latin1')));
    assert.ok(saved.includes(Buffer.from('\xaf\x1b[0;1;33;41m\xbe', 'latin1')));
    const reopened = importAnsi(saved, profile, settings);
    for (const owner of [0, reopened.columns]) {
        assert.deepEqual(reopened.cells[owner + 1], {owner, bytes: null, fg: 11, bg: 1, blink: false});
    }
});
test('bright insert keeps shifted flags and leaves an edge-split cleanup space nonblinking',()=>{
    const s=base(),state=applyOperation(s.state,{type:'place',x:4,y:0,bytes:[0xa2,0xcc],attrs:[{fg:9,bg:1,blink:true},{fg:3,bg:2,blink:true}]},p).state;
    const r=planTextEdit(createEditorSnapshot(state,{},p),{type:'type',mode:'insert',bytes:[65],fg:14,bg:12},p);
    assert.deepEqual(r.snapshot.state.cells[0],{owner:0,bytes:[65],fg:14,bg:4,blink:true});
    assert.deepEqual(r.snapshot.state.cells[5],{owner:5,bytes:[32],fg:14,bg:4,blink:false});
});
