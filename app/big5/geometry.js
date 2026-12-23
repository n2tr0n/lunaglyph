const {fail} = require("./util");

const CONVERTER_GEOMETRY = "converter-shapes-v1";
const SHARP_DRAWING_GEOMETRY = "sharp-drawing-v1";
const lightBoxArms = new Map([
    ["─", "LR"], ["│", "UD"], ["┌", "RD"], ["┐", "LD"], ["└", "RU"], ["┘", "LU"],
    ["├", "URD"], ["┤", "ULD"], ["┬", "LRD"], ["┴", "LRU"], ["┼", "LRUD"]
]);

// Independently expressed pixel coverage for converter-shapes-v1. Coordinates
// describe inclusive integer edges, not idealized Unicode fractional coverage.
function geometricMask(unicode, width = 20, height = 20) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 100 || height > 100) fail("INVALID_GEOMETRY", "Invalid mask size");
    const code = typeof unicode === "string" && Array.from(unicode).length === 1 ? unicode.codePointAt(0) : -1;
    let covers;
    if (code >= 0x2581 && code <= 0x2588) {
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
function sharpDrawingMask(unicode, width, height) {
    if (width !== 20 || height !== 20) return null;
    const arms = lightBoxArms.get(unicode);
    let covers;
    if (arms) {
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

module.exports = {geometricMask, sharpDrawingMask, CONVERTER_GEOMETRY, SHARP_DRAWING_GEOMETRY};
