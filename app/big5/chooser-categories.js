const {freeze} = require("./util");

const CHOOSER_GROUPS = freeze([
    ["drawing", "Drawing glyphs"], ["arrows", "Arrows & pointers"],
    ["punctuation", "Punctuation & brackets"], ["ascii", "ASCII"],
    ["fullwidth", "Full-width Latin & digits"], ["math", "Math & technical symbols"],
    ["decorative", "Decorative symbols"], ["han", "Han characters"],
    ["hiragana", "Hiragana"], ["katakana", "Katakana"], ["bopomofo", "Bopomofo"],
    ["other", "Other characters"]
].map(([id, label]) => ({id, label})));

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

function createChooserGroups(all, scripts, drawingCategory, umingHK) {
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
    const covered = new Set([...Object.values(groups).flat(), ...umingHK].map(entry => entry.key));
    groups.other = ordinary.filter(entry => !covered.has(entry.key));
    return freeze(groups);
}

module.exports = {CHOOSER_GROUPS, createChooserGroups};
