"use strict";
const {validateState, unitAt} = require("./model");
const {fail} = require("./util");

function keys(value, expected) {
    if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_RECTANGLE", "Malformed rectangle");
    const own = Reflect.ownKeys(value);
    if (own.length !== expected.length || own.some(key => typeof key !== "string" || !expected.includes(key))) fail("INVALID_RECTANGLE", "Unexpected rectangle fields");
    for (const key of expected) {
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) fail("INVALID_RECTANGLE", "Rectangle fields must be enumerable data properties");
    }
}
function point(state, value) {
    keys(value, ["x", "y"]);
    if (!Number.isInteger(value.x) || !Number.isInteger(value.y) || value.x < 0 || value.x >= state.columns || value.y < 0 || value.y >= state.rows) fail("OUT_OF_BOUNDS", "Rectangle point is outside the grid");
}
function validateRectangle(state, rectangle, profile) {
    validateState(state, profile);
    validateBounds(state, rectangle);
    const {x, y, columns, rows} = rectangle;
    const right = x + columns;
    for (let row = y; row < y + rows; row++) {
        if (unitAt(state, x, row).x !== x || (right < state.columns && unitAt(state, right, row).x < right)) fail("INVALID_RECTANGLE", "Rectangle edge bisects a character");
    }
}
function validateBounds(state, rectangle) {
    keys(rectangle, ["x", "y", "columns", "rows"]);
    const {x, y, columns, rows} = rectangle;
    if (![x, y, columns, rows].every(Number.isInteger) || x < 0 || y < 0 || columns < 1 || rows < 1 || x + columns > state.columns || y + rows > state.rows) fail("INVALID_RECTANGLE", "Rectangle bounds are outside the grid");
}
function expandRectangle(state, anchor, focus, profile) {
    validateState(state, profile);
    point(state, anchor); point(state, focus);
    let left = Math.min(anchor.x, focus.x), right = Math.max(anchor.x, focus.x) + 1;
    const top = Math.min(anchor.y, focus.y), bottom = Math.max(anchor.y, focus.y) + 1;
    let changed;
    do {
        changed = false;
        for (let row = top; row < bottom; row++) {
            if (unitAt(state, left, row).x < left) { left = unitAt(state, left, row).x; changed = true; }
            if (right < state.columns) {
                const unit = unitAt(state, right, row);
                if (unit.x < right) { right = unit.x + unit.width; changed = true; }
            }
        }
    } while (changed);
    return {x: left, y: top, columns: right - left, rows: bottom - top};
}
function validateFootprint(state, footprint, profile) {
    validateState(state, profile);
    keys(footprint, ["x", "y", "columns", "rows", "mask"]);
    const {x, y, columns, rows, mask} = footprint;
    validateBounds(state, {x, y, columns, rows});
    if (!Array.isArray(mask) || Object.getPrototypeOf(mask) !== Array.prototype || mask.length !== columns * rows || Reflect.ownKeys(mask).length !== mask.length + 1) fail("INVALID_RECTANGLE", "Invalid footprint mask");
    const bits = [];
    for (let i = 0; i < mask.length; i++) {
        const descriptor = Object.getOwnPropertyDescriptor(mask, String(i));
        if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value") || typeof descriptor.value !== "boolean") fail("INVALID_RECTANGLE", "Invalid footprint mask entry");
        bits.push(descriptor.value);
    }
    if (!bits.includes(true)) fail("INVALID_RECTANGLE", "Footprint must contain occupied cells");
    for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) if (bits[row * columns + col]) {
        const unit = unitAt(state, x + col, y + row);
        for (let dx = 0; dx < unit.width; dx++) {
            if (unit.x + dx < x || unit.x + dx >= x + columns || !bits[row * columns + unit.x + dx - x]) fail("INVALID_RECTANGLE", "Footprint bisects a character");
        }
    }
}
function createRectangle(state, anchor, focus, profile) {
    validateState(state, profile);
    point(state, anchor);
    point(state, focus);
    const bounds = {
        x: Math.min(anchor.x, focus.x), y: Math.min(anchor.y, focus.y),
        columns: Math.abs(anchor.x - focus.x) + 1, rows: Math.abs(anchor.y - focus.y) + 1
    };
    const rowBounds = [];
    for (let y = bounds.y; y < bounds.y + bounds.rows; y++) {
        let left = bounds.x, right = bounds.x + bounds.columns;
        const leftUnit = unitAt(state, left, y);
        if (leftUnit.x < left) left = leftUnit.x;
        if (right < state.columns) {
            const rightUnit = unitAt(state, right, y);
            if (rightUnit.x < right) right = rightUnit.x + rightUnit.width;
        }
        rowBounds.push({left,right});
    }
    const x = Math.min(...rowBounds.map(row => row.left));
    const right = Math.max(...rowBounds.map(row => row.right));
    const footprint = {x, y: bounds.y, columns: right - x, rows: bounds.rows, mask: []};
    for (const row of rowBounds) for (let col = x; col < right; col++) footprint.mask.push(col >= row.left && col < row.right);
    validateFootprint(state, footprint, profile);
    return {anchor: {x: anchor.x, y: anchor.y}, focus: {x: focus.x, y: focus.y}, bounds, footprint};
}
function validateRectangleContext(state, input, profile) {
    validateState(state, profile);
    const hasFootprint = input && Object.hasOwn(input, "footprint");
    keys(input, hasFootprint ? ["anchor", "focus", "bounds", "footprint"] : ["anchor", "focus", "bounds"]);
    point(state, input.anchor);
    point(state, input.focus);
    validateBounds(state, input.bounds);
    const bounds = input.bounds;
    const right = bounds.x + bounds.columns, bottom = bounds.y + bounds.rows;
    for (const endpoint of [input.anchor, input.focus]) {
        if (endpoint.x < bounds.x || endpoint.x >= right || endpoint.y < bounds.y || endpoint.y >= bottom) fail("INVALID_RECTANGLE", "Bounds must contain both endpoints");
    }
    if (!hasFootprint) {
        validateRectangle(state, bounds, profile);
        return input;
    }
    validateFootprint(state, input.footprint, profile);
    const footprint = input.footprint;
    const footprintRight = footprint.x + footprint.columns;
    // A placement context has the same bounds as its explicit footprint and may
    // contain arbitrary whole-unit holes. A drag/cleared context instead covers
    // every requested cell, with only per-row one-cell horizontal extensions.
    // Never recompute cached shape from content: clearing replaces pairs by spaces.
    if (footprint.x === bounds.x && footprint.y === bounds.y && footprint.columns === bounds.columns && footprint.rows === bounds.rows) return input;
    if (footprint.y !== bounds.y || footprint.rows !== bounds.rows || footprint.x > bounds.x || footprint.x < bounds.x - 1 || footprintRight < right || footprintRight > right + 1) fail("INVALID_RECTANGLE", "Footprint must be the requested box with bounded row extensions");
    for (let y = bounds.y; y < bottom; y++) for (let x = bounds.x; x < right; x++) {
        if (!footprint.mask[(y - footprint.y) * footprint.columns + x - footprint.x]) fail("INVALID_RECTANGLE", "Footprint must cover every requested cell");
    }
    return input;
}
function normalizeRectangle(state, input, profile) {
    if (!input || typeof input !== "object") return null;
    validateRectangleContext(state, input, profile);
    return structuredClone(input);
}
module.exports = {expandRectangle, validateRectangle, createRectangle, normalizeRectangle, validateFootprint, validateRectangleContext};
