"use strict";
const {fail} = require("./util");
const {GRID_LIMITS} = require("./model");

// The planner and clipboard boundary share this bounded validation/copy authority.
// Null profile performs structural transport validation only, not mapping validation.
function copyBlock(input, profile = null, code = "INVALID_BLOCK", legacyVersion = null, cellLimit = GRID_LIMITS.cells) {
    if (![null, 1, 2].includes(legacyVersion)) fail(code, "Invalid legacy block version");
    const seen = new WeakSet();
    function visit(value) {
        if (seen.has(value)) fail(code, "Block data must not contain cycles or shared mutable records");
        seen.add(value);
    }
    function record(value, fields) {
        if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail(code, "Block records must be plain objects");
        visit(value);
        const own = Reflect.ownKeys(value);
        if (own.length !== fields.length || own.some(key => !fields.includes(key))) fail(code, "Unexpected block fields");
        const out = {};
        for (const key of fields) {
            const d = Object.getOwnPropertyDescriptor(value, key);
            if (!d || !d.enumerable || !Object.hasOwn(d, "value")) fail(code, "Block fields must be enumerable data properties");
            out[key] = d.value;
        }
        return out;
    }
    function array(value, length) {
        if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype || value.length !== length) fail(code, "Invalid block array length or prototype");
        visit(value);
        const own = Reflect.ownKeys(value);
        if (own.length !== length + 1) fail(code, "Block arrays cannot have extra or missing entries");
        for (const key of own) {
            if (key === "length") continue;
            const d = Object.getOwnPropertyDescriptor(value, key);
            if (typeof key !== "string" || !/^(0|[1-9]\d*)$/.test(key) || Number(key) >= length || !d.enumerable || !Object.hasOwn(d, "value")) fail(code, "Invalid block array entry");
        }
        return Array.from({length}, (_, i) => Object.getOwnPropertyDescriptor(value, String(i)).value);
    }
    const canonical = input && Object.hasOwn(input, "reference");
    const block = record(input, canonical ? ["columns", "rows", "profileId", "profileHash", "reference", "cells"] : ["columns", "rows", "profileId", "profileHash", "cells"]);
    if (!canonical) block.reference = {x: 0, y: 0};
    if (!Number.isInteger(block.columns) || block.columns < 1 || block.columns > GRID_LIMITS.columns ||
        !Number.isInteger(block.rows) || block.rows < 1 || block.rows > GRID_LIMITS.rows ||
        typeof block.profileId !== "string" || !block.profileId || typeof block.profileHash !== "string" || !/^[a-f0-9]{64}$/.test(block.profileHash) ||
        (profile && (block.profileId !== profile.id || block.profileHash !== profile.fingerprint))) fail(code, "Invalid block dimensions or profile");
    if (block.columns * block.rows > cellLimit) fail("CLIPBOARD_TOO_LARGE", "Clipboard block exceeds 24,000 cells");
    block.reference = record(block.reference, ["x", "y"]);
    const {x, y} = block.reference;
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= block.columns || y >= block.rows) fail(code, "Invalid block reference");
    block.cells = array(block.cells, block.columns * block.rows).map(value => {
        if (value === null) {
            if (!canonical) fail(code, "Legacy blocks must be dense");
            return null;
        }
        const markedSpace = legacyVersion === null && value && Object.hasOwn(value, "explicitSpace");
        const cell = record(value, ["owner", "bytes", "fg", "bg", ...(legacyVersion === null ? ["blink"] : []),
            ...(markedSpace ? ["explicitSpace"] : [])]);
        if (legacyVersion !== null) cell.blink = false;
        if (typeof cell.blink !== "boolean") fail(code, "Invalid block blink attribute");
        if (!Number.isInteger(cell.owner) || !Number.isInteger(cell.fg) || cell.fg < 0 || cell.fg > 15 || !Number.isInteger(cell.bg) || cell.bg < 0 || cell.bg > 7) fail(code, "Invalid block attributes or owner");
        if (cell.bytes !== null) {
            if (!Array.isArray(cell.bytes) || ![1, 2].includes(cell.bytes.length)) fail(code, "Invalid block byte length");
            cell.bytes = array(cell.bytes, cell.bytes.length);
            if (cell.bytes.some(byte => !Number.isInteger(byte) || byte < 0 || byte > 255)) fail(code, "Invalid block byte");
        }
        if (markedSpace && (cell.explicitSpace !== true || cell.bytes?.length !== 1 || cell.bytes[0] !== 32)) fail(code, "Invalid explicit space");
        return cell;
    });
    for (let i = 0; i < block.cells.length; i++) {
        const cell = block.cells[i];
        if (cell === null) continue;
        if (cell.owner === i) {
            if (cell.bytes === null || (cell.bytes.length === 2 && (i % block.columns === block.columns - 1 || block.cells[i + 1]?.owner !== i || block.cells[i + 1]?.bytes !== null))) fail(code, "Invalid block owner");
        } else if (cell.owner !== i - 1 || cell.bytes !== null || block.cells[i - 1]?.owner !== i - 1 || block.cells[i - 1]?.bytes?.length !== 2 || Math.floor(i / block.columns) !== Math.floor(cell.owner / block.columns)) fail(code, "Invalid block continuation");
        if (cell.bytes && cell.bytes.length===2 && block.cells[i+1]===null) fail(code,"Half-selected block unit");
        if (cell.bytes===null && block.cells[i-1]===null) fail(code,"Orphan block continuation");
    }
    // No lookup or caller traversal until the complete allowed shape is validated.
    if (profile) for (const cell of block.cells) if (cell?.bytes && !profile.lookup(cell.bytes)) fail(code, "Unsupported block bytes");
    if (!canonical) delete block.reference;
    return block;
}
module.exports = {copyBlock};
