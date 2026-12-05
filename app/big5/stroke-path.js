"use strict";

const {expandBrushFootprint} = require("./brush-footprint");
const {GRID_LIMITS} = require("./model");
const MAX_BATCH = 128;

function integer(value) { return Number.isSafeInteger(value); }

function line(x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0);
    const sx = x0 < x1 ? 1 : -1;
    const dy = Math.abs(y1 - y0);
    const sy = y0 < y1 ? 1 : -1;
    let err = (dx > dy ? dx : -dy) / 2;
    const points = [];
    while (true) {
        points.push({x: x0, y: y0});
        if (x0 === x1 && y0 === y1) break;
        const e2 = err;
        if (e2 > -dx) { err -= dy; x0 += sx; }
        if (e2 < dy) { err += dx; y0 += sy; }
    }
    return points;
}

function createStrokePath({columns, rows, width, origin, brushSize = 1} = {}) {
    if (!integer(columns) || columns < 1 || columns > GRID_LIMITS.columns || !integer(rows) || rows < 1 || rows > GRID_LIMITS.rows ||
        ![1, 2].includes(width) || !integer(brushSize) || brushSize < 1 || brushSize > 9 ||
        !origin || !integer(origin.x) || !integer(origin.y) ||
        origin.x < 0 || origin.x >= columns || origin.y < 0 || origin.y >= rows) {
        throw new TypeError("invalid stroke path configuration");
    }
    origin = {x: origin.x, y: origin.y};
    const minX = Math.floor((0 - origin.x) / width);
    const maxX = Math.floor((columns - 1 - origin.x) / width);
    const anchorCapacity = (maxX - minX + 1) * rows;
    const visited = new Uint8Array(anchorCapacity);
    const centers = new Uint8Array(anchorCapacity);
    const queue = [];
    let head = 0;
    let previous = null;
    let open = true;

    function enqueueTarget(x, y) {
        const gx = (x - origin.x) / width;
        const slot = y * (maxX - minX + 1) + (gx - minX);
        if (visited[slot]) return;
        visited[slot] = 1;
        queue.push(Object.freeze({x, y}));
    }

    function enqueue(gx, y) {
        // Center visits and painted targets are distinct: a covered center can
        // still extend the footprint beyond already painted cells.
        if (gx < minX || gx > maxX || y < 0 || y >= rows) return;
        const slot = y * (maxX - minX + 1) + (gx - minX);
        if (centers[slot]) return;
        centers[slot] = 1;
        const x = origin.x + gx * width;
        if (brushSize === 1) enqueueTarget(x, y);
        else for (const point of expandBrushFootprint({x, y, columns, rows, unitWidth: width, size: brushSize})) enqueueTarget(point.x, point.y);
    }

    function appendGrid(gx, y) {
        if (!previous) enqueue(gx, y);
        else for (const point of line(previous.x, previous.y, gx, y)) enqueue(point.x, point.y);
        previous = {x: gx, y};
    }

    // The begin command paints this origin; callers take(1) before pumping
    // extensions, including the rest of a click-only footprint.
    enqueueTarget(origin.x, origin.y);
    appendGrid(0, origin.y);
    return {
        push(point) {
            if (!open) return;
            if (!point || !integer(point.x) || !integer(point.y)) throw new TypeError("point must have integer coordinates");
            if (point.x < 0 || point.x >= columns || point.y < 0 || point.y >= rows) throw new RangeError("point outside stroke grid");
            appendGrid(Math.floor((point.x - origin.x) / width), point.y);
        },
        take(limit) {
            if (!integer(limit) || limit < 1 || limit > MAX_BATCH) throw new RangeError("batch limit must be 1..128");
            const end = Math.min(queue.length, head + limit);
            const batch = Object.freeze(queue.slice(head, end));
            head = end;
            if (head === queue.length) { queue.length = 0; head = 0; }
            return batch;
        },
        pendingCount() { return queue.length - head; },
        finish() { open = false; }
    };
}

function createLineTargets({endpoint, ...configuration} = {}) {
    const path = createStrokePath(configuration);
    path.push(endpoint);
    const targets = [];
    while (path.pendingCount()) targets.push(...path.take(MAX_BATCH));
    return Object.freeze(targets);
}

