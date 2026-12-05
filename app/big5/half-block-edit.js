"use strict";
const {isDeepStrictEqual, types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {halfBlockRepertoire: repertoire, locateHalfBlockPair, halfBlockPairPixels: pairPixels, solveHalfBlockPair} = require("./half-block-pair");
const {unitAt, captureState, sealState} = require("./model");
const {validateEditorSnapshot, copyEditorContext} = require("./edit-cursor");

// Neither repertoire masks nor intent Maps escape these private caches.
const works = new WeakMap();
function halfBlockAvailability(profile) {
    const entries = repertoire(profile);
    const available = ["▄", "█"].every(ch => entries.some(e => profile.lookup(e.bytes).unicode === ch));
    return freeze({available, reason: available ? null : "BLOCK_UNAVAILABLE"});
}
function dataPoint(value, state) {
    if (!value || isProxy(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected a half-grid point");
    const fields = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(fields).length !== 2 || ["x", "hy"].some(k => !fields[k]?.enumerable || !Object.hasOwn(fields[k], "value"))) fail("INVALID_COMMAND", "Invalid half-grid point fields");
    const x = fields.x.value, hy = fields.hy.value;
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(hy) || x < 0 || x >= state.columns || hy < 0 || hy >= state.rows * 2) fail("INVALID_COMMAND", "Point outside half-grid");
    return {x, hy};
}
function captureTargets(value, state) {
    if (!value || isProxy(value) || !Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) fail("INVALID_COMMAND", "Expected dense half-grid targets");
    const fields = Object.getOwnPropertyDescriptors(value), length = fields.length.value;
    if (length < 1 || length > 128 || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Expected 1–128 half-grid targets");
    return Array.from({length}, (_, i) => {
        if (!fields[i]?.enumerable || !Object.hasOwn(fields[i], "value")) fail("INVALID_COMMAND", "Invalid half-grid target");
        return dataPoint(fields[i].value, state);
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
function createHalfBlockWork(before, color, profile) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before Half Block drawing");
    if (!Number.isInteger(color) || color < 0 || color > 15) fail("INVALID_COMMAND", "Invalid Half Block colour");
    const source = freeze(copyEditorContext(before, captureState(before.state, profile)));
    return handle({source, snapshot: source, color, profile, pairs: new Map(), visited: new Map()});
}
function sourcePair(data, target) {
    return locateHalfBlockPair(data.source.state, target, data.profile);
}
function solve(data, owner, intents) {
    return solveHalfBlockPair({sourceCells: data.source.state.cells.slice(owner, owner + 2), owner, intents, color: data.color, profile: data.profile});
}
function outcome(data, target) {
    const pair = sourcePair(data, target);
    const refused = reason => freeze({target, owner: pair.owner, status: "refused", changed: false, approximateMask: 0, reason, cells: null});
    if (pair.reason) return {result: refused(pair.reason)};
    if (!halfBlockAvailability(data.profile).available) return {result: refused("BLOCK_UNAVAILABLE")};
    const q = target.x - pair.owner % data.source.state.columns + (target.hy % 2) * 2;
    const intents = (data.pairs.get(pair.owner) || 0) | (1 << q), solution = solve(data, pair.owner, intents);
    if (!solution) return {result: refused("NOT_REPRESENTABLE")};
    const current = data.snapshot.state.cells.slice(pair.owner, pair.owner + 2);
    const now = pairPixels(current, data.profile), next = pairPixels(solution.cells, data.profile);
    const changed = !isDeepStrictEqual(now, next), cells = changed ? solution.cells : current;
    return {intents, result: freeze({target, owner: pair.owner, status: solution.approximateMask ? "approximate" : changed ? "exact" : "noop", changed, approximateMask: solution.approximateMask, reason: null, cells})};
}
function planHalfBlockBatch(work, targets) {
    const old = getWork(work), points = captureTargets(targets, old.source.state);
    const data = {...old, pairs: new Map(old.pairs), visited: new Map(old.visited)};
    const outcomes = []; let changed = false;
    for (const target of points) {
        const key = `${target.x},${target.hy}`;
        if (data.visited.has(key)) { outcomes.push(previewHalfBlock(handle(data), target)); continue; }
        const {result, intents} = outcome(data, target);
        data.visited.set(key, result);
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
    const data = getWork(work), target = dataPoint(value, data.source.state), prior = data.visited.get(`${target.x},${target.hy}`);
    if (prior?.status === "refused") return prior;
    // Accepted targets are projected from cumulative intent, not retried as fresh edits.
    return outcome(data, target).result;
}
module.exports = {halfBlockAvailability, createHalfBlockWork, planHalfBlockBatch, previewHalfBlock};
