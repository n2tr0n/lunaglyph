const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {createProfile} = require("../../app/big5/profile");
const {dialog} = require("electron");
async function run({win, scratch}) {
    const controller = `require(${JSON.stringify(path.resolve(__dirname, "../../app/big5/controller"))})`;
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
    const projectPath = path.join(scratch, "restored.mb5"); await fs.writeFile(projectPath, JSON.stringify(stored));
    await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:'open',path:${JSON.stringify(projectPath)},kind:'project',confirm:async()=> 'discard'})).then(r=>r.ok)`);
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
        const first = candidateProfile.picker()[0];
        assert.equal(await win.webContents.executeJavaScript("document.querySelector('#big5-picker button').id"), "big5-glyph-" + Buffer.from(first.bytes).toString("hex"), "Restored picker must use the restored exact profile");
        await win.webContents.executeJavaScript("document.querySelector('#big5-picker button').click();document.getElementById('big5-replace').click();true");
        const bytes = await win.webContents.executeJavaScript(`${controller}.ready.then(async ui=>{await ui.idle();return ui.session.snapshot().state.cells[0].bytes})`);
        assert.deepEqual(bytes, first.bytes);
    } finally { dialog.showOpenDialog = previous; }
    return "PASS: exact profile restoration refreshes picker and continued replacement";
}
module.exports = {run};
