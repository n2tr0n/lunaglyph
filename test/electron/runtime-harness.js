const {app} = require("electron");
const assert = require("node:assert/strict");
const {configureSoftwareRuntime, runtimeFingerprint} = require("../../app/big5/runtime");
configureSoftwareRuntime(app);
const configuredBeforeReady = app.commandLine.hasSwitch("disable-gpu");
app.whenReady().then(async () => {
    assert.equal(configuredBeforeReady, true, "Product policy must set disable-gpu before readiness");
    await app.getGPUInfo("basic");
    assert.equal(app.getGPUFeatureStatus().gpu_compositing, "disabled_software", "Product runtime policy must establish software rendering without a user flag");
    assert.match(runtimeFingerprint(process.versions, process.platform), new RegExp(`^${process.platform}-electron-.*-software$`));
    console.log("PASS: software rendering enforced before Electron initialization; platform-bound identity"); app.quit();
}).catch(error => { console.error(error); app.exit(1); });
