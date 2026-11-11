"use strict";
const {freeze} = require("./util");

// Internal planner: state/region are already validated by the Fill planner.
// Match original spaces plus whole partials already selected for replacement.
// Never use newly written colours to discover partners or expand connectivity.
function planSpaceFillConversions(state, region, color, profile, partialOwners = new Set()) {
    const {cells, columns, rows} = state, selected = new Set(), skipped = new Set(), pairs = [];
    const space = index => cells[index].owner === index && cells[index].bytes?.length === 1 && cells[index].bytes[0] === 32;
    const eligible = index => space(index) || partialOwners.has(cells[index].owner);
    const refused = code => freeze({pairs: [], refused: code});
    for (const {index, channels} of region.writes) {
        if (!channels.includes("bg")) continue;
        if (!space(index)) { skipped.add(index); continue; }
        selected.add(index);
    }
    // Both halves are mandatory, even when only one original fragment was hit.
    // This permits boundary shifts but never strands an old continuation cell.
    for (const owner of partialOwners) { selected.add(owner); selected.add(owner + 1); }
    const result = () => freeze({pairs, refused: null, ...(skipped.size ? {skipped: [...skipped].sort((a,b)=>a-b)} : {})});
    if (!selected.size) return result();
    const bytes = profile.encodeExact("█"), entry = bytes && profile.lookup(bytes);
    if (!entry || entry.width !== 2 || entry.unicode !== "█") return refused("FILL_BLOCK_UNAVAILABLE");
    function better(a, b) {
        if (!a) return b; if (!b) return a;
        if (a.covered !== b.covered) return a.covered > b.covered ? a : b;
        if (a.helpers !== b.helpers) return a.helpers < b.helpers ? a : b;
        for (let i = 0; i < Math.min(a.starts.length, b.starts.length); i++) {
            if (a.starts[i] !== b.starts[i]) return a.starts[i] < b.starts[i] ? a : b;
        }
        return a.starts.length <= b.starts.length ? a : b;
    }
    for (let y = 0; y < rows; y++) for (let x = 0; x < columns;) {
        const start = y * columns + x;
        if (!eligible(start)) { x++; continue; }
        let length = 0, needed = false;
        while (x + length < columns && eligible(start + length)) { if (selected.has(start + length)) needed = true; length++; }
        x += length; if (!needed) continue;
        const dp = Array(length + 1).fill(null); dp[length] = {covered: 0, helpers: 0, starts: []};
        for (let offset = length - 1; offset >= 0; offset--) {
            const index = start + offset;
            // A selected space may stay unchanged. Both cells of a partial are
            // still mandatory: never skip its continuation after re-pairing.
            let best = space(index) ? dp[offset + 1] : null;
            if (offset + 1 < length && dp[offset + 2] && (selected.has(index) || selected.has(index + 1))) {
                const tail = dp[offset + 2];
                best = better(best, {covered: tail.covered + Number(selected.has(index)) + Number(selected.has(index + 1)),
                    helpers: tail.helpers + Number(!selected.has(index)) + Number(!selected.has(index + 1)), starts: [index, ...tail.starts]});
            }
            dp[offset] = best;
        }
        if (!dp[0]) return refused("FILL_NOT_REPRESENTABLE");
        const covered = new Set();
        for (const owner of dp[0].starts) {
            covered.add(owner); covered.add(owner + 1);
            // Each physical cell retains BG and blink. Hidden blinking pixels
            // are therefore unchanged own-BG; nonblinking hidden pixels equal
            // visible pixels. Helpers use FG=BG, preserving their entire tile
            // in both phases, even when the original space carried blink.
            pairs.push({owner, bytes: [...bytes], attrs: [owner, owner + 1].map(index => ({fg: selected.has(index) ? color : cells[index].bg, bg: cells[index].bg, blink: cells[index].blink}))});
        }
        for (let index=start;index<start+length;index++) if (selected.has(index) && !covered.has(index)) skipped.add(index);
    }
    return result();
}
module.exports = {planSpaceFillConversions};
