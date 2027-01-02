"use strict";
const {geometricMask} = require("./geometry");
const {solveHalfBlockPair} = require("./half-block-pair");
const {isHorizontal} = require("./stair-step");

const triangleGlyphs = "◢◣◥◤△▲▽▼";
const isTriangleGlyph = glyph => glyph.length === 1 && triangleGlyphs.includes(glyph);
const triangleEntries = new WeakMap();

function createTriangleRepertoire(profile, rendering, glyphMask) {
    if (!triangleEntries.has(profile)) triangleEntries.set(profile, profile.entries().filter(entry => entry.width === 2 && isTriangleGlyph(entry.unicode)));
    return triangleEntries.get(profile).flatMap(entry => {
        const mask = glyphMask ? glyphMask(entry.bytes) : geometricMask(entry.unicode, 20, 20, rendering.geometryVersion);
        return mask ? [{glyph: entry.unicode, bytes: [...entry.bytes], mask: Array.from(mask, alpha => alpha >= 128 ? 255 : 0)}] : [];
    });
}

// A nearly 45° edge is best represented by a run of corner triangles. Assign
// it to the tile crossed at its centre so a grazing sample in the adjacent
// tile does not add a small block or the detached edge of an outline glyph.
function cornerFit(target, ownerX, edge, triangles) {
    const [dx, dy] = target.tangent;
    if (Math.min(Math.abs(dx), Math.abs(dy)) < 0.8) return null;
    const x = (target.x - ownerX) * 10 + target.pixelX, y = target.pixelY;
    const horizontal = isHorizontal(edge);
    const rising = Math.sign(dx) !== Math.sign(dy);
    const corners = rising ? "◢◤" : "◣◥";
    if (!triangles.some(({glyph}) => corners.includes(glyph))) return null;
    const along = horizontal ? x : y, across = horizontal ? y : x;
    const intercept = across + (9.5 - along) * (horizontal ? dy / dx : dx / dy);
    return {skip: intercept < -0.5 || intercept >= 19.5};
}

// A split tile can fit the slope numerically but put a thin bar on the
// opposite edge. Keep only paint connected to the selected growth edge.
function joinsGrowthEdge(paint, horizontal, forward, count) {
    const queue = [], visited = new Uint8Array(400);
    function visit(i) {
        if (paint[i] && !visited[i]) { visited[i] = 1; queue.push(i); }
    }
    const border = forward ? 0 : 19;
    for (let n = 0; n < 20; n++) visit(horizontal ? border * 20 + n : n * 20 + border);
    for (let head = 0; head < queue.length; head++) {
        const i = queue[head], x = i % 20;
        if (x > 0) visit(i - 1);
        if (x < 19) visit(i + 1);
        if (i >= 20) visit(i - 20);
        if (i < 380) visit(i + 20);
    }
    return queue.length === count;
}

function fitDiagonal({target, ownerX, stair, candidates, triangles, strict, corner, ...request}) {
    const [dx, dy] = target.tangent;
    const horizontal = isHorizontal(stair.edge);
    const along = horizontal ? dx : dy;
    const across = horizontal ? dy : dx;
    const forward = stair.edge === "top" || stair.edge === "left";
    const px = corner ? 9.5 : (target.x - ownerX) * 10 + target.pixelX;
    const py = corner ? 9.5 : target.pixelY;
    const allowed = [[], []];
    const desired = new Uint8Array(400);
    for (let i = 0; i < 400; i++) {
        const x = i % 20, y = Math.floor(i / 20), half = x < 10 ? 0 : 1;
        if (stair.step && (horizontal ? half !== Math.floor(px / 10) : Math.floor(y / 10) !== Math.floor(py / 10))) continue;
        allowed[half].push(i);
        const dist = (corner ? Math.sign(along) : along) * (horizontal ? y - py : x - px) -
            (corner ? Math.sign(across) : across) * (horizontal ? x - px : y - py);
        desired[i] = (forward ? 1 : -1) * Math.sign(along) * dist <= 0;
    }

    let best = null;
    for (const candidate of [...candidates, ...triangles]) {
        // An exposed outline is a thin mark, not a filled edge. Keep outline
        // glyphs available for reversed shading and solid split halves.
        const modes = candidate.glyph === "△" || candidate.glyph === "▽" ? [0, 2, 3] : [0, 1, 2, 3];
        const options = allowed.map(indices => modes.map(mode => {
            const pixels = [];
            let cost = 0;
            for (const i of indices) {
                const painted = !!(mode & (candidate.mask[i] ? 1 : 2));
                if (painted) pixels.push(i);
                if (painted !== !!desired[i]) cost += painted ? 2 : 1;
            }
            return {pixels, cost};
        }));
        const choices = options[0].flatMap(left => options[1].map(right => ({left, right, cost: left.cost + right.cost})))
            .sort((a, b) => a.cost - b.cost);
        for (const {left, right, cost} of choices) {
            if (best && cost >= best.cost) break;
            if (!left.pixels.length && !right.pixels.length) continue;
            if (strict && (left.pixels.some(i => !desired[i]) || right.pixels.some(i => !desired[i]))) continue;
            const paint = new Uint8Array(400);
            for (const i of left.pixels) paint[i] = 1;
            for (const i of right.pixels) paint[i] = 1;
            const solution = solveHalfBlockPair({...request, paint, candidates: [candidate]});
            if (solution && joinsGrowthEdge(paint, horizontal, forward, left.pixels.length + right.pixels.length)) {
                best = {cost, solution}; break;
            }
        }
    }
    return best?.solution ?? null;
}

module.exports = {isTriangleGlyph, createTriangleRepertoire, cornerFit, fitDiagonal};
