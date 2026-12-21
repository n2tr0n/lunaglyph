const assert = require('node:assert/strict');
const {ipcRenderer} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const {assertAnsiGrid} = require('../ansi-grid.cjs');
const {assertSourceArrival, bottomWarnings} = require('./source-warning-assertions');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
exports.run = async ({scratch, savedPath}) => {
    const ui = await require('../../app/big5/controller').ready; await ui.idle();
    const $ = id => document.getElementById(id);
    const root = $('big5-notifications');
    // Real view/store with a controlled clock: transient expiry must never own
    // the lifetime of an unresolved client operation or its recovery controls.
    {
        let now = 0, expire;
        const store = require('../../app/big5/notification-store').createNotificationStore({clock: {now: () => now,
            setTimeout: fn => { expire = fn; return 1; }, clearTimeout: () => { expire = null; }}});
        const isolatedDocument = document.implementation.createHTMLDocument('Recovery lifetime');
        const view = require('../../app/big5/notification-view').createNotificationView({document: isolatedDocument, store});
        const oldNode = isolatedDocument.createElement('div'); oldNode.textContent = 'Unsaved bank change';
        const old = view.attachPersistentFeedback(oldNode); old.update(true);
        store.push({message: 'temporary'}); now = 30000; expire();
        assert.equal(store.snapshot().length, 0); assert.equal(view.root.hidden, false, 'expiry cannot hide active recovery');
        assert.equal(view.root.contains(oldNode), true);
        store.push({message: 'dismiss me'}); view.root.querySelector('[aria-label="Dismiss notification"]').click();
        assert.equal(view.root.hidden, false, 'individual dismissal cannot hide active recovery');
        const replacement = isolatedDocument.createElement('div'); replacement.textContent = 'Current bank change';
        const current = view.attachPersistentFeedback(replacement); current.update(true);
        old.update(true); old.dispose();
        assert.equal(oldNode.isConnected, false); assert.equal(view.root.contains(replacement), true, 'retired attachment cannot mutate its replacement');
        store.clear(); assert.equal(view.root.hidden, false);
        current.update(false); assert.equal(view.root.hidden, true, 'resolution releases overlay visibility');
        current.update(true); current.dispose(); assert.equal(view.root.hidden, true, 'panel disposal synchronously removes recovery');
        assert.equal(view.root.contains(replacement), false);
        view.dispose(); current.update(true); old.update(true);
        assert.equal(view.root.isConnected, false, 'late attachment updates cannot revive a disposed view');
        console.log('PASS persistent recovery survives transient expiry/dismissal; replacement/disposal rejects stale updates');
    }
    assert.ok(root, 'production window needs bottom notification panel');
    assert.equal($('big5-test-messages'), null, 'normal production startup must not construct the test-message button');
    assert.equal($('big5-notification-tester'), null, 'normal production startup must not construct the message tester');
    const fixtureStyle = document.createElement('style');
    fixtureStyle.textContent = fs.readFileSync(path.join(__dirname, 'fixtures/notification-tester.css'), 'utf8');
    document.head.append(fixtureStyle);
    const tester = require('./fixtures/notification-tester').createNotificationTester({document, push: ui.notify,
        allowed: () => !document.getElementById('big5-settings-modal')});
    window.addEventListener('unload', tester.dispose, {once: true});
    const list = $('big5-notification-list'), entries = () => [...list.children];
    const bounds = () => { const r = $('canvas_container').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
    let baseline = bounds(); const snapshot = () => JSON.stringify(ui.session.snapshot());
    const mouse = (x, y, type = 'mouseMoved', extra = {}) => ipcRenderer.invoke('notification-test-input', {method: 'Input.dispatchMouseEvent', params: {type, x, y, ...extra}});
    const click = async node => { const r = node.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
        await mouse(x, y); await mouse(x, y, 'mousePressed', {button: 'left', clickCount: 1}); await mouse(x, y, 'mouseReleased', {button: 'left', clickCount: 1}); };
    const key = key => ipcRenderer.invoke('notification-test-input', {method: 'Input.dispatchKeyEvent', params: {type: 'keyDown', key}});
    assert.equal(root.hidden, true); assert.equal(list.getAttribute('role'), 'log'); assert.equal(list.getAttribute('aria-live'), 'polite');
    assert.equal($('toolbar').contains(root), false); assert.equal($('big5-panel').querySelector('#big5-error, #big5-input-warnings'), null);
    await ui.command({type: 'unknown-example-command'}); await ui.idle();
    assert.equal(entries().length, 1); assert.match(list.textContent, /UNSUPPORTED_COMMAND/);
    assert.deepEqual(bounds(), baseline); assert.ok(root.getBoundingClientRect().bottom <= $('statusbar').getBoundingClientRect().top + 1);
    await mouse(2, 2); ui.focusArtwork(); await wait(30050);
    assert.equal(root.hidden, true, 'actual command error expires after thirty real seconds');
    console.log('PASS real-clock command expiry / stable artwork geometry');
    const beforeDrain = snapshot();
    await ipcRenderer.invoke('notification-test-drain'); await wait(40); await ui.idle();
    assert.equal(entries().length, 1); assert.match(list.textContent, /SIMULATED_DRAIN_REJECTION/); assert.equal(snapshot(), beforeDrain);
    $('big5-dismiss-notifications').click(); console.log('PASS native queued drain rejection uses the same visible queue');

    await ui.command({type: 'reportInputFeedback', code: 'INPUT_ROUTE_DISABLED'});
    const record = ui.session.snapshot().inputFeedback.at(-1); assert.match(list.textContent, /INPUT_ROUTE_DISABLED/);
    for (let i = 0; i < 3; i++) await ui.command({type: 'setTypingColors', fg: 7, bg: 0});
    assert.equal(entries().length, 1, 'ordinary publications do not replay feedback');
    await ui.command({type: 'reportInputFeedback', code: 'INPUT_ROUTE_DISABLED'}); assert.equal(entries().length, 2, 'genuine repeated feedback stacks');
    const retained = list.textContent; await ui.command({type: 'undo'}); assert.equal(list.textContent, retained, 'success does not clear messages');
    await click($('big5-dismiss-notifications')); assert.equal(entries().length, 0); assert.ok(ui.session.snapshot().inputFeedback.some(item => item.id === record.id));
    await ui.command({type: 'setTypingColors', fg: 7, bg: 0}); assert.equal(entries().length, 0, 'dismissed feedback does not return on refresh');
    await ui.command({type: 'commitText', text: '\u0001', documentEpoch: ui.session.snapshot().documentEpoch});
    assert.equal(entries().length, 1, 'controller expansion updates the same diagnostic event'); assert.match(list.textContent, /CONTROL_INPUT_REJECTED/);
    $('big5-dismiss-notifications').click();
    console.log('PASS stacked feedback / refresh dedup / same-event controller update / diagnostic retention');

    const concurrent = await Promise.all([
        ui.command({type: 'commitText', text: '\u0001', documentEpoch: ui.session.snapshot().documentEpoch}),
        ui.command({type: 'reportInputFeedback', code: 'INPUT_ROUTE_DISABLED'})
    ]);
    assert.equal(concurrent[0].ok, false); assert.equal(concurrent[1].ok, true);
    assert.equal(entries().length, 2, 'Concurrent distinct diagnostics must not duplicate the first command error');
    assert.equal(entries().filter(node => node.textContent.includes('CONTROL_INPUT_REJECTED')).length, 1);
    assert.equal(entries().filter(node => node.textContent.includes('INPUT_ROUTE_DISABLED')).length, 1);
    $('big5-dismiss-notifications').click();
    await Promise.all([1, 2].map(() => ui.command({type: 'commitText', text: '\u0001', documentEpoch: ui.session.snapshot().documentEpoch})));
    assert.equal(entries().length, 2, 'Concurrent identical diagnostic events must each appear once');
    $('big5-dismiss-notifications').click();
    console.log('PASS concurrent distinct and identical command diagnostics retain one notification per event');

    const initialBounds = baseline, initialToolbarHeight = $('toolbar').getBoundingClientRect().height;
    await ui.command({type: 'open', kind: 'ansi', path: path.join(scratch, 'warning.ans')}); await ui.idle();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const warningBounds = bounds();
    assert.deepEqual([warningBounds[0], warningBounds[2], warningBounds[3]], [initialBounds[0], initialBounds[2], initialBounds[3]], 'source warning preserves artwork horizontal placement and dimensions');
    assertSourceArrival(document, ui.session.snapshot().state.source.diagnostics);
    assert.equal($('toolbar').getBoundingClientRect().height, initialToolbarHeight, 'source warning does not grow toolbar');
    assert.deepEqual(warningBounds, initialBounds, 'bottom source warning does not move artwork');
    baseline = warningBounds;
    const source = structuredClone(ui.session.snapshot().state.source); assert.match(source.diagnostics[0], /INCOMPLETE_ESCAPE/);
    $('big5-dismiss-notifications').click();
    $('big5-test-messages').click(); assert.equal($('big5-notification-tester').hidden, false);
    await ui.idle();
    const before = snapshot(), resources = ui.session.activeResources();
    const configPath = process.env.MOEB5_LOCAL_CONFIG, config = JSON.parse(fs.readFileSync(configPath));
    const fixedFiles = [configPath, ...['fontPath', 'profilePath'].map(name => path.resolve(path.dirname(configPath), config[name]))];
    const protectedFiles = () => [...fixedFiles, ...fs.readdirSync(scratch).filter(name => /\.(ans|png)$|^preferences\.json$/.test(name)).map(name => path.join(scratch, name))].sort().map(file => [file, crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')]);
    const filesBefore = protectedFiles(), clipboard = require('electron').clipboard;
    const clipboardState = () => clipboard.availableFormats().sort().map(format => [format, clipboard.readBuffer(format).toString('hex')]);
    const clipboardBefore = clipboardState();
    const catalogue = require('../../app/big5/notification-catalog').NOTIFICATION_CATALOG;
    assert.equal($('big5-test-message-type').options.length, catalogue.length);
    for (const item of catalogue) {
        $('big5-test-message-type').value = item.id; $('big5-test-message-type').dispatchEvent(new Event('change'));
        assert.ok($('big5-test-message-detail').textContent.includes(item.recovery));
        $('big5-test-generate').click(); assert.ok(entries().at(-1).textContent.includes(`[SIMULATED #`)); assert.ok(entries().at(-1).textContent.includes(item.id));
    }
    assert.equal(entries().length, catalogue.length); assert.equal(snapshot(), before); assert.equal(ui.session.activeResources(), resources);
    assert.ok(list.scrollHeight > list.clientHeight); assert.deepEqual(bounds(), baseline);
    root.dispatchEvent(new MouseEvent('mouseenter')); list.scrollTop = 0; $('big5-test-burst').click(); assert.equal(list.scrollTop, 0, 'new entries do not pull a reader away from older text');
    list.scrollTop = list.scrollHeight; $('big5-test-burst').click(); assert.ok(list.scrollHeight - list.clientHeight - list.scrollTop <= 2);
    assert.equal(snapshot(), before); assert.deepEqual(ui.session.snapshot().state.source, source);
    assert.deepEqual(protectedFiles(), filesBefore, 'tester does not mutate artwork, preferences, config or resource files');
    assert.deepEqual(clipboardState(), clipboardBefore, 'tester does not mutate clipboard');
    ui.notify({message: '<img src=x onerror="throw 1"><script>throw 2</script>'}); assert.equal(list.querySelector('img, script'), null); assert.match(list.textContent, /<img/);
    const existing = entries().length; entries()[0].querySelector('button').click(); assert.equal(entries().length, existing - 1);
    assert.ok(root.contains(document.activeElement));
    console.log(`PASS all ${catalogue.length} catalogue examples / inert bursts / bounded scroll / text safety / individual dismissal`);

    $('big5-dismiss-notifications').click();
    for (let i = 0; i < 100; i++) ui.notify({message: `Eviction anchor ${i}`});
    const reading = entries()[50];
    list.scrollTop += reading.getBoundingClientRect().top - list.getBoundingClientRect().top - 20;
    const readingTop = reading.getBoundingClientRect().top;
    ui.notify({message: 'Eviction newcomer'});
    assert.equal(entries().length, 100); assert.equal(reading.isConnected, true);
    assert.ok(Math.abs(reading.getBoundingClientRect().top - readingTop) < 1, 'Evicting an older item must keep the surviving reading anchor stationary');
    $('big5-dismiss-notifications').click();
    console.log('PASS bounded eviction preserves the visible reading anchor');

    const testerPanel = $('big5-notification-tester'), header = testerPanel.firstChild, r = header.getBoundingClientRect(), initialLeft = testerPanel.getBoundingClientRect().left;
    await mouse(r.x + 20, r.y + 8, 'mousePressed', {button: 'left', buttons: 1, clickCount: 1});
    await mouse(r.x + 70, r.y + 28, 'mouseMoved', {button: 'left', buttons: 1}); await mouse(r.x + 70, r.y + 28, 'mouseReleased', {button: 'left', buttons: 0, clickCount: 1});
    assert.notEqual(testerPanel.getBoundingClientRect().left, initialLeft, 'trusted pointer drag moves the tester');
    assert.equal(document.activeElement, header, 'drag handle owns focus');
    const edgeHeader = header.getBoundingClientRect();
    await mouse(edgeHeader.x + 20, edgeHeader.y + 8, 'mousePressed', {button: 'left', buttons: 1, clickCount: 1});
    await mouse(innerWidth - 5, edgeHeader.y + 8, 'mouseMoved', {button: 'left', buttons: 1});
    await mouse(innerWidth - 5, edgeHeader.y + 8, 'mouseReleased', {button: 'left', buttons: 0, clickCount: 1});
    const oldSize = await ipcRenderer.invoke('notification-test-resize', {width: 800, height: 700});
    try { const moved = testerPanel.getBoundingClientRect(); assert.ok(moved.left >= 0 && moved.right <= innerWidth + 1, 'Window resizing must keep tester controls reachable'); }
    finally { await ipcRenderer.invoke('notification-test-resize', oldSize); }
    await click(testerPanel.querySelector('[aria-label="Close message tester"]')); assert.equal(testerPanel.hidden, true); assert.equal($('big5-test-messages').hidden, false);
    await click($('big5-test-messages')); assert.equal(testerPanel.hidden, false); assert.equal(snapshot(), before);
    await key('F1'); await key('a'); await ui.idle(); assert.equal(snapshot(), before, 'tester keyboard must not type/draw');
    $('big5-dismiss-notifications').click(); testerPanel.querySelector('[aria-label="Close message tester"]').click();
    await ui.command({type: 'open', kind: 'ansi', path: path.join(scratch, 'warning.ans')}); await ui.idle();
    assertSourceArrival(document, source.diagnostics);
    await mouse(2, 2); ui.focusArtwork(); await wait(1200);
    const nr = root.getBoundingClientRect(); await mouse(nr.x + 20, nr.y + 8); await wait(30200);
    assert.equal(entries().length, 1, 'trusted hover pauses beyond the expiry deadline');
    list.focus(); await mouse(2, 2); await wait(1000); assert.equal(entries().length, 1, 'focus continues pause after hover ends');
    ui.focusArtwork(); await wait(300); assert.equal(entries().length, 1, 'resume preserves remaining time, not instant deletion');
    $('big5-dismiss-notifications').click(); assert.equal(root.hidden, true); assert.deepEqual(ui.session.snapshot().state.source, source);
    console.log('PASS trusted hover/focus pause / remaining duration / tester drag-close-reopen / keyboard ownership');

    await ui.command({type: 'commitText', text: 'B', documentEpoch: ui.session.snapshot().documentEpoch});
    ui.notify({message: 'keep through canceled Close'}); const closing = await ui.handleCommand({type: 'close'});
    assert.equal(closing.closed, false); assert.ok($('big5-notifications')); assert.match(list.textContent, /keep through canceled/);
    $('big5-test-messages').click(); $('big5-test-generate').click(); assert.ok(entries().at(-1).textContent.includes('SIMULATED'));
    assert.equal(ui.session.snapshot().canUndo, true, 'native Undo has a real edit to undo');
    header.focus();
    const beforeUndo = snapshot();
    const undoKey = {key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90,
        modifiers: process.platform === 'darwin' ? 4 : 2};
    for (const type of ['keyDown', 'keyUp']) {
        await ipcRenderer.invoke('notification-test-input', {method: 'Input.dispatchKeyEvent',
            params: {type, ...undoKey}});
    }
    await ui.idle();
    assert.equal(snapshot(), beforeUndo, 'native Undo must not reach the artwork while the tester handle has focus');
    console.log('PASS canceled Close retains live notification/tester lifecycle');
    const beforeModal = snapshot(), messagesBeforeModal = list.textContent;
    await ui.handleCommand({type: 'showSettings'});
    for (let i = 0; i < 100 && !$('big5-settings-modal'); i++) await wait(20);
    assert.ok($('big5-settings-modal'), 'real settings modal opens');
    $('big5-test-generate').click(); $('big5-dismiss-notifications').click();
    assert.equal(list.textContent, messagesBeforeModal, 'modal guards block tester/dismiss controls');
    assert.equal(snapshot(), beforeModal); $('big5-settings-modal').querySelector('[data-settings-close]').click();
    for (let i = 0; i < 100 && $('big5-settings-modal'); i++) await wait(20);
    assert.equal($('big5-settings-modal'), null); assert.ok(root.isConnected);
    console.log('PASS real settings modal excludes tester / dismissal / artwork changes');
    const beforeRefusal = snapshot(), retainedEntries = entries();
    const recovery = $('big5-personal-status');
    const refused = await ui.handleCommand({type: 'open', kind: 'ansi', path: path.join(scratch, 'unsupported.ans')});
    assert.equal(refused.ok, false); assert.equal(refused.error.code, 'UNSUPPORTED_CONTROL');
    assert.equal(snapshot(), beforeRefusal, 'refused ANSI Open retains the dirty artwork and source');
    assert.equal($('big5-notifications'), root);
    const afterRefusal = entries();
    assert.equal(afterRefusal.length, retainedEntries.length + 1);
    retainedEntries.forEach((node, index) => assert.equal(afterRefusal[index], node, 'refused Open retains existing notification nodes'));
    assert.match(afterRefusal.at(-1).textContent, /UNSUPPORTED_CONTROL/);
    assert.deepEqual(bottomWarnings(document).filter(message => source.diagnostics.includes(message)), [], 'refused Open cannot replay the active source warning');

    $('big5-notification-tester').querySelector('[aria-label="Close message tester"]').click();
    const edited = ui.session.snapshot().state;
    assert.equal((await ui.handleCommand({type: 'saveAs'})).ok, true);
    await ui.idle();
    assert.equal(ui.session.snapshot().savePath, savedPath);
    assert.equal(ui.session.snapshot().dirty, false);
    assert.deepEqual(ui.session.snapshot().state.source, source);
    assert.deepEqual(fs.readFileSync(path.join(scratch, 'warning.ans')), Buffer.from([65, 27, 91]));
    const savedBytes = fs.readFileSync(savedPath);
    assert.deepEqual(savedBytes.subarray(-2), Buffer.from([27, 91]), 'edited ANSI retains the incomplete escape tail');
    const beforeReopen = entries();
    const lastId = Number(beforeReopen.at(-1).dataset.notificationId);
    assert.equal((await ui.handleCommand({type: 'open', kind: 'ansi', path: savedPath})).ok, true);
    await ui.idle();
    const reopened = ui.session.snapshot();
    assert.equal($('big5-notifications'), root);
    const afterReopen = entries();
    assert.equal(afterReopen.length, beforeReopen.length + 1);
    beforeReopen.forEach((node, index) => assert.equal(afterReopen[index], node, 'ANSI activation retains existing notification nodes'));
    assert.equal($('big5-personal-status'), recovery);
    assert.equal(root.querySelectorAll('#big5-personal-status').length, 1);
    assert.deepEqual([reopened.state.columns, reopened.state.rows], [edited.columns, edited.rows]);
    assertAnsiGrid(edited.cells, reopened.state.cells);
    assert.equal(reopened.state.source.sha256, crypto.createHash('sha256').update(savedBytes).digest('hex'));
    assert.equal(reopened.state.source.diagnostics.length, 1);
    assert.match(reopened.state.source.diagnostics[0], /^INCOMPLETE_ESCAPE_TAIL /);
    assertSourceArrival(document, reopened.state.source.diagnostics, lastId);
    assert.equal(reopened.dirty, false);
    assert.equal(reopened.canUndo, false);
    ui.focusArtwork(); await mouse(2, 2); await wait(30050);
    assert.equal(root.hidden, true);
    assert.deepEqual(ui.session.snapshot().state.source, reopened.state.source);
    await ui.command({type: 'select', x: 0, y: 0}); assert.equal(entries().length, 0, 'expired source warning does not replay on publication');
    console.log('PASS refused ANSI Open and edited ANSI reopen retain queue identity; warning tail survives Save and expiry without replay');
    return 'PASS bottom notifications production';
};
