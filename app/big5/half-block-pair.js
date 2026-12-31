"use strict";
const {isDeepStrictEqual, types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {geometricMask} = require("./geometry");
const repertoires = new WeakMap();
const quarter = i => (i % 20 < 10 ? 0 : 1) + (i < 200 ? 0 : 2);
function halfBlockRepertoire(profile) {
    if (!profile || isProxy(profile) || typeof profile.entries !== "function") fail("INVALID_PROFILE", "Expected an active mapping profile");
    if (!repertoires.has(profile)) repertoires.set(profile, Object.freeze(profile.entries()
        .filter(e => e.width === 2 && e.unicode.codePointAt(0) >= 0x2581 && e.unicode.codePointAt(0) <= 0x258f)
        .map(e => freeze({bytes: [...e.bytes], mask: Object.freeze([...geometricMask(e.unicode)])}))));
    return repertoires.get(profile);
}
function locateHalfBlockPair(state, target, profile, accepts = ch => /^[▁-▏]$/.test(ch)) {
    const {columns, cells} = state, index = Math.floor(target.hy / 2) * columns + target.x, cell = cells[index], owner = cells[cell.owner];
    if (owner.bytes.length === 2) {
        return accepts(profile.lookup(owner.bytes).unicode) ? {owner: cell.owner} : {owner: null, reason: "PROTECTED_CONTENT"};
    }
    if (cell.bytes[0] !== 32) return {owner: null, reason: "PROTECTED_CONTENT"};
    const start = index - target.x % 2;
    if (start % columns + 1 >= columns) return {owner: null, reason: "PAIR_EDGE"};
    if (![start, start + 1].every(i => cells[i].owner === i && cells[i].bytes.length === 1 && cells[i].bytes[0] === 32)) return {owner: null, reason: "PROTECTED_CONTENT"};
    return {owner: start};
}
function halfBlockPairPixels(cells, profile, geometryVersion) {
    const mask = cells[0].bytes.length === 2 ? geometricMask(profile.lookup(cells[0].bytes).unicode, 20, 20, geometryVersion) : null;
    const visible = new Uint8Array(400), hidden = new Uint8Array(400);
    for (let i = 0; i < 400; i++) {
        const c = cells[i % 20 < 10 ? 0 : 1];
        visible[i] = mask?.[i] ? c.fg : c.bg;
        hidden[i] = c.blink ? c.bg : visible[i];
    }
    return {visible, hidden};
}
function solveHalfBlockPair({sourceCells: original, owner, intents, color, profile, paint, candidates, geometryVersion}) {
    const source = halfBlockPairPixels(original, profile, geometryVersion);
    let best = null;
    for (const candidate of candidates ?? halfBlockRepertoire(profile)) {
        const attrs = original.map(c => ({fg: null, bg: null, blink: c.blink}));
        let valid = true, approximateMask = 0;
        const uniform = [null, null, null, null];
        for (let i = 0; i < 400 && valid; i++) {
            const q = quarter(i), half = i % 20 < 10 ? 0 : 1, ink = !!candidate.mask[i], channel = ink ? "fg" : "bg";
            const painted = paint ? !!paint[i] : !!(intents & (1 << q));
            const wanted = painted ? color >= 8 && !ink ? color - 8 : color : source.visible[i];
            if (painted) {
                if (uniform[q] !== null && uniform[q] !== wanted) { valid = false; break; }
                uniform[q] = wanted;
                if (wanted !== color) approximateMask |= 1 << q;
            }
            if (attrs[half][channel] !== null && attrs[half][channel] !== wanted || channel === "bg" && wanted > 7) { valid = false; break; }
            attrs[half][channel] = wanted;
            if (!painted && original[half].blink) {
                if (attrs[half].bg !== null && attrs[half].bg !== source.hidden[i]) { valid = false; break; }
                attrs[half].bg = source.hidden[i];
            }
        }
        if (!valid) continue;
        let changes = 0;
        attrs.forEach((a, h) => { for (const k of ["fg", "bg"]) { a[k] ??= original[h][k]; changes += Number(a[k] !== original[h][k]); } });
        const originalBytes = original[0].bytes.length === 2 && isDeepStrictEqual(candidate.bytes, original[0].bytes);
        const rank = [Array.from({length: 4}, (_, q) => Number(!!(approximateMask & (1 << q)))).reduce((a, b) => a + b, 0), Number(!originalBytes), changes, ...candidate.bytes];
        const better = !best || rank.some((n, i) => n !== best.rank[i] && rank.slice(0, i).every((v, j) => v === best.rank[j]) && n < best.rank[i]);
        if (better) best = {rank, approximateMask, cells: [{owner, bytes: [...candidate.bytes], ...attrs[0]}, {owner, bytes: null, ...attrs[1]}]};
    }
    return best ? freeze({cells: best.cells, approximateMask: best.approximateMask}) : null;
}
module.exports = {halfBlockRepertoire, locateHalfBlockPair, halfBlockPairPixels, solveHalfBlockPair};
