const SUPPLEMENT_POLICY_ID = "noto-two-pairs-v1";
const SUPPLEMENT_BASELINE_PX = 18;
const SUPPLEMENT_RENDERING_ID = "converter-canvas-noto-v1";
const VERIFIED_SUPPLEMENT_HASH = "76da3fd1f7bf0ab29fa36b8bb934a5e96c811f4370005e00a75630271287be58";
const OBSERVED_RENDERING_ID = "converter-canvas-observed-v1";
const OBSERVED_POLICY_ID = "observed-six-pairs-v1";
const EXPANDED_POLICY_ID = "observed-screened-55-v1";
const PTT_DIGITS_VARIANT = "ptt-digits-v1";
const PTT_DIGITS_PROFILE_ID = "converter-ruby-uao-ptt-digits-v1";
const PTT_DIGITS_PROFILE_HASH = "0ad4749b9b77e4ebd65ab3dc0ee32f31b51774890e591b15ea7f8516e8652df8";
const PTT_DIGITS_POLICY_ID = "observed-ptt-digits-65-v1";
const DEFINED_GLYPH_TRIAL_POLICY_ID = "observed-ptt-digits-defined-trial-v1";
const PRIVATE_SLOTS_POLICY_ID = "observed-ptt-digits-defined-private-slots-v1";
const isExplicitObservedPolicy = id => id === DEFINED_GLYPH_TRIAL_POLICY_ID || id === PRIVATE_SLOTS_POLICY_ID;
const privateSlots = new Map(require("./data/private-use-slots-v1.json").map(([a,b,point])=>[a*256+b,point]));
const isPrivateSlot = (id, entry) => id === PRIVATE_SLOTS_POLICY_ID && entry.width === 2 &&
    privateSlots.get(entry.bytes[0]*256+entry.bytes[1]) === entry.unicode.codePointAt(0);
// Render existing source cells as blank without admitting these retired pairs to the picker.
const retiredPrivatePairs = new Set([
    0x90fa, 0x91cf, 0x91d8, 0x91d9, 0x91e1, 0x91e3, 0x91e7, 0x91ef, 0x91fd, 0x91fe,
    0x9265, 0x92a5, 0x94d2, 0x95d0, 0x95d4, 0x9646, 0x9647, 0x9648, 0x96f0, 0x96f7,
    0x96fa, 0x96fb, 0x97fd, 0x97fe, 0x98fe, 0x9bdf, 0x9be3, 0x9ccf, 0x9cd7, 0x9cdd,
    0x9ce6, 0x9ce7, 0x9d5f, 0x9d63, 0x9d6a, 0x9d6d, 0x9d6e, 0x9d6f, 0x9d78, 0x9d7c,
    0x9da2, 0x9da4, 0x9da5, 0x9daa, 0x9dab, 0x9dac, 0x9dad, 0x9daf, 0x9dbe, 0x9dc1,
    0x9dc2, 0x9dc5, 0x9dc6, 0x9dcc, 0x9dd4, 0x9f53, 0xa047, 0xc87a, 0xc87c, 0xc8a4,
    0xc8a5, 0xc8a6, 0xc8a7, 0xc8a8, 0xc8a9, 0xc8aa, 0xc8ab, 0xc8ac, 0xc8ad, 0xc8ae,
    0xc8af, 0xc8b0, 0xfa40, 0xfa42, 0xfa43, 0xfa45, 0xfa48, 0xfa49, 0xfa4a, 0xfa4c,
    0xfa4e, 0xfa52, 0xfa53, 0xfa54, 0xfa55, 0xfa56, 0xfa58, 0xfa5a, 0xfa5b, 0xfa5c,
    0xfa5d, 0xfa5e, 0xfa60, 0xfa62, 0xfa63, 0xfb49, 0xfb4b, 0xfb51, 0xfb61, 0xfb68,
    0xfb77, 0xfba4, 0xfbac, 0xfbb1, 0xfbb9, 0xfbc0, 0xfbe6, 0xfc4a, 0xfc50, 0xfc70,
    0xfca3, 0xfcb8, 0xfcc8, 0xfcd6, 0xfce0, 0xfcec, 0xfcee, 0xfd40, 0xfd4b, 0xfd69,
    0xfdc2, 0xfe46, 0xfe4e, 0xfe55, 0xfe65, 0xfe6b, 0xfe70, 0xfe72, 0xfea5
]);
const isRetiredPrivatePair = entry => entry.width === 2 && /^[\ue000-\uf8ff]$/u.test(entry.unicode) &&
    retiredPrivatePairs.has(entry.bytes[0]*256+entry.bytes[1]);
