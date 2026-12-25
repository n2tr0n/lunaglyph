const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
async function run({win, scratch}) {
    const defaultConfig = path.resolve("app/big5/data/private-slots-default-config.json");
    const expected = JSON.parse(await fs.readFile(defaultConfig, "utf8"));
    const inspect = `require(${JSON.stringify(path.resolve(__dirname, "../../app/big5/controller"))}).ready.then(ui => {
        const bundle = ui.session.activeResources();
        return {mapping: bundle.profile.fingerprint, font: bundle.rendering.fontHash};
    })`;
    assert.deepEqual(await win.webContents.executeJavaScript(inspect),
        {mapping: expected.profileHash, font: expected.fontHash},
        "Ready documents must use the exact packaged mapping and font identity");

    const duplicate = await require("../../app/moebius").new_document_window({backend: "big5", configPath: defaultConfig});
    try {
        assert.deepEqual(await duplicate.webContents.executeJavaScript(inspect),
            {mapping: expected.profileHash, font: expected.fontHash},
            "A same-resource duplicate window must resolve to the exact packaged identities");
    } finally { duplicate.destroy(); }

    const source = path.join(scratch, "resource-check.ans");
    await fs.writeFile(source, Buffer.from([0xa2, 0x62]));
    const controller = `require(${JSON.stringify(path.resolve(__dirname, "../../app/big5/controller"))})`;
    const opened = await win.webContents.executeJavaScript(`${controller}.ready.then(async ui=>{
        const {ok, error} = await ui.command({type:"open",path:${JSON.stringify(source)},kind:"ansi"});
        return {ok, error};
    })`);
    assert.equal(opened.ok, true, JSON.stringify(opened.error));
    const beforeFailure = await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.snapshot())`);
    const bad = path.join(scratch, "malformed-resource-check.ans");
    await fs.writeFile(bad, Buffer.from([32, 32, 0x7f]));
    const failed = await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.command({type:"open",path:${JSON.stringify(bad)},kind:"ansi"}))`);
    assert.equal(failed.ok, false);
    assert.equal(failed.error.offset, 2);
    assert.deepEqual(await win.webContents.executeJavaScript(`${controller}.ready.then(ui=>ui.session.snapshot())`), beforeFailure,
        "A failed ANSI open must preserve the current document and resources");
    return "PASS: exact packaged mapping/font identity, same-resource duplicate setup, and failed ANSI open preservation";
}
module.exports = {run};
