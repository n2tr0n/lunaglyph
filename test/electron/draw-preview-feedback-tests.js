const assert = require('node:assert/strict');
const {createPanel} = require('../../app/big5/panel');
const {createNotificationView} = require('../../app/big5/notification-view');
const {selectTool} = require('./tool-controls');

// Catches silent preview failure, brush mutation, and warnings from retired renders.
// Only the renderer's async boundary is faulted; panel, renderer success path,
// notification store/view, tool admission and document snapshots are production.
async function run({family = 'draw'} = {}) {
    const ui = await require('../../app/big5/controller').ready; await ui.idle();
    const bundle = ui.session.activeResources(), before = ui.session.snapshot();
    const notifications = createNotificationView({document});
    let fault = null;
    const panel = createPanel({...bundle, command: ui.command,
        notifier: {push: notifications.store.push, attachPersistentFeedback: notifications.attachPersistentFeedback, feedbackCursor: {lastId: 0}},
        renderer: {...bundle.renderer, glyphStatus: bundle.renderer.glyphStatus, async renderGlyph(request) {
            if (request.bytes.length === 1 && request.bytes[0] === 35 && fault) {
                const captured = fault;
                captured.entered?.();
                if (captured.gate) await captured.gate;
                throw Error('Injected Draw preview render failure');
            }
            return bundle.renderer.renderGlyph(request);
        }}});
    const root = [...document.querySelectorAll('#big5-panel')].at(-1), toolboxRoot = [...document.querySelectorAll('#big5-toolbox')].at(-1);
    const status = {...before, typingColors: {fg: 7, bg: 0}};
    const draw = () => selectTool(family === 'draw' ? 'freehand' : `${family}-character`, {root, toolboxRoot, idle: () => panel.idle()});
    const normal = () => {
        const glyph = root.querySelector(`#big5-${family}-glyph`);
        assert.equal(glyph.title, 'Choose drawing character');
        assert.equal(glyph.getAttribute('aria-label'), 'Choose drawing character · bytes 23');
        assert.equal(glyph.hasAttribute('aria-invalid'), false);
    };
    try {
        panel.update(status); fault = {};
        await draw();
        const feedback = notifications.store.snapshot();
        assert.equal(feedback.length, 1, 'Current Draw preview failure publishes exactly one bottom notification');
        assert.equal(feedback[0].severity, 'warning');
        assert.match(feedback[0].message, /drawing.*preview.*unavailable/i);
        assert.match(feedback[0].message, /drawing.*available|editing.*available/i);
        assert.equal(notifications.root.hidden, false);
        const glyph = root.querySelector(`#big5-${family}-glyph`), well = root.querySelector(`#big5-${family}-glyph-preview`);
        assert.match(glyph.title, /preview.*unavailable/i);
        assert.match(glyph.getAttribute('aria-label'), /preview.*unavailable/i);
        assert.match(glyph.getAttribute('aria-label'), /bytes 23/);
        assert.equal(glyph.getAttribute('aria-invalid'), 'true');
        assert.notEqual(well.textContent, '?', 'Failure is not a literal question-mark brush preview');
        assert.deepEqual(panel.getDrawingChoice(), {bytes:[35], profileHash:bundle.profile.fingerprint, attrs:[{fg:7,bg:0}]}, 'A failed preview neither replaces nor rejects the actual brush');
        assert.deepEqual(ui.session.snapshot(), before, 'Preview failure changes no artwork, history or session state');
        console.log('PASS: current Draw preview failure warns through real bottom notifier and preserves exact brush/artwork');

        fault = null; panel.update({...status, typingColors:{fg:12,bg:1}}); await panel.idle(); normal();
        assert.ok(well.querySelector('canvas'), 'Successful next request restores the real renderer preview');
        notifications.store.clear();
        let epoch = status.documentEpoch;
        for (const retirement of ['new-choice', 'tool', 'document', 'disposal']) {
            let release, entered;
            const gate = new Promise(resolve => { release = resolve; }), reached = new Promise(resolve => { entered = resolve; });
            fault = {gate, entered};
            panel.update({...status, documentEpoch:epoch, typingColors:{fg:14,bg:2}});
            await reached;
            fault = null;
            if (retirement === 'new-choice') panel.update({...status,documentEpoch:epoch,typingColors:{fg:3,bg:6}});
            else if (retirement === 'tool') { toolboxRoot.querySelector('#big5-tool-select').click(); await Promise.resolve(); }
            else if (retirement === 'document') panel.update({...status,documentEpoch:++epoch});
            else panel.dispose();
            release(); await panel.idle();
            assert.deepEqual(notifications.store.snapshot(), [], `${retirement}: obsolete rejection must not publish a ghost warning`);
            assert.deepEqual(ui.session.snapshot(), before, `${retirement}: preview failure changes no artwork/history`);
            if (retirement === 'new-choice') { normal(); assert.ok(well.querySelector('canvas')); }
            if (retirement === 'tool' || retirement === 'document') { assert.equal(well.childNodes.length,0); normal(); }
            if (retirement !== 'disposal') {
                // Re-arm a distinct successful Draw request before the next fault.
                panel.update({...status, documentEpoch:epoch, typingColors:{fg:12,bg:1}});
                await draw(); normal();
            }
        }
        console.log('PASS: new request, tool/document retirement and disposal suppress stale Draw preview warnings; success restores tooltip/accessibility');
    } finally { fault = null; panel.dispose(); notifications.dispose(); }
    return true;
}
module.exports = {run};
