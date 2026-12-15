"use strict";
const {fail, freeze} = require("./util");
const {validateState, captureState, sealState, sameCellContent} = require("./model");

function buildRow(state, plan, profile) {
    if (!plan || typeof plan !== "object" || Array.isArray(plan) || Reflect.ownKeys(plan).some(k => !["type", "x", "y", "bytes", "fg", "bg", "blink"].includes(k))) fail("INVALID_EDIT", "Invalid row edit");
    if (["type", "x", "y", "fg", "bg"].some(k => !Object.hasOwn(plan, k)) || (plan.type !== "delete" && !Object.hasOwn(plan, "bytes"))) fail("INVALID_EDIT", "Incomplete row edit");
    const {type, x, y, fg, bg} = plan;
    const blink = Object.hasOwn(plan, "blink") ? plan.blink : false;
    if (typeof blink !== "boolean") fail("INVALID_EDIT", "Invalid row Blink");
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= state.columns || y < 0 || y >= state.rows || !["overwrite", "insert", "delete"].includes(type) || !Number.isInteger(fg) || fg < 0 || fg > 15 || !Number.isInteger(bg) || bg < 0 || bg > 7) fail("INVALID_EDIT", "Invalid row edit");
    const start = y * state.columns;
    if (state.cells[start + x].owner !== start + x) fail("INVALID_EDIT", "Row edit position must be a unit owner");
    if (Object.hasOwn(plan, "bytes")) {
        const bytes = plan.bytes;
        if (!Array.isArray(bytes) || ![1, 2].includes(bytes.length) || Reflect.ownKeys(bytes).some(k => !["length", "0", ...(bytes.length === 2 ? ["1"] : [])].includes(k))) fail("INVALID_EDIT", "Invalid encoded unit");
        for (let i = 0; i < bytes.length; i++) {
            if (!Object.hasOwn(bytes, i) || !Number.isInteger(bytes[i]) || bytes[i] < 0 || bytes[i] > 255) fail("INVALID_EDIT", "Invalid encoded unit");
        }
        const valid = bytes.length === 1 ? bytes[0] >= 32 && bytes[0] <= 126 :
            bytes[0] >= 0x81 && bytes[0] <= 0xfe && ((bytes[1] >= 0x40 && bytes[1] <= 0x7e) || (bytes[1] >= 0xa1 && bytes[1] <= 0xfe));
        if (!valid || !profile.lookup(bytes)) fail("INVALID_EDIT", "Invalid encoded unit");
    }
    if (type !== "delete" && plan.bytes.length === 2 && x === state.columns - 1) return {fresh: null, removed: []};
    const width = type === "delete" ? state.cells[start + x].bytes.length : plan.bytes.length;
    const source = state.cells.slice(start, start + state.columns);
    const units = [];
    for (let i = 0; i < source.length;) {
        const w = source[i].bytes.length;
        units.push({x: i, bytes: [...source[i].bytes], attrs: source.slice(i, i + w).map(c => ({fg: c.fg, bg: c.bg, blink: c.blink})),
            explicitSpace: source[i].explicitSpace});
        i += w;
    }
    const removed = [];
    const record = (u, reason) => removed.push({x: u.x, y, bytes: u.bytes, attrs: u.attrs, reason});
    const fresh = Array(state.columns);
    const space = (i, attrs) => { fresh[i] = {owner: start + i, bytes: [32], ...attrs, blink: false}; };
    const at = state.cells[start + x].owner - start;
    if (type === "delete") {
        const target = units.find(u => u.x === at);
        record(target, "delete");
        for (const u of [...units].reverse()) {
            if (u.x <= at) { if (u !== target) put(u, u.x, fresh, start); }
            else if (u.x + u.bytes.length <= at + width) record(u, "delete");
            else put(u, u.x - width, fresh, start);
        }
        for (let i = state.columns - width; i < state.columns; i++) space(i, {fg, bg});
    } else if (type === "overwrite") {
        const end = x + width;
        for (const u of [...units].reverse()) {
            const overlaps = u.x < end && u.x + u.bytes.length > x;
            if (overlaps) {
                record(u, "overlap");
                for (let i = u.x; i < u.x + u.bytes.length; i++) if (i < x || i >= end) space(i, u.attrs[i - u.x]);
            } else put(u, u.x, fresh, start);
        }
        put({bytes: plan.bytes, attrs: Array.from({length: width}, () => ({fg, bg, blink}))}, x, fresh, start);
    } else {
        for (const u of [...units].reverse()) {
            if (u.x < x) put(u, u.x, fresh, start);
            else if (u.x + width + u.bytes.length <= state.columns) put(u, u.x + width, fresh, start);
            else record(u, "edge");
        }
        for (let i = 0; i < state.columns; i++) if (!fresh[i]) space(i, {fg, bg});
        put({bytes: plan.bytes, attrs: Array.from({length: width}, () => ({fg, bg, blink}))}, x, fresh, start);
    }
    if (type !== "delete" && plan.bytes[0] === 32 &&
        (y === state.rows - 1 || source[x].explicitSpace ||
            fresh.some((cell, i) => !sameCellContent(cell, source[i]) || (i !== x && cell.explicitSpace !== source[i].explicitSpace)))) {
        fresh[x].explicitSpace = true;
    }
    for (let i = 0; i < fresh.length; i++) {
        const a = fresh[i], b = source[i];
        if (sameCellContent(a, b) && a.explicitSpace === b.explicitSpace) fresh[i] = b;
    }
    return {fresh, start, removed};
}

function editRow(state, plan, profile) {
    try { validateState(state, profile); } catch (error) { fail("INVALID_EDIT", error.message); }
    const base = captureState(state, profile);
    const {fresh, start, removed} = buildRow(base, plan, profile);
    if (!fresh) return freeze({state: base, removed});
    const cells = [...base.cells];
    cells.splice(start, base.columns, ...fresh);
    return freeze({state: sealState({...base, cells}, profile, base), removed});
}

function put(unit, x, cells, start) {
    cells[x] = {owner: start + x, bytes: [...unit.bytes], ...unit.attrs[0], ...(unit.explicitSpace ? {explicitSpace: true} : {})};
    if (unit.bytes.length === 2) cells[x + 1] = {owner: start + x, bytes: null, ...unit.attrs[1]};
}
module.exports = {editRow, buildRow};
