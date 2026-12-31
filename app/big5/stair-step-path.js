"use strict";
const {isHorizontal} = require("./stair-step");

function createStairStepPath(origin, {edge, step}, {columns, rows}) {
    const horizontal = isHorizontal(edge), halfRows = !horizontal && step;
    const visited = new Uint32Array(columns * rows * (halfRows ? 2 : 1));
    const segments = [];
    let previous = origin, head = 0, open = true, first = origin;
    function push(point) {
        if (!open) return;
        const x0 = previous.x * 10 + previous.pixelX;
        const y0 = Math.floor(previous.hy / 2) * 20 + previous.pixelY;
        const dx = point.x * 10 + point.pixelX - x0;
        const dy = Math.floor(point.hy / 2) * 20 + point.pixelY - y0;
        const distance = Math.max(Math.abs(dx), Math.abs(dy));
        if (distance) segments.push({x0, y0, dx, dy, distance, next: 1});
        previous = point;
    }
    return {push, take(limit) {
        const points = [];
        function add(x, hy, pixelX, pixelY) {
            const index = (halfRows ? hy : Math.floor(hy / 2)) * columns + x;
            const bit = 1 << (horizontal ? pixelY : pixelX);
            if (visited[index] & bit) return;
            visited[index] |= bit;
            points.push({x, hy, pixelX, pixelY});
        }
        if (first) { add(first.x, first.hy, first.pixelX, first.pixelY); first = null; }
        while (head < segments.length && points.length < limit) {
            const segment = segments[head];
            const {x0, y0, dx, dy, distance, next} = segment;
            const x = x0 + Math.round(dx * next / distance), y = y0 + Math.round(dy * next / distance);
            add(Math.floor(x / 10), Math.floor(y / 10), x % 10, y % 20);
            if (++segment.next > distance) head++;
        }
        if (head === segments.length) { segments.length = 0; head = 0; }
        return points;
    }, pendingCount: () => segments.length - head + Number(!!first),
    finish() { open = false; }, discard() { open = false; segments.length = 0; head = 0; first = null; }};
}

module.exports = {createStairStepPath};
