const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {createProfile} = require("../../app/big5/profile");
const {dialog} = require("electron");
async function run({win, scratch}) {
    const controller = `require(${JSON.stringify(path.resolve(__dirname, "../../app/big5/controller"))})`;
    // Exercise the surviving public bank rather than the obsolete row's dead
    // click followed by a direct replacement that bypasses character selection.
    const activateBankEntry = async (entry, profileHash) => win.webContents.executeJavaScript(`(async () => {
        const assert = require('node:assert/strict'), ui = await ${controller}.ready;
        await ui.idle();
        assert.equal(ui.session.activeResources().profile.fingerprint, ${JSON.stringify(profileHash)});
        const key = ${JSON.stringify(Buffer.from(entry.bytes).toString("hex"))};
        const index = ui.session.activeResources().profile.entries().findIndex(e => Buffer.from(e.bytes).toString('hex') === key);
        assert.ok(index >= 0, 'Exact encoded identity belongs to active profile');
        const positioned = await ui.command({type:'moveCursor', action:{type:'point', x:0, y:0}});
        assert.equal(positioned.ok, true); await ui.idle();
        await require(${JSON.stringify(path.resolve(__dirname, "chooser-controls.js"))}).chooseCollection('all', document, key);
        const page = document.querySelector('[data-bank-page-input]');
        page.value = String(Math.floor(index / 12) + 1); page.dispatchEvent(new Event('change', {bubbles:true}));
        const glyph = document.querySelector('#big5-bank-host [data-glyph][data-key="' + key + '"]');
        assert.ok(glyph && !glyph.disabled, 'Active bank exposes the exact available encoded identity');
        assert.equal(glyph.isConnected, true, 'Activate the current bank control after session publication');
        const before = ui.session.snapshot().state;
        glyph.click(); await ui.idle();
        assert.deepEqual(ui.session.snapshot().state.cells[0].bytes, ${JSON.stringify(entry.bytes)}, 'Bank click actually places the selected identity');
        assert.ok(document.querySelector('#big5-bank-host [data-glyph][data-key="' + key + '"].chosen'));
        return before;
    })()`);
    const configPath = path.resolve(".local-corpus/moebius-experiment/profile-v1/config.json");
    const config = JSON.parse(await fs.readFile(configPath, "utf8"));
    const profileData = JSON.parse(await fs.readFile(path.resolve(path.dirname(configPath), config.profilePath), "utf8"));
    profileData.picker.reverse(); const candidateProfile = createProfile(profileData);
    const profilePath = path.join(scratch, "restored-profile.json"), candidatePath = path.join(scratch, "restored-config.json");
    await fs.writeFile(profilePath, JSON.stringify(profileData));
    await fs.writeFile(candidatePath, JSON.stringify({...config, profilePath, profileHash: candidateProfile.fingerprint,
        fontPath: path.resolve(path.dirname(configPath), config.fontPath)}));
    const stored = JSON.parse(await fs.readFile(path.join(scratch, "edited.mb5"), "utf8"));
    stored.state.profileHash = candidateProfile.fingerprint;
    const warningBytes = Buffer.from([65, 27, 91]);
    stored.state.source = {bytesBase64: warningBytes.toString('base64'), sha256: require('node:crypto').createHash('sha256').update(warningBytes).digest('hex'),
        importProfileId: stored.state.profileId, diagnostics: ['INCOMPLETE_ESCAPE_TAIL at byte offset 1: retained incomplete final escape; not rendered']};
    const projectPath = path.join(scratch, "restored.mb5"); await fs.writeFile(projectPath, JSON.stringify(stored));
    const oldPath = path.join(scratch, "edited.mb5");
    await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>{window.__task4OldRenderer=ui.session.activeResources().renderer;return true})`);
    await win.webContents.executeJavaScript("document.getElementById('big5-dismiss-notifications').click(); true");
    await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'open',path:${JSON.stringify(projectPath)},kind:'project',confirm:async()=> 'discard'})).then(r=>r.ok)`);
    assert.equal(await win.webContents.executeJavaScript("document.querySelectorAll('#preview canvas').length"), 0, "Blocked project clears preview");
    await win.webContents.executeJavaScript(`(async () => {
        const ui = await ${controller}.ready;
        require(${JSON.stringify(path.resolve(__dirname, 'source-warning-assertions'))}).assertSourceArrival(document, ui.session.snapshot().state.source?.diagnostics || []);
        window.__sourceBeforeRecovery = ui.session.snapshot().state.source;
    })()`);
    assert.equal(await win.webContents.executeJavaScript("document.getElementById('big5-shape-mode').disabled"), true, "Blocked project disables the contextual shape mode");
    assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.activeResources()===null)`), true);
    assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'exportPng'})).then(r=>r.error.code)`), "SESSION_BLOCKED");
    await win.webContents.executeJavaScript("document.getElementById('big5-dismiss-notifications').click(); true");
    const previous = dialog.showOpenDialog;
    try {
        dialog.showOpenDialog = async () => ({canceled: false, filePaths: [candidatePath]});
        await win.webContents.executeJavaScript("require('electron').ipcRenderer.emit('big5_command', {}, {type:'resolveResources'}); true");
        let restored = false;
        for (let i = 0; i < 100 && !restored; i++) {
            restored = await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.snapshot().blockedReasons.length===0)`);
            if (!restored) await new Promise(resolve => setTimeout(resolve, 20));
        }
        assert.equal(restored, true);
        assert.equal(await win.webContents.executeJavaScript("document.querySelectorAll('#big5-notification-list > div').length"), 0, 'resource-only recovery does not replay dismissed source warnings');
        assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>JSON.stringify(ui.session.snapshot().state.source)===JSON.stringify(window.__sourceBeforeRecovery))`), true, 'dismissal and resource recovery preserve source metadata');
        assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>{window.__task4NewRenderer=ui.session.activeResources().renderer;return window.__task4NewRenderer!==window.__task4OldRenderer})`), true);
        assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.snapshot().dirty)`), false, "Recovery does not dirty saved source");
        const first = candidateProfile.picker()[0];
        const beforeFirst = await activateBankEntry(first, candidateProfile.fingerprint);
        const bytes = await win.webContents.executeJavaScript(`${controller}.ready.then(async ui=>{await ui.idle();return ui.session.snapshot().state.cells[0].bytes})`);
        assert.deepEqual(bytes, first.bytes);
        await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'undo'})).then(()=>true)`);
        assert.deepEqual(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.snapshot().state)`), beforeFirst, "Bank activation has one exact artwork Undo");
        const candidateSaved = path.join(scratch, "candidate-saved.mb5");
        assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'saveAs',destination:${JSON.stringify(candidateSaved)}})).then(r=>r.ok)`), true);
        assert.equal(JSON.parse(await fs.readFile(candidateSaved)).state.profileHash, candidateProfile.fingerprint);
        await win.webContents.executeJavaScript("window.__task4Bank = document.getElementById('big5-bank-host'); if (!window.__task4Bank) throw Error('Working bank missing'); true");
        await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'open',path:${JSON.stringify(candidateSaved)},kind:'project'})).then(()=>true)`);
        assert.equal(await win.webContents.executeJavaScript("window.__task4Bank === document.getElementById('big5-bank-host')"), true, "Same exact bundle does not rebuild working bank listeners");
        for (const file of [oldPath, candidateSaved, oldPath]) {
            assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'open',path:${JSON.stringify(file)},kind:'project'})).then(r=>r.ok)`), true);
            const candidateActive = file === candidateSaved;
            const expected = candidateActive ? first : createProfile(JSON.parse(await fs.readFile(path.resolve(path.dirname(configPath), config.profilePath), "utf8"))).picker()[0];
            assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.activeResources().profile.fingerprint)`), candidateActive ? candidateProfile.fingerprint : config.profileHash);
            assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.activeResources().renderer===window.${candidateActive ? "__task4NewRenderer" : "__task4OldRenderer"})`), true, "Active renderer switches with exact bank resources");
            const beforeBank = await activateBankEntry(expected, candidateActive ? candidateProfile.fingerprint : config.profileHash);
            const replaced = await win.webContents.executeJavaScript(`${controller}.ready.then(async ui=>{await ui.idle();return ui.session.snapshot().state.cells[0].bytes})`);
            assert.deepEqual(replaced, expected.bytes);
            await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'undo'})).then(()=>true)`);
            assert.deepEqual(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.snapshot().state)`), beforeBank);
        }
        const source = path.join(scratch, "default-import.ans"); await fs.writeFile(source, Buffer.from([0xa2, 0x62]));
        await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'open',path:${JSON.stringify(projectPath)},kind:'project'})).then(()=>true)`);
        await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'open',path:${JSON.stringify(source)},kind:'ansi'})).then(()=>true)`);
        assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.activeResources().profile.fingerprint)`), config.profileHash, "Recovery/project switching must not change ANSI default");
        const unavailable = structuredClone(stored); unavailable.state.profileHash = config.profileHash;
        unavailable.state.rendering.fontHash = "f".repeat(64);
        const unavailablePath = path.join(scratch, "font-unavailable.mb5"); await fs.writeFile(unavailablePath, JSON.stringify(unavailable));
        const blocked = await win.webContents.executeJavaScript(`${controller}.ready.then(async ui=>{
            const result = await ui.command({type:'open',kind:'project',path:${JSON.stringify(unavailablePath)}});
            return {ok:result.ok,reasons:ui.session.snapshot().blockedReasons,state:ui.session.snapshot().state};
        })`);
        assert.equal(blocked.ok, true); assert.deepEqual(blocked.state, unavailable.state);
        assert.deepEqual(blocked.reasons, ["PROFILE_UNAVAILABLE", "FONT_UNAVAILABLE", "RUNTIME_UNAVAILABLE"], "Exact registry returns no substitute bundle for incompatible saved font");
        assert.equal(await win.webContents.executeJavaScript("document.querySelectorAll('#ice_color_container canvas,#preview canvas').length"), 0);
        assert.equal(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'save'})).then(r=>r.ok)`), false);
    } finally { dialog.showOpenDialog = previous; }
    await warningWorkflow({scratch});
    return "PASS: blocked preview/export; recovery clean/default unchanged; old_new_old_bank_and_save_identity; authentic warning_survives_success_error_undo_and_reopen";
}
async function warningWorkflow({scratch}) {
    const manifest = JSON.parse(await fs.readFile(".local-corpus/intake-manifest.json", "utf8"));
    const record = manifest.files.find(r => r.sample_id === "B5-0030"); assert.ok(record);
    const source = path.resolve(".local-corpus/intake", record.relative_path), bytes = await fs.readFile(source);
    assert.equal(require("node:crypto").createHash("sha256").update(bytes).digest("hex"), record.sha256_before);
    const artist = await require("../../app/moebius").new_document_window({backend: "big5", configPath: path.resolve(".local-corpus/moebius-experiment/profile-p1a-v1/config.json")});
    try {
        const file = path.join(scratch, "warning.mb5");
        const result = await artist.webContents.executeJavaScript(`(async () => {
            const assert = require('node:assert/strict'), ui = await require('../big5/controller').ready;
            assert.equal((await ui.command({type:'open',kind:'ansi',path:${JSON.stringify(source)}})).ok,true);
            const initial = ui.session.snapshot().state.source;
            assert.equal(initial.diagnostics.length,1);
            const visible = () => [...document.querySelectorAll('#big5-notification-list [data-severity="warning"] span')].map(e => e.textContent.replace(/^Warning: /, ''));
            assert.deepEqual(visible(),initial.diagnostics);
            await ui.command({type:'select',x:0,y:0}); assert.deepEqual(visible(),initial.diagnostics);
            await ui.command({type:'colors',x:0,y:0,target:'whole',fg:9,bg:0});
            assert.deepEqual(visible(),initial.diagnostics);
            await ui.command({type:'open',kind:'project',path:'/tmp/opencode/nonexistent-warning.mb5'});
            assert.ok(document.getElementById('big5-error').textContent); assert.deepEqual(visible(),initial.diagnostics);
            const retained = document.getElementById('big5-error').textContent;
            await ui.command({type:'undo'}); assert.equal(document.getElementById('big5-error').textContent,retained);
            document.getElementById('big5-dismiss-notifications').click(); assert.equal(document.getElementById('big5-error').textContent,'');
            assert.deepEqual(visible(),[]); assert.deepEqual(ui.session.snapshot().state.source,initial);
            assert.equal((await ui.command({type:'saveAs',destination:${JSON.stringify(file)}})).ok,true);
            assert.equal((await ui.command({type:'open',kind:'project',path:${JSON.stringify(file)}})).ok,true);
            assert.deepEqual(ui.session.snapshot().state.source,initial);
            assert.deepEqual(visible(),initial.diagnostics);
            return initial;
        })()`);
        assert.equal(result.bytesBase64, bytes.toString("base64"));
        assert.deepEqual(JSON.parse(await fs.readFile(file)).state.source, result);
        assert.deepEqual(await fs.readFile(source), bytes);
    } finally { artist.destroy(); }
}
module.exports = {run};
