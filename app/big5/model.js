const {fail, freeze} = require("./util");
const {isProxy} = require("node:util").types;

const GRID_LIMITS = Object.freeze({columns: 80, rows: 300, cells: 24000});

function validateDimensions(columns, rows) {
    if (!Number.isInteger(columns) || columns < 1 || columns > GRID_LIMITS.columns || !Number.isInteger(rows) || rows < 1 || rows > GRID_LIMITS.rows || columns * rows > GRID_LIMITS.cells) fail("INVALID_STATE", "Invalid grid dimensions");
}

function blankCell(owner) { return {owner, bytes: [32], fg: 7, bg: 0, blink: false}; }

function validateState(state, profile) {
    if (!state || typeof state !== "object") fail("INVALID_STATE", "Invalid state");
    validateDimensions(state.columns, state.rows);
    if (!Array.isArray(state.cells) || state.cells.length !== state.columns * state.rows) fail("INVALID_STATE", "Incomplete cell grid");
    if (profile && (state.profileId !== profile.id || state.profileHash !== profile.fingerprint)) fail("RESOURCE_MISMATCH", "State mapping profile differs");
    for (let i = 0; i < state.cells.length; i++) {
        const cell = state.cells[i];
        const keys = ["owner", "bytes", "fg", "bg", "blink"];
        if (!cell || isProxy(cell) || ![Object.prototype, null].includes(Object.getPrototypeOf(cell)) || Reflect.ownKeys(cell).length !== keys.length ||
            keys.some(key => { const descriptor = Object.getOwnPropertyDescriptor(cell, key); return !descriptor?.enumerable || !Object.hasOwn(descriptor, "value"); })) fail("INVALID_STATE", "Invalid cell schema");
        if (!cell || !Number.isInteger(cell.owner) || cell.owner < 0 || cell.owner > i ||
            !Number.isInteger(cell.fg) || cell.fg < 0 || cell.fg > 15 || !Number.isInteger(cell.bg) || cell.bg < 0 || cell.bg > 7 || typeof cell.blink !== "boolean") fail("INVALID_STATE", "Invalid cell or attributes");
        if (cell.owner === i) {
            if (!Array.isArray(cell.bytes) || ![1, 2].includes(cell.bytes.length) || cell.bytes.some(b => !Number.isInteger(b) || b < 0 || b > 255)) fail("INVALID_STATE", "Invalid unit bytes");
            const bytes = cell.bytes;
            const valid = bytes.length === 1 ? bytes[0] >= 32 && bytes[0] <= 126 :
                bytes[0] >= 0x81 && bytes[0] <= 0xfe && ((bytes[1] >= 0x40 && bytes[1] <= 0x7e) || (bytes[1] >= 0xa1 && bytes[1] <= 0xfe));
            if (!valid || (profile && !profile.lookup(bytes))) fail("INVALID_STATE", "Unsupported unit bytes");
            if (bytes.length === 2 && (i % state.columns === state.columns - 1 || state.cells[i + 1]?.owner !== i || state.cells[i + 1]?.bytes !== null)) fail("INVALID_STATE", "Missing continuation or row-crossing unit");
        } else {
            if (cell.owner !== i - 1 || cell.bytes !== null || state.cells[cell.owner]?.owner !== cell.owner || state.cells[cell.owner]?.bytes?.length !== 2 || Math.floor(i / state.columns) !== Math.floor(cell.owner / state.columns)) fail("INVALID_STATE", "Orphan continuation");
        }
    }
}

function createBlank({columns, rows, profile, rendering}) {
    validateDimensions(columns, rows);
    const state = {
        columns, rows, cells: Array.from({length: columns * rows}, (_, owner) => blankCell(owner)),
        profileId: profile.id, profileHash: profile.fingerprint, rendering: structuredClone(rendering), source: null
    };
    validateState(state, profile);
    return freeze(state);
}

function unitAt(state, x, y) {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= state.columns || y >= state.rows) fail("OUT_OF_BOUNDS", "Position outside grid");
    const i = state.cells[y * state.columns + x].owner;
    const cell = state.cells[i];
    return freeze({x: i % state.columns, y: Math.floor(i / state.columns), width: cell.bytes.length,
        bytes: [...cell.bytes], attrs: state.cells.slice(i, i + cell.bytes.length).map(c => ({fg: c.fg, bg: c.bg, blink: c.blink}))});
}

module.exports = {GRID_LIMITS, validateDimensions, blankCell, createBlank, validateState, unitAt};
