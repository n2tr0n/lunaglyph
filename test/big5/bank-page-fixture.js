module.exports = (overrides = {}) => ({
    drawing: 0, arrows: 0, punctuation: 0, ascii: 0, fullwidth: 0, math: 0, decorative: 0,
    han: 0, hiragana: 0, katakana: 0, bopomofo: 0, other: 0, all: 0, "private-slots": 0,
    "han-shapes": 0, "accented-latin": 0, numbers: 0, greek: 0, cyrillic: 0, radicals: 0,
    traditional: 0, simplified: 0, cantonese: 0, hokkien: 0, hakka: 0, kanji: 0,
    ...overrides
});
