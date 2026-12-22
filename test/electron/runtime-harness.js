const {app} = require("electron");
const assert = require("node:assert/strict");
const {configureSoftwareRuntime, runtimeFingerprint} = require("../../app/big5/runtime");
configureSoftwareRuntime(app);
const configuredBeforeReady = app.commandLine.hasSwitch("disable-gpu");
app.whenReady().then(async () => {
    if (process.env.MOEB5_ENABLE_GPU !== "0") {
        assert.equal(configuredBeforeReady, false, "GPU must be allowed by default");
        assert.match(runtimeFingerprint(process.versions, process.platform), new RegExp(`^${process.platform}-electron-.*-gpu-allowed$`));
        await app.getGPUInfo("basic");
        console.log(`PASS: GPU allowed; compositing status: ${app.getGPUFeatureStatus().gpu_compositing}`);
        app.quit();
        return;
    }
    assert.equal(configuredBeforeReady, true, "Software override must set disable-gpu before readiness");
    await app.getGPUInfo("basic");
    assert.equal(app.getGPUFeatureStatus().gpu_compositing, "disabled_software", "Software override must disable GPU compositing");
    assert.match(runtimeFingerprint(process.versions, process.platform), new RegExp(`^${process.platform}-electron-.*-software$`));
    console.log("PASS: software rendering enforced before Electron initialization; platform-bound identity"); app.quit();
}).catch(error => { console.error(error); app.exit(1); });
