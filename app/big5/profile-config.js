const path = require("node:path");
const {createProfile} = require("./profile");
const {VERIFIED_SUPPLEMENT_HASH, PTT_DIGITS_VARIANT, PTT_DIGITS_PROFILE_ID, PTT_DIGITS_PROFILE_HASH, PTT_DIGIT_PAIRS, candidateBaseMatches, isExplicitObservedPolicy} = require("./supplement-policy");
const {fail, hash, parseJson, readBounded} = require("./util");
const PTT_DIGITS_SOURCE_HASH = "c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6";

function createPttDigitProfile(definition, original=createProfile(definition)) {
    if(original.fingerprint!==PTT_DIGITS_SOURCE_HASH) fail("RESOURCE_MISMATCH","Candidate requires the pinned Ruby mapping source");
    const pairs={...definition.pairs};
    for(const [a,b,u] of PTT_DIGIT_PAIRS) pairs[Buffer.from([a,b]).toString("hex")]=u;
    const profile=createProfile({...definition,id:PTT_DIGITS_PROFILE_ID,pairs});
    if(profile.fingerprint!==PTT_DIGITS_PROFILE_HASH) fail("RESOURCE_MISMATCH","Unexpected candidate mapping fingerprint");
    return profile;
}
async function loadLocalConfig(file) {
    const config = parseJson(await readBounded(file, 1024 * 1024), 1024 * 1024);
    if (!config || typeof config !== "object" || typeof config.profilePath !== "string" || typeof config.fontPath !== "string" ||
        !/^[0-9a-f]{64}$/.test(config.profileHash) || !/^[0-9a-f]{64}$/.test(config.fontHash) ||
        !Number.isInteger(config.faceIndex) || config.faceIndex < 0) fail("INVALID_RESOURCE", "Invalid local resource configuration");
    const auxiliaryPaths = config.resourceConfigPaths === undefined ? [] : config.resourceConfigPaths;
    if (!Array.isArray(auxiliaryPaths) || auxiliaryPaths.length > 31 ||
        Array.from(auxiliaryPaths).some(file => typeof file !== "string" || !file.trim())) fail("INVALID_RESOURCE", "Invalid auxiliary resource configurations");
    const resourceConfigPaths = auxiliaryPaths.map(auxiliary => path.resolve(path.dirname(file), auxiliary));
    const profilePath = path.resolve(path.dirname(file), config.profilePath);
    const fontPath = path.resolve(path.dirname(file), config.fontPath);
    const hasSupplement = Object.hasOwn(config, "supplementFontPath") || Object.hasOwn(config, "supplementFontHash");
    const hasObserved = Object.hasOwn(config, "observedGlyphFonts");
    const observed = config.observedGlyphFonts, roles = ["serifPath","deJavuPath"];
    if (observed && ["deJavuMonoPath","wenKaiPath"].some(key=>Object.hasOwn(observed,key))) roles.push("deJavuMonoPath","wenKaiPath");
    if (hasObserved && (hasSupplement || !observed || typeof observed !== "object" || Array.isArray(observed) ||
        Object.keys(observed).length !== roles.length || roles.some(key=>typeof observed[key] !== "string" || !observed[key].trim())))
        fail("INVALID_RESOURCE", "Invalid observed-glyph font configuration");
    if (hasSupplement && (typeof config.supplementFontPath !== "string" || !config.supplementFontPath.trim() ||
        typeof config.supplementFontHash !== "string" || !/^[0-9a-f]{64}$/.test(config.supplementFontHash))) fail("INVALID_RESOURCE", "Invalid supplement configuration");
    if (hasSupplement && config.supplementFontHash !== VERIFIED_SUPPLEMENT_HASH) fail("RESOURCE_MISMATCH", "Supplement is not the verified Noto face");
    const hasVariant=Object.hasOwn(config,"mappingVariant");
    const hasPolicy=Object.hasOwn(config,"observedGlyphPolicy");
    if (hasPolicy && (!hasVariant || !isExplicitObservedPolicy(config.observedGlyphPolicy)))
        fail("INVALID_RESOURCE","Unexpected observed glyph policy");
    if (hasVariant && (config.mappingVariant!==PTT_DIGITS_VARIANT || !hasObserved || roles.length!==4))
        fail("INVALID_RESOURCE","Unknown mapping variant or missing candidate font roles");
    if (hasVariant && !candidateBaseMatches(config.fontHash,config.faceIndex))
        fail("RESOURCE_MISMATCH","Candidate requires the pinned UMing base face");
    const definition=parseJson(await readBounded(profilePath, 1024 * 1024),1024 * 1024);
    const original=createProfile(definition);
    let profile=original;
    if(hasVariant)profile=createPttDigitProfile(definition,original);
    else if(original.id===PTT_DIGITS_PROFILE_ID) fail("INVALID_RESOURCE","Candidate mapping requires the explicit variant");
    const fontBytes = await readBounded(fontPath, 64 * 1024 * 1024);
    if (profile.fingerprint !== config.profileHash || hash(fontBytes) !== config.fontHash) fail("RESOURCE_MISMATCH", "Configured profile or font fingerprint does not match");
    const supplement = hasSupplement ? {fontPath: path.resolve(path.dirname(file), config.supplementFontPath), fontHash: config.supplementFontHash} : null;
    return {profile, profilePath, fontPath, fontHash: config.fontHash, faceIndex: config.faceIndex, resourceConfigPaths,
        ...(supplement ? {supplement} : {}),
        ...(hasObserved ? {observedGlyphFonts:Object.fromEntries(roles.map(key=>[key,path.resolve(path.dirname(file),observed[key])]))} : {}),
        ...(hasVariant ? {mappingVariant:PTT_DIGITS_VARIANT} : {}),
        ...(hasPolicy ? {observedGlyphPolicy:config.observedGlyphPolicy} : {})};
}
module.exports = {loadLocalConfig,createPttDigitProfile};
