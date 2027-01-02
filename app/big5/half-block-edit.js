"use strict";
const {isDeepStrictEqual, types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {halfBlockRepertoire: repertoire, locatePaintPair, pairExtent, pairSource, pairUpdate, halfBlockPairPixels: pairPixels, solveHalfBlockPair} = require("./half-block-pair");
const {unitAt, captureState, sealState} = require("./model");
const {validateEditorSnapshot, copyEditorContext} = require("./edit-cursor");
const {isEditableStairGlyph, captureStairOptions, isHorizontal, stairAvailable, stairPaint, stairPixels, validateStairPixels, captureStairTangent} = require("./stair-step");
const {createTriangleRepertoire, cornerFit, fitDiagonal, isTriangleGlyph} = require("./blocks-triangles");
const {createStairStepPath, blocksPathPoints} = require("./stair-step-path");

// Neither repertoire masks nor intent Maps escape these private caches.
const works = new WeakMap();
function halfBlockAvailability(profile) {
    const entries = repertoire(profile);
    const available = ["▄", "█"].every(ch => entries.some(e => profile.lookup(e.bytes).unicode === ch));
    return freeze({available, reason: available ? null : "BLOCK_UNAVAILABLE"});
}
function dataPoint(value, state, stair) {
    if (!value || isProxy(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected a half-grid point");
    const fields = Object.getOwnPropertyDescriptors(value);
    const keys = stair ? ["x", "hy", "pixelX", "pixelY"] : ["x", "hy"];
    if (stair?.triangles && Object.hasOwn(fields, "tangent")) keys.push("tangent");
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(k => !fields[k]?.enumerable || !Object.hasOwn(fields[k], "value"))) fail("INVALID_COMMAND", "Invalid half-grid point fields");
    const x = fields.x.value, hy = fields.hy.value;
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(hy) || x < 0 || x >= state.columns || hy < 0 || hy >= state.rows * 2) fail("INVALID_COMMAND", "Point outside half-grid");
    if (!stair) return {x, hy};
    const target = {x, hy, pixelX: fields.pixelX.value, pixelY: fields.pixelY.value};
    if (fields.tangent) target.tangent = captureStairTangent(fields.tangent.value);
    validateStairPixels(target);
    return target;
}
function captureTargets(value, state, stair) {
    if (!value || isProxy(value) || !Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) fail("INVALID_COMMAND", "Expected dense half-grid targets");
    const fields = Object.getOwnPropertyDescriptors(value), length = fields.length.value;
    if (length < 1 || length > 128 || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Expected 1–128 half-grid targets");
    return Array.from({length}, (_, i) => {
        if (!fields[i]?.enumerable || !Object.hasOwn(fields[i], "value")) fail("INVALID_COMMAND", "Invalid half-grid target");
        return dataPoint(fields[i].value, state, stair);
    });
}
function handle(internals) {
    const result = Object.freeze({}); works.set(result, internals); return result;
}
function getWork(work) {
    const data = works.get(work);
    if (!data) fail("INVALID_COMMAND", "Invalid Half Block work handle");
    return data;
}
function createHalfBlockWork(before, color, profile, stair, renderer, overwrite = false) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before Half Block drawing");
    if (!Number.isInteger(color) || color < 0 || color > 15) fail("INVALID_COMMAND", "Invalid Half Block colour");
    const source = freeze(copyEditorContext(before, captureState(before.state, profile)));
    stair = stair && captureStairOptions(stair);
    const glyphMasks = new Map();
    const glyphMask = stair?.triangles && renderer?.glyphMask ? bytes => {
        const key = bytes[0] * 256 + (bytes[1] ?? 0);
        if (!glyphMasks.has(key)) glyphMasks.set(key, renderer.glyphMask(bytes, source.state.rendering));
        return glyphMasks.get(key);
    } : undefined;
    const triangles = stair?.triangles ? createTriangleRepertoire(profile, source.state.rendering, glyphMask) : [];
    return handle({source, snapshot: source, color, profile, stair, glyphMask, triangles, overwrite,
        pairs: new Map(), visited: new Map(), claims: new Map(), replacements: new Set()});
}
function sourcePair(data, target) {
    return locatePaintPair(data.source.state, target, data.profile, data.stair ?
        glyph => isEditableStairGlyph(glyph) || data.stair.triangles && isTriangleGlyph(glyph) : undefined, data.overwrite);
}
const targetKey = target => `${target.x},${target.hy}`;
function plainPair(cells, owner) {
    return cells[owner].bytes?.[0] === 32 && cells[owner + 1].bytes?.[0] === 32 &&
        cells[owner].bg === cells[owner + 1].bg && !cells[owner].blink && !cells[owner + 1].blink;
}
function outcome(data, target, stair = data.stair) {
    const source = sourcePair(data, target);
    const pair = data.replacements.has(source.owner) ? {...source, replaces: true} : source;
    const result = solveTarget(data, target, stair, pair);
    if (data.overwrite && !pair.replaces && result.result.reason === "NOT_REPRESENTABLE") {
        return solveTarget(data, target, stair, {...pair, replaces: true});
    }
    return result;
}
function solveTarget(data, target, stair, pair) {
    const refused = reason => freeze({target, owner: pair.owner, status: "refused", changed: false, approximateMask: 0, reason, cells: null});
    if (pair.reason) return {result: refused(pair.reason)};
    const {start, end} = pairExtent(pair);
    for (let i = start; i < end; i++) {
        if (data.claims.has(i) && data.claims.get(i) !== pair.owner) return {result: refused("PAIR_CONFLICT")};
    }
    const {profile, color, source, glyphMask, triangles} = data;
    const geometryVersion = stair ? source.state.rendering.geometryVersion : undefined;
    if (stair ? !stairAvailable(profile, geometryVersion, stair.edge) : !halfBlockAvailability(profile).available) {
        return {result: refused("BLOCK_UNAVAILABLE")};
    }
    const q = target.x - pair.owner % data.source.state.columns + (target.hy % 2) * 2;
    const previous = data.pairs.get(pair.owner);
    const current = data.snapshot.state.cells.slice(pair.owner, pair.owner + 2);
    const ownerX = pair.owner % source.state.columns;
    const accepted = (changed, approximateMask, cells) => {
        const update = changed && pairUpdate(source.state, pair, cells);
        return freeze({target, owner: pair.owner, status: approximateMask ? "approximate" : changed ? "exact" : "noop",
            changed, approximateMask, reason: null, cells, ...(changed && pair.replaces && {replaced: true}), ...(update && {update})});
    };
    const original = pairSource(source.state, pair);
    const request = {sourceCells: original, owner: pair.owner, color, profile, geometryVersion, glyphMask};
    let diagonal = previous?.diagonal, fit;
    const {depths, paint, candidates, axis, unchanged} = stair ?
        stairPaint(profile, geometryVersion, stair, target, ownerX, previous?.diagonal ? undefined : previous) : {};
    const h = stair && isHorizontal(stair.edge);
    const along = h ? (target.x - ownerX) * 10 + target.pixelX : target.pixelY;
    const part = stair?.step ? Math.floor(along / 10) : 0;
    const fittingDiagonal = stair?.triangles && target.tangent?.every(n => n !== 0) && triangles.length;
    if (fittingDiagonal) {
        const corner = !stair.step && original[0].bytes.length === 1 ? cornerFit(target, ownerX, stair.edge, triangles) : null;
        if (corner?.skip) return {result: accepted(false, previous?.approximateMask ?? 0, current)};
        const distance = Math.abs(along - (stair.step ? part * 10 + 4.5 : 9.5));
        const distances = diagonal?.slice() ?? [Infinity, Infinity];
        if (distance >= distances[part]) return {result: accepted(false, previous.approximateMask, current)};
        fit = fitDiagonal({...request, sourceCells: stair.step && previous ? current : original,
            target, ownerX, stair, corner, strict: original[0].bytes.length === 2,
            candidates: candidates ?? stairPaint(profile, geometryVersion, stair, target, ownerX).candidates, triangles});
        if (fit) { distances[part] = distance; diagonal = distances; }
    }
    if (!fit && (unchanged || diagonal && Number.isFinite(diagonal[part]))) {
        return {result: accepted(false, previous.approximateMask, current)};
    }
    if (!fit && fittingDiagonal && original[0].bytes.length === 2) return {result: refused("NOT_REPRESENTABLE")};
    const intents = stair ? undefined : (previous || 0) | (1 << q);
    let solution = fit ?? solveHalfBlockPair({...request, intents, paint,
        ...(diagonal ? {sourceCells: current, candidates: [...candidates, ...triangles]} : {candidates})});
    if (!solution && h && stair.step && !diagonal && depths.every(depth => depth > 0) &&
        plainPair(source.state.cells, pair.owner)) {
        // Paint only the depth shared by both requested halves. A regular
        // step fills the seam without expanding beyond the intended area.
        solution = solveHalfBlockPair({...request, paint: stairPixels(stair.edge, false, [Math.min(...depths)]), candidates: axis});
    }
    if (!solution) return {result: refused("NOT_REPRESENTABLE")};
    const changed = pair.replaces ? !isDeepStrictEqual(current, solution.cells) :
        !isDeepStrictEqual(pairPixels(current, profile, geometryVersion, glyphMask), pairPixels(solution.cells, profile, geometryVersion, glyphMask));
    const cells = changed ? solution.cells : current;
    return {intents: stair ? {depths, diagonal, approximateMask: solution.approximateMask} : intents,
        result: accepted(changed, solution.approximateMask, cells)};
}
function planHalfBlockBatch(work, targets) {
    const old = getWork(work);
    const batches = applyPoints(old, captureTargets(targets, old.source.state, old.stair));
    let step;
    do { step = batches.next(); } while (!step.done);
    return step.value;
}
async function planBlocksPath(work, origin, endpoint, bend, isCurrent, verticalEdge) {
    const old = getWork(work), {stair, source: {state}} = old;
    const points = blocksPathPoints(dataPoint(origin, state, stair), dataPoint(endpoint, state, stair),
        bend && dataPoint(bend, state, stair), !!verticalEdge);
    const path = createStairStepPath(points[0], stair, state);
    for (const point of points.slice(1)) path.push(point);
    const targets = (function* () {
        while (path.pendingCount()) yield* path.take(128);
    })();
    const progress = stair.triangles ? applyPoints(old, targets) : applyStairPath(old, targets, verticalEdge);
    let deadline = Date.now() + 8;
    for (;;) {
        if (!isCurrent()) return null;
        const step = progress.next();
        if (step.done) return step.value;
        if (Date.now() >= deadline) {
            await new Promise(resolve => setTimeout(resolve, 0));
            if (!isCurrent()) return null;
            deadline = Date.now() + 8;
        }
    }
}
function* applyStairPath(old, targets, verticalEdge) {
    // The part of the curve nearest each pair's centre decides its axis.
    // Do not merge competing horizontal and vertical glyphs in one pair.
    const {state} = old.source, {columns} = state;
    const samples = [], pairs = new Map(), locations = new Map();
    const verticalStair = verticalEdge && {edge: verticalEdge, step: false};
    for (const target of targets) {
        if (samples.length % 32 === 31) yield;
        const key = Math.floor(target.hy / 2) * columns + target.x;
        if (!locations.has(key)) locations.set(key, sourcePair(old, target).owner);
        const owner = locations.get(key);
        const stair = target.axis === "v" ? verticalStair : old.stair;
        const horizontal = isHorizontal(stair.edge);
        const axis = horizontal ? "h" : "v";
        const sample = {target, owner, axis};
        samples.push(sample);
        if (owner === null) continue;
        if (!pairs.has(owner)) pairs.set(owner, {blank: plainPair(state.cells, owner), best: new Map()});
        const pair = pairs.get(owner);
        const x = (target.x - owner % columns) * 10 + target.pixelX;
        const distance = (x - 9.5) ** 2 + (target.pixelY - 9.5) ** 2;
        if (pair.distance === undefined || distance < pair.distance || distance === pair.distance && axis === "h") {
            pair.axis = axis; pair.distance = distance;
        }
        if (pair.blank && (!stair.step || horizontal)) {
            // On plain cells only the deepest sample per painted half
            // matters. Avoid solving all the interpolated pixel positions.
            const part = stair.step ? Math.floor(x / 10) : 0;
            const coordinate = horizontal ? target.pixelY : x;
            const depth = stair.edge === "top" || stair.edge === "left" ? coordinate + 1 : 20 - coordinate;
            sample.key = `${axis}${part}`;
            if (depth > (pair.best.get(sample.key)?.depth ?? 0)) {
                pair.best.set(sample.key, {sample, depth});
            }
        }
    }
    const selected = (function* () {
        for (const sample of samples) {
            const {target, owner, axis, key} = sample, pair = pairs.get(owner);
            if (!pair || pair.axis === axis && (!key || pair.best.get(key).sample === sample)) yield target;
        }
    })();
    return yield* applyPoints(old, selected, verticalStair);
}
function* applyPoints(old, points, verticalStair) {
    const data = {...old, pairs: new Map(old.pairs), visited: new Map(old.visited), claims: new Map(old.claims),
        replacements: new Set(old.replacements)};
    const outcomes = []; let changed = false;
    let count = 0;
    for (const target of points) {
        if (++count % 8 === 0) yield;
        const key = targetKey(target);
        if (!old.stair && data.visited.has(key)) { outcomes.push(previewHalfBlock(handle(data), target)); continue; }
        const {result, intents} = outcome(data, target, target.axis === "v" ? verticalStair : undefined);
        if (!old.stair) data.visited.set(key, result);
        if (intents !== undefined) data.pairs.set(result.owner, intents);
        if (result.changed) {
            if (!changed) {
                const base = old.snapshot.state;
                data.snapshot = copyEditorContext(old.snapshot, {...base, cells: [...base.cells]});
            }
            changed = true;
            const {start, cells} = result.update ?? {start: result.owner, cells: result.cells};
            data.snapshot.state.cells.splice(start, cells.length, ...structuredClone(cells));
            if (data.overwrite) for (let i = start; i < start + cells.length; i++) data.claims.set(i, result.owner);
            if (result.replaced) data.replacements.add(result.owner);
        }
        outcomes.push(result);
    }
    if (changed) {
        const snapshot = data.snapshot;
        const cursor = unitAt(snapshot.state, snapshot.cursor.x, snapshot.cursor.y), selection = unitAt(snapshot.state, snapshot.selection.x, snapshot.selection.y);
        snapshot.cursor.x = cursor.x;
        snapshot.selection.half = selection.x === snapshot.selection.x && selection.width === 2 ? snapshot.selection.half : 0;
        snapshot.selection.x = selection.x;
        sealState(snapshot.state, data.profile, old.snapshot.state);
        validateEditorSnapshot(snapshot, data.profile); freeze(snapshot);
    }
    return freeze({work: handle(data), snapshot: data.snapshot, changed: !isDeepStrictEqual(old.snapshot, data.snapshot), outcomes});
}
function previewHalfBlock(work, value) {
    const data = getWork(work), target = dataPoint(value, data.source.state, data.stair), prior = data.visited.get(targetKey(target));
    if (prior?.status === "refused") return prior;
    // Accepted targets are projected from cumulative intent, not retried as fresh edits.
    return outcome(data, target).result;
}
module.exports = {halfBlockAvailability, createHalfBlockWork, planHalfBlockBatch, planBlocksPath, previewHalfBlock};
