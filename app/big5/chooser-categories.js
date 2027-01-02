const {freeze} = require("./util");
const {hanRepertoires, drawingShapes} = require("./han-repertoires");

const CHOOSER_GROUPS = freeze([
    ["Drawing", [
        ["drawing", "Drawing glyphs"], ["arrows", "Arrows & pointers"],
        ["decorative", "Shapes & ornaments"], ["han-shapes", "Han drawing shapes"]
    ]],
    ["Text & symbols", [
        ["punctuation", "Punctuation & brackets"], ["ascii", "ASCII"],
        ["fullwidth", "Fullwidth Latin & digits"], ["accented-latin", "Accented Latin"],
        ["numbers", "Number forms"], ["math", "Math & technical"], ["greek", "Greek"], ["cyrillic", "Cyrillic"]
    ]],
    ["Han", [
        ["traditional", "Traditional Chinese", "繁體中文", "zh-Hant"],
        ["simplified", "Simplified Chinese", "简体中文", "zh-Hans"],
        ["cantonese", "Written Cantonese", "粵語用字", "yue-Hant"],
        ["hokkien", "Taiwanese Hokkien", "臺灣台語用字", "nan-Hant-TW"],
        ["hakka", "Taiwanese Hakka", "臺灣客語用字", "hak-Hant-TW"],
        ["kanji", "Japanese kanji", "日本の漢字", "ja"], ["han", "All Han", "全部漢字", "zh-Hant"]
    ]],
    ["Other scripts & glyphs", [
        ["hiragana", "Hiragana"], ["katakana", "Katakana"], ["bopomofo", "Bopomofo & tones"],
        ["radicals", "Radicals & components"], ["other", "Other characters"]
    ]]
].flatMap(([section, items]) => items.map(([id, label, translation, language]) => ({id, label, section, translation, language}))));

const BLOCKS = "▁▂▃▄▅▆▇█▔￣▏▎▍▌▋▊▉▕";
const LINES = "─│┌┐└┘├┤┬┴┼╭╮╰╯╎╴━┃┏┓┗┛┣┫┳┻╋═║╔╗╚╝╠╣╦╩╬";
const DIAGONALS = "◢◣◥◤╱╲╳／＼";
const GEOMETRY = "○●◯◎◘◙◦◇◆◈□■▣▤▥▦▧▨▩△▲▽▼▷▶◁◀◄►⊿";
const DETAILS = " 　·・‧•．×";
const ARROWS = "←→↑↓↖↗↘↙↔↕⇦⇨⇧⇩⇔◄►◀▶▲▼☜☞☚☛";
const ARROW_EXTRA = "☝☟⇦⇧⇨⇩➔➜";
const point = entry => entry.unicode.codePointAt(0);
const within = (p, min, max) => min <= p && p <= max;
const codeRank = string => new Map([...string].map((char, index) => [char, index]));
const byRank = string => {
    const rank = codeRank(string);
    return (a, b) => (rank.get(a.unicode) ?? rank.size) - (rank.get(b.unicode) ?? rank.size) || point(a) - point(b);
};
const ascii = entry => entry.width === 1 && within(point(entry), 0x20, 0x7e);
const fullwidth = ({unicode}) => /^[Ａ-Ｚａ-ｚ０-９]$/u.test(unicode);
const arrows = entry => within(point(entry), 0x2190, 0x21ff) || (ARROWS + ARROW_EXTRA).includes(entry.unicode);
const math = entry => within(point(entry), 0x2200, 0x23ff) || "×÷±∣∥∕".includes(entry.unicode);
const punctuation = entry => !ascii(entry) && !fullwidth(entry) &&
    (/^\p{P}$/u.test(entry.unicode) || within(point(entry), 0x3000, 0x303f) || within(point(entry), 0xff01, 0xff65));
const decorative = entry => within(point(entry), 0x2600, 0x27bf) && !arrows(entry) ||
    "★☆♡♥♠♣♦♫♪♩♬⌂".includes(entry.unicode);
const tones = "ˉˊˇˋ˙";

function createChooserGroups(all, scripts, drawingCategory) {
    const ordinary = all.filter(entry => !entry.privateSlot);
    const structural = category => ordinary.filter(entry => drawingCategory(entry) === category);
    const matching = characters => ordinary.filter(entry => characters.includes(entry.unicode));
    const drawing = [
        structural(0).sort(byRank(BLOCKS)),
        [...structural(1).sort(byRank(LINES)), ...matching("＿｜∣∥")],
        ordinary.filter(entry => drawingCategory(entry) === 2 || DIAGONALS.includes(entry.unicode)).sort(byRank(DIAGONALS)),
        matching(GEOMETRY).sort(byRank(GEOMETRY)),
        matching(DETAILS).sort(byRank(DETAILS))
    ].flat();
    const drawingKeys = new Set();
    const groups = {
        drawing: drawing.filter(entry => !drawingKeys.has(entry.key) && drawingKeys.add(entry.key)),
        arrows: ordinary.filter(arrows).sort(byRank(ARROWS)),
        punctuation: ordinary.filter(punctuation),
        ascii: ordinary.filter(ascii),
        fullwidth: ordinary.filter(fullwidth),
        math: ordinary.filter(math),
        decorative: ordinary.filter(decorative)
    };
    for (const id of ["han", "hiragana", "katakana", "bopomofo"]) groups[id] = scripts[id].filter(entry => !entry.privateSlot);
    for (const [id, repertoire] of Object.entries(hanRepertoires)) {
        groups[id] = groups.han.filter(entry => repertoire.has(entry.unicode));
        if (["cantonese", "hokkien", "hakka"].includes(id)) groups[id].sort(byRank([...repertoire].join("")));
    }
    groups["han-shapes"] = matching(drawingShapes).sort(byRank(drawingShapes));
    groups["accented-latin"] = ordinary.filter(entry =>
        /^\p{Script=Latin}$/u.test(entry.unicode) && /\p{Mark}/u.test(entry.unicode.normalize("NFD")));
    groups.numbers = ordinary.filter(entry => /^\p{Number}$/u.test(entry.unicode) && !ascii(entry) && !fullwidth(entry));
    groups.greek = ordinary.filter(entry => /^\p{Script=Greek}$/u.test(entry.unicode));
    groups.cyrillic = ordinary.filter(entry => /^\p{Script=Cyrillic}$/u.test(entry.unicode));
    groups.radicals = ordinary.filter(entry => /^\p{Radical}$/u.test(entry.unicode));
    groups.bopomofo.push(...matching(tones));
    const covered = new Set(Object.values(groups).flat().map(entry => entry.key));
    groups.other = ordinary.filter(entry => !covered.has(entry.key));
    return freeze(groups);
}

module.exports = {CHOOSER_GROUPS, createChooserGroups};
