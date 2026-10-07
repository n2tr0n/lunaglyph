const {unitAt, validateState} = require("./model");
const {fail, freeze} = require("./util");

function deeplyFrozen(value) {
    return !value || typeof value !== "object" || (Object.isFrozen(value) && Object.values(value).every(deeplyFrozen));
}

function applyOperation(state, op, profile) {
    validateState(state, profile);
    // Public callers may supply a deserialized mutable state. Never freeze it or
    // keep its nested references in transactions; core-created snapshots are reused.
    if (!deeplyFrozen(state)) state = freeze(structuredClone(state));
    if (!op || !["place", "replace", "colors"].includes(op.type)) fail("UNSUPPORTED_OPERATION", "Operation is outside this experiment");
    const unit = unitAt(state, op.x, op.y);
    const after = structuredClone(state);
    let owner = unit.y * state.columns + unit.x;
    if (op.type === "colors") {
        if (!["whole", "left", "right"].includes(op.target) || (op.target !== "whole" && unit.width !== 2) || (op.fg === undefined && op.bg === undefined)) fail("INVALID_OPERATION", "Invalid colour target");
        const halves = op.target === "whole" ? Array.from({length: unit.width}, (_, i) => i) : [op.target === "left" ? 0 : 1];
        for (const half of halves) {
            if (op.fg !== undefined) after.cells[owner + half].fg = op.fg;
            if (op.bg !== undefined) after.cells[owner + half].bg = op.bg;
        }
    } else {
        const entry = profile.lookup(op.bytes);
        if (!entry) fail("UNSUPPORTED_CHARACTER", "Character is outside selected profile");
        if (op.type === "replace") {
            if (entry.width !== unit.width) fail("WIDTH_MISMATCH", "Replacement must have the same cell width");
            after.cells[owner].bytes = [...entry.bytes];
        } else {
            owner = op.y * state.columns + op.x;
            if (op.x + entry.width > state.columns) fail("OUT_OF_BOUNDS", "Placement would cross row boundary");
            for (let i = 0; i < entry.width; i++) {
                const cell = state.cells[owner + i];
                if (cell.owner !== owner + i || cell.bytes?.length !== 1 || cell.bytes[0] !== 32) fail("OCCUPIED_CELL", "Placement requires consecutive spaces");
            }
            const attrs = op.attrs === undefined ? Array.from({length: entry.width}, () => ({fg: 7, bg: 0})) : op.attrs;
            if (!Array.isArray(attrs) || attrs.length !== entry.width || Array.from(attrs).some(a => !a || typeof a !== "object")) fail("INVALID_OPERATION", "Placement needs one colour pair per cell");
            for (let i = 0; i < entry.width; i++) after.cells[owner + i] = {owner, bytes: i === 0 ? [...entry.bytes] : null, fg: attrs[i].fg, bg: attrs[i].bg};
        }
    }
    validateState(after, profile);
    const sameCells = after.cells.every((cell, i) => {
        const before = state.cells[i];
        return cell.owner === before.owner && cell.fg === before.fg && cell.bg === before.bg &&
            (cell.bytes === null ? before.bytes === null : Array.isArray(before.bytes) &&
                cell.bytes.length === before.bytes.length && cell.bytes.every((byte, j) => byte === before.bytes[j]));
    });
    if (sameCells) return {state, transaction: null};
    freeze(after);
    return {state: after, transaction: freeze({before: state, after, affectedOwners: [owner]})};
}
module.exports = {applyOperation};
