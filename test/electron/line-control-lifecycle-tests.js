const assert = require('node:assert/strict');
const {createPanel} = require('../../app/big5/panel');
const {selectTool} = require('./tool-controls');
const {openChooser} = require('./chooser-controls');

// Catches a queued channel change taking effect after modal/document/admission
// ownership was lost, even if admission is restored before the drain resolves.
async function run({family = 'line'} = {}) {
    const ui = await require('../../app/big5/controller').ready; await ui.idle();
    const before = ui.session.snapshot(), bundle = ui.session.activeResources();
    for (const reason of ['modal-round-trip','saving-round-trip','blocked-round-trip','epoch','blur','failure','tool','dispose']) {
        let drain = Promise.resolve(), release;
        const panel = createPanel({...bundle, command:ui.command, finishFreehand:() => drain});
        const root = [...document.querySelectorAll('#big5-panel')].at(-1), toolboxRoot = [...document.querySelectorAll('#big5-toolbox')].at(-1);
        try {
            panel.update(before);
            await selectTool(`${family}-colorize`,{root,toolboxRoot,idle:()=>panel.idle()});
            assert.equal(panel.getColorizeChoice().paintBg,false);
            drain = new Promise(resolve => { release = resolve; });
            root.querySelector(`#big5-${family}-paint-bg`).click();
            assert.equal(panel.toolChangeBusy(),true);
            if(reason==='modal-round-trip') { openChooser(root); assert.equal(root.querySelector(`#big5-${family}-paint-bg`).disabled,true); root.querySelector('[data-chooser-cancel]').click(); }
            if(reason==='saving-round-trip') { panel.update({...before,saving:true}); assert.equal(root.querySelector(`#big5-${family}-paint-bg`).disabled,true); panel.update(before); }
            if(reason==='blocked-round-trip') { panel.update({...before,blockedReasons:['PROFILE_MISMATCH']}); assert.equal(root.querySelector(`#big5-${family}-paint-bg`).disabled,true); panel.update(before); }
            if(reason==='epoch') panel.update({...before,documentEpoch:before.documentEpoch+1});
            if(reason==='blur') window.dispatchEvent(new Event('blur'));
            if(reason==='tool') toolboxRoot.querySelector('#big5-tool-select').click();
            if(reason==='dispose') panel.dispose();
            release(reason==='failure'?{ok:false,error:{message:'Injected channel drain refusal'}}:{ok:true}); await panel.idle();
            if(reason!=='dispose') assert.equal(panel.getColorizeChoice().paintBg,false,`${reason}: stale channel intent must not revive`);
            assert.deepEqual(ui.session.snapshot(),before,`${reason}: controls never change artwork/history`);
        } finally { release?.({ok:true}); panel.dispose(); }
    }
    console.log(`PASS: ${family} channel queued-change modal/admission round-trip, epoch/blur/failure/tool/disposal guards preserve channels and artwork`);
    return true;
}
module.exports = {run};
