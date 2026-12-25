"use strict";
const {fail, freeze} = require("./util");
const {isRetiredPrivatePair} = require("./supplement-policy");
function prepareTextInput(text, profile) {
    if (typeof text !== "string") fail("INVALID_TEXT_INPUT", "Text input must be a string");
    const scalars = Array.from(text);
    const diagnostics = [];
    for (let index = 0; index < scalars.length; index++) {
        const point = scalars[index].codePointAt(0);
        if (point <= 0x1f || (point >= 0x7f && point <= 0x9f)) diagnostics.push({code: "CONTROL_INPUT_REJECTED", tokenIndex: index, original: scalars[index]});
    }
    if (diagnostics.length) return freeze({ok: false, originalText: text, diagnostics});
    const tokens = scalars.map((original, index) => {
        const bytes = profile.encodeExact(original);
        return bytes && !isRetiredPrivatePair(profile.lookup(bytes)) ?
            {bytes: [...bytes]} : {bytes: [0x3f], original, index};
    });
    return freeze({ok: true, originalText: text, tokens});
}
module.exports = {prepareTextInput};
