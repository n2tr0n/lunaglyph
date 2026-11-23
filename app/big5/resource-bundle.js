const path = require("node:path");
const {loadLocalConfig} = require("./profile-config");
const {loadFontResource} = require("./font-resource");
const {loadSupplementFont, loadObservedGlyphFonts} = require("./supplement-font");
const {SUPPLEMENT_RENDERING_ID, supplementDescriptor, OBSERVED_RENDERING_ID, observedDescriptor} = require("./supplement-policy");
const {createRenderer} = require("./renderer");
const {runtimeFingerprint} = require("./runtime");
const {freeze} = require("./util");

// Renderer-side construction only: core registry callers inject their own loader.
async function loadResourceBundle(configPath) {
    configPath = path.resolve(configPath);
    const config = await loadLocalConfig(configPath);
    const font = await loadFontResource(config);
    const supplement = config.supplement ? await loadSupplementFont(config.supplement) : undefined;
    const candidate=!!config.mappingVariant;
    const observedGlyphFonts = config.observedGlyphFonts ? await loadObservedGlyphFonts(config.observedGlyphFonts,undefined,candidate,config.observedGlyphPolicy,config.fontPath) : undefined;
    const baseRendering = freeze({id: "converter-canvas-v1", fontHash: config.fontHash, faceIndex: config.faceIndex,
        cellWidth: 10, cellHeight: 20, fontSize: 20, baselinePx: 17,
        palette: ["000000", "800000", "008000", "808000", "000080", "800080", "008080", "c0c0c0", "808080", "ff0000", "00ff00", "ffff00", "0000ff", "ff00ff", "00ffff", "ffffff"],
        geometryVersion: "converter-shapes-v1", runtimeFingerprint: runtimeFingerprint(process.versions, process.platform)});
    const base = Object.freeze({configPath, resourceConfigPaths: Object.freeze([...config.resourceConfigPaths]),
        profile: config.profile, font, rendering: baseRendering,
        ...(candidate ? {} : {renderer:createRenderer({profile: config.profile, font})})});
    if (observedGlyphFonts) {
        const rendering=freeze({...baseRendering,id:OBSERVED_RENDERING_ID,supplement:observedDescriptor(observedGlyphFonts,observedGlyphFonts.policyId)});
        return Object.freeze({...base,rendering,...(candidate ? {} : {legacyBase:base}),
            renderer:createRenderer({profile:config.profile,font,observedGlyphFonts})});
    }
    if (!supplement) return base;
    const rendering = freeze({...baseRendering, id: SUPPLEMENT_RENDERING_ID, supplement: supplementDescriptor(supplement)});
    return Object.freeze({...base, rendering, supplement, legacyBase: base,
        renderer: createRenderer({profile: config.profile, font, supplement})});
}

module.exports = {loadResourceBundle};
