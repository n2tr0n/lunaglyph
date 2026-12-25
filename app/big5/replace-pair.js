"use strict";
const {isDeepStrictEqual, types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {GRID_LIMITS, validateState} = require("./model");
const {halfBlockRepertoire, halfBlockPairPixels} = require("./half-block-pair");
const {captureReplacePlan} = require("./replace-command");

function record(value, keys) {
    if (!value || isProxy(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected Replace pair data");
    const fields = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(k => !fields[k]?.enumerable || !Object.hasOwn(fields[k], "value"))) fail("INVALID_COMMAND", "Invalid Replace pair fields");
    return Object.fromEntries(keys.map(k => [k, fields[k].value]));
}
function array(value, min, max) {
    if (isProxy(value) || !Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) fail("INVALID_COMMAND", "Expected Replace pair array");
    const fields = Object.getOwnPropertyDescriptors(value), length = fields.length.value;
    if (length < min || length > max || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Invalid Replace pair array");
    return Array.from({length}, (_, i) => {
        if (!fields[i]?.enumerable || !Object.hasOwn(fields[i], "value")) fail("INVALID_COMMAND", "Invalid Replace pair array entry");
        return fields[i].value;
    });
}
function capture(input) {
    const value = record(input, ["sourceCells", "owner", "targets", "from", "to", "profile"]);
    if (!Number.isSafeInteger(value.owner) || value.owner < 0 || value.owner >= GRID_LIMITS.cells - 1) fail("INVALID_COMMAND", "Invalid Replace pair owner");
    value.targets = [...new Set(array(value.targets, 1, 2))];
    if (value.targets.some(i => i !== 0 && i !== 1)) fail("INVALID_COMMAND", "Invalid Replace physical offset");
    captureReplacePlan({from:value.from, to:value.to, targets:[{x:0, y:0}]});
    value.sourceCells = array(value.sourceCells, 2, 2).map(c => {
        const cell = record(c, ["owner", "bytes", "fg", "bg", "blink",
            ...(c && !isProxy(c) && Object.hasOwn(c, "explicitSpace") ? ["explicitSpace"] : [])]);
        if (cell.bytes !== null) cell.bytes = array(cell.bytes, 1, 2);
        return cell;
    });
    const relative = value.sourceCells.map(c => ({...c, owner:c.owner === value.owner ? 0 : c.owner === value.owner + 1 ? 1 : -1}));
    validateState({columns:2, rows:1, profileId:value.profile.id, profileHash:value.profile.fingerprint, cells:relative}, value.profile);
    return value;
}
function directCells(sourceCells, targets, from, to) {
    return sourceCells.map((c, i) => ({...c, bytes:c.bytes && [...c.bytes],
        fg:targets.has(i) && c.fg === from ? to : c.fg,
        bg:targets.has(i) && c.bg === from ? to % 8 : c.bg}));
}
function solveReplacePair(input) {
    const {sourceCells, owner, targets:offsets, from, to, profile} = capture(input), targets = new Set(offsets);
    const direct = directCells(sourceCells, targets, from, to);
    const spaces = sourceCells.every((c, i) => c.owner === owner + i && c.bytes?.length === 1 && c.bytes[0] === 32);
    const entry = sourceCells[0].bytes.length === 2 && profile.lookup(sourceCells[0].bytes);
    const rectangular = entry && entry.unicode.codePointAt(0) >= 0x2581 && entry.unicode.codePointAt(0) <= 0x258f;
    if (!spaces && !rectangular) return freeze({cells:direct, converted:false,
        darkenedOffsets:to >= 8 && from !== to ? offsets.filter(i => sourceCells[i].bg === from) : []});
    const source = halfBlockPairPixels(sourceCells, profile);
    const selected = (phase, i) => targets.has(i % 20 < 10 ? 0 : 1) && source[phase][i] === from;
    function accuracy(cells) {
        const pixels = halfBlockPairPixels(cells, profile), darkened = new Set();
        let bright = 0;
        for (let i = 0; i < 400; i++) {
            if (selected("visible", i) && pixels.visible[i] === to) bright++;
            if (to >= 8 && from !== to) for (const phase of ["visible", "hidden"]) {
                if (selected(phase, i) && pixels[phase][i] === to % 8) darkened.add(i % 20 < 10 ? 0 : 1);
            }
        }
        return {bright, darkenedOffsets:[...darkened].sort()};
    }
    const baseline = accuracy(direct);
    let best = {cells:direct, ...baseline, rank:[0, 0, 0]};
    if (to >= 8 && from !== to) for (const candidate of halfBlockRepertoire(profile)) {
        const attrs = sourceCells.map(c => ({fg:null, bg:null, blink:c.blink}));
        let valid = true;
        for (let i = 0; i < 400 && valid; i++) {
            const half = i % 20 < 10 ? 0 : 1;
            for (const phase of ["visible", "hidden"]) {
                const channel = phase === "hidden" && sourceCells[half].blink ? "bg" : candidate.mask[i] ? "fg" : "bg";
                const desired = selected(phase, i) ? channel === "bg" ? to % 8 : to : source[phase][i];
                if (channel === "bg" && desired > 7 || attrs[half][channel] !== null && attrs[half][channel] !== desired) { valid = false; break; }
                attrs[half][channel] = desired;
            }
        }
        if (!valid) continue;
        let changes = 0;
        attrs.forEach((a, half) => { for (const channel of ["fg", "bg"]) { a[channel] ??= direct[half][channel]; changes += Number(a[channel] !== sourceCells[half][channel]); } });
        const cells = [{owner, bytes:[...candidate.bytes], ...attrs[0]}, {owner, bytes:null, ...attrs[1]}], score = accuracy(cells);
        if (score.bright <= baseline.bright) continue; // No representation-only edits or loss of attainable brightness.
        const originalBytes = !spaces && isDeepStrictEqual(candidate.bytes, sourceCells[0].bytes);
        const rank = [-score.bright, Number(!originalBytes), changes, ...candidate.bytes];
        if (best.cells === direct || rank.some((n, i) => n !== best.rank[i] && rank.slice(0, i).every((v, j) => v === best.rank[j]) && n < best.rank[i])) best = {cells, ...score, rank};
    }
    return freeze({cells:best.cells, darkenedOffsets:best.darkenedOffsets,
        converted:!isDeepStrictEqual(best.cells.map(c => [c.owner,c.bytes]), sourceCells.map(c => [c.owner,c.bytes]))});
}
module.exports = {solveReplacePair};
