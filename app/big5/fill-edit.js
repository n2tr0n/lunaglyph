"use strict";
const {types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {validateEditorSnapshot} = require("./edit-cursor");

function captureFillInput(command) {
    const keys = ["type", "x", "y", "bg", "documentEpoch", "profileHash"];
    if (!command || typeof command !== "object" || isProxy(command) || ![Object.prototype, null].includes(Object.getPrototypeOf(command))) fail("INVALID_COMMAND", "Fill requires an own-data click");
    const fields = Object.getOwnPropertyDescriptors(command);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_COMMAND", "Fill fields must be own data without extras");
    const value = Object.fromEntries(keys.map(key => [key, fields[key].value]));
    if (value.type !== "fillColor" || !Number.isSafeInteger(value.x) || value.x < 0 || value.x >= 80 ||
        !Number.isSafeInteger(value.y) || value.y < 0 || value.y >= 300 || !Number.isInteger(value.bg) || value.bg < 0 || value.bg > 7 ||
        !Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[a-f0-9]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid Fill click");
    return freeze(value);
}

function planFill(before, request, profile) {
    validateEditorSnapshot(before, profile);
    if (before.rectangle) fail("RECTANGLE_ACTIVE", "Deselect before filling");
    const click = captureFillInput(request), {state} = before, {columns, rows, cells} = state;
    if (click.profileHash !== state.profileHash) fail("STALE_INPUT", "Fill belongs to other resources");
    if (click.x >= columns || click.y >= rows) fail("OUT_OF_BOUNDS", "Fill seed outside artwork");
    const seed = cells[click.y * columns + click.x].owner, color = cells[seed].bg;
    function eligible(owner) {
        const first = cells[owner], width = first.bytes.length;
        if (first.bg !== color) return false;
        if (width === 1 && first.bytes[0] === 32) return true;
        for (let i = owner; i < owner + width; i++) if (cells[i].fg !== cells[i].bg || cells[i].bg !== color) return false;
        return true;
    }
    const refused = !eligible(seed);
    if (refused || click.bg === color) return freeze({snapshot: structuredClone(before), transaction: null, diagnostics: [], refused});
    // One candidate clone; traversal always reads the original cells, never the
    // candidate colours. Each owner enters this bounded queue at most once.
    const after = structuredClone(before), visited = new Uint8Array(cells.length), queue = [];
    function visit(index) {
        const owner = cells[index].owner;
        if (visited[owner]) return;
        visited[owner] = 1;
        if (eligible(owner)) queue.push(owner);
    }
    visit(seed);
    for (let head = 0; head < queue.length; head++) {
        const owner = queue[head], width = cells[owner].bytes.length, space = width === 1 && cells[owner].bytes[0] === 32;
        for (let i = owner; i < owner + width; i++) {
            after.state.cells[i].bg = click.bg;
            if (!space) after.state.cells[i].fg = click.bg;
            const x = i % columns;
            if (x > 0) visit(i - 1);
            if (x + 1 < columns) visit(i + 1);
            if (i >= columns) visit(i - columns);
            if (i + columns < cells.length) visit(i + columns);
        }
    }
    validateEditorSnapshot(after, profile);
    return freeze({snapshot: after, transaction: {before: structuredClone(before), after}, diagnostics: [], refused: false});
}
module.exports = {captureFillInput, planFill};
