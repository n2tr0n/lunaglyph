"use strict";
const {isProxy} = require("node:util").types;
const {fail, freeze} = require("./util");
const {GRID_LIMITS, gridContains} = require("./model");
function captureHalfPoint(value, columns = GRID_LIMITS.columns, rows = GRID_LIMITS.rows) {
    if (!value || isProxy(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected half-grid data point");
    const d = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(d).length !== 2 || ["x", "hy"].some(k => !d[k]?.enumerable || !Object.hasOwn(d[k], "value"))) fail("INVALID_COMMAND", "Invalid half-grid point fields");
    const x = d.x.value, hy = d.hy.value;
    if (!gridContains(x, hy, columns, rows * 2)) fail("INVALID_COMMAND", "Point outside half-grid");
    return freeze({x, hy});
}
function createHalfBlockShapeTargets({columns, rows, family, origin, endpoint, fill = "outline"} = {}) {
    if (!Number.isSafeInteger(columns) || columns < 1 || columns > GRID_LIMITS.columns || !Number.isSafeInteger(rows) || rows < 1 || rows > GRID_LIMITS.rows ||
        !["Line", "Rectangle", "Ellipse"].includes(family) || !["outline", "filled"].includes(fill)) fail("INVALID_COMMAND", "Invalid Half Block shape geometry");
    origin = captureHalfPoint(origin, columns, rows); endpoint = captureHalfPoint(endpoint, columns, rows);
    const targets = [], mark = (x, hy) => { if (x >= 0 && x < columns && hy >= 0 && hy < rows * 2) targets.push(freeze({x, hy})); };
    if (family === "Line") {
        let x = origin.x, hy = origin.hy;
        const dx = Math.abs(endpoint.x - x), dy = Math.abs(endpoint.hy - hy), sx = x < endpoint.x ? 1 : -1, sy = hy < endpoint.hy ? 1 : -1;
        let err = (dx > dy ? dx : -dy) / 2;
        while (true) {
            mark(x, hy); if (x === endpoint.x && hy === endpoint.hy) break;
            const e2 = err;
            if (e2 > -dx) { err -= dy; x += sx; }
            if (e2 < dy) { err += dx; hy += sy; }
        }
    } else if (family === "Rectangle") {
        const left = Math.min(origin.x, endpoint.x), right = Math.max(origin.x, endpoint.x), top = Math.min(origin.hy, endpoint.hy), bottom = Math.max(origin.hy, endpoint.hy);
        for (let hy = top; hy <= bottom; hy++) for (let x = left; x <= right; x++)
            if (fill === "filled" || x === left || x === right || hy === top || hy === bottom) mark(x, hy);
    } else {
        const rx = Math.abs(endpoint.x - origin.x), ry = Math.abs(endpoint.hy - origin.hy), a = rx * 2, b = ry * 2;
        const perimeter = new Uint8Array((a + 1) * (b + 1)), set = (x, y) => { perimeter[y * (a + 1) + x] = 1; };
        function extent(span, other, distance) {
            const numerator = span * span * (other * other - distance * distance);
            let value = span % 2;
            while (value + 2 <= span && (value + 1) ** 2 * other * other <= numerator) value += 2;
            return value;
        }
        if (!a || !b) for (let y = 0; y <= b; y++) for (let x = 0; x <= a; x++) set(x, y);
        else {
            for (let y = 0; y <= b; y++) { const dx = extent(a, b, Math.abs(2 * y - b)); set((a - dx) / 2, y); set((a + dx) / 2, y); }
            for (let x = 0; x <= a; x++) { const dy = extent(b, a, Math.abs(2 * x - a)); set(x, (b - dy) / 2); set(x, (b + dy) / 2); }
        }
        for (let y = 0; y <= b; y++) {
            let first = a, last = 0;
            for (let x = 0; x <= a; x++) if (perimeter[y * (a + 1) + x]) { first = Math.min(first, x); last = Math.max(last, x); }
            for (let x = 0; x <= a; x++) if (perimeter[y * (a + 1) + x] || fill === "filled" && x >= first && x <= last) mark(origin.x - rx + x, origin.hy - ry + y);
        }
    }
    return Object.freeze(targets);
}
module.exports = {captureHalfPoint, createHalfBlockShapeTargets};
