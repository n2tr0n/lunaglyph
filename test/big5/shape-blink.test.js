const test = require('node:test'), assert = require('node:assert/strict');
const {createSession} = require('../../app/big5/session');
const {captureCandidateCommand} = require('../../app/big5/line-command');
const {profile, rendering} = require('./helpers');
const context = s => { const {state, cursor, selection, rectangle} = s.snapshot(); return {state, cursor, selection, rectangle}; };
function setup(family, fill = 'outline') {
    const p = profile(), options = {}, published = [];
    const s = createSession({profile:p, rendering:rendering(), lineInputAllowed:() => !options.revoked,
        notify:n => published.push(n), renderer:{glyphStatus:() => ({available:false}), async render(state) {
            if (options.gate) { options.started(); await options.gate; }
            if (options.fail) throw Error('injected shape render failure');
            return {state, canvases:[], hiddenCanvases:null, hasBlink:state.cells.some(c => c.blink)};
        }}});
    const token = id => ({lineId:id, documentEpoch:s.snapshot().documentEpoch, profileHash:p.fingerprint});
    const begin = (blink = true, origin = {x:3,y:1}, id = 1) => ({type:`begin${family}`, ...token(id), mode:'blink', origin, blink, ...(family === 'Line' ? {} : {fill})});
    const update = (endpoint, id = 1) => ({type:`update${family}`, ...token(id), endpoint});
    const end = (cancel = false, id = 1) => ({type:`${cancel ? 'cancel' : 'commit'}${family}`, ...token(id)});
    return {s, options, published, begin, update, end};
}
for (const family of ['Line','Rectangle','Ellipse']) for (const fill of (family === 'Line' ? ['outline'] : ['outline','filled'])) {
    // Catches owner expansion, colour mutation, glyph checks, preview accumulation and partial history.
    test(`${family}/${fill} Blink targets a continuation independently with exact history and no-op Redo`, async () => {
        const {s,begin,end} = setup(family,fill);
        await s.dispatch({type:'place',x:2,y:1,bytes:[162,204],attrs:[{fg:14,bg:4,blink:true},{fg:9,bg:2,blink:false}]});
        const before = context(s), want = structuredClone(before); want.state.cells[83].blink = true;
        assert.equal((await s.dispatch(begin())).ok,true,'Blink does not require an available drawing glyph');
        assert.deepEqual(context(s),before,'preview never mutates committed state');
        assert.deepEqual(s.snapshot().line.render.state,want.state);
        assert.equal((await s.dispatch(end())).changed,true); assert.deepEqual(context(s),want);
        await s.dispatch({type:'undo'}); assert.deepEqual(context(s),before);
        await s.dispatch({type:'redo'}); assert.deepEqual(context(s),want);
        await s.dispatch(begin(false,{x:3,y:1},2)); await s.dispatch(end(false,2)); assert.deepEqual(context(s),before);
        await s.dispatch({type:'undo'}); assert.deepEqual(context(s),want); assert.equal(s.snapshot().canRedo,true);
        await s.dispatch(begin(true,{x:3,y:1},3)); assert.equal((await s.dispatch(end(false,3))).changed,false);
        assert.equal(s.snapshot().canRedo,true); assert.deepEqual(context(s),want);
    });
    test(`${family}/${fill} shrinking candidate replaces flags on spaces and cancel preserves clean base`, async () => {
        const {s,begin,update,end} = setup(family,fill), before = context(s);
        assert.equal((await s.dispatch(begin(true,{x:4,y:1}))).ok,true);
        await s.dispatch(update({x:7,y:1}));
        const wide = structuredClone(before);
        for (const x of (family === 'Ellipse' ? [1,2,3,4,5,6,7] : [4,5,6,7])) wide.state.cells[80+x].blink = true;
        assert.deepEqual(s.snapshot().line.render.state,wide.state);
        await s.dispatch(update({x:4,y:1})); const small = structuredClone(before); small.state.cells[84].blink = true;
        assert.deepEqual(s.snapshot().line.render.state,small.state);
        await s.dispatch(end(true)); assert.deepEqual(context(s),before); assert.equal(s.snapshot().dirty,false);
        assert.equal(s.snapshot().canUndo,false); assert.equal(s.snapshot().line,null);
    });
    test(`${family}/${fill} reverse and clipped width-one geometry is independent of whole characters`, async () => {
        const {s,begin,update,end} = setup(family,fill), before = context(s), want = structuredClone(before);
        await s.dispatch(begin(true,{x:2,y:1})); await s.dispatch(update({x:0,y:1}));
        for (const x of (family === 'Ellipse' ? [0,1,2,3,4] : [0,1,2])) want.state.cells[80+x].blink = true;
        await s.dispatch(end()); assert.deepEqual(context(s),want);
        await s.dispatch({type:'undo'}); assert.deepEqual(context(s),before);
    });
}
test('shape Blink exact command capture rejects hostile fields without getters or traps', () => {
    const {begin,update,end} = setup('Rectangle'), command = begin(), captured = captureCandidateCommand(command);
    command.origin.x = 50; command.blink = false; assert.deepEqual(captured.origin,{x:3,y:1}); assert.equal(captured.blink,true); assert.ok(Object.isFrozen(captured.origin));
    let reads = 0;
    const badGetter = Object.defineProperty({...begin()},'blink',{enumerable:true,get(){reads++;throw Error('getter');}});
    const badProxy = new Proxy(begin(),{getPrototypeOf(){reads++;throw Error('trap');}});
    const withoutBlink = begin(); delete withoutBlink.blink;
    for (const bad of [withoutBlink,badGetter,badProxy,{...begin(),blink:1},{...begin(),blink:null},
        ...['bytes','attrs','fg','bg','paintFg','paintBg','right','extra'].map(k => ({...begin(),[k]:0})),
        {...begin(),fill:'bad'},{...begin(),lineId:0},{...begin(),documentEpoch:-1},{...begin(),profileHash:'bad'},
        {...begin(),origin:{x:300,y:0}},{...begin(),origin:{x:1,y:0,extra:true}},
        {...update({x:1,y:0}),blink:true},{...end(),blink:true}]) assert.throws(() => captureCandidateCommand(bad),e => e.code === 'INVALID_COMMAND');
    assert.equal(reads,0);
});
for (const reason of ['cancel','revoke','failure','undo','png']) test(`delayed shape Blink ${reason} discards candidate without altering Redo`, async t => {
    const {s,options,published,begin,update,end} = setup('Rectangle','filled');
    await s.dispatch({type:'place',x:30,y:0,bytes:[65]}); await s.dispatch({type:'undo'}); const before = context(s);
    let release; options.gate = new Promise(r => release = r); t.after(() => release());
    const reached = new Promise(r => options.started = r), b = s.dispatch(begin());
    await Promise.race([reached,b.then(r => assert.equal(r.ok,true,'begin must reach raster'))]);
    const u = s.dispatch(update({x:20,y:3}));
    let stop;
    if (reason === 'cancel') stop = s.dispatch(end(true));
    if (reason === 'revoke') options.revoked = true;
    if (reason === 'failure') options.fail = true;
    if (reason === 'undo') stop = s.dispatch({type:'undo'});
    if (reason === 'png') stop = s.dispatch({type:'exportPng'});
    options.gate = null; release(); await b; await u; if (stop) await stop;
    assert.deepEqual(context(s),before); assert.equal(s.snapshot().canRedo,true); assert.equal(s.snapshot().line,null);
    assert.equal(published.some(n => n.line?.render),false,'retired candidate cannot publish');
    assert.equal((await s.dispatch(end())).changed,false);
    assert.equal((await s.dispatch(begin(true,{x:1,y:1}))).ok,false,'identity cannot be reused');
});
test('filled rectangle Blink crosses 128-target batches without expanding boundary owners', async () => {
    const {s,begin,update,end} = setup('Rectangle','filled');
    await s.dispatch({type:'place',x:0,y:0,bytes:[162,204],attrs:[{fg:14,bg:4,blink:false},{fg:9,bg:2,blink:false}]});
    await s.dispatch({type:'place',x:66,y:1,bytes:[164,81],attrs:[{fg:12,bg:1,blink:false},{fg:11,bg:5,blink:false}]});
    const before=context(s),want=structuredClone(before);
    for(let y=0;y<2;y++)for(let x=1;x<=66;x++)want.state.cells[y*80+x].blink=true;
    await s.dispatch(begin(true,{x:1,y:0})); await s.dispatch(update({x:66,y:1}));
    assert.deepEqual(s.snapshot().line.render.state,want.state); await s.dispatch(end()); assert.deepEqual(context(s),want);
    await s.dispatch({type:'undo'}); assert.deepEqual(context(s),before); await s.dispatch({type:'redo'}); assert.deepEqual(context(s),want);
});
test('queued Blink command captures Boolean/point before asynchronous rendering and ignores stale tokens', async t => {
    const {s,options,begin,update,end} = setup('Line'), before = context(s);
    let release; options.gate = new Promise(r => release = r); t.after(() => release()); const reached = new Promise(r => options.started = r);
    const c = begin(), b = s.dispatch(c); await Promise.race([reached,b.then(r => assert.equal(r.ok,true))]);
    c.origin.x = 10; c.blink = false; const move = update({x:5,y:1}), u = s.dispatch(move); move.endpoint.x = 40;
    const done = s.dispatch(end()); options.gate = null; release(); await b; await u; await done;
    const want = structuredClone(before); for (const x of [3,4,5]) want.state.cells[80+x].blink = true; assert.deepEqual(context(s),want);
    for (const bad of [{...begin(true,{x:1,y:1},2),documentEpoch:99},{...begin(true,{x:1,y:1},2),profileHash:'0'.repeat(64)}]) assert.equal((await s.dispatch(bad)).error.code,'STALE_INPUT');
    assert.deepEqual(context(s),want);
});
