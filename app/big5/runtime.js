function configureSoftwareRuntime(app) {
    if (!app.isReady()) {
        app.commandLine.appendSwitch("disable-gpu");
        app.disableHardwareAcceleration();
    } else if (!app.commandLine.hasSwitch("disable-gpu")) {
        throw Error("Big5 software runtime must be configured before Electron initialization");
    }
}
function runtimeFingerprint(versions, platform) { return `${platform}-electron-${versions.electron}-chrome-${versions.chrome}-software`; }
module.exports = {configureSoftwareRuntime, runtimeFingerprint};
