// Coverage rules observed in the pinned ptt-term Canvas replay. A block
// boundary is described in cell coordinates; palette and raster stay local.
const profiles = new Map([
    ["＿", ["bottom", 0.03]], ["ˍ", ["bottom", 0.07]],
    ["▁", ["bottom", 1 / 8]], ["▂", ["bottom", 2 / 8]], ["▃", ["bottom", 3 / 8]],
    ["▄", ["bottom", 4 / 8]], ["▅", ["bottom", 5 / 8]], ["▆", ["bottom", 6 / 8]], ["▇", ["bottom", 7 / 8]],
    ["▔", ["top", 1 / 8]], ["▀", ["top", 4 / 8]],
    ["▏", ["left", 1 / 8]], ["▎", ["left", 2 / 8]], ["▍", ["left", 3 / 8]],
    ["▌", ["left", 4 / 8]], ["▋", ["left", 5 / 8]], ["▊", ["left", 6 / 8]], ["▉", ["left", 7 / 8]],
    ["▕", ["right", 1 / 8]], ["▐", ["right", 4 / 8]]
]);
const triangles = new Map([
    ["◢", ["right", [0, 1]]], ["◣", ["left", [0, 1]]],
    ["◥", ["right", [1, 0]]], ["◤", ["left", [1, 0]]],
    ["▲", ["center", [0, 1]]], ["▼", ["center", [1, 0]]]
]);
const directions = ["bottom", "top", "left", "right"];
const clamp = n => Math.max(0, Math.min(1, n));
const horizontal = side => side === "bottom" || side === "top";
const solid = ch => ch === "█" || ch === "■";
const interior = n => n > 0 && n < 1;
const sameColors = (a, b) => a.fg === b.fg && a.bg === b.bg;

function blockAt(state, read, lookup, x, y) {
    if (x < 0 || x >= state.columns || y < 0 || y >= state.rows) return null;
    const index = y * state.columns + x, cell = read(index);
    const owner = read(cell.owner), ch = lookup(owner.bytes).unicode;
    if (cell.fg === cell.bg || ch === " " || ch === "　") {
        return {x, y, span: 1, ch: "█", fg: cell.bg, bg: cell.bg, fill: true};
    }
    if (!solid(ch) && !profiles.has(ch) && !triangles.has(ch)) return null;
    const span = owner.bytes.length, start = cell.owner % state.columns;
    const split = span === 2 && !sameColors(owner, read(cell.owner + 1));
    const [side] = profiles.get(ch) ?? [];
    const separate = split && (solid(ch) || horizontal(side));
    return {x: separate ? x : start, y, span: separate ? 1 : span, ch, fg: cell.fg, bg: cell.bg};
}

function fraction(block, side, fg) {
    if (!block || block.fg !== fg) return null;
    if (solid(block.ch)) return 1;
    const shape = profiles.get(block.ch);
    return shape?.[0] === side ? shape[1] : null;
}

function horizontalNeighbors(block, side, at, center) {
    const {x, y, span, fg} = block;
    const left = at(x - 1, y), right = at(x + span, y);
    let before = fraction(left, side, fg), after = fraction(right, side, fg);

    // A full block is a wall beside a short step or a flat bar.
    if (center === 1) {
        if (interior(before) && (before < 0.5 || fraction(at(left.x - 1, y), side, fg) === before)) before = null;
        if (interior(after) && (after < 0.5 || fraction(at(right.x + right.span, y), side, fg) === after)) after = null;
        if (!interior(before) && !interior(after)) return null;
    } else {
        const flatBefore = before === center, flatAfter = after === center;
        if (before === 1 && (center < 0.5 || flatAfter)) before = null;
        if (after === 1 && (center < 0.5 || flatBefore)) after = null;
    }
    return {before, after, beforeSpan: left?.span, afterSpan: right?.span};
}

function edgeColors(block, bottom) {
    if (!block) return null;
    const {ch, fg, bg, x, span} = block;
    const [side, part] = profiles.get(ch) ?? [];
    if (side === "left") return [fg, bg, x + span * part];
    if (side === "right") return [bg, fg, x + span * (1 - part)];
    if (horizontal(side)) return [(side === "bottom") === bottom ? fg : bg];
    if (ch === "◢" || ch === "◥") return (ch === "◢") === bottom ? [fg] : [bg, fg, x + span];
    if (ch === "◣" || ch === "◤") return (ch === "◣") === bottom ? [fg] : [fg, bg, x];
    return [fg];
}

function isSolid(block, color) { return !!block && solid(block.ch) && block.fg === color; }

function matchesSideColors(block, left, right) {
    if (!profiles.has(block?.ch)) return false;
    const [start, end, boundary] = edgeColors(block, true);
    return boundary !== undefined && start === left && end === right;
}

function hasSideBoundary(block, left, right, at) {
    if (!block) return false;
    if (matchesSideColors(block, left, right)) return true;
    if (!solid(block.ch)) return false;
    if (block.fg === left && block.bg === right) return isSolid(at(block.x + block.span, block.y), right);
    return block.fg === right && block.bg === left && isSolid(at(block.x - 1, block.y), left);
}

