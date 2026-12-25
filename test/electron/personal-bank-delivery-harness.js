const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), {app, BrowserWindow, ipcMain} = require('electron');
const JSON5 = require('json5');
async function run({configPath, stage, phase}) {
    app.setAppPath(path.resolve(__dirname, '../..'));
    const watchdog = setTimeout(() => { console.error('Personal delivery timeout; STOP, no retry'); app.exit(1); }, 115000);
    try {
        const userData = app.getPath('userData'), preferencesFile = path.join(userData, 'preferences.json');
        if (!fs.existsSync(preferencesFile)) fs.writeFileSync(preferencesFile, JSON.stringify({personal_test_sentinel: {untouched: 23}, big5_default_config_path: '/personal/sentinel/config'}), {flag: 'wx'});
        await app.whenReady(); const main = require('../../app/moebius');
        const controller = `require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready`;
        const workflow = path.resolve(__dirname, 'personal-bank-workflow.js');
        const owned = new Set();
        ipcMain.handle('personal_bank_input', async (event, input) => {
            assert.ok(owned.has(BrowserWindow.fromWebContents(event.sender))); assert.equal(event.senderFrame, event.sender.mainFrame);
            event.sender.sendInputEvent(input); await event.sender.executeJavaScript('void 0');
        });
        const create = async () => {
            const win = await main.new_document_window({backend: 'big5', configPath}); owned.add(win);
            win.webContents.on('console-message', (event, level, message) => { if (message.startsWith('PASS:')) console.log(message); else if (level >= 2) console.error(message); });
            await win.webContents.executeJavaScript(`${controller}.then(ui=>ui.idle())`); return win;
        };
        const close = async win => { const done = new Promise(resolve => win.once('closed', resolve)); win.close(); await done; owned.delete(win); };
        const keeper = await create();
        if (stage === 'authentic') await require('./personal-bank-authentic-tests').run({create, close, keeper, controller, userData});
        else {
            const js = source => keeper.webContents.executeJavaScript(source), expectedFile = path.join(userData, 'expected-personal.json');
            const {retainedKey} = require('./personal-bank-transfer-workflow');
            const transferWorkflow = `require(${JSON.stringify(path.resolve(__dirname, 'personal-bank-transfer-workflow.js'))})`;
            const chooser = `require(${JSON.stringify(path.resolve(__dirname, 'chooser-controls.js'))})`;
            let expected;
            if (phase === 'write') {
                expected = await js(`require(${JSON.stringify(workflow)}).persistenceWrite()`);
                const peer = await create(); await peer.webContents.executeJavaScript(`require(${JSON.stringify(workflow)}).persistenceRead(${JSON.stringify(expected)})`);
                // Fail one real write, retain the local proposal, then explicitly retry.
                const asyncFs = require('node:fs/promises'), originalWrite = asyncFs.writeFile;
                let fail = true;
                asyncFs.writeFile = async (file, ...args) => { if (fail && String(file).startsWith(preferencesFile + '.')) { fail = false; throw Error('restart test disk full'); } return originalWrite(file, ...args); };
                try {
                    await js(`require(${JSON.stringify(workflow)}).toggleFavourite('41',{close:false})`);
                    assert.match(await js("document.getElementById('big5-personal-status').textContent"), /disk full/);
                } finally { asyncFs.writeFile = originalWrite; }
                await js(`(async()=>{const workflow=require(${JSON.stringify(workflow)});document.querySelector('[data-chooser-cancel]').click();await (await ${controller}).idle();document.getElementById('big5-personal-retry').click();await (await ${controller}).idle();await workflow.toggleFavourite('41');return true})()`);
                let release, entered; const reached = new Promise(resolve => { entered = resolve; }), gate = new Promise(resolve => { release = resolve; });
                let gated = false;
                asyncFs.writeFile = async (file, ...args) => { if (!gated && String(file).startsWith(preferencesFile + '.')) { gated = true; entered(); await gate; } return originalWrite(file, ...args); };
                try {
                    await peer.webContents.executeJavaScript(`require(${JSON.stringify(path.resolve(__dirname, 'chooser-controls.js'))}).openManager()`);
                    await peer.webContents.executeJavaScript(`(async()=>{await (await ${controller}).idle();document.querySelector('[data-personal-name]').value='Admitted at Close';document.querySelector('[data-personal-create]').click();return true})()`);
                    await reached;
                    const done = new Promise(resolve => peer.once('closed', resolve)); let closed = false; done.then(() => { closed = true; });
                    peer.close(); await peer.webContents.executeJavaScript('void 0');
                    assert.equal(closed, false, 'Close-ready cannot precede the gated durable operation');
                    release(); await done; owned.delete(peer);
                } finally { release(); asyncFs.writeFile = originalWrite; }
                console.log('PASS: personal two-window reconstruction/real failure Retry/immediate Close drains admitted write');
                const prefs = require('../../app/prefs'), {profileHash} = expected;
                const change = operation => prefs.mutatePersonalBanks(profileHash, {expectedRevision: prefs.readPersonalBanks(profileHash).revision, operation});
                for (const key of prefs.readPersonalBanks(profileHash).favourites) await change({type: 'favouriteRemove', key});
                for (const key of [expected.keys[0], retainedKey, expected.keys[1]]) await change({type: 'favouriteAdd', key});
                const transfer = await create();
                await transfer.webContents.executeJavaScript(`${transferWorkflow}.start('cut')`);
                await transfer.webContents.executeJavaScript(`(async()=>{await ${transferWorkflow}.submit('Restart Cut');await (await ${controller}).idle();return true})()`);
                const saved = prefs.readPersonalBanks(profileHash), bank = saved.banks.at(-1);
                assert.equal(bank.name, 'Restart Cut'); assert.deepEqual(saved.favourites, []);
                expected.transferId = bank.id;
                fs.writeFileSync(expectedFile, JSON.stringify(expected), {flag: 'wx'});
                await close(transfer);
            } else if (phase === 'read') {
                expected = JSON.parse(fs.readFileSync(expectedFile));
                await js(`require(${JSON.stringify(workflow)}).persistenceRead(${JSON.stringify({...expected, admitted: true})})`);
                const transferred = await js(`(async()=>{${chooser}.openManager();await (await ${controller}).idle();return ${transferWorkflow}.readBank('Restart Cut')})()`);
                assert.equal(transferred.id, expected.transferId); assert.match(transferred.slots[3], /^F4 Empty$/);
                await js(`(async()=>{await ${chooser}.chooseCollection('personal:bank:${expected.id}',document,${JSON.stringify(expected.keys[0])});await (await ${controller}).idle();return true})()`);
                console.log('PASS: personal actual restarted source/IDs/byte aliases/middle empty slot/order/name/fixed pages/fresh history');
            } else throw Error('Specify write or read persistence phase');
            const disk = JSON5.parse(fs.readFileSync(preferencesFile, 'utf8'));
            assert.deepEqual(disk.personal_test_sentinel, {untouched: 23}); assert.equal(disk.big5_default_config_path, '/personal/sentinel/config');
            const profile = disk.big5_personal_character_banks.profiles[expected.profileHash];
            assert.deepEqual(profile.favourites, []);
            assert.deepEqual(profile.banks.map(bank => bank.name), ['Other renamed', 'Lines', 'Admitted at Close', 'Restart Cut']);
            assert.equal(profile.banks[1].id, expected.id); assert.equal(profile.banks[1].slots[1], null);
            assert.deepEqual(profile.banks[1].slots, [expected.keys[0], null, expected.keys[1], ...Array(9).fill(null)]);
            assert.deepEqual(profile.banks[3], {id: expected.transferId, name: 'Restart Cut', slots: [expected.keys[0], retainedKey, expected.keys[1], ...Array(9).fill(null)]});
            assert.deepEqual(profile.navigation, {kind: 'custom', bankId: expected.id, page: 0});
            assert.equal(disk.big5_character_banks.profiles[expected.profileHash].pages.ascii, 2);
            console.log(`PASS: personal persistence ${phase} exact durable state/sentinel/config`);
        }
        await close(keeper);
        for (const win of owned) await close(win);
        clearTimeout(watchdog); app.quit();
    } catch (error) { console.error(error); clearTimeout(watchdog); app.exit(1); }
}
module.exports = {run};
