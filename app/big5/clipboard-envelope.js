"use strict";
const {fail, parseJson} = require("./util");
const {copyBlock} = require("./block");
const FORMAT = "moeb5ius-clipboard", VERSION = 3;
const MAX_JSON = 2 * 1024 * 1024, MAX_TEXT = 2 * 1024 * 1024, MAX_HTML = 4 * 1024 * 1024;
const MAX_TRANSFER_CELLS = 24_000;
function dataRecord(value, fields) {
    if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_CLIPBOARD", "Malformed clipboard record");
    const own = Reflect.ownKeys(value);
    if (own.length !== fields.length || own.some(key => !fields.includes(key))) fail("INVALID_CLIPBOARD", "Unexpected clipboard fields");
    const out = {};
    for (const key of fields) {
        const d = Object.getOwnPropertyDescriptor(value, key);
        if (!d || !d.enumerable || !Object.hasOwn(d, "value")) fail("INVALID_CLIPBOARD", "Clipboard fields must be own enumerable data");
        out[key] = d.value;
    }
    return out;
}
function captureRepresentations(input) {
    const reps = dataRecord(input, ["text", "html"]);
    if (typeof reps.text !== "string" || typeof reps.html !== "string") fail("INVALID_CLIPBOARD", "Clipboard representations must be strings");
    if (Buffer.byteLength(reps.text, "utf8") > MAX_TEXT || Buffer.byteLength(reps.html, "utf8") > MAX_HTML) fail("CLIPBOARD_TOO_LARGE", "Clipboard representation exceeds limit");
    return reps;
}

