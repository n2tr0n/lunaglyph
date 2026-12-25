"use strict";
const {isDeepStrictEqual, types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {validateEditorSnapshot, copyEditorContext} = require("./edit-cursor");
const {unitAt, captureState, sealState} = require("./model");
const {halfBlockAvailability} = require("./half-block-edit");
const {locateHalfBlockPair, halfBlockPairPixels, solveHalfBlockPair} = require("./half-block-pair");
const {captureHalfPoint, createHalfBlockShapeTargets} = require("./half-block-shape-path");
const works = new WeakMap();
function handle(data) { const value = Object.freeze({}); works.set(value, data); return value; }
function get(work) { const data = works.get(work); if (!data) fail("INVALID_COMMAND", "Invalid shape work"); return data; }
function createHalfBlockShapeWork(before, color, profile) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before Half Block drawing");
    if (!Number.isInteger(color) || color < 0 || color > 15) fail("INVALID_COMMAND", "Invalid Half Block colour");
    return handle({before: freeze(copyEditorContext(before, captureState(before.state, profile))), color, profile, targets: new Map()});
}
function collectHalfBlockShapeTargets(work, targets) {
    const old = get(work);
    if (!targets || isProxy(targets) || !Array.isArray(targets) || Object.getPrototypeOf(targets) !== Array.prototype) fail("INVALID_COMMAND", "Expected dense shape targets");
    const fields = Object.getOwnPropertyDescriptors(targets), length = fields.length.value;
    if (length < 1 || length > 128 || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Expected 1–128 shape targets");
    const next = new Map(old.targets), {columns, rows} = old.before.state;
    for (let i = 0; i < length; i++) {
        if (!fields[i]?.enumerable || !Object.hasOwn(fields[i], "value")) fail("INVALID_COMMAND", "Invalid shape target");
        const p = captureHalfPoint(fields[i].value, columns, rows); next.set(p.hy * columns + p.x, p);
    }
    return handle({...old, targets: next});
}
function finishHalfBlockShape(work) {
    const {before, color, profile, targets} = get(work), {state} = before, groups = new Map(), outcomes = [], summary = {approximated: 0, skipped: 0};
    const available = halfBlockAvailability(profile).available;
    for (const target of targets.values()) {
        const pair = locateHalfBlockPair(state, target, profile);
        const reason = pair.reason || (!available && "BLOCK_UNAVAILABLE");
        if (reason) { outcomes.push({target, owner: pair.owner, status: "refused", changed: false, approximateMask: 0, reason, cells: null}); summary.skipped++; continue; }
        let group = groups.get(pair.owner);
        if (!group) { group = {targets: [], intents: 0}; groups.set(pair.owner, group); }
        group.targets.push(target); group.intents |= 1 << (target.x - pair.owner % state.columns + target.hy % 2 * 2);
    }
    let snapshot = before;
    const templates = new Map();
    for (const [owner, group] of [...groups].sort((a, b) => a[0] - b[0])) {
        const original = state.cells.slice(owner, owner + 2);
        // Solving a pair depends on its pattern, attributes and quarter
        // intents, not its location. Reuse solutions for flat regions.
        const key = `${group.intents}:${original.map(c => `${c.bytes?.join(",") ?? ""}/${c.fg}/${c.bg}/${Number(c.blink)}`).join(":")}`;
        let template = templates.get(key);
        if (!template) {
            const solution = solveHalfBlockPair({sourceCells: original, owner, intents: group.intents, color, profile});
            const changed = !!solution && !isDeepStrictEqual(halfBlockPairPixels(original, profile), halfBlockPairPixels(solution.cells, profile));
            template = {solution, changed};
            if (templates.size >= 2048) templates.clear();
            templates.set(key, template);
        }
        const {solution, changed} = template;
        const cells = !solution ? null : changed ? solution.cells.map(cell => ({...cell, owner})) : original;
        if (changed) {
            if (snapshot === before) snapshot = copyEditorContext(before, {...state, cells: [...state.cells]});
            snapshot.state.cells.splice(owner, 2, ...cells);
        }
        for (const target of group.targets) {
            const bit = 1 << (target.x - owner % state.columns + target.hy % 2 * 2);
            if (!solution) summary.skipped++;
            else if (solution.approximateMask & bit) summary.approximated++;
            outcomes.push({target, owner, status: !solution ? "refused" : solution.approximateMask & bit ? "approximate" : changed ? "exact" : "noop",
                changed, approximateMask: solution?.approximateMask || 0, reason: solution ? null : "NOT_REPRESENTABLE", cells});
        }
    }
    if (snapshot !== before) {
        const cursor = unitAt(snapshot.state, snapshot.cursor.x, snapshot.cursor.y), selection = unitAt(snapshot.state, snapshot.selection.x, snapshot.selection.y);
        snapshot.cursor.x = cursor.x; snapshot.selection.half = selection.x === snapshot.selection.x && selection.width === 2 ? snapshot.selection.half : 0;
        snapshot.selection.x = selection.x;
        sealState(snapshot.state, profile, state);
        validateEditorSnapshot(snapshot, profile);
    }
    outcomes.sort((a, b) => a.target.hy - b.target.hy || a.target.x - b.target.x);
    return freeze({snapshot, transaction: snapshot === before ? null : {before, after: snapshot}, diagnostics: [], outcomes, summary});
}
function planHalfBlockShape(before, {family, origin, endpoint, fill = "outline", color}, profile) {
    const targets = createHalfBlockShapeTargets({...before.state, family, origin, endpoint, fill});
    const work = createHalfBlockShapeWork(before, color, profile);
    // Geometry already produced validated, unique targets here. The external
    // batch route still validates and deduplicates caller-provided points.
    return finishHalfBlockShape(handle({...get(work), targets}));
}
module.exports = {createHalfBlockShapeWork, collectHalfBlockShapeTargets, finishHalfBlockShape, planHalfBlockShape};
