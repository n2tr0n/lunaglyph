"use strict";
const {isDeepStrictEqual, types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {geometricMask} = require("./geometry");
const {unitAt} = require("./model");
const {validateEditorSnapshot} = require("./edit-cursor");

// Neither repertoire masks nor intent Maps escape these private caches.
const repertoires = new WeakMap(), works = new WeakMap();
const quarter = i => (i % 20 < 10 ? 0 : 1) + (i < 200 ? 0 : 2);
function repertoire(profile) {
    if (!profile || isProxy(profile) || typeof profile.entries !== "function") fail("INVALID_PROFILE", "Expected an active mapping profile");
    if (!repertoires.has(profile)) {
        const entries = profile.entries().filter(e => e.width === 2 && e.unicode.codePointAt(0) >= 0x2581 && e.unicode.codePointAt(0) <= 0x258f)
            .map(e => ({bytes: e.bytes, mask: geometricMask(e.unicode)}));
        repertoires.set(profile, entries);
    }
    return repertoires.get(profile);
}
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
    const source = freeze(structuredClone(before));
    return handle({source, snapshot: source, color, profile, pairs: new Map(), visited: new Map()});
}
function sourcePair(data, target) {
    const {state} = data.source, {columns, cells} = state;
    const index = Math.floor(target.hy / 2) * columns + target.x, cell = cells[index], owner = cells[cell.owner];
    if (owner.bytes.length === 2) {
        const entry = data.profile.lookup(owner.bytes), cp = entry.unicode.codePointAt(0);
        return cp >= 0x2581 && cp <= 0x258f ? {owner: cell.owner} : {owner: null, reason: "PROTECTED_CONTENT"};
    }
    if (cell.bytes[0] !== 32) return {owner: null, reason: "PROTECTED_CONTENT"};
    const start = index - target.x % 2;
    if (start % columns + 1 >= columns) return {owner: null, reason: "PAIR_EDGE"};
    if (![start, start + 1].every(i => cells[i].owner === i && cells[i].bytes.length === 1 && cells[i].bytes[0] === 32)) return {owner: null, reason: "PROTECTED_CONTENT"};
    return {owner: start};
}
function pairPixels(cells, profile) {
    const mask = cells[0].bytes.length === 2 ? geometricMask(profile.lookup(cells[0].bytes).unicode) : null;
    const visible = new Uint8Array(400), hidden = new Uint8Array(400);
    for (let i = 0; i < 400; i++) {
        const c = cells[i % 20 < 10 ? 0 : 1];
        visible[i] = mask?.[i] ? c.fg : c.bg;
        hidden[i] = c.blink ? c.bg : visible[i];
    }
    return {visible, hidden};
}
function solve(data, owner, intents) {
    const original = data.source.state.cells.slice(owner, owner + 2), source = pairPixels(original, data.profile);
    let best = null;
    for (const candidate of repertoire(data.profile)) {
        const attrs = original.map(c => ({fg: null, bg: null, blink: c.blink}));
        let valid = true, approximateMask = 0;
        const uniform = [null, null, null, null];
        for (let i = 0; i < 400 && valid; i++) {
            const q = quarter(i), half = i % 20 < 10 ? 0 : 1, ink = !!candidate.mask[i], channel = ink ? "fg" : "bg";
            const painted = !!(intents & (1 << q));
            const wanted = painted ? data.color >= 8 && !ink ? data.color - 8 : data.color : source.visible[i];
            if (painted) {
                if (uniform[q] !== null && uniform[q] !== wanted) { valid = false; break; }
                uniform[q] = wanted;
                if (wanted !== data.color) approximateMask |= 1 << q;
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
    return best;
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
            if (!changed) data.snapshot = structuredClone(data.snapshot);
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
