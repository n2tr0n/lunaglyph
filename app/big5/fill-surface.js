"use strict";
const {validateState} = require("./model");
const {geometricMask} = require("./geometry");
const {fail, freeze} = require("./util");

// Only the approved rectangular binary block masks participate. Font-rendered
// outlines and other geometric shapes remain whole-unit barriers.
function findFillRegion(state, point, profile) {
    validateState(state, profile);
    const {x, y, pixelX, pixelY} = point;
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= state.columns || y >= state.rows ||
        !Number.isInteger(pixelX) || pixelX < 0 || pixelX > 9 || !Number.isInteger(pixelY) || pixelY < 0 || pixelY > 19) fail("OUT_OF_BOUNDS", "Fill seed outside artwork");
    const {cells, columns} = state, nodes = [], byCell = Array.from({length: cells.length}, () => []), templates = new Map();
    function add(index, channels, rect) {
        const left = index % columns * 10, top = Math.floor(index / columns) * 20;
        const node = {id: nodes.length, index, channels, color: cells[index][channels[0]],
            x0: left + rect.x0, x1: left + rect.x1, y0: top + rect.y0, y1: top + rect.y1};
        nodes.push(node); byCell[index].push(node);
    }
    const flat = {x0: 0, y0: 0, x1: 9, y1: 19};
    for (let owner = 0; owner < cells.length; owner++) {
        const first = cells[owner]; if (first.owner !== owner) continue;
        const width = first.bytes.length, entry = profile.lookup(first.bytes), code = entry.unicode.codePointAt(0);
        if (width === 1 && first.bytes[0] === 32) { add(owner, ["bg"], flat); continue; }
        // Equal attributes do not turn encoded content into a space. Protect
        // the whole unit, including blocks and differently coloured flat halves.
        if (Array.from({length: width}, (_, half) => cells[owner + half]).every(cell => cell.fg === cell.bg)) continue;
        if (code >= 0x2581 && code <= 0x258f) {
            const key = `${entry.unicode}:${width}`;
            let halves = templates.get(key);
            if (!halves) {
                const mask = geometricMask(entry.unicode, width * 10, 20);
                halves = Array.from({length: width}, (_, half) => ["fg", "bg"].flatMap(channel => {
                    let x0 = 10, x1 = -1, y0 = 20, y1 = -1, count = 0;
                    for (let py = 0; py < 20; py++) for (let px = 0; px < 10; px++) {
                        if ((mask[py * width * 10 + half * 10 + px] === 255) !== (channel === "fg")) continue;
                        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); count++;
                    }
                    if (!count) return [];
                    if (count !== (x1 - x0 + 1) * (y1 - y0 + 1)) fail("INVALID_GEOMETRY", "Fill requires connected rectangular block fragments");
                    return [{channel, rect: {x0, x1, y0, y1}}];
                }));
                templates.set(key, halves);
            }
            halves.forEach((parts, half) => parts.forEach(({channel, rect}) => add(owner + half, [channel], rect)));
        }
    }
    const seedX = x * 10 + pixelX, seedY = y * 20 + pixelY;
    const seed = byCell[y * columns + x].find(n => seedX >= n.x0 && seedX <= n.x1 && seedY >= n.y0 && seedY <= n.y1);
    if (!seed) return null;
    const overlap = (a0, a1, b0, b1) => a0 <= b1 && b0 <= a1;
    const touches = (a, b) => ((a.x1 + 1 === b.x0 || b.x1 + 1 === a.x0) && overlap(a.y0, a.y1, b.y0, b.y1)) ||
        ((a.y1 + 1 === b.y0 || b.y1 + 1 === a.y0) && overlap(a.x0, a.x1, b.x0, b.x1));
    const queue = [seed], visited = new Uint8Array(nodes.length), writes = new Map(); visited[seed.id] = 1;
    for (let head = 0; head < queue.length; head++) {
        const node = queue[head], index = node.index, channels = writes.get(index) || new Set();
        node.channels.forEach(channel => channels.add(channel)); writes.set(index, channels);
        const neighbours = [index];
        if (index % columns > 0) neighbours.push(index - 1);
        if (index % columns + 1 < columns) neighbours.push(index + 1);
        if (index >= columns) neighbours.push(index - columns);
        if (index + columns < cells.length) neighbours.push(index + columns);
        for (const neighbour of neighbours) for (const other of byCell[neighbour]) {
            if (!visited[other.id] && other.color === seed.color && touches(node, other)) { visited[other.id] = 1; queue.push(other); }
        }
    }
    return freeze({color: seed.color, writes: [...writes].sort(([a], [b]) => a - b)
        .map(([index, channels]) => ({index, channels: ["fg", "bg"].filter(channel => channels.has(channel))}))});
}
module.exports = {findFillRegion};