function rowBoundary(block, row, left, right, at) {
    const {x, y, span} = block;
    const bottom = row < y;
    const rightEdge = x + span;
    const colorAt = (col, farEdge) => {
        const edge = edgeColors(at(col, row), bottom);
        if (!edge || edge.length === 1) return edge?.[0];
        return (farEdge ? col + 1 <= edge[2] : col < edge[2]) ? edge[0] : edge[1];
    };
    let allLeft = true, allRight = true;
    for (let col = x; col < rightEdge; col++) {
        const edge = edgeColors(at(col, row), bottom);
        if (edge?.[0] === left && (edge[1] === right || left === right) && edge[2] >= x && edge[2] <= rightEdge) {
            return (edge[2] - x) / span;
        }
        const start = colorAt(col, false), end = colorAt(col, true);
        allLeft &&= start === left && end === left;
        allRight &&= start === right && end === right;
    }
    for (let col = x + 1; col < rightEdge; col++) {
        if (colorAt(col - 1, true) === left && colorAt(col, false) === right) return (col - x) / span;
    }
    const touches = (col, color, farEdge) => {
        const neighbor = at(col, row);
        const edge = edgeColors(neighbor, bottom);
        return colorAt(col, farEdge) === color || (edge?.[0] === left && edge[1] === right) ||
            hasSideBoundary(neighbor, left, right, at);
    };
    if (allLeft && touches(rightEdge, right, false)) return 1;
    if (allRight && touches(x - 1, left, true)) return 0;
    return null;
}

function verticalNeighbors(block, side, at, center) {
    const {x, y, span, fg, bg} = block;
    const fromLeft = side === "left", left = fromLeft ? fg : bg, right = fromLeft ? bg : fg;
    const leftCell = at(x - 1, y), rightCell = at(x + span, y);
    const outer = fromLeft ? rightCell : leftCell;
    if (center === 1 && !fromLeft && !isSolid(outer, bg)) return null;
    const top = rowBoundary(block, y - 1, left, right, at);
    const bottom = rowBoundary(block, y + 1, left, right, at);
    const fromSide = n => n === null || fromLeft ? n : 1 - n;
    let before = fromSide(top), after = fromSide(bottom);
    if (center === 1 && !interior(before) && !interior(after)) {
        // A diagonal can cross a full cell only if another row gives evidence
        // of the same two-color edge. Ordinary rectangular corners stay sharp.
        if (!isSolid(outer, bg)) return null;
        const inner = fromLeft ? leftCell : rightCell;
        if (!inner || isSolid(inner, bg)) return null;
        const step = fromLeft ? span : -span;
        for (const sign of [-1, 1]) {
            const rowInside = at(x, y + sign), rowOutside = at(x, y - sign);
            if (rowInside && !isSolid(rowInside, bg) && (!rowOutside || isSolid(rowOutside, bg)) &&
                (hasSideBoundary(at(x + step, y + sign), left, right, at) ||
                hasSideBoundary(at(x - step, y - sign), left, right, at))) {
                return {diagonal: sign < 0 ? [1, 0] : [0, 1]};
            }
        }
        return null;
    }
    if (center < 1) {
        if (!interior(before) && after === center) before = null;
        if (!interior(after) && before === center) after = null;
    }
    let pinBefore = false, pinAfter = false;
    if (fromLeft) {
        const pins = (value, row, leading) => {
            if (value === 0) {
                const diagonal = at(x - span, row);
                return isSolid(leftCell, left) && matchesSideColors(diagonal, left, right);
            }
            if (value !== 1 || !rightCell) return false;
            return (leading ? isSolid(rightCell, right) : !isSolid(rightCell, left)) &&
                hasSideBoundary(at(x + span, row), left, right, at);
        };
        pinBefore = pins(before, y - 1, true);
        pinAfter = pins(after, y + 1, false);
    }
    return {before, after, pinBefore, pinAfter};
}

function contour(center, neighbors, span, side) {
    if (neighbors.diagonal) return neighbors.diagonal;
    const {before, after, beforeSpan = span, afterSpan = span, pinBefore, pinAfter} = neighbors;
    const withBefore = before !== null, withAfter = after !== null;
    const deltaBefore = withBefore ? (before - center) * span / (span + beforeSpan) : 0;
    const deltaAfter = withAfter ? (after - center) * span / (span + afterSpan) : 0;
    let start = pinBefore ? before : center + (withBefore ? deltaBefore : pinAfter ? center - after : -deltaAfter);
    let end = pinAfter ? after : center + (withAfter ? deltaAfter : pinBefore ? center - before : -deltaBefore);
    if (side !== "right" && center === 1) {
        if (!withBefore) start = 1;
        if (!withAfter) end = 1;
    }
    if (side === "bottom" && center < 0.05) {
        if (!withBefore && withAfter && after >= center) start = 0;
        if (!withAfter && withBefore && before >= center) end = 0;
    }
    const extremum = side !== "right" && withBefore && withAfter && !pinBefore && !pinAfter &&
        ((before < center && after < center) || (before > center && after > center));
    return extremum ? [clamp(start), clamp(end), center] : [clamp(start), clamp(end)];
}

