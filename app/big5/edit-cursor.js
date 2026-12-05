"use strict";
const {validateState, captureState, unitAt} = require("./model");
const {fail, freeze} = require("./util");
const {validateRectangleContext, normalizeRectangle} = require("./selection");

function ownKeys(value, keys, required = keys, code = "INVALID_CONTEXT") {
    if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail(code, "Malformed editor context");
    for (const key of Reflect.ownKeys(value)) {
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (typeof key !== "string" || !keys.includes(key) || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) fail(code, "Context fields must be enumerable data properties");
    }
    if (required.some(key => !Object.hasOwn(value, key))) fail(code, "Missing context field");
}
function resolve(state, x, y) { return unitAt(state, x, y); }
function validateRectangleInput(state, rectangle, profile) {
    if (rectangle === null) return;
    try { validateRectangleContext(state, rectangle, profile); }
    catch { fail("INVALID_CONTEXT", "Invalid rectangle context"); }
}
function validateEditorSnapshot(snapshot, profile, revalidateState = false) {
    ownKeys(snapshot, ["state", "cursor", "selection", "rectangle"], ["state", "cursor", "selection"]);
    validateState(snapshot.state, profile, revalidateState);
    ownKeys(snapshot.cursor, ["x", "y", "preferredX"]);
    ownKeys(snapshot.selection, ["x", "y", "half"]);
    const {columns, rows} = snapshot.state;
    for (const point of [snapshot.cursor, snapshot.selection]) {
        if (!Number.isInteger(point.x) || !Number.isInteger(point.y) || point.x < 0 || point.x >= columns || point.y < 0 || point.y >= rows || resolve(snapshot.state, point.x, point.y).x !== point.x) fail("INVALID_CONTEXT", "Context position must be a unit owner");
    }
    if (!Number.isInteger(snapshot.cursor.preferredX) || snapshot.cursor.preferredX < 0 || snapshot.cursor.preferredX >= columns) fail("INVALID_CONTEXT", "Invalid preferred column");
    if (![0, 1].includes(snapshot.selection.half) || (snapshot.selection.half === 1 && resolve(snapshot.state, snapshot.selection.x, snapshot.selection.y).width !== 2)) fail("INVALID_CONTEXT", "Invalid selected half");
    if (Object.hasOwn(snapshot, "rectangle") && snapshot.rectangle !== null) {
        validateRectangleInput(snapshot.state, snapshot.rectangle, profile);
    }
    return snapshot;
}
function copyEditorContext(snapshot, state = snapshot.state) {
    const {cursor, selection, rectangle} = snapshot;
    return {state, cursor: {...cursor}, selection: {...selection},
        ...(Object.hasOwn(snapshot, "rectangle") ? {rectangle: structuredClone(rectangle)} : {})};
}
function createEditorSnapshot(state, point = {}, profile, rectangle = null) {
    if (arguments.length < 2) point = {};
    ownKeys(point, ["x", "y"], []);
    for (const key of ["x", "y"]) if (Object.hasOwn(point, key) && !Number.isInteger(point[key])) fail("INVALID_CONTEXT", "Pointer coordinates must be integers");
    validateState(state, profile);
    let rectangleCopy = null;
    if (rectangle !== null) {
        try {
            rectangleCopy = normalizeRectangle(state, rectangle, profile);
            if (rectangleCopy === null) fail("INVALID_CONTEXT", "Invalid rectangle context");
        } catch { fail("INVALID_CONTEXT", "Invalid rectangle context"); }
    }
    let copy;
    try { copy = captureState(state, profile); } catch { fail("INVALID_STATE", "State cannot be safely cloned"); }
    const x = point.x ?? 0, y = point.y ?? 0;
    const unit = resolve(copy, x, y);
    const snapshot = {state: copy, cursor: {x: unit.x, y: unit.y, preferredX: x}, selection: {x: unit.x, y: unit.y, half: 0}, rectangle: rectangleCopy};
    validateEditorSnapshot(snapshot, profile);
    return freeze(snapshot);
}
function moveCursor(snapshot, action, profile) {
    validateEditorSnapshot(snapshot, profile);
    ownKeys(action, ["type", "x", "y"], ["type"], "INVALID_ACTION");
    if (!["left", "right", "up", "down", "home", "end", "point"].includes(action.type)) fail("INVALID_ACTION", "Unknown cursor action");
    if (action.type === "point") {
        if (!Object.hasOwn(action, "x") || !Object.hasOwn(action, "y") || !Number.isInteger(action.x) || !Number.isInteger(action.y)) fail("INVALID_ACTION", "Pointer action requires integer coordinates");
    } else if (Object.hasOwn(action, "x") || Object.hasOwn(action, "y")) fail("INVALID_ACTION", "Coordinates are only valid for pointer actions");
    const state = snapshot.state, {columns, rows} = state;
    let {x, y, preferredX} = snapshot.cursor;
    if (action.type === "point") {
        const unit = resolve(state, action.x, action.y); x = unit.x; y = unit.y; preferredX = action.x;
    } else if (action.type === "left" || action.type === "right") {
        const unit = resolve(state, x, y);
        const target = action.type === "left" ? x - 1 : x + unit.width;
        if (target >= 0 && target < columns) x = resolve(state, target, y).x;
        preferredX = x;
    } else if (action.type === "home" || action.type === "end") {
        x = action.type === "home" ? 0 : resolve(state, columns - 1, y).x;
        preferredX = x;
    } else {
        const targetY = y + (action.type === "up" ? -1 : 1);
        if (targetY >= 0 && targetY < rows) { y = targetY; x = resolve(state, Math.min(preferredX, columns - 1), y).x; }
    }
    return freeze({state: captureState(state, profile), cursor: {x, y, preferredX}, selection: {x, y, half: 0}, rectangle: snapshot.rectangle === undefined ? null : structuredClone(snapshot.rectangle)});
}
module.exports = {createEditorSnapshot, validateEditorSnapshot, copyEditorContext, moveCursor};
