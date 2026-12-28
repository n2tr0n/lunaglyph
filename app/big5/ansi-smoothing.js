const profiles = new Map([
    ["＿", ["bottom", 1]], ["▁", ["bottom", 3]], ["▂", ["bottom", 5]],
    ["▃", ["bottom", 8]], ["▄", ["bottom", 10]], ["▅", ["bottom", 13]],
    ["▆", ["bottom", 15]], ["▇", ["bottom", 18]],
    ["▔", ["top", 3]],
    ["▏", ["left", 3]], ["▎", ["left", 5]], ["▍", ["left", 8]],
    ["▌", ["left", 10]], ["▋", ["left", 13]], ["▊", ["left", 15]],
    ["▉", ["left", 18]], ["▕", ["right", 2]]
]);

const solid = ch => ch === "█" || ch === "■";
const samePaint = (a, b) => a.fg === b.fg && a.bg === b.bg && a.blink === b.blink;

// Interpolate compatible fractional blocks at their shared edges. Split-color
// units keep their exact shapes, since there is no single paint for the ramp.
function rampMask(state, read, lookup, entry, x, y, cell, cache) {
    const shape = profiles.get(entry.unicode);
    if ((!shape && !solid(entry.unicode)) || entry.width !== 2) return null;
    const {columns, rows} = state;
    const index = y * columns + x;
    if (!samePaint(cell, read(index + 1))) return null;

    function neighbor(col, row, aligned) {
        if (col < 0 || col >= columns || row < 0 || row >= rows) return null;
        const other = read(row * columns + col);
        const lead = read(other.owner);
        if (lead.bytes.length !== 2 || (aligned && other.owner !== row * columns + col) ||
            !samePaint(cell, lead) || !samePaint(cell, read(other.owner + 1))) return null;
        const ch = lookup(lead.bytes).unicode;
        return profiles.get(ch) ?? (solid(ch) ? ["full", 20] : null);
    }

    let direction, center, before, after;
    for (const axis of ["horizontal", "vertical"]) {
        const horizontal = axis === "horizontal";
        if (shape && horizontal !== (shape[0] === "bottom" || shape[0] === "top")) continue;
        before = horizontal ? neighbor(x - 1, y, false) : neighbor(x, y - 1, true);
        after = horizontal ? neighbor(x + 2, y, false) : neighbor(x, y + 1, true);
        const onAxis = candidate => candidate && candidate[0] !== "full" &&
            horizontal === (candidate[0] === "bottom" || candidate[0] === "top");
        direction = shape?.[0] ?? [before, after].find(onAxis)?.[0];
        if (!direction) continue;
        center = shape?.[1] ?? 20;
        const compatible = value => value?.[0] === direction || value?.[0] === "full";
        before = compatible(before) ? before[1] : center;
        after = compatible(after) ? after[1] : center;
        if (before !== center || after !== center) break;
        direction = null;
    }
    if (!direction) return null;
    const key = `${direction}:${before}:${center}:${after}`;
    if (!cache.has(key)) {
        const start = (before + center) / 2;
        const end = (center + after) / 2;
        const horizontal = direction === "bottom" || direction === "top";
        const reversed = direction === "bottom" || direction === "right";
        cache.set(key, Uint8Array.from({length: 400}, (_, i) => {
            const x = i % 20, y = Math.floor(i / 20);
            const along = (horizontal ? x : y) + 0.5;
            const across = horizontal ? y : x;
            const distance = reversed ? 19 - across : across;
            const edge = along < 10 ? start + (center - start) * along / 10 : center + (end - center) * (along - 10) / 10;
            return Math.round(255 * Math.max(0, Math.min(1, edge - distance)));
        }));
    }
    return cache.get(key);
}

module.exports = {rampMask};
