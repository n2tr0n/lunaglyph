"use strict";
const {isDeepStrictEqual, types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {halfBlockRepertoire: repertoire, locateHalfBlockPair, halfBlockPairPixels: pairPixels, solveHalfBlockPair} = require("./half-block-pair");
const {unitAt, captureState, sealState} = require("./model");
const {validateEditorSnapshot, copyEditorContext} = require("./edit-cursor");
const {isEditableStairGlyph, captureStairOptions, stairAvailable, stairPaint, validateStairPixels} = require("./stair-step");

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
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(k => !fields[k]?.enumerable || !Object.hasOwn(fields[k], "value"))) fail("INVALID_COMMAND", "Invalid half-grid point fields");
    const x = fields.x.value, hy = fields.hy.value;
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(hy) || x < 0 || x >= state.columns || hy < 0 || hy >= state.rows * 2) fail("INVALID_COMMAND", "Point outside half-grid");
    if (!stair) return {x, hy};
    const target = {x, hy, pixelX: fields.pixelX.value, pixelY: fields.pixelY.value};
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
function createHalfBlockWork(before, color, profile, stair) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before Half Block drawing");
    if (!Number.isInteger(color) || color < 0 || color > 15) fail("INVALID_COMMAND", "Invalid Half Block colour");
    const source = freeze(copyEditorContext(before, captureState(before.state, profile)));
    return handle({source, snapshot: source, color, profile, stair: stair && captureStairOptions(stair),
        pairs: new Map(), visited: new Map()});
}
function sourcePair(data, target) {
    return locateHalfBlockPair(data.source.state, target, data.profile, data.stair ? isEditableStairGlyph : undefined);
}
const targetKey = target => `${target.x},${target.hy}`;
function outcome(data, target) {
    const pair = sourcePair(data, target);
    const refused = reason => freeze({target, owner: pair.owner, status: "refused", changed: false, approximateMask: 0, reason, cells: null});
    if (pair.reason) return {result: refused(pair.reason)};
    const {stair, profile, color, source} = data;
    const geometryVersion = stair ? source.state.rendering.geometryVersion : undefined;
    if (stair ? !stairAvailable(profile, geometryVersion, stair.edge) : !halfBlockAvailability(profile).available) {
        return {result: refused("BLOCK_UNAVAILABLE")};
    }
    const q = target.x - pair.owner % data.source.state.columns + (target.hy % 2) * 2;
    const previous = data.pairs.get(pair.owner);
    const current = data.snapshot.state.cells.slice(pair.owner, pair.owner + 2);
    const {depths, paint, candidates, unchanged} = stair ?
        stairPaint(profile, geometryVersion, stair, target, pair.owner % source.state.columns, previous) : {};
    const accepted = (changed, approximateMask, cells) => freeze({
        target, owner: pair.owner, status: approximateMask ? "approximate" : changed ? "exact" : "noop", changed, approximateMask, reason: null, cells
    });
    if (unchanged) return {result: accepted(false, previous.approximateMask, current)};
    const intents = stair ? undefined : (previous || 0) | (1 << q);
    const solution = solveHalfBlockPair({sourceCells: source.state.cells.slice(pair.owner, pair.owner + 2),
        owner: pair.owner, intents, color, profile, paint, candidates, geometryVersion});
    if (!solution) return {result: refused("NOT_REPRESENTABLE")};
    const now = pairPixels(current, profile, geometryVersion), next = pairPixels(solution.cells, profile, geometryVersion);
    const changed = !isDeepStrictEqual(now, next), cells = changed ? solution.cells : current;
    return {intents: stair ? {depths, approximateMask: solution.approximateMask} : intents,
        result: accepted(changed, solution.approximateMask, cells)};
}
function planHalfBlockBatch(work, targets) {
    const old = getWork(work), points = captureTargets(targets, old.source.state, old.stair);
    const data = {...old, pairs: new Map(old.pairs), visited: new Map(old.visited)};
    const outcomes = []; let changed = false;
    for (const target of points) {
        const key = targetKey(target);
        if (!old.stair && data.visited.has(key)) { outcomes.push(previewHalfBlock(handle(data), target)); continue; }
        const {result, intents} = outcome(data, target);
        if (!old.stair) data.visited.set(key, result);
        if (intents !== undefined) data.pairs.set(result.owner, intents);
        if (result.changed) {
            if (!changed) {
                const base = old.snapshot.state;
                data.snapshot = copyEditorContext(old.snapshot, {...base, cells: [...base.cells]});
            }
            changed = true;
            data.snapshot.state.cells.splice(result.owner, 2, ...structuredClone(result.cells));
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
module.exports = {halfBlockAvailability, createHalfBlockWork, planHalfBlockBatch, previewHalfBlock};
