"use strict";
const {prepareTextInput} = require("./text-input");
const {fail} = require("./util");
const {copyBlock} = require("./block");
const {GRID_LIMITS, writtenSpace} = require("./model");
const {characterAttrs, cleanupAttrs} = require("./colour-selection");
const {FORMAT, VERSION, MAX_JSON, MAX_TEXT, MAX_HTML, MAX_TRANSFER_CELLS, dataRecord, captureRepresentations, parseEnvelope, requireCellBlock} = require("./clipboard-envelope");
function blockText(block, profile) {
    const rows = [];
    for (let y = 0; y < block.rows; y++) {
        let row = "";
        for (let x = 0; x < block.columns; x++) {
            const cell = block.cells[y * block.columns + x];
            if (cell === null) row += " ";
            else if (cell.owner === y * block.columns + x) row += profile.lookup(cell.bytes).unicode;
        }
        rows.push(row);
    }
    return rows.join("\n");
}
function encodeClipboard(input, profile, {cell = false} = {}) {
    // Validate before touching caller fields: legacy dense callers still exist
    // until live shape activation, but every new transport emits canonical v3.
    let block = copyBlock(input, profile, "INVALID_CLIPBOARD", null, MAX_TRANSFER_CELLS);
    if (!Object.hasOwn(block, "reference")) {
        block = copyBlock({...block, reference: {x: 0, y: 0}}, profile, "INVALID_CLIPBOARD");
    }
    if (cell) requireCellBlock(block);
    const json = JSON.stringify({format: FORMAT, version: VERSION, block});
    if (Buffer.byteLength(json, "utf8") > MAX_JSON) fail("CLIPBOARD_TOO_LARGE", "Clipboard metadata exceeds limit");
    const text = blockText(block, profile);
    if (Buffer.byteLength(text, "utf8") > MAX_TEXT) fail("CLIPBOARD_TOO_LARGE", "Clipboard text exceeds limit");
    const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    // Keep the normal block envelope so older editors can paste this as a block.
    const intent = cell ? ' data-moeb5-intent="cell"' : "";
    const html = `<div data-moeb5-clipboard="${Buffer.from(json, "utf8").toString("base64")}"${intent}>${escaped}</div>`;
    if (Buffer.byteLength(html, "utf8") > MAX_HTML) fail("CLIPBOARD_TOO_LARGE", "Clipboard HTML exceeds limit");
    return {text, html};
}
function externalRows(text) {
    const lines = [];
    let start = 0, scalars = 0, widest = 1;
    for (let i = 0; i < text.length; i++) {
        const point = text.codePointAt(i);
        if (point === 10) {
            lines.push(text.slice(start, i)); start = i + 1; scalars = 0;
            if (lines.length >= GRID_LIMITS.rows) fail("CLIPBOARD_TOO_LARGE", "External text exceeds row limit");
        } else if (point === 13 && text[i + 1] === "\n") {
            lines.push(text.slice(start, i)); start = i + 2; scalars = 0; i++;
            if (lines.length >= GRID_LIMITS.rows) fail("CLIPBOARD_TOO_LARGE", "External text exceeds row limit");
        } else {
            if (point <= 0x1f || (point >= 0x7f && point <= 0x9f)) fail("INVALID_TEXT_INPUT", "External text contains control characters");
            if (++scalars > GRID_LIMITS.columns) fail("CLIPBOARD_TOO_LARGE", "External text exceeds column limit");
            widest = Math.max(widest, scalars);
            if (point > 0xffff) i++;
        }
    }
    lines.push(text.slice(start));
    if (widest * lines.length > MAX_TRANSFER_CELLS) fail("CLIPBOARD_TOO_LARGE", "Clipboard block exceeds 24,000 cells");
    return lines;
}
function decodeClipboard(input, profile, typingColors) {
    const {text, html} = captureRepresentations(input);
    const payload = parseEnvelope(html, profile);
    if (payload) {
        if (text !== blockText(payload.block, profile)) fail("INVALID_CLIPBOARD", "Clipboard text and metadata differ");
        return {block: payload.block, diagnostics: [], ...(payload.cell ? {cell: true} : {})};
    }
    if (text === "") return null;
    const {fg, bg} = dataRecord(typingColors, ["fg", "bg"]);
    if (!Number.isInteger(fg) || fg < 0 || fg > 15 || !Number.isInteger(bg) || bg < 0 || bg > 15) fail("INVALID_CLIPBOARD", "Invalid typing colours");
    const authored = characterAttrs({fg,bg}), padding = cleanupAttrs({fg,bg});
    const lines = externalRows(text), prepared = [];
    let columns = 1;
    for (const line of lines) {
        const tokens = [];
        let width = 0;
        // Row scalars are bounded before conversion; stop at the first cell overflow.
        for (const scalar of line) {
            const token = prepareTextInput(scalar, profile).tokens[0];
            width += token.bytes.length;
            if (width > GRID_LIMITS.columns) fail("CLIPBOARD_TOO_LARGE", "External text exceeds column limit");
            tokens.push(token.original === undefined ? token : {...token, index: tokens.length});
        }
        columns = Math.max(columns, width); prepared.push(tokens);
        if (columns * lines.length > MAX_TRANSFER_CELLS) fail("CLIPBOARD_TOO_LARGE", "Clipboard block exceeds 24,000 cells");
    }
    const cells = [], diagnostics = [], rows = lines.length;
    prepared.forEach((tokens, y) => {
        let x = 0;
        for (const token of tokens) {
            const owner = y * columns + x;
            cells.push({owner, bytes: [...token.bytes], ...authored, ...writtenSpace(token.bytes)});
            if (token.bytes.length === 2) cells.push({owner, bytes: null, ...authored});
            if (token.original !== undefined) diagnostics.push({code: "UNSUPPORTED_TEXT_SCALAR", row: y, column: x, tokenIndex: token.index, original: token.original, substitute: "?"});
            x += token.bytes.length;
        }
        while (x < columns) { cells.push({owner: y * columns + x, bytes: [32], ...padding}); x++; }
    });
    const block = copyBlock({columns, rows, profileId: profile.id, profileHash: profile.fingerprint, reference: {x: 0, y: 0}, cells}, profile, "INVALID_CLIPBOARD");
    return {block, diagnostics, originalText: text};
}
module.exports = {encodeClipboard, decodeClipboard};
