const assert = require("node:assert/strict");
const {isDeepStrictEqual} = require("node:util");

function firstAnsiGridDifference(before, after, columns) {
    if (before.length !== after.length) return Math.min(before.length, after.length);
    let finalContentEnd = before.length;
    if (columns) {
        const rowStart = before.length - columns;
        while (finalContentEnd > rowStart) {
            const {bytes, fg, bg, blink, explicitSpace} = before[finalContentEnd - 1];
            if (bytes?.[0] !== 32 || fg !== 7 || bg !== 0 || blink || explicitSpace) break;
            finalContentEnd--;
        }
    }
    return before.findIndex((cell, index) => {
        const reopened = after[index];
        if (index < finalContentEnd && reopened.explicitSpace && !cell.explicitSpace) {
            // Spaces written before the final row's end become literal bytes
            // on reopen. The final padding itself must stay unwritten.
            const {explicitSpace, ...plain} = reopened;
            return !isDeepStrictEqual(cell, plain);
        }
        return !isDeepStrictEqual(cell, reopened);
    });
}

function assertAnsiGrid(before, after) {
    const index = firstAnsiGridDifference(before, after);
    if (index !== -1) assert.deepEqual(after[index], before[index], `ANSI grid differs at cell ${index}`);
}

module.exports = {assertAnsiGrid, firstAnsiGridDifference};
