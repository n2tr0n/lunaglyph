module.exports = (overrides = {}) => ({
    drawing: 0, arrows: 0, punctuation: 0, ascii: 0, fullwidth: 0, math: 0, decorative: 0,
    han: 0, hiragana: 0, katakana: 0, bopomofo: 0, other: 0, all: 0, "uming-hk": 0, "private-slots": 0,
    ...overrides
});
