const assert = require('node:assert/strict');
const {createPanel} = require('../../app/big5/panel');
const {selectTool} = require('./tool-controls');
const {openChooser} = require('./chooser-controls');

// Catches a queued channel change taking effect after modal/document/admission
// ownership was lost, even if admission is restored before the drain resolves.
async function run({family = 'line'} = {}) {
    const ui = await require('../../app/big5/controller').ready; await ui.idle();
    const before = ui.session.snapshot(), bundle = ui.session.activeResources();
    for (const control of ['paint-bg','split','right-fg']) for (const reason of ['modal-round-trip','saving-round-trip','blocked-round-trip','epoch','blur','failure','tool','dispose']) {
        let drain = Promise.resolve(), release;
        const panel = createPanel({...bundle, command:ui.command, finishFreehand:() => drain});
        const root = [...document.querySelectorAll('#big5-panel')].at(-1), toolboxRoot = [...document.querySelectorAll('#big5-toolbox')].at(-1);
        try {
            panel.update(before);
            await selectTool(`${family}-colorize`,{root,toolboxRoot,idle:()=>panel.idle()});
            assert.equal(panel.getColorizeChoice().paintBg,false);
            root.querySelector(`#big5-${family}-split`).click(); await panel.idle();
            const splitState = () => [root.querySelector(`#big5-${family}-split`).getAttribute('aria-pressed'), root.querySelector(`#big5-${family}-right-fg`).dataset.colorIndex];
            const choice = splitState();
            drain = new Promise(resolve => { release = resolve; });
            root.querySelector(`#big5-${family}-${control}`).click();
            if(control==='right-fg')root.querySelector('[data-draw-color="12"]').click();
            assert.equal(panel.toolChangeBusy(),true);
            if(reason==='modal-round-trip') { openChooser(root); assert.equal(root.querySelector(`#big5-${family}-paint-bg`).disabled,true); root.querySelector('[data-chooser-cancel]').click(); }
            if(reason==='saving-round-trip') { panel.update({...before,saving:true}); assert.equal(root.querySelector(`#big5-${family}-paint-bg`).disabled,true); panel.update(before); }
            if(reason==='blocked-round-trip') { panel.update({...before,blockedReasons:['PROFILE_MISMATCH']}); assert.equal(root.querySelector(`#big5-${family}-paint-bg`).disabled,true); panel.update(before); }
            if(reason==='epoch') panel.update({...before,documentEpoch:before.documentEpoch+1});
            if(reason==='blur') window.dispatchEvent(new Event('blur'));
            if(reason==='tool') toolboxRoot.querySelector('#big5-tool-select').click();
            if(reason==='dispose') panel.dispose();
            release(reason==='failure'?{ok:false,error:{message:'Injected channel drain refusal'}}:{ok:true}); await panel.idle();
            if(reason!=='dispose') {
                const after=panel.getColorizeChoice();
                assert.equal(after.paintBg,false,`${control}/${reason}: stale channel intent must not revive`);
                if(reason!=='epoch') assert.deepEqual(splitState(),choice,`${control}/${reason}: stale Split/Right intent must not revive`);
            }
            assert.deepEqual(ui.session.snapshot(),before,`${reason}: controls never change artwork/history`);
        } finally { release?.({ok:true}); panel.dispose(); }
    }
    for(const reason of ['escape','saving','blocked','epoch','dispose']){
        const panel=createPanel({...bundle,command:ui.command,finishFreehand:()=>Promise.resolve()});
        const root=[...document.querySelectorAll('#big5-panel')].at(-1),toolboxRoot=[...document.querySelectorAll('#big5-toolbox')].at(-1);
        try{
            panel.update(before);await selectTool(`${family}-colorize`,{root,toolboxRoot,idle:()=>panel.idle()});
            root.querySelector(`#big5-${family}-split`).click();await panel.idle();
            root.querySelector(`#big5-${family}-right-fg`).click();
            const stale=root.querySelector('[data-draw-color="12"]');assert.ok(stale);assert.equal(panel.chooserOpen(),true);
            assert.equal(toolboxRoot.querySelector('#big5-tool-draw').disabled,true);
            assert.equal([...document.querySelectorAll('#big5-typing-palette')].at(-1).querySelector('[data-typing-color]').disabled,true);
            if(reason==='escape')document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
            if(reason==='saving')panel.update({...before,saving:true});
            if(reason==='blocked')panel.update({...before,blockedReasons:['PROFILE_MISMATCH']});
            if(reason==='epoch')panel.update({...before,documentEpoch:before.documentEpoch+1});
            if(reason==='dispose')panel.dispose();
            assert.equal(root.querySelector('#big5-draw-palette'),null,`${reason} retires popup`);stale.click();await panel.idle();
            if(reason!=='dispose'&&reason!=='epoch')assert.equal(root.querySelector(`#big5-${family}-right-fg`).dataset.colorIndex,'7','Retired palette cannot change Right');
            assert.deepEqual(ui.session.snapshot(),before);
        }finally{panel.dispose();}
    }
    console.log(`PASS: ${family} channel queued-change modal/admission round-trip, epoch/blur/failure/tool/disposal guards preserve channels and artwork`);
    return true;
}
module.exports = {run};