const usesPttDigitMapping = id => id === PTT_DIGITS_POLICY_ID || isExplicitObservedPolicy(id);
const PTT_DIGITS_BASE_FONT_HASH = "fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2";
const candidateBaseMatches = (fontHash,faceIndex) => fontHash===PTT_DIGITS_BASE_FONT_HASH && faceIndex===0;
const PTT_DIGIT_PAIRS = Object.freeze(Array.from({length:10},(_,i)=>
    Object.freeze([0x98,0x41+i,String.fromCodePoint(0x2776+i),"deJavu"])));
const OBSERVED_FONT_HASHES = Object.freeze({
    serif: "234301038e76e7c35c43113785024700c4e4fe7bdce1d1fbbc42fca7e6683798",
    deJavu: "b4c632e3cdf9acc7f28758fb5a323c8524d7fc6660d46904d9b6cbe2809c419c"
});
const EXPANDED_FONT_HASHES = Object.freeze({...OBSERVED_FONT_HASHES,
    deJavuMono:"a54dca07c76d6289e717e75e0a58c0128f6d7269ef3faf76417c9d7d3bba37ab",
    wenKai:"df2106b94c199e600f3eae6b376cc43e9cd65b4c2e6d727d0f62ab339f289b59"
});
const OBSERVED_PAIRS = Object.freeze([
    [0x9d,0xde,"♥","serif"], [0xc8,0xe8,"ﾉ","serif"], [0x9d,0x77,"❏","deJavu"],
    [0x9d,0xba,"☁","serif"], [0x9d,0xbc,"☂","serif"], [0x93,0x49,"戦","serif"]
].map(row=>Object.freeze(row)));
const moreSerif = [
    [0xc8fe,"ﾟ"],[0x93db,"様"],[0x9d55,"✓"],[0x9d66,"♪"],[0x9ddd,"♡"],[0x9f55,"☯"],[0x9175,"説"],
    [0x91f4,"▶"],[0x9241,"悪"],[0x93ed,"霊"],[0x92c3,"黒"],[0x92dd,"渋"],[0x93c5,"歩"],[0x93c4,"変"],
    [0x9ae0,"⊂"],[0x97a9,"顔"],[0xc8b9,"｡"],[0xc8bc,"､"],[0xc8fd,"ﾞ"],[0x9165,"蟇"],[0x91c5,"鋭"],
    [0x91f9,"∀"],[0x9247,"隠"],[0x925b,"絵"],[0x9262,"楽"],[0x92ad,"軽"],[0x92b0,"撃"],[0x9346,"絶"],
    [0x9360,"蔵"],[0x936a,"択"],[0x9371,"弾"],[0x9377,"聴"],[0x93a6,"稲"],[0x93a7,"闘"],[0x93d1,"毎"],
    [0x93d2,"満"],[0x93ec,"戻"],[0x93ef,"暦"],[0x9d6c,"✂"],[0x9ddc,"♦"]
];
const moreDeJavu = [[0x9d5c,"✡"],[0x91f1,"◘"],[0x9d54,"✕"],[0x9d57,"☽"],[0x9d6b,"✉"],[0x9db8,"☼"]];
const EXPANDED_PAIRS = Object.freeze([...OBSERVED_PAIRS,...[
    ...moreSerif.map(([p,u])=>[p,u,"serif"]),...moreDeJavu.map(([p,u])=>[p,u,"deJavu"]),
    [0x91f5,"◄","deJavuMono"],[0x9be9,"ˏ","wenKai",16],[0x9f57,"☷","wenKai"]
].map(([p,u,role,baseline])=>Object.freeze([p>>8,p&255,u,role,baseline]))]);
const CANDIDATE_PAIRS = Object.freeze([...EXPANDED_PAIRS,...PTT_DIGIT_PAIRS]);
const DEFINED_TRIAL_PAIRS = Object.freeze([...CANDIDATE_PAIRS,
    ...require("./data/defined-glyph-trial-v1.json").map(row => Object.freeze([...row]))]);

