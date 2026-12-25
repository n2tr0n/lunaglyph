const {fail, freeze} = require("./util");
const {isProxy} = require("node:util").types;

const GRID_LIMITS = Object.freeze({columns: 300, rows: 1000, cells: 300_000});
const capturedStates = new WeakMap();

function gridContains(x, y, columns = GRID_LIMITS.columns, rows = GRID_LIMITS.rows) {
    return Number.isSafeInteger(x) && x >= 0 && x < columns &&
        Number.isSafeInteger(y) && y >= 0 && y < rows;
}

function validateDimensions(columns, rows) {
    if (!Number.isInteger(columns) || columns < 1 || columns > GRID_LIMITS.columns || !Number.isInteger(rows) || rows < 1 || rows > GRID_LIMITS.rows || columns * rows > GRID_LIMITS.cells) fail("INVALID_STATE", "Invalid grid dimensions");
}

function blankCell(owner) { return {owner, bytes: [32], fg: 7, bg: 0, blink: false}; }

function writtenSpace(bytes, track = true) {
    return track && bytes?.length === 1 && bytes[0] === 32 ? {explicitSpace: true} : {};
}

function sameCellContent(a, b) {
    return a === b || (a.owner === b.owner && a.fg === b.fg && a.bg === b.bg && a.blink === b.blink &&
        (a.bytes === null ? b.bytes === null :
            a.bytes.length === b.bytes?.length && a.bytes.every((byte, i) => byte === b.bytes[i])));
}

function validateState(state, profile, revalidate = false) {
    if (!revalidate && capturedStates.has(state) && (!profile || capturedStates.get(state) === profile)) return;
    validateCells(state, profile);
}