function createRectangleTargets({columns, rows, width, origin, endpoint, fill} = {}) {
    if (!integer(columns) || columns < 1 || columns > GRID_LIMITS.columns || !integer(rows) || rows < 1 || rows > GRID_LIMITS.rows ||
        ![1, 2].includes(width) || !["outline", "filled"].includes(fill) ||
        [origin, endpoint].some(p => !p || !integer(p.x) || !integer(p.y) || p.x < 0 || p.x >= columns || p.y < 0 || p.y >= rows)) {
        throw new TypeError("invalid rectangle path configuration");
    }
    const gx = Math.floor((endpoint.x - origin.x) / width);
    const left = Math.min(0, gx), right = Math.max(0, gx);
    const top = Math.min(origin.y, endpoint.y), bottom = Math.max(origin.y, endpoint.y);
    const targets = [];
    for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
        if (fill === "filled" || y === top || y === bottom || x === left || x === right) {
            targets.push(Object.freeze({x: origin.x + x * width, y}));
        }
    }
    return Object.freeze(targets);
}

function createEllipseTargets({columns, rows, width, origin, endpoint, fill} = {}) {
    if (!integer(columns) || columns < 1 || columns > GRID_LIMITS.columns || !integer(rows) || rows < 1 || rows > GRID_LIMITS.rows ||
        ![1, 2].includes(width) || !["outline", "filled"].includes(fill) ||
        [origin, endpoint].some(p => !p || !integer(p.x) || !integer(p.y) || p.x < 0 || p.x >= columns || p.y < 0 || p.y >= rows)) {
        throw new TypeError("invalid ellipse path configuration");
    }
    // Radius is an absolute physical distance before brush-grid quantization:
    // odd two-cell deltas must have the same radius in either direction.
    const rx = Math.floor(Math.abs(endpoint.x - origin.x) / width);
    const ry = Math.abs(endpoint.y - origin.y);
    const left = -rx, top = origin.y - ry;
    const a = 2 * rx, b = 2 * ry;
    // Valid in-grid endpoints bound each doubled axis to twice the grid size.
    // Rasterize the full oval before clipping, never recenter at canvas edges.
    const perimeter = new Uint8Array((a + 1) * (b + 1));
    const mark = (x, y) => { perimeter[y * (a + 1) + x] = 1; };
    // Doubled center-relative coordinates avoid half-integer centers. Round the
    // ideal ellipse intersection to the nearest same-parity grid distance;
    // squared midpoint comparisons use integers only (ties round outward).
    function extent(span, other, distance) {
        const numerator = span * span * (other * other - distance * distance);
        let value = span % 2;
        while (value + 2 <= span && (value + 1) ** 2 * other * other <= numerator) value += 2;
        return value;
    }
    if (!a || !b) {
        for (let y = 0; y <= b; y++) for (let x = 0; x <= a; x++) mark(x, y);
    } else {
        // Sample both axes: row-only sampling would disconnect very flat ovals.
        for (let y = 0; y <= b; y++) {
            const dx = extent(a, b, Math.abs(2 * y - b));
            mark((a - dx) / 2, y); mark((a + dx) / 2, y);
        }
        for (let x = 0; x <= a; x++) {
            const dy = extent(b, a, Math.abs(2 * x - a));
            mark(x, (b - dy) / 2); mark(x, (b + dy) / 2);
        }
    }
    const targets = [];
    for (let y = 0; y <= b; y++) {
        let first = a, last = 0;
        for (let x = 0; x <= a; x++) if (perimeter[y * (a + 1) + x]) { first = Math.min(first, x); last = Math.max(last, x); }
        for (let x = 0; x <= a; x++) if (perimeter[y * (a + 1) + x] || (fill === "filled" && x >= first && x <= last)) {
            const physicalX = origin.x + (left + x) * width, physicalY = top + y;
            // Keep the existing two-cell no-fit slots for planner skip/warning;
            // Colorize and one-cell brushes must remain strictly inside the grid.
            if (physicalX >= (width === 2 ? -1 : 0) && physicalX < columns && physicalY >= 0 && physicalY < rows) {
                targets.push(Object.freeze({x: physicalX, y: physicalY}));
            }
        }
    }
    return Object.freeze(targets);
}

module.exports = {createStrokePath, createLineTargets, createRectangleTargets, createEllipseTargets};
