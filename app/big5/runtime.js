function configureSoftwareRuntime(app) {
    if (process.env.MOEB5_ENABLE_GPU !== "0") return;
    if (!app.isReady()) {
        app.commandLine.appendSwitch("disable-gpu");
        app.disableHardwareAcceleration();
    } else if (!app.commandLine.hasSwitch("disable-gpu")) {
        throw Error("Big5 software runtime must be configured before Electron initialization");
    }
}
function runtimeFingerprint(versions, platform) {
    const mode = process.env.MOEB5_ENABLE_GPU === "0" ? "software" : "gpu-allowed";
    return `${platform}-electron-${versions.electron}-chrome-${versions.chrome}-${mode}`;
}
module.exports = {configureSoftwareRuntime, runtimeFingerprint};
