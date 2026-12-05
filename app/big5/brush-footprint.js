"use strict";
const {GRID_LIMITS} = require("./model");

// Geometry only. Two-cell edge slots remain intact for the edit planner's
// existing no-fit handling; a footprint must never clamp or rephase them.
function expandBrushFootprint({x, y, columns, rows, unitWidth, size} = {}) {
    if (!Number.isSafeInteger(columns) || columns < 1 || columns > GRID_LIMITS.columns ||
        !Number.isSafeInteger(rows) || rows < 1 || rows > GRID_LIMITS.rows * 2 || ![1, 2].includes(unitWidth) ||
        !Number.isSafeInteger(size) || size < 1 || size > 9 ||
        !Number.isSafeInteger(x) || x < (unitWidth === 2 ? -1 : 0) || x >= columns ||
        !Number.isSafeInteger(y) || y < 0 || y >= rows) throw new TypeError("Invalid brush footprint");
    const start = -Math.floor(size / 2), targets = [];
    for (let dy = start; dy < start + size; dy++) {
        const ty = y + dy;
        if (ty < 0 || ty >= rows) continue;
        for (let dx = start; dx < start + size; dx++) {
            const tx = x + dx * unitWidth;
            if (tx >= (unitWidth === 2 ? -1 : 0) && tx < columns) targets.push(Object.freeze({x: tx, y: ty}));
        }
    }
    return Object.freeze(targets);
}

module.exports = {expandBrushFootprint};
