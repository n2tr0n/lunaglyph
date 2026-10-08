const path = require("node:path");
const {loadLocalConfig} = require("./profile-config");
const {loadFontResource} = require("./font-resource");
const {createRenderer} = require("./renderer");
const {runtimeFingerprint} = require("./runtime");
const {freeze} = require("./util");

// Renderer-side construction only: core registry callers inject their own loader.
async function loadResourceBundle(configPath) {
    configPath = path.resolve(configPath);
    const config = await loadLocalConfig(configPath);
    const font = await loadFontResource(config);
    const rendering = freeze({id: "converter-canvas-v1", fontHash: config.fontHash, faceIndex: config.faceIndex,
        cellWidth: 10, cellHeight: 20, fontSize: 20, baselinePx: 17,
        palette: ["000000", "800000", "008000", "808000", "000080", "800080", "008080", "c0c0c0", "808080", "ff0000", "00ff00", "ffff00", "0000ff", "ff00ff", "00ffff", "ffffff"],
        geometryVersion: "converter-shapes-v1", runtimeFingerprint: runtimeFingerprint(process.versions, process.platform)});
    return Object.freeze({configPath, resourceConfigPaths: Object.freeze([...config.resourceConfigPaths]),
        profile: config.profile, font, rendering, renderer: createRenderer({profile: config.profile, font})});
}

module.exports = {loadResourceBundle};
