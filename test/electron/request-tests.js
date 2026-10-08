const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {ipcMain, dialog} = require('electron');
const {wait} = require('./setup-tests');
const controller = `require(${JSON.stringify(path.resolve(__dirname, '../../app/big5/controller'))})`;
const idle = win => win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.idle())`);
const snapshot = win => win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.snapshot())`);
const command = (win, cmd) => win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command(${JSON.stringify(cmd)})).then(r=>r.ok)`);

async function run({main, scratch, otherPath, projectPath}) {
    const windows = require('../../app/window'), originalNew = windows.new_doc;
    const originalOpen = dialog.showOpenDialogSync, originalChoose = dialog.showOpenDialog;
    const originalMessage = dialog.showMessageBox, originalEnv = process.env.MOEB5_LOCAL_CONFIG;
    const owned = [], requests = new Map(), completions = [];
    let dirtyInitialPath;
    const completed = (event, payload) => {
        if (event.senderFrame && event.senderFrame === event.sender.mainFrame) completions.push(payload);
    };
    ipcMain.on('big5_open_complete', completed);
    windows.new_doc = async function (...args) {
        const win = await originalNew.apply(this, args); owned.push(win);
        const send = win.send.bind(win);
        win.send = (channel, payload) => {
            if (channel === 'big5_initialize' && payload?.path) {
                requests.set(win.id, payload);
                if (payload.path === dirtyInitialPath) send('big5_command', {type: 'place', x: 0, y: 0, bytes: [67]});
            }
            return send(channel, payload);
        };
        return win;
    };
    try {
        for (const kind of ['project', 'ansi']) {
            const failedPath = path.join(scratch, `rejected-${kind}.${kind === 'project' ? 'mb5' : 'ans'}`);
            fs.writeFileSync(failedPath, kind === 'project' ? '{broken' : '\x1b[2J');
            const failed = await main.open_file(failedPath); await idle(failed);
            const error = await failed.webContents.executeJavaScript("document.getElementById('big5-error').textContent");
            assert.ok(error.includes(failedPath), 'Actual controller rejection identifies the initial path');
            assert.match(error, kind === 'project' ? /INVALID_JSON/ : /UNSUPPORTED/);
            assert.equal((await snapshot(failed)).sourcePath, null);
            assert.equal((await snapshot(failed)).projectPath, null);
            const immediate = await main.open_file(failedPath);
            assert.notEqual(immediate, failed, 'Retry immediately after actual rejection must deliver a new initial Open, not focus the failed owner');
            await idle(immediate);
            assert.ok((await immediate.webContents.executeJavaScript("document.getElementById('big5-error').textContent")).includes(failedPath), 'Immediate retry actually executes and rejects the still-malformed file');
            immediate.destroy();
            dialog.showOpenDialogSync = () => [otherPath];
            await main.open(failed, true); await idle(failed);
            assert.equal((await snapshot(failed)).sourcePath, otherPath);
            const beforeEdit = await snapshot(failed);
            assert.equal(await command(failed, {type: 'replace', x: 0, y: 0, bytes: [67]}), true);
            const edited = await snapshot(failed);
            const artwork = await failed.webContents.executeJavaScript("document.getElementById('canvas_container').querySelector('canvas').toDataURL()");
            assert.equal(edited.canUndo, true);
            fs.writeFileSync(failedPath, kind === 'project' ? fs.readFileSync(projectPath) : Buffer.from('R'));
            const repaired = await main.open_file(failedPath);
            assert.notEqual(repaired, failed, 'Repaired external Open must not focus unrelated current artwork');
            await idle(repaired);
            assert.equal((await snapshot(repaired))[kind === 'project' ? 'projectPath' : 'sourcePath'], failedPath, 'Retry actually activates the repaired file');
            assert.deepEqual((await snapshot(repaired)).state.cells[0].bytes, [kind === 'project' ? 65 : 82]);
            assert.equal(await main.open_file(failedPath), repaired, 'Successful source/project identity still deduplicates');
            assert.deepEqual(await snapshot(failed), edited, 'Other artwork, selection, paths and history stay untouched');
            assert.equal(await failed.webContents.executeJavaScript("document.getElementById('canvas_container').querySelector('canvas').toDataURL()"), artwork);
            assert.equal(await command(failed, {type: 'undo'}), true);
            assert.deepEqual((await snapshot(failed)).state, beforeEdit.state, 'Prior window retains a working Undo transaction');
            assert.equal(await command(failed, {type: 'redo'}), true);
            assert.deepEqual((await snapshot(failed)).state, edited.state);
            failed.destroy(); repaired.destroy();
        }
        dirtyInitialPath = path.join(scratch, 'initial-cancel.ans'); fs.writeFileSync(dirtyInitialPath, 'D');
        dialog.showMessageBox = async () => ({response: 1});
        const canceled = await main.open_file(dirtyInitialPath); await idle(canceled);
        assert.equal((await snapshot(canceled)).sourcePath, null, 'Actual initial Open cancellation preserves queued prior edit');
        assert.deepEqual((await snapshot(canceled)).state.cells[0].bytes, [67]);
        dirtyInitialPath = undefined;
        const retryCanceled = await main.open_file(path.join(scratch, 'initial-cancel.ans')); await idle(retryCanceled);
        assert.notEqual(retryCanceled, canceled, 'Cancellation releases only the terminal initial reservation');
        assert.equal((await snapshot(retryCanceled)).sourcePath, path.join(scratch, 'initial-cancel.ans'));
        canceled.destroy(); retryCanceled.destroy();

        process.env.MOEB5_LOCAL_CONFIG = path.join(scratch, 'request-missing-config.json');
        const pendingA = path.join(scratch, 'owned-pending-a.ans'), pendingB = path.join(scratch, 'owned-pending-b.ans');
        fs.writeFileSync(pendingA, 'E'); fs.writeFileSync(pendingB, 'F');
        const a = await main.open_file(pendingA), b = await main.open_file(pendingB);
        for (const win of [a, b]) await wait(win, "!!document.getElementById('big5-setup-error') && !document.getElementById('big5-setup-choose').disabled");
        const tokenA = requests.get(a.id).requestId, tokenB = requests.get(b.id).requestId;
        assert.ok(Number.isSafeInteger(tokenA) && tokenA > 0); assert.notEqual(tokenA, tokenB);
        assert.equal(completions.some(p => p.id === a.id || p.id === b.id), false, 'Setup failure is not terminal file rejection');
        const staleToken = completions[0].requestId;
        for (const [event, payload] of [
            [{sender: b.webContents}, {id: a.id, requestId: tokenA}],
            [{sender: a.webContents, senderFrame: {}}, {id: a.id, requestId: tokenA}],
            [{sender: a.webContents}, {id: a.id, requestId: tokenB}],
            [{sender: a.webContents}, {id: a.id, requestId: staleToken}],
            ...[null, [], {}, {id: a.id, requestId: tokenA, extra: true}, {id: String(a.id), requestId: tokenA}, {id: a.id, requestId: '1'}, {id: a.id, requestId: 0}, {id: a.id, requestId: 1.5}, {id: a.id, requestId: Number.MAX_SAFE_INTEGER + 1}].map(payload => [{sender: a.webContents}, payload])
        ]) {
            ipcMain.emit('big5_open_complete', event, payload);
            assert.equal(event.returnValue, false, 'Every completion returns promptly, including denial');
            assert.equal(await main.open_file(pendingA), a, 'Foreign/malformed/frame/stale/other-request completion cannot release pending ownership');
            assert.equal(await main.open_file(pendingB), b);
        }
        // Hold the real candidate read after setup succeeds, not an artificial session result.
        await a.webContents.executeJavaScript(`(() => {
            const fs = require('node:fs/promises'), original = fs.open;
            window.requestReadEntered = false;
            const gate = new Promise(resolve => { window.releaseRequestRead = resolve; });
            fs.open = async (...args) => {
                if (args[0] === ${JSON.stringify(pendingA)}) { window.requestReadEntered = true; await gate; fs.open = original; }
                return original.apply(fs, args);
            };
        })()`);
        dialog.showOpenDialog = async () => ({canceled: false, filePaths: [originalEnv]});
        await a.webContents.executeJavaScript("document.getElementById('big5-setup-choose').click();true");
        await wait(a, 'window.requestReadEntered === true');
        assert.equal(await main.open_file(pendingA), a, 'In-flight candidate preparation remains reserved');
        assert.equal(completions.some(p => p?.id === a.id && p.requestId === tokenA), false, 'No genuine terminal completion before preparation settles');
        await a.webContents.executeJavaScript('window.releaseRequestRead();true'); await idle(a);
        assert.equal((await snapshot(a)).sourcePath, pendingA);
        assert.equal(await main.open_file(pendingA), a, 'Activated source owns canonical dedup after completion');
        ipcMain.emit('big5_open_complete', {sender: b.webContents}, {id: b.id, requestId: tokenA});
        assert.equal(await main.open_file(pendingB), b, 'Delayed completion of another finished request cannot clear a pending request');
        // Logical-close denial is separate from native destruction.
        b.close();
        const logicalEvent = {sender: b.webContents};
        ipcMain.emit('big5_open_complete', logicalEvent, {id: b.id, requestId: tokenB});
        assert.equal(logicalEvent.returnValue, false);
        assert.equal(await main.open_file(pendingB), b, 'Logically closing owner cannot release its request through completion IPC');
        a.destroy(); if (!b.isDestroyed()) b.destroy();
        return 'PASS: owned initial Open rejection/cancel, immediate and repaired retries, prior artwork/history, setup/preparation dedup and terminal-completion guards';
    } finally {
        windows.new_doc = originalNew; ipcMain.removeListener('big5_open_complete', completed);
        dialog.showOpenDialogSync = originalOpen; dialog.showOpenDialog = originalChoose;
        dialog.showMessageBox = originalMessage; process.env.MOEB5_LOCAL_CONFIG = originalEnv;
        for (const win of owned) if (!win.isDestroyed()) win.destroy();
    }
}
module.exports = {run};
