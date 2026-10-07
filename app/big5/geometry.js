const {fail} = require("./util");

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
module.exports = {geometricMask};
