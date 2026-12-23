"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail, freeze} = require("./util");
const {validateEditorSnapshot, copyEditorContext} = require("./edit-cursor");
const {buildRow} = require("./row-edit");
const {captureState, sealState, replaceCapturedRow} = require("./model");
const {characterAttrs} = require("./colour-selection");
const {isRetiredPrivatePair} = require("./supplement-policy");

function object(value, allowed, code = "INVALID_EDIT") {
    if (!value || typeof value !== "object" || Array.isArray(value) || Reflect.ownKeys(value).some(k => typeof k !== "string" || !allowed.includes(k))) fail(code, "Malformed text edit");
}
function array(value) {
    if (!Array.isArray(value) || Reflect.ownKeys(value).some(k => k !== "length" && (!/^(0|[1-9]\d*)$/.test(String(k)) || Number(k) >= value.length))) fail("INVALID_EDIT", "Malformed token list");
    for (let i = 0; i < value.length; i++) if (!Object.hasOwn(value, i)) fail("INVALID_EDIT", "Sparse token list");
}
function attrs(command) {
    if (!Number.isInteger(command.fg) || command.fg < 0 || command.fg > 15 || !Number.isInteger(command.bg) || command.bg < 0 || command.bg > 15) fail("INVALID_EDIT", "Invalid text colours");
}
function validateToken(token, profile) {
    object(token, ["bytes", "original", "index", "break"]);
    if (token.break === true) {
        if (Reflect.ownKeys(token).length !== 1) fail("INVALID_EDIT", "Malformed row break");
        return {break: true};
    }
    if (Object.hasOwn(token, "break")) fail("INVALID_EDIT", "Malformed row break");
    if (!Object.hasOwn(token, "bytes")) fail("INVALID_EDIT", "Missing encoded bytes");
    array(token.bytes);
    if (![1, 2].includes(token.bytes.length)) fail("INVALID_EDIT", "Invalid encoded unit");
    for (const b of token.bytes) if (!Number.isInteger(b) || b < 0 || b > 255) fail("INVALID_EDIT", "Invalid encoded unit");
    const bytes = [...token.bytes];
    const valid = bytes.length === 1 ? bytes[0] >= 32 && bytes[0] <= 126 : bytes[0] >= 0x81 && bytes[0] <= 0xfe && ((bytes[1] >= 0x40 && bytes[1] <= 0x7e) || (bytes[1] >= 0xa1 && bytes[1] <= 0xfe));
    const entry = valid && profile.lookup(bytes);
    if (!entry) fail("INVALID_EDIT", "Unsupported encoded unit");
    if (isRetiredPrivatePair(entry)) fail("MISSING_GLYPH", "Retired character is import-only");
    const annotated = Object.hasOwn(token, "original") || Object.hasOwn(token, "index");
    if (annotated && (!Object.hasOwn(token, "original") || !Object.hasOwn(token, "index") || bytes.length !== 1 || bytes[0] !== 63 || typeof token.original !== "string" || !token.original.length || !Number.isInteger(token.index) || token.index < 0)) fail("INVALID_EDIT", "Invalid substitution annotation");
    return {bytes, ...(annotated ? {original: token.original, index: token.index} : {})};
}
function planTextEdit(snapshot, command, profile) {
    validateEditorSnapshot(snapshot, profile);
    object(command, ["type", "mode", "bytes", "tokens", "fg", "bg", "originalText"]);
    if (!Object.hasOwn(command, "type") || !["type", "paste", "delete", "backspace", "enter"].includes(command.type)) fail("INVALID_EDIT", "Unknown text edit");
    attrs(command);
    const colors = characterAttrs({fg:command.fg, bg:command.bg});
    if (Object.hasOwn(command, "originalText") && typeof command.originalText !== "string") fail("INVALID_EDIT", "Invalid original text");
    const mode = Object.hasOwn(command, "mode") ? command.mode : "overwrite";
    if (!(["overwrite", "insert"].includes(mode)) || (command.type !== "type" && command.type !== "paste" && Object.hasOwn(command, "mode"))) fail("INVALID_EDIT", "Invalid edit mode");
    let tokens = [];
    if (command.type === "type") {
        if (Object.hasOwn(command, "tokens") || Object.hasOwn(command, "originalText")) fail("INVALID_EDIT", "Malformed typing command");
        tokens = [validateToken({bytes: command.bytes}, profile)];
    } else if (command.type === "paste") {
        if (Object.hasOwn(command, "bytes") || !Object.hasOwn(command, "tokens")) fail("INVALID_EDIT", "Malformed paste command");
        array(command.tokens);
        tokens = command.tokens.map(token => validateToken(token, profile));
    } else if (["delete", "backspace", "enter"].includes(command.type)) {
        if (["bytes", "tokens", "originalText"].some(k => Object.hasOwn(command, k))) fail("INVALID_EDIT", "Malformed command");
    }
    const base = captureState(snapshot.state, profile), {columns, rows} = base;
    const state = {...base, cells: base.cells};
    const diagnostics = [];
    const typedSpaces = [];
    let x = snapshot.cursor.x, y = snapshot.cursor.y, typedRow = null;
    const apply = (op, px, py, bytes) => {
        const {fresh, start} = buildRow(state, {type: op, x: px, y: py, ...(bytes ? {bytes} : {}), ...colors}, profile);
        if (!fresh) return;
        if (command.type === "type") typedRow = fresh;
        else {
            if (state.cells === base.cells) state.cells = [...base.cells];
            state.cells.splice(start, columns, ...fresh);
        }
        if (bytes?.[0] === 32 && !fresh[px].explicitSpace) typedSpaces.push(start + px);
    };
    if (command.type === "type" || command.type === "paste") {
        let ended = false;
        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
            if (token.break) {
                if (y + 1 >= rows) { diagnostics.push({code: "BOTTOM_TRUNCATION", tokenIndex: i, x, y}); ended = true; continue; }
                y++; x = 0; continue;
            }
            if (token.original !== undefined) diagnostics.push({code: "SUBSTITUTED_INPUT", tokenIndex: token.index, original: token.original, x: Math.min(x, columns - 1), y});
            if (ended) { diagnostics.push({code: "BOTTOM_TRUNCATION", tokenIndex: i, x, y}); continue; }
            if (x >= columns) { diagnostics.push({code: "ROW_END", tokenIndex: i, x: columns - 1, y}); continue; }
            if (token.bytes.length === 2 && x === columns - 1) { diagnostics.push({code: "CHARACTER_WONT_FIT", ...(command.type === "paste" ? {tokenIndex: i} : {}), x, y}); continue; }
            apply(mode, x, y, token.bytes);
            x += token.bytes.length;
        }
        if (command.type === "type" && diagnostics.some(d => d.code === "CHARACTER_WONT_FIT")) {
            const unchanged = freeze({...copyEditorContext(snapshot, base), rectangle: snapshot.rectangle == null ? null : structuredClone(snapshot.rectangle)});
            return freeze({snapshot: unchanged, transaction: null, diagnostics: freeze(diagnostics)});
        }
    } else if (command.type === "enter") {
        if (y + 1 < rows) { y++; x = 0; } else diagnostics.push({code: "BOTTOM_TRUNCATION", x, y});
    } else if (command.type === "delete") {
        const owner = state.cells[y * columns + x].owner - y * columns;
        apply("delete", owner, y);
        x = Math.min(owner, columns - 1);
    } else if (command.type === "backspace") {
        if (x > 0) {
            const prev = state.cells[y * columns + x - 1].owner - y * columns;
            apply("delete", prev, y);
            x = prev;
        }
    }
    let finalX = Math.min(x, columns - 1);
    const rowStart = y * columns;
    finalX = (typedRow?.[finalX] ?? state.cells[rowStart + finalX]).owner - rowStart;
    const changed = typedRow ? typedRow.some((cell, i) => cell !== base.cells[rowStart + i]) :
        state.cells !== base.cells && !isDeepStrictEqual(base.cells, state.cells);
    // A same-space overwrite on an earlier row is a no-op on its own. If the
    // input did change the artwork, keep all the literal spaces in that input.
    if (changed) {
        const cells = typedRow || state.cells;
        for (const index of typedSpaces) {
            const i = typedRow ? index - rowStart : index;
            cells[i] = {...cells[i], explicitSpace: true};
        }
    }
    const edited = !changed ? base : typedRow ? replaceCapturedRow(base, profile, y, typedRow) : sealState(state, profile, base);
    let next = freeze({state: edited, cursor: {x: finalX, y, preferredX: finalX}, selection: {x: finalX, y, half: 0}, rectangle: null});
    if (!changed) next = freeze({...next, rectangle: snapshot.rectangle == null ? null : structuredClone(snapshot.rectangle)});
    const before = changed ? freeze(copyEditorContext(snapshot, base)) : null;
    const result = {snapshot: next, transaction: changed ? freeze({before, after: next}) : null, diagnostics: freeze(diagnostics)};
    if (Object.hasOwn(command, "originalText")) result.originalText = command.originalText;
    return freeze(result);
}
module.exports = {planTextEdit};