function compatibleMapping(policyId,id,fingerprint) {
    const candidate=usesPttDigitMapping(policyId);
    return candidate ? id===PTT_DIGITS_PROFILE_ID && fingerprint===PTT_DIGITS_PROFILE_HASH :
        id!==PTT_DIGITS_PROFILE_ID && fingerprint!==PTT_DIGITS_PROFILE_HASH;
}

function observedPolicy(policyId) {
    if (policyId===OBSERVED_POLICY_ID) return {policyId,hashes:OBSERVED_FONT_HASHES,pairs:OBSERVED_PAIRS};
    if (policyId===EXPANDED_POLICY_ID) return {policyId,hashes:EXPANDED_FONT_HASHES,pairs:EXPANDED_PAIRS};
    if (policyId===PTT_DIGITS_POLICY_ID) return {policyId,hashes:EXPANDED_FONT_HASHES,pairs:CANDIDATE_PAIRS};
    if (policyId===DEFINED_GLYPH_TRIAL_POLICY_ID || policyId===PRIVATE_SLOTS_POLICY_ID)
        return {policyId,hashes:EXPANDED_FONT_HASHES,pairs:DEFINED_TRIAL_PAIRS};
    return null;
}

function observedGlyphFor(bytes, pairs=OBSERVED_PAIRS) {
    if (bytes.length !== 2) return null;
    const row = pairs.find(([a,b])=>a===bytes[0]&&b===bytes[1]);
    return row ? {unicode:row[2],face:row[3],baselinePx:row[4]??SUPPLEMENT_BASELINE_PX, ...(row[5] === undefined ? {} : {fontSize:row[5]})} : null;
}

function observedDescriptor(fonts,policyId=OBSERVED_POLICY_ID) {
    const role = font => ({fontHash:font.fontHash,faceIndex:font.faceIndex});
    return {policyId,baselinePx:SUPPLEMENT_BASELINE_PX,
        ...Object.fromEntries(Object.keys(observedPolicy(policyId).hashes).map(key=>[key,role(fonts[key])]))};
}

function supplementIdentityFor(bytes) {
    if (bytes.length !== 2) return null;
    if (bytes[0] === 0x93 && bytes[1] === 0x49) return "戦";
    if (bytes[0] === 0xc8 && bytes[1] === 0xbe) return "ｦ";
    return null;
}

function supplementDescriptor(font) {
    return {fontHash: font.fontHash, faceIndex: 0, policyId: SUPPLEMENT_POLICY_ID, baselinePx: SUPPLEMENT_BASELINE_PX};
}

function sameSupplement(a, b) {
    if (!a || !b) return a === b;
    if (a.policyId !== b.policyId || a.baselinePx !== b.baselinePx) return false;
    const sameFace = (x,y) => !!x && !!y && x.fontHash === y.fontHash && x.faceIndex === y.faceIndex;
    const policy=observedPolicy(a.policyId);
    if (policy) return Object.keys(policy.hashes).every(key=>sameFace(a[key],b[key]));
    return sameFace(a,b);
}

module.exports = {SUPPLEMENT_POLICY_ID, SUPPLEMENT_BASELINE_PX, SUPPLEMENT_RENDERING_ID, VERIFIED_SUPPLEMENT_HASH,
    supplementIdentityFor, supplementDescriptor, sameSupplement,
    OBSERVED_RENDERING_ID, OBSERVED_POLICY_ID, OBSERVED_FONT_HASHES, OBSERVED_PAIRS, observedGlyphFor, observedDescriptor,
    EXPANDED_POLICY_ID, observedPolicy, compatibleMapping, PTT_DIGITS_VARIANT, PTT_DIGITS_POLICY_ID,
    PTT_DIGITS_PROFILE_ID, PTT_DIGITS_PROFILE_HASH, PTT_DIGIT_PAIRS, candidateBaseMatches,
    DEFINED_GLYPH_TRIAL_POLICY_ID, PRIVATE_SLOTS_POLICY_ID, isExplicitObservedPolicy,
    usesPttDigitMapping, isPrivateSlot, isRetiredPrivatePair};
