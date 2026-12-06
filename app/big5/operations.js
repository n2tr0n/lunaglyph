const {unitAt, validateState, captureState, sealState} = require("./model");
const {fail, freeze} = require("./util");
const {isRetiredPrivatePair} = require("./supplement-policy");

function applyOperation(state, op, profile) {
    validateState(state, profile);
    // Public callers may supply a deserialized mutable state. Never freeze it or
    // keep its nested references in transactions; core-created snapshots are reused.
    state = captureState(state, profile);
    if (!op || !["place", "replace", "colors"].includes(op.type)) fail("UNSUPPORTED_OPERATION", "Operation is outside this experiment");
    const unit = unitAt(state, op.x, op.y);
    const after = {...state, cells: [...state.cells]};
    let owner = unit.y * state.columns + unit.x;
    if (op.type === "colors") {
        if (!["whole", "left", "right", "split"].includes(op.target) || (op.target !== "whole" && unit.width !== 2) ||
            (op.target !== "split" && op.fg === undefined && op.bg === undefined)) fail("INVALID_OPERATION", "Invalid colour target");
        if (op.target === "split" && (!Array.isArray(op.attrs) || op.attrs.length !== 2 || Array.from(op.attrs).some(a => !a || typeof a !== "object"))) fail("INVALID_OPERATION", "Split Apply requires both attribute pairs");
        const halves = ["whole", "split"].includes(op.target) ? Array.from({length: unit.width}, (_, i) => i) : [op.target === "left" ? 0 : 1];
        for (const half of halves) {
            const attrs = op.target === "split" ? op.attrs[half] : op;
            const cell = {...after.cells[owner + half]};
            if (attrs.fg !== undefined) cell.fg = attrs.fg;
            if (attrs.bg !== undefined) cell.bg = attrs.bg;
            after.cells[owner + half] = cell;
        }
    } else {
        const entry = profile.lookup(op.bytes);
        if (!entry) fail("UNSUPPORTED_CHARACTER", "Character is outside selected profile");
        if (isRetiredPrivatePair(entry)) fail("MISSING_GLYPH", "Retired character is import-only");
        if (op.type === "replace") {
            if (entry.width !== unit.width) fail("WIDTH_MISMATCH", "Replacement must have the same cell width");
            after.cells[owner] = {...after.cells[owner], bytes: [...entry.bytes]};
        } else {
            owner = op.y * state.columns + op.x;
            if (op.x + entry.width > state.columns) fail("OUT_OF_BOUNDS", "Placement would cross row boundary");
            for (let i = 0; i < entry.width; i++) {
                const cell = state.cells[owner + i];
                if (cell.owner !== owner + i || cell.bytes?.length !== 1 || cell.bytes[0] !== 32) fail("OCCUPIED_CELL", "Placement requires consecutive spaces");
            }
            const attrs = op.attrs === undefined ? Array.from({length: entry.width}, () => ({fg: 7, bg: 0})) : op.attrs;
            if (!Array.isArray(attrs) || attrs.length !== entry.width || Array.from(attrs).some(a => !a || typeof a !== "object")) fail("INVALID_OPERATION", "Placement needs one colour pair per cell");
            for (let i = 0; i < entry.width; i++) {
                const blink = Object.hasOwn(attrs[i], "blink") ? attrs[i].blink : false;
                if (typeof blink !== "boolean") fail("INVALID_OPERATION", "Placement Blink must be Boolean");
                after.cells[owner + i] = {owner, bytes: i === 0 ? [...entry.bytes] : null, fg: attrs[i].fg, bg: attrs[i].bg, blink};
            }
        }
    }
    sealState(after, profile, state);
    const sameCells = after.cells.every((cell, i) => {
        const before = state.cells[i];
        if (cell === before) return true;
        return cell.owner === before.owner && cell.fg === before.fg && cell.bg === before.bg && cell.blink === before.blink &&
            (cell.bytes === null ? before.bytes === null : Array.isArray(before.bytes) &&
                cell.bytes.length === before.bytes.length && cell.bytes.every((byte, j) => byte === before.bytes[j]));
    });
    if (sameCells) return {state, transaction: null};
    return {state: after, transaction: freeze({before: state, after, affectedOwners: [owner]})};
}
module.exports = {applyOperation};