function validateCells(state, profile, previous = null, start = 0, end = state?.cells?.length) {
    if (!state || typeof state !== "object") fail("INVALID_STATE", "Invalid state");
    validateDimensions(state.columns, state.rows);
    if (!Array.isArray(state.cells) || state.cells.length !== state.columns * state.rows) fail("INVALID_STATE", "Incomplete cell grid");
    if (profile && (state.profileId !== profile.id || state.profileHash !== profile.fingerprint)) fail("RESOURCE_MISMATCH", "State mapping profile differs");
    const keys = ["owner", "bytes", "fg", "bg", "blink"];
    const spaceKeys = [...keys, "explicitSpace"];
    for (let i = start; i < end; i++) {
        const cell = state.cells[i];
        if (previous && cell === previous[i] && state.cells[i - 1] === previous[i - 1] &&
            state.cells[i + 1] === previous[i + 1]) continue;
        if (!cell || isProxy(cell) || ![Object.prototype, null].includes(Object.getPrototypeOf(cell))) fail("INVALID_STATE", "Invalid cell schema");
        const fields = Object.hasOwn(cell, "explicitSpace") ? spaceKeys : keys;
        if (Reflect.ownKeys(cell).length !== fields.length ||
            fields.some(key => { const descriptor = Object.getOwnPropertyDescriptor(cell, key); return !descriptor?.enumerable || !Object.hasOwn(descriptor, "value"); })) fail("INVALID_STATE", "Invalid cell schema");
        if (fields === spaceKeys && (cell.explicitSpace !== true || cell.bytes?.length !== 1 || cell.bytes[0] !== 32)) fail("INVALID_STATE", "Invalid explicit space");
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

function propertyValue(object, key) {
    const field = Object.getOwnPropertyDescriptor(object, key);
    if (!field || !Object.hasOwn(field, "value")) fail("INVALID_STATE", "State must contain own data");
    return field.value;
}

function freezeData(value, seen) {
    if (typeof value === "function") fail("INVALID_STATE", "State must contain data only");
    if (!value || typeof value !== "object" || seen.has(value)) return;
    if (isProxy(value) || ![null, Object.prototype, Array.prototype].includes(Object.getPrototypeOf(value))) {
        fail("INVALID_STATE", "State must contain plain records and arrays");
    }
    seen.add(value);
    for (const key of Reflect.ownKeys(value)) freezeData(propertyValue(value, key), seen);
    Object.freeze(value);
}

// A draft can share immutable cells and metadata only with an already
// captured base. A frozen parent supplied by a caller is not proof that
// its descendants are immutable.
function sealState(state, profile, base) {
    if (!base || !capturedStates.has(base) || capturedStates.get(base) !== profile) return captureState(state, profile);
    if (!state || isProxy(state) || Object.getPrototypeOf(state) !== Object.prototype) fail("INVALID_STATE", "Invalid editor draft");
    const cells = propertyValue(state, "cells"), previous = base.cells;
    if (isProxy(cells) || !Array.isArray(cells) || Object.getPrototypeOf(cells) !== Array.prototype ||
        cells.length !== previous.length || Reflect.ownKeys(cells).length !== cells.length + 1) fail("INVALID_STATE", "Invalid draft cells");
    const seen = new WeakSet();
    for (const key of Reflect.ownKeys(state)) {
        if (key === "cells") continue;
        const value = propertyValue(state, key);
        if (!Object.hasOwn(base, key) || value !== base[key]) freezeData(value, seen);
    }
    if (cells !== previous) for (let i = 0; i < cells.length; i++) {
        const cell = propertyValue(cells, i);
        if (cell !== previous[i]) freezeData(cell, seen);
    }
    validateCells(state, profile, base.columns === state.columns && base.rows === state.rows ? previous : null);
    Object.freeze(cells);
    Object.freeze(state);
    capturedStates.set(state, profile);
    return state;
}

// A captured grid is already validated. Construct the new array ourselves
// so only the replaced row needs to be inspected.
function replaceCapturedRow(base, profile, y, row) {
    if (!capturedStates.has(base) || capturedStates.get(base) !== profile ||
        !Number.isInteger(y) || y < 0 || y >= base.rows || isProxy(row) ||
        !Array.isArray(row) || Object.getPrototypeOf(row) !== Array.prototype ||
        row.length !== base.columns || Reflect.ownKeys(row).length !== row.length + 1) fail("INVALID_STATE", "Invalid replacement row");
    const cells = [...base.cells], start = y * base.columns, seen = new WeakSet();
    for (let x = 0; x < base.columns; x++) {
        const cell = propertyValue(row, x);
        if (cell !== cells[start + x]) freezeData(cell, seen);
        cells[start + x] = cell;
    }
    const state = {...base, cells};
    validateCells(state, profile, base.cells, start, start + base.columns);
    Object.freeze(cells);
    Object.freeze(state);
    capturedStates.set(state, profile);
    return state;
}

function captureState(state, profile) {
    if (capturedStates.has(state) && (!profile || capturedStates.get(state) === profile)) return state;
    const copy = structuredClone(state);
    validateCells(copy, profile);
    freezeData(copy, new WeakSet());
    capturedStates.set(copy, profile);
    return copy;
}

function createBlank({columns, rows, profile, rendering}) {
    validateDimensions(columns, rows);
    const state = {
        columns, rows, cells: Array.from({length: columns * rows}, (_, owner) => blankCell(owner)),
        profileId: profile.id, profileHash: profile.fingerprint, rendering: structuredClone(rendering), source: null
    };
    validateCells(state, profile);
    freezeData(state, new WeakSet());
    capturedStates.set(state, profile);
    return state;
}

function unitAt(state, x, y) {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= state.columns || y >= state.rows) fail("OUT_OF_BOUNDS", "Position outside grid");
    const i = state.cells[y * state.columns + x].owner;
    const cell = state.cells[i];
    return freeze({x: i % state.columns, y: Math.floor(i / state.columns), width: cell.bytes.length,
        bytes: [...cell.bytes], attrs: state.cells.slice(i, i + cell.bytes.length).map(c => ({fg: c.fg, bg: c.bg, blink: c.blink}))});
}

module.exports = {GRID_LIMITS, gridContains, validateDimensions, blankCell, writtenSpace, sameCellContent, createBlank, validateState, captureState, sealState, replaceCapturedRow, unitAt};
