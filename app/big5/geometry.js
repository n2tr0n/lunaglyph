const {fail} = require("./util");

const CONVERTER_GEOMETRY = "converter-shapes-v1";
const SHARP_DRAWING_GEOMETRY = "sharp-drawing-v1";
const PTT_DRAWING_GEOMETRY = "ptt-drawing-v1";
const lightBoxArms = new Map([
    ["─", "LR"], ["│", "UD"], ["┌", "RD"], ["┐", "LD"], ["└", "RU"], ["┘", "LU"],
    ["├", "URD"], ["┤", "ULD"], ["┬", "LRD"], ["┴", "LRU"], ["┼", "LRUD"]
]);
// Three center pixels plus a repeatable outer pixel on each side. The
// double rails connect to the matching corner and junction, with an open gap.
const doubleBoxStrokes = new Map([
    ["═", [".....", "#####", ".....", "#####", "....."]],
    ["║", [".#.#.", ".#.#.", ".#.#.", ".#.#.", ".#.#."]],
    ["╔", [".....", ".####", ".#...", ".#.##", ".#.#."]],
    ["╗", [".....", "####.", "...#.", "##.#.", ".#.#."]],
    ["╚", [".#.#.", ".#.##", ".#...", ".####", "....."]],
    ["╝", [".#.#.", "##.#.", "...#.", "####.", "....."]],
    ["╠", [".#.#.", ".#.##", ".#...", ".#.##", ".#.#."]],
    ["╣", [".#.#.", "##.#.", "...#.", "##.#.", ".#.#."]],
    ["╦", [".....", "#####", ".....", "##.##", ".#.#."]],
    ["╩", [".#.#.", "##.##", ".....", "#####", "....."]],
    ["╬", [".#.#.", "##.##", ".....", "##.##", ".#.#."]],
    ["╤", [".....", "#####", ".....", "#####", "..#.."]],
    ["╧", ["..#..", "#####", ".....", "#####", "....."]],
    ["╥", [".....", ".....", "#####", ".#.#.", ".#.#."]],
    ["╫", [".#.#.", ".#.#.", "##.##", ".#.#.", ".#.#."]],
    ["╨", [".#.#.", ".#.#.", "#####", ".....", "....."]]
]);

// Independently expressed pixel coverage for converter-shapes-v1. Coordinates
// describe inclusive integer edges, not idealized Unicode fractional coverage.
function geometricMask(unicode, width = 20, height = 20, geometryVersion = CONVERTER_GEOMETRY) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 100 || height > 100) fail("INVALID_GEOMETRY", "Invalid mask size");
    const code = typeof unicode === "string" && Array.from(unicode).length === 1 ? unicode.codePointAt(0) : -1;
    let covers;
    // Match the straight pixel-aligned block edges in the pinned ptt-term Canvas capture.
    if (geometryVersion === PTT_DRAWING_GEOMETRY && code === 0xff3f) {
        covers = (x, y) => y === height - 1;
    } else if (geometryVersion === PTT_DRAWING_GEOMETRY && code >= 0x2589 && code <= 0x258f) {
        const right = Math.round((0x2590 - code) * width / 8);
        covers = x => x < right;
    } else if (geometryVersion === PTT_DRAWING_GEOMETRY && code === 0x2595) {
        const left = Math.round(width * 7 / 8);
        covers = x => x >= left;
    } else if (geometryVersion === PTT_DRAWING_GEOMETRY && code === 0x2594) {
        const bottom = Math.round(height / 8);
        covers = (x, y) => y < bottom;
    } else if (geometryVersion === PTT_DRAWING_GEOMETRY && code === 0x25a0) {
        covers = () => true;
    } else if (code >= 0x2581 && code <= 0x2588) {
        const top = Math.floor((8 - (code - 0x2580)) * height / 8);
        covers = (x, y) => y >= top;
    } else if (code >= 0x2589 && code <= 0x258f) {
        const right = Math.floor((0x258f - code) * width / 8);
        covers = x => x <= right;
    } else if (code === 0xffe3) covers = (x, y) => y <= Math.floor(height / 8);
    else if (code === 0x25e2) covers = (x, y) => x * (height - 1) + y * (width - 1) >= (width - 1) * (height - 1);
    else if (code === 0x25e3) covers = (x, y) => y * (width - 1) >= x * (height - 1);
    else if (code === 0x25e4) covers = (x, y) => x * (height - 1) + y * (width - 1) <= (width - 1) * (height - 1);
    else if (code === 0x25e5) covers = (x, y) => y * (width - 1) <= x * (height - 1);
    else return null;
    return Uint8Array.from({length: width * height}, (_, i) => covers(i % width, Math.floor(i / width)) ? 255 : 0);
}
function sharpDrawingMask(unicode, width, height, geometryVersion = SHARP_DRAWING_GEOMETRY) {
    if (width !== 20 || height !== 20) return null;
    const arms = lightBoxArms.get(unicode);
    const doubleStrokes = geometryVersion === PTT_DRAWING_GEOMETRY ? doubleBoxStrokes.get(unicode) : null;
    let covers;
    if (doubleStrokes) {
        // Share the existing light-line center at (10, 9).
        covers = (x, y) => doubleStrokes[Math.max(0, Math.min(4, y - 7))][Math.max(0, Math.min(4, x - 8))] === "#";
    } else if (geometryVersion === PTT_DRAWING_GEOMETRY && unicode === "╴") {
        covers = (x, y) => x <= 10 && y === 9;
    } else if (geometryVersion === PTT_DRAWING_GEOMETRY && unicode === "┃") {
        covers = x => x >= 9 && x <= 11;
    } else if (arms) {
        // Match the native straight-line centres and extend each arm to its tile edge.
        const left = arms.includes("L"), right = arms.includes("R");
        const up = arms.includes("U"), down = arms.includes("D");
        covers = (x, y) => y === 9 && (left && x <= 10 || right && x >= 10) ||
            x === 10 && (up && y <= 9 || down && y >= 9);
    } else if (unicode === "╱") covers = (x, y) => x + y === 19;
    else if (unicode === "╲") covers = (x, y) => x === y;
    else if (unicode === "╳") covers = (x, y) => x === y || x + y === 19;
    else return null;
    return Uint8Array.from({length: 400}, (_, i) => covers(i % 20, Math.floor(i / 20)) ? 255 : 0);
}

module.exports = {geometricMask, sharpDrawingMask, CONVERTER_GEOMETRY, SHARP_DRAWING_GEOMETRY, PTT_DRAWING_GEOMETRY};