function blockShape(block, at) {
    if (!block || block.fill) return null;
    const triangle = triangles.get(block.ch);
    if (triangle) return {side: triangle[0], stops: triangle[1], block};
    const shape = profiles.get(block.ch);
    const sides = shape ? [shape[0]] : solid(block.ch) ? directions : [];
    const center = shape?.[1] ?? 1;
    for (const side of sides) {
        const neighbors = horizontal(side) ? horizontalNeighbors(block, side, at, center) :
            verticalNeighbors(block, side, at, center);
        if (neighbors) return {side, stops: contour(center, neighbors, block.span, side), block};
    }
    return null;
}

function shapeCoverage(shape, x, y) {
    const {side, stops: [start, end, middle], block} = shape;
    const w = block.span * 10;
    const along = horizontal(side) ? (x + 0.5) / w : (y + 0.5) / 20;
    const across = side === "top" ? y : side === "bottom" ? 19 - y : side === "left" ? x :
        side === "center" ? Math.abs(x + 0.5 - w / 2) - 0.5 : w - x - 1;
    const extent = horizontal(side) ? 20 : side === "center" ? w / 2 : w;
    if (middle === undefined && start === end) {
        const size = side === "right" ? extent - Math.round((1 - start) * extent) : Math.round(start * extent);
        return across < size ? 255 : 0;
    }
    const amount = middle === undefined ? start + (end - start) * along :
        along < 0.5 ? start + (middle - start) * along * 2 : end + (middle - end) * (1 - along) * 2;
    return Math.round(255 * clamp(amount * extent - across));
}

function continuationAt(block, at) {
    if (!block?.fill) return [];
    const {x, y, fg: background} = block;
    const wedges = [];
    for (const side of ["left", "right"]) {
        const left = side === "left";
        const adjacent = edgeColors(at(x + (left ? -1 : 1), y), false);
        if (adjacent?.length !== 1 || adjacent[0] === background) continue;
        const fg = adjacent[0];
        const colors = left ? [fg, background] : [background, fg];
        const stops = [-1, 1].map(offset => {
            const edge = rowBoundary(block, y + offset, ...colors, at);
            return interior(edge) ? (left ? edge : 1 - edge) / 2 : 0;
        });
        if (stops.some(Boolean)) wedges.push({side, stops, block, fg});
    }
    return wedges;
}

function blockPaint(state, read, lookup, entry, x, y, base, cache) {
    const firstCell = read(y * state.columns + x);
    const secondCell = entry.width === 2 ? read(y * state.columns + x + 1) : null;
    const mayFill = entry.unicode === " " || entry.unicode === "　" || firstCell.fg === firstCell.bg ||
        (secondCell && secondCell.fg === secondCell.bg);
    const maySlope = profiles.has(entry.unicode) || solid(entry.unicode) || triangles.has(entry.unicode);
    if (!mayFill && !maySlope) return null;
    const at = (col, row) => blockAt(state, read, lookup, col, row);
    const firstBlock = at(x, y), secondBlock = secondCell ? at(x + 1, y) : null;
    const first = maySlope ? blockShape(firstBlock, at) : null;
    const second = maySlope && secondBlock
        ? (first?.block.span === 2 && sameColors(firstCell, secondCell) ? first : blockShape(secondBlock, at))
        : null;
    const wedges = mayFill ? [...continuationAt(firstBlock, at), ...continuationAt(secondBlock, at)] : [];
    if (!first && !second && !wedges.length) return null;
    const key = `${entry.unicode}:${entry.width}:${[first, second, ...wedges].map(shape =>
        shape ? `${shape.side}:${shape.block.x - x}:${shape.block.span}:${shape.stops.join(",")}:${shape.fg ?? "-"}` : "-").join("/")}`;
    if (!cache.has(key)) {
        const width = entry.width * 10;
        const mask = base.slice();
        const foreground = wedges.length ? new Uint8Array(width * 20).fill(255) : null;
        for (let py = 0; py < 20; py++) for (let px = 0; px < width; px++) {
            const shape = px < 10 ? first : second;
            if (shape) mask[py * width + px] = shapeCoverage(shape, px - (shape.block.x - x) * 10, py);
        }
        for (const wedge of wedges) {
            const left = (wedge.block.x - x) * 10;
            for (let py = 0; py < 20; py++) for (let px = 0; px < 10; px++) {
                const coverage = shapeCoverage(wedge, px, py);
                if (!coverage) continue;
                const index = py * width + left + px;
                mask[index] = coverage;
                foreground[index] = wedge.fg;
            }
        }
        if (cache.size >= 2048) cache.clear();
        cache.set(key, {mask, foreground});
    }
    return cache.get(key);
}

module.exports = {blockPaint};
