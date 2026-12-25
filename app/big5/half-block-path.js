"use strict";
const {expandBrushFootprint}=require("./brush-footprint");
const {GRID_LIMITS} = require("./model");
function createHalfBlockPath({columns, rows, origin, brushSize = 1} = {}) {
    if (!Number.isSafeInteger(columns) || columns < 1 || columns > GRID_LIMITS.columns || !Number.isSafeInteger(rows) || rows < 1 || rows > GRID_LIMITS.rows ||
        !Number.isSafeInteger(brushSize) || brushSize < 1 || brushSize > 9) throw new TypeError("Invalid Half Block grid");
    const inside = p => p && Number.isSafeInteger(p.x) && Number.isSafeInteger(p.hy) && p.x >= 0 && p.x < columns && p.hy >= 0 && p.hy < rows * 2;
    if (!inside(origin)) throw new TypeError("Invalid Half Block origin");
    const visited = new Uint8Array(columns * rows * 2), centers = new Uint8Array(columns * rows * 2), queue = [];
    let head = 0, previous = null, open = true;
    function enqueue(x,hy) {
        const index=hy*columns+x;
        if (!visited[index]) { visited[index]=1;queue.push(Object.freeze({x,hy})); }
    }
    function expand(x,hy) {
        const index=hy*columns+x;
        if (centers[index]) return;
        centers[index]=1;
        if (brushSize===1) enqueue(x,hy);
        else for(const point of expandBrushFootprint({x,y:hy,columns,rows:rows*2,unitWidth:1,size:brushSize})) enqueue(point.x,point.y);
    }
    function push(p) {
        if (!open) return;
        if (!inside(p)) throw new RangeError("Point outside half-grid");
        let x = previous?.x ?? p.x, hy = previous?.hy ?? p.hy;
        const dx = Math.abs(p.x - x), dy = Math.abs(p.hy - hy), sx = x < p.x ? 1 : -1, sy = hy < p.hy ? 1 : -1;
        let err = (dx > dy ? dx : -dy) / 2;
        for (;;) {
            expand(x,hy);
            if (x === p.x && hy === p.hy) break;
            const e = err;
            if (e > -dx) { err -= dy; x += sx; }
            if (e < dy) { err += dx; hy += sy; }
        }
        previous = {x: p.x, hy: p.hy};
    }
    // Begin paints the actual origin; the remaining click footprint is extended.
    enqueue(origin.x,origin.hy);push(origin);
    return {push, take(limit) {
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 128) throw new RangeError("Half Block batch must be 1–128");
        const end = Math.min(queue.length, head + limit), result = Object.freeze(queue.slice(head, end)); head = end;
        if (head === queue.length) { queue.length = 0; head = 0; }
        return result;
    }, pendingCount: () => queue.length - head, finish() { open = false; }, discard() { open = false; queue.length = 0; head = 0; }};
}
module.exports = {createHalfBlockPath};
