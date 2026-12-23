const {gridContains, sealState} = require("./model");
const {captureDrawingAttrs} = require("./drawing-attributes");
const {halfBlockRepertoire} = require("./half-block-pair");
const {fail} = require("./util");

const blockShapes = [
    {name: "full", glyph: "█", ideal: () => true},
    {name: "lower", glyph: "▄", ideal: (_, y) => y >= 10},
    {name: "upper", glyph: "▄", inverted: true, ideal: (_, y) => y < 10},
    {name: "left", glyph: "▌", ideal: x => x < 10},
    {name: "right", glyph: "▌", inverted: true, ideal: x => x >= 10}
];

function drawingCapabilities({profile, rendering, renderer}) {
    const repertoire = halfBlockRepertoire(profile);
    const blocks = [];
    for (const {name, glyph, inverted = false, ideal} of blockShapes) {
        const entry = repertoire.find(({bytes}) => profile.lookup(bytes)?.unicode === glyph && renderer.glyphStatus?.(bytes).available);
        if (!entry) continue;
        const exact = entry.mask.every((value, i) => (Boolean(value) !== inverted) === ideal(i % 20, Math.floor(i / 20)));
        blocks.push({name, bytes: entry.bytes, width: 2, exact, inverted});
    }
    return {ok: true, palette: rendering.palette, foregroundMax: 15, backgroundMax: 7, blocks};
}

function planBlockRuns(before, {runs, allowApproximate}, resources) {
    const {state, rectangle} = before;
    if (rectangle) fail("RECTANGLE_ACTIVE", "Deselect the rectangle before drawing block runs");
    if (!Array.isArray(runs) || runs.length < 1 || runs.length > 4096) fail("INVALID_RUNS", "Supply 1–4096 block runs");
    const blocks = new Map(drawingCapabilities(resources).blocks.map(block => [block.name, block]));
    const cells = [...state.cells];
    let glyphs = 0;
    for (const [offset, run] of runs.entries()) {
        if (!run || typeof run !== "object") fail("INVALID_RUNS", "Expected a block run", offset);
        const {x, y, count, block, attrs} = run;
        const shape = blocks.get(block);
        if (!shape) fail("UNSUPPORTED_BLOCK", "The active profile does not support this block", offset);
        if (!shape.exact && allowApproximate !== true) fail("APPROXIMATE_BLOCK", "Allow approximation explicitly or use an exact block", offset);
        if (!Number.isSafeInteger(count) || count < 1 ||
            !gridContains(x, y, state.columns, state.rows) ||
            !gridContains(x + count * shape.width - 1, y, state.columns, state.rows)) {
            fail("OUT_OF_BOUNDS", "A block run must fit on one canvas row", offset);
        }
        let colours = captureDrawingAttrs(Array.isArray(attrs) ? attrs : [attrs, attrs], shape.width);
        if (shape.inverted) {
            if (colours.some(({fg, blink}) => fg > 7 || blink)) {
                fail("UNREPRESENTABLE_BLOCK", "An inverted block needs a normal foreground and no blink", offset);
            }
            colours = colours.map(({fg, bg, blink}) => ({fg: bg, bg: fg, blink}));
        }
        for (let glyph = 0; glyph < count; glyph++) {
            const owner = y * state.columns + x + glyph * shape.width;
            for (let half = 0; half < shape.width; half++) {
                const index = owner + half;
                if (cells[index].owner !== index || cells[index].bytes?.[0] !== 32) {
                    fail("OCCUPIED_CELL", "Block runs cannot overlap artwork or another run", offset);
                }
                cells[index] = {owner, bytes: half ? null : shape.bytes, ...colours[half]};
            }
        }
        glyphs += count;
    }
    return {state: sealState({...state, cells}, resources.profile, state),
        summary: {runs: runs.length, glyphs, cells: glyphs * 2}};
}

function findTargets({state, rectangle}, {mask, selection}) {
    const targets = new Set();
    if (selection === true && mask === undefined) {
        const area = rectangle?.footprint ?? rectangle?.bounds;
        if (!area) fail("NO_RECTANGLE", "Select a rectangle or supply a mask");
        for (let row = 0; row < area.rows; row++) for (let col = 0; col < area.columns; col++) {
            if (!area.mask || area.mask[row * area.columns + col]) targets.add((area.y + row) * state.columns + area.x + col);
        }
    } else {
        if (selection !== undefined || !Array.isArray(mask) || !mask.length || mask.length > 4096) {
            fail("INVALID_MASK", "Specify either selection: true or 1–4096 mask runs");
        }
        for (const [offset, run] of mask.entries()) {
            const {x, y, length} = run ?? {};
            if (!Number.isSafeInteger(length) || length < 1 || !gridContains(x, y, state.columns, state.rows) ||
                !gridContains(x + length - 1, y, state.columns, state.rows)) {
                fail("OUT_OF_BOUNDS", "A mask run must fit on one canvas row", offset);
            }
            for (let col = x; col < x + length; col++) targets.add(y * state.columns + col);
        }
    }
    return targets;
}

function captureReplacements(replacements) {
    const maps = {fg: new Map(), bg: new Map()};
    let count = 0;
    if (!replacements || typeof replacements !== "object" || Array.isArray(replacements)) fail("INVALID_RECOLOR", "Supply foreground or background replacements");
    for (const [channel, mapping] of Object.entries(replacements)) {
        if (!Object.hasOwn(maps, channel) || !mapping || typeof mapping !== "object" || Array.isArray(mapping)) fail("INVALID_RECOLOR", "Expected fg or bg colour mappings");
        const max = channel === "fg" ? 15 : 7;
        for (const [from, to] of Object.entries(mapping)) {
            if (!/^(0|[1-9]\d?)$/.test(from) || Number(from) > max || !Number.isInteger(to) || to < 0 || to > max) {
                fail("INVALID_RECOLOR", `Colour indices for ${channel} must be 0–${max}`);
            }
            maps[channel].set(Number(from), to);
            count++;
        }
    }
    if (!count) fail("INVALID_RECOLOR", "Supply at least one colour mapping");
    return maps;
}

function planRecolor(before, request, profile) {
    const {state} = before;
    const maps = captureReplacements(request.replacements);
    const targets = findTargets(before, request);
    const cells = [...state.cells], channels = {fg: 0, bg: 0};
    let affectedCells = 0;
    for (const index of targets) {
        const cell = state.cells[index];
        const fg = maps.fg.get(cell.fg) ?? cell.fg;
        const bg = maps.bg.get(cell.bg) ?? cell.bg;
        if (fg === cell.fg && bg === cell.bg) continue;
        if (fg !== cell.fg) channels.fg++;
        if (bg !== cell.bg) channels.bg++;
        cells[index] = {...cell, fg, bg};
        affectedCells++;
    }
    return {state: affectedCells ? sealState({...state, cells}, profile, state) : state,
        summary: {affectedCells, channels}};
}

module.exports = {drawingCapabilities, planBlockRuns, planRecolor};
