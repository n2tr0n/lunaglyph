const {cffGlyphLookup, loadFontResource} = require("./font-resource");
const {fail, hash, readBounded} = require("./util");
const {OBSERVED_POLICY_ID, EXPANDED_POLICY_ID, PTT_DIGITS_POLICY_ID, isExplicitObservedPolicy, observedFaceIndex, observedPolicy} = require("./supplement-policy");

const defaultPlatform=()=>({FontFace:globalThis.FontFace,fonts:globalThis.document?.fonts});

function requireGlyphs(hasGlyph, glyphs) {
    if (glyphs.some(glyph=>!hasGlyph(glyph))) fail("INVALID_FONT", "Supplement lacks a required glyph");
}

async function loadCff({fontPath, fontHash}, glyphs, platform) {
    const bytes = await readBounded(fontPath, 64 * 1024 * 1024);
    if (hash(bytes) !== fontHash) fail("RESOURCE_MISMATCH", "Pinned supplement fingerprint differs");
    const hasGlyph = cffGlyphLookup(bytes);
    requireGlyphs(hasGlyph,glyphs);
    if (!platform.FontFace || !platform.fonts) fail("FONT_LOAD_FAILED", "FontFace API unavailable");
    const family = `moeb5-noto-${fontHash}`;
    try {
        const face = new platform.FontFace(family, Uint8Array.from(bytes));
        await face.load();
        platform.fonts.add(face);
    } catch (error) { fail("FONT_LOAD_FAILED", `Pinned supplement failed to load: ${error.message}`); }
    return Object.freeze({fontHash, faceIndex: 0, family, hasGlyph});
}

function loadSupplementFont(config, platform=defaultPlatform()) {
    return loadCff(config,["戦","ｦ"],platform);
}

async function loadObservedGlyphFonts(paths, platform=defaultPlatform(), candidate=false, explicitPolicy, baseFontPath) {
    if (!platform.FontFace || !platform.fonts) fail("FONT_LOAD_FAILED", "FontFace API unavailable");
    if (explicitPolicy !== undefined && (!candidate || !isExplicitObservedPolicy(explicitPolicy)))
        fail("INVALID_RESOURCE","Unexpected observed glyph policy");
    const policyId=explicitPolicy ?? (candidate?PTT_DIGITS_POLICY_ID:paths.deJavuMonoPath||paths.wenKaiPath?EXPANDED_POLICY_ID:OBSERVED_POLICY_ID);
    const policy=observedPolicy(policyId);
    const glyphs = role => policy.pairs.filter(row=>row[3]===role).map(row=>row[2]);
    const prepared=[];
    const staging={FontFace:platform.FontFace,fonts:{add:face=>prepared.push(face),ready:Promise.resolve()}};
    const fonts={policyId};
    for(const [role,fontHash] of Object.entries(policy.hashes)){
        const config={fontPath:role==="umingHK"?baseFontPath:paths[`${role}Path`],fontHash,faceIndex:observedFaceIndex(role)};
        const face=role==="serif"?await loadCff(config,glyphs(role),staging):await loadFontResource(config,staging);
        requireGlyphs(face.hasGlyph,glyphs(role));
        fonts[role]=face;
    }
    for (const face of prepared) platform.fonts.add(face);
    return Object.freeze(fonts);
}

module.exports = {loadSupplementFont,loadObservedGlyphFonts};
