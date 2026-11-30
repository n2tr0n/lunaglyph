"use strict";
const {isDeepStrictEqual} = require("node:util");
const {copyBlock} = require("./block");
const {geometricMask} = require("./geometry");
const {fail, freeze} = require("./util");

const directions = Object.freeze(["x", "y", "r"]);
const partners = {
    x: "() [] {} <> /\\ ◢◣ ◥◤ ╱╲ ┌┐ └┘ ├┤ ╭╮ ╰╯ ╔╗ ╚╝ ╠╣ ╒╕ ╘╛ ╓╖ ╙╜ ╞╡ ╟╢ ←→ ⇦⇨ ↖↗ ↙↘ ☜☞ （） ｛｝ ［］ ＜＞ ／＼ 〈〉 《》 「」 『』 【】 〔〕 〖〗 ﹙﹚ ﹛﹜ ﹝﹞ ｢｣ ≦≧".split(" "),
    y: "/\\ ◢◥ ◣◤ ╱╲ ┌└ ┐┘ ┬┴ ╭╰ ╮╯ ╔╚ ╗╝ ╦╩ ╒╘ ╕╛ ╤╧ ╓╙ ╖╜ ╥╨ ↑↓ ⇧⇩ ↖↙ ↗↘ △▽ ▲▼ ︵︶ ︷︸ ︹︺ ︻︼ ︽︾ ︿﹀ ／＼ ￣▁".split(" ")
};
const symmetricX = "▁▂▃▄▅▆▇█￣▔─│┬┴┼╎━┃╳═║╦╩╬╤╧╪╥╨╫↕↔⇔↑↓△▲▽▼";
const inversions = {
    x: ["▎▉", "▍▊", "▌▋"],
    y: ["▂▆", "▃▅", "▄▄"]
};
const lookups = new WeakMap();
const sources = new WeakMap();
const key = bytes => bytes.length === 1 ? bytes[0] : (bytes[0] << 8) | bytes[1];

function buildRules() {
    const rules = {x: new Map(), y: new Map(), r: new Map()};
    for (const direction of ["x", "y"]) {
        for (const [pairs, invert] of [[partners[direction], false], [inversions[direction], true]]) {
            for (const [a, b] of pairs) {
                rules[direction].set(a, {to: b, invert});
                rules[direction].set(b, {to: a, invert});
            }
        }
    }
    for (const char of symmetricX) rules.x.set(char, {to: char, invert: false});
    rules.r.set("/", {to: "\\", invert: false});
    rules.r.set("\\", {to: "/", invert: false});
    return rules;
}
const rules = buildRules();
const counterpartCharacters = new Set(directions.flatMap(direction =>
    [...rules[direction].values()].map(rule => rule.to)));

function lookupFor(profile, renderer) {
    if (!lookups.has(profile)) lookups.set(profile, new WeakMap());
    const cache = lookups.get(profile), resource = renderer?.glyphStatus ? renderer : profile;
    if (cache.has(resource)) return cache.get(resource);
    const maps = {x: new Map(), y: new Map(), r: new Map()};
    const entries = profile.entries();
    const available = new Set();
    const choices = [null, new Map(), new Map()];
    for (const {bytes, unicode, width} of entries) {
        if (!counterpartCharacters.has(unicode) || (renderer?.glyphStatus && !renderer.glyphStatus(bytes).available)) continue;
        available.add(key(bytes));
        if (!choices[width].has(unicode)) choices[width].set(unicode, bytes);
    }
    for (const {bytes, unicode, width} of entries) {
        for (const direction of directions) {
            const rule = rules[direction].get(unicode);
            if (!rule) continue;
            const mapped = rule.to === unicode ? (available.has(key(bytes)) ? bytes : null) : choices[width].get(rule.to);
            if (mapped) {
                let coverage = null;
                if (rule.invert) {
                    const mask = geometricMask(rule.to);
                    coverage = [{fg: false, bg: false}, {fg: false, bg: false}];
                    mask.forEach((alpha, i) => {
                        const half = coverage[i % 20 < 10 ? 0 : 1];
                        half[alpha ? "fg" : "bg"] = true;
                    });
                }
                maps[direction].set(key(bytes), {bytes: mapped, coverage});
            }
        }
    }
    cache.set(resource, maps);
    return maps;
}

function invertedAttrs(cells, index, width, direction, coverage) {
    const attrs = [];
    for (let half = 0; half < width; half++) {
        const source = cells[index + (direction === "x" ? width - 1 - half : half)];
        const fg = coverage[half].fg ? source.bg : source.fg;
        const bg = coverage[half].bg ? source.fg % 8 : source.bg;
        if (source.blink && bg !== source.bg) return null;
        attrs.push({fg, bg});
    }
    return attrs;
}

function transformBlock(input, direction, profile, renderer) {
    if (!directions.includes(direction)) fail("INVALID_OPERATION", "Unknown block transform");
    const original = copyBlock(input, profile);
    const rotate = direction === "r";
    if (rotate && (original.rows > 80 || original.cells.some(cell => cell?.bytes?.length === 2))) return input;
    const columns = rotate ? original.rows : original.columns;
    const rows = rotate ? original.columns : original.rows;
    const cells = Array(columns * rows).fill(null);
    const map = lookupFor(profile, renderer)[direction];
    for (let i = 0; i < original.cells.length; i++) {
        const lead = original.cells[i];
        if (!lead?.bytes) continue;
        const width = lead.bytes.length, x = i % original.columns, y = Math.floor(i / original.columns);
        const targetX = rotate || direction === "x" ? columns - (rotate ? y + 1 : x + width) : x;
        const targetY = rotate ? x : direction === "y" ? rows - 1 - y : y;
        const owner = targetY * columns + targetX;
        let rule = map.get(key(lead.bytes));
        const inverted = rule?.coverage ? invertedAttrs(original.cells, i, width, direction, rule.coverage) : null;
        if (rule?.coverage && !inverted) rule = null;
        for (let half = 0; half < width; half++) {
            const source = original.cells[i + (direction === "x" && rule ? width - 1 - half : half)];
            cells[owner + half] = {
                owner, bytes: half === 0 ? [...(rule?.bytes ?? lead.bytes)] : null,
                fg: inverted?.[half].fg ?? source.fg,
                bg: inverted?.[half].bg ?? source.bg,
                blink: source.blink
            };
        }
    }
    const reference = original.reference && {
        x: Math.min(original.reference.x, columns - 1),
        y: Math.min(original.reference.y, rows - 1)
    };
    const result = freeze({...original, columns, rows, cells, ...(reference ? {reference} : {})});
    sources.set(result, sources.get(input) ?? freeze(original));
    return result;
}

function isTransformedFrom(block, source) {
    const origin = sources.get(block);
    return !!origin && isDeepStrictEqual(origin, source);
}

module.exports = {transformBlock, isTransformedFrom};
