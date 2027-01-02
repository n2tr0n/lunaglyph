"use strict";
const {isHorizontal} = require("./stair-step");
const pixel = point => ({x: point.x * 10 + point.pixelX, y: Math.floor(point.hy / 2) * 20 + point.pixelY});
const gridPoint = (x, y) => ({x: Math.floor(x / 10), hy: Math.floor(y / 10), pixelX: x % 10, pixelY: y % 20});
function midpoint(origin, endpoint) {
    const a = pixel(origin), b = pixel(endpoint);
    return gridPoint(Math.round((a.x + b.x) / 2), Math.round((a.y + b.y) / 2));
}

function blocksPathPoints(origin, endpoint, bend, auto = false) {
    if (!bend && !auto) return [origin, endpoint];
    const a = pixel(origin), c = pixel(endpoint);
    const axis = (dx, dy) => Math.abs(dy) > Math.abs(dx) ? "v" : "h";
    if (!bend) return [origin, {...endpoint, axis: axis(c.x - a.x, c.y - a.y)}];
    const b = pixel(bend);
    const segments = Math.max(1, Math.ceil((Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - b.x, c.y - b.y)) / 8));
    const points = [origin];
    for (let i = 1; i <= segments; i++) {
        const t = i / segments, u = 1 - t;
        const point = i === segments ? endpoint : gridPoint(Math.round(u * u * a.x + 2 * u * t * b.x + t * t * c.x),
            Math.round(u * u * a.y + 2 * u * t * b.y + t * t * c.y));
        const mid = (i - .5) / segments;
        // Evaluate the derivative before rounding to canvas pixels.
        points.push(auto ? {...point, axis: axis((1 - mid) * (b.x - a.x) + mid * (c.x - b.x),
            (1 - mid) * (b.y - a.y) + mid * (c.y - b.y))} : point);
    }
    return points;
}

function createStairStepPath(origin, {edge, step, triangles}, {columns, rows}, smooth = false) {
    const horizontal = isHorizontal(edge), halfRows = !horizontal && step;
    const visited = new Uint32Array(columns * rows * (halfRows ? 2 : 1));
    const segments = [];
    let previous = origin, latest = origin, head = 0, open = true, first = origin;
    function push(point, flush = false) {
        if (!open) return;
        latest = point;
        const x0 = previous.x * 10 + previous.pixelX;
        const y0 = Math.floor(previous.hy / 2) * 20 + previous.pixelY;
        const dx = point.x * 10 + point.pixelX - x0;
        const dy = Math.floor(point.hy / 2) * 20 + point.pixelY - y0;
        const distance = Math.max(Math.abs(dx), Math.abs(dy));
        if (smooth && !flush && distance < 10) return;
        if (distance) segments.push({
            x0, y0, dx, dy, distance, next: 1,
            tangent: triangles ? [dx / distance, dy / distance] : undefined, axis: point.axis
        });
        previous = point;
    }
    return {push, take(limit) {
        const points = [];
        function add(x, hy, pixelX, pixelY, tangent, axis) {
            const index = (halfRows ? hy : Math.floor(hy / 2)) * columns + x;
            const bit = 1 << (horizontal ? pixelY : pixelX);
            if (!axis && !tangent && visited[index] & bit) return;
            if (tangent && points.length && points.at(-1).x === x && points.at(-1).hy === hy &&
                points.at(-1).tangent === tangent && points.at(-1).pixelX === pixelX && points.at(-1).pixelY === pixelY) return;
            visited[index] |= bit;
            points.push({x, hy, pixelX, pixelY, ...(tangent && {tangent}), ...(axis && {axis})});
        }
        if (first) { add(first.x, first.hy, first.pixelX, first.pixelY, segments[head]?.tangent, segments[head]?.axis); first = null; }
        while (head < segments.length && points.length < limit) {
            const segment = segments[head];
            const {x0, y0, dx, dy, distance, next, tangent, axis} = segment;
            let sample = next;
            if (tangent?.every(n => n !== 0)) {
                const tileAt = n => gridPoint(x0 + Math.round(dx * n / distance), y0 + Math.round(dy * n / distance));
                const tile = tileAt(next);
                while (segment.next < distance) {
                    const following = tileAt(segment.next + 1);
                    if (following.x !== tile.x || following.hy !== tile.hy) break;
                    segment.next++;
                }
                sample = Math.round((next + segment.next) / 2);
            }
            const x = x0 + Math.round(dx * sample / distance), y = y0 + Math.round(dy * sample / distance);
            add(Math.floor(x / 10), Math.floor(y / 10), x % 10, y % 20, tangent, axis);
            if (++segment.next > distance) head++;
        }
        if (head === segments.length) { segments.length = 0; head = 0; }
        return points;
    }, pendingCount: () => segments.length - head + Number(!!first),
    hasMovement: () => segments.length > head,
    finish() { push(latest, true); open = false; },
    discard() { open = false; segments.length = 0; head = 0; first = null; }};
}

module.exports = {createStairStepPath, blocksPathPoints, pixel, midpoint};