// Nonexecuting lexical recognizer. Attribute names are exact, case-insensitive;
// comments, text, closing tags, raw-text elements and other attribute values do
// not contain attributes. Generated div fragments may have meta/comment/wrapper
// prefixes. Once a real dedicated attribute is seen, malformed syntax fails closed.
function recognizeMarker(html) {
    let i = 0, marker = null;
    const space = c => c !== undefined && /[\t\n\f\r ]/.test(c);
    while (i < html.length) {
        const start = html.indexOf("<", i);
        if (start < 0) break;
        i = start;
        if (html.startsWith("<!--", i)) {
            const end = html.indexOf("-->", i + 4);
            i = end < 0 ? html.length : end + 3;
            continue;
        }
        if (/^<[/!?]/.test(html.slice(i))) {
            // Skip non-start tags/declarations without interpreting quoted content.
            i += 2;
            let quote = null;
            while (i < html.length) {
                const c = html[i++];
                if (quote) { if (c === quote) quote = null; }
                else if (c === '"' || c === "'") quote = c;
                else if (c === ">") break;
            }
            continue;
        }
        const tag = /^<([A-Za-z][A-Za-z0-9:-]*)(?=[\t\n\f\r />]|$)/.exec(html.slice(i));
        if (!tag) { i++; continue; }
        const name = tag[1].toLowerCase();
        i += tag[0].length;
        let found = false, malformed = false, closed = false, intent;
        while (i < html.length) {
            while (space(html[i])) i++;
            if (html[i] === ">" || (html[i] === "/" && html[i + 1] === ">")) { i += html[i] === "/" ? 2 : 1; closed = true; break; }
            const begin = i;
            while (i < html.length && !space(html[i]) && !/[=/>"'<]/.test(html[i])) i++;
            if (i === begin) { malformed = true; i++; continue; }
            const attribute = html.slice(begin, i).toLowerCase();
            const dedicated = attribute === "data-moeb5-clipboard";
            if (dedicated) {
                if (found || marker !== null) fail("INVALID_CLIPBOARD", "Duplicate clipboard marker");
                found = true;
            }
            while (space(html[i])) i++;
            let value = null;
            if (html[i] === "=") {
                i++; while (space(html[i])) i++;
                if (html[i] === '"' || html[i] === "'") {
                    const quote = html[i++], end = html.indexOf(quote, i);
                    if (end < 0) { malformed = true; i = html.length; }
                    else { value = html.slice(i, end); i = end + 1; if (i < html.length && !space(html[i]) && !/[/>]/.test(html[i])) malformed = true; }
                } else {
                    const from = i;
                    while (i < html.length && !space(html[i]) && html[i] !== ">") i++;
                    value = html.slice(from, i);
                    if (!value || /["'<=`]/.test(value)) malformed = true;
                }
            }
            if (dedicated) marker = {encoded: value || "", cell: false};
            if (attribute === "data-moeb5-intent") {
                if (intent !== undefined || value !== "cell") malformed = true;
                intent = value;
            }
        }
        if (found) {
            if (!closed || malformed || name !== "div" || !marker.encoded) fail("INVALID_CLIPBOARD", "Malformed clipboard marker tag");
            marker.cell = intent === "cell";
        }
        if (name === "plaintext") {
            // HTML plaintext has no closing tag: even apparent end tags are text.
            i = html.length;
        } else if (["script", "style", "textarea", "title", "xmp", "iframe", "noembed", "noframes"].includes(name)) {
            const closing = new RegExp(`</${name}(?=[\\t\\n\\f\\r />]|$)`, "gi");
            closing.lastIndex = i;
            const end = closing.exec(html);
            i = end ? end.index : html.length;
        }
    }
    return marker;
}
function requireCellBlock(block) {
    if (block.rows !== 1 || block.reference.x !== 0 || block.reference.y !== 0 || block.columns !== block.cells[0]?.bytes?.length) {
        fail("INVALID_CLIPBOARD", "Cell clipboard data must contain one whole character");
    }
}
function parseEnvelope(html, profile = null) {
    if (typeof html !== "string") fail("INVALID_CLIPBOARD", "HTML must be a string");
    if (Buffer.byteLength(html, "utf8") > MAX_HTML) fail("CLIPBOARD_TOO_LARGE", "Clipboard HTML exceeds limit");
    const marker = recognizeMarker(html);
    if (marker === null) return null;
    const {encoded, cell} = marker;
    if (encoded.length > 4 * Math.ceil(MAX_JSON / 3)) fail("CLIPBOARD_TOO_LARGE", "Clipboard metadata exceeds limit");
    if (!encoded || encoded.length % 4 || /[^A-Za-z0-9+/=]/.test(encoded)) fail("INVALID_CLIPBOARD", "Malformed clipboard base64");
    const bytes = Buffer.from(encoded, "base64");
    if (bytes.length > MAX_JSON) fail("CLIPBOARD_TOO_LARGE", "Clipboard metadata exceeds limit");
    if (bytes.toString("base64") !== encoded) fail("INVALID_CLIPBOARD", "Noncanonical clipboard base64");
    let parsed;
    try { parsed = parseJson(bytes, MAX_JSON); } catch { fail("INVALID_CLIPBOARD", "Malformed clipboard JSON"); }
    const payload = dataRecord(parsed, ["format", "version", "block"]);
    if (payload.format !== FORMAT || ![1, 2, VERSION].includes(payload.version)) fail("INCOMPATIBLE_CLIPBOARD", "Unsupported clipboard format or version");
    // Check version-specific own fields before the shared authority: v1 may not
    // smuggle in reference/holes, and v2 must not infer a missing reference.
    const fields = ["columns", "rows", "profileId", "profileHash", "cells"];
    if (payload.version !== 1) fields.push("reference");
    payload.block = dataRecord(payload.block, fields);
    payload.block = copyBlock(payload.block, profile, "INVALID_CLIPBOARD", payload.version === VERSION ? null : payload.version, MAX_TRANSFER_CELLS);
    // Keep semantic version 1 for native readback comparison, but expose the new
    // canonical block to consumers. Only validated legacy dense data reaches here.
    if (payload.version === 1) payload.block.reference = {x: 0, y: 0};
    if (cell) {
        requireCellBlock(payload.block);
        payload.cell = true;
    }
    return payload;
}
module.exports = {FORMAT, VERSION, MAX_JSON, MAX_TEXT, MAX_HTML, MAX_TRANSFER_CELLS, dataRecord, captureRepresentations, parseEnvelope, requireCellBlock};
