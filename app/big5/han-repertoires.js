const {pairs} = require("./data/ruby-uao-v1.json");

// Taiwan's CNS 11643 Big5 reference identifies these two legacy Han ranges.
// https://www.cns11643.gov.tw/pageView.jsp?ID=9&SN=&lang=tw
// Use the shipped reference mapping so custom profiles are matched by character,
// not by the position in which their authors happened to encode it.
const traditional = new Set(Object.entries(pairs).filter(([key]) =>
    (key >= "a440" && key <= "c67e") || (key >= "c940" && key <= "f9dc")).map(([, glyph]) => glyph));

function decodeRepertoire(encoding, ranges, trails) {
    const decoder = new TextDecoder(encoding);
    const glyphs = new Set();
    for (const [first, last] of ranges) {
        for (let code = first; code <= last; code++) {
            if (!trails(code & 0xff)) continue;
            glyphs.add(decoder.decode(Uint8Array.of(code >> 8, code & 0xff)));
        }
    }
    return glyphs;
}

// GB2312 Han rows (through row 87); exclude its five unassigned cells.
const simplified = decodeRepertoire("gbk", [[0xb0a1, 0xd7f9], [0xd8a1, 0xf7fe]],
    trail => trail >= 0xa1 && trail <= 0xfe);
// JIS X 0208 level 1 and 2 kanji, using their Shift JIS byte positions.
const kanji = decodeRepertoire("shift_jis", [[0x889f, 0x9872], [0x989f, 0xeaa4]],
    trail => (trail >= 0x40 && trail <= 0x7e) || (trail >= 0x80 && trail <= 0xfc));

// Usage references for these curated starter selections:
// 粵典: https://words.hk/
// 臺灣台語推薦用字: https://language.moe.gov.tw/files/people_files/700iongji_1131025.pdf
// 臺灣客語辭典: https://hakkadict.moe.edu.tw/
// These are picker shortcuts, not complete orthographies or language IDs.
const cantonese = new Set("佢係唔冇嘅咗啲哋喺嗰呢邊乜嘢點咁咪仲啱睇搵畀嚟攞揸嗌冚靚嬲掂嘥嘈噉噏嗱㗎喎喇囉啫吖呀咩");
const hokkien = new Set("袂毋佮欲閣猶拄咧咱恁阮伊兮囡仔歹睏佇徛揣捌無啉食厝兜遐遮啥抑予擱硩挵鬥跤衫");
const hakka = new Set("佢係恁毋無莫吂嫑儕个吾汝兜哪仔忒擺仰恅尞靚挷摎跈著吔該遽煞啉");
const drawingShapes = "口田井川工山一二三十干王土士日目白回囗中申由甲凹凸卅巛非米木林森品晶嵒";

module.exports = {hanRepertoires: {traditional, simplified, kanji, cantonese, hokkien, hakka}, drawingShapes};
