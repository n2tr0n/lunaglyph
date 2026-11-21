"use strict";
const {fail, freeze} = require("./util");
const {captureEncodedInput} = require("./encoded-input");
const {types: {isProxy}} = require("node:util");
const {captureDrawingAttrs} = require("./drawing-attributes");
const {captureColourSelection} = require("./colour-selection");
const {captureHalfPoint} = require("./half-block-shape-path");
const lineCommands = Object.freeze(["beginLine", "updateLine", "commitLine", "cancelLine"]);
const rectangleCommands = Object.freeze(["beginRectangle", "updateRectangle", "commitRectangle", "cancelRectangle"]);
const ellipseCommands = Object.freeze(["beginEllipse", "updateEllipse", "commitEllipse", "cancelEllipse"]);
const candidateCommands = Object.freeze([...lineCommands, ...rectangleCommands, ...ellipseCommands]);
function record(value, keys) {
    if (!value || isProxy(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected shape data record");
    const fields = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(k => !fields[k]?.enumerable || !Object.hasOwn(fields[k], "value"))) fail("INVALID_COMMAND", "Unexpected or accessor line fields");
    return Object.fromEntries(keys.map(k => [k, fields[k].value]));
}
function point(value) {
    const p = record(value, ["x", "y"]);
    if (!Number.isSafeInteger(p.x) || p.x < 0 || p.x > 79 || !Number.isSafeInteger(p.y) || p.y < 0 || p.y > 299) fail("INVALID_COMMAND", "Invalid line endpoint");
    return p;
}
function captureLineCommand(command) {
    const value = captureCandidateCommand(command);
    if (!lineCommands.includes(value.type)) fail("INVALID_COMMAND", "Invalid line command");
    return value;
}
function captureCandidateCommand(command) {
    if (isProxy(command)) fail("INVALID_COMMAND", "Proxy shape command");
    const type = command && Object.getOwnPropertyDescriptor(command, "type");
    if (!type?.enumerable || !Object.hasOwn(type, "value") || !candidateCommands.includes(type.value)) fail("INVALID_COMMAND", "Invalid shape command");
    const styled = rectangleCommands.includes(type.value) || ellipseCommands.includes(type.value);
    let extras = type.value.startsWith("update") ? ["endpoint"] : [];
    if (type.value.startsWith("begin")) {
        const mode = Object.getOwnPropertyDescriptor(command, "mode");
        if (!mode?.enumerable || !Object.hasOwn(mode, "value") || !["character", "colorize", "blink", "half-block", "replace"].includes(mode.value)) fail("INVALID_COMMAND", "Invalid line mode");
        const attrs = Object.hasOwn(command, "attrs"), right = Object.hasOwn(command, "right");
        extras = ["mode", ...(styled ? ["fill"] : []), "origin", ...(mode.value === "character" ?
            ["bytes", ...(attrs ? ["attrs"] : ["fg", "bg"])] : mode.value === "blink" ? ["blink"] : mode.value === "half-block" ? ["color"] : mode.value === "replace" ? ["from", "to"] : ["fg", "bg", "paintFg", "paintBg", ...(right ? ["right"] : [])])];
    }
    const value = record(command, ["type", "lineId", "documentEpoch", "profileHash", ...extras]);
    if (!Number.isSafeInteger(value.lineId) || value.lineId < 1 || !Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[0-9a-f]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid line identity");
    if (value.type.startsWith("begin")) {
        if (styled && !["outline", "filled"].includes(value.fill)) fail("INVALID_COMMAND", "Invalid shape fill");
        value.origin = value.mode === "half-block" ? captureHalfPoint(value.origin) : point(value.origin);
        if (value.mode === "character" && !Object.hasOwn(value, "attrs") && (!Number.isInteger(value.fg) || value.fg < 0 || value.fg > 15 || !Number.isInteger(value.bg) || value.bg < 0 || value.bg > 7)) fail("INVALID_COMMAND", "Invalid line colours");
        if (value.mode === "character") {
            if (isProxy(value.bytes)) fail("INVALID_COMMAND", "Proxy shape bytes");
            value.bytes = captureEncodedInput({type: "typeEncoded", bytes: value.bytes, documentEpoch: value.documentEpoch, profileHash: value.profileHash}).bytes;
            if (Object.hasOwn(value, "attrs")) value.attrs = captureDrawingAttrs(value.attrs, value.bytes.length);
        } else if (value.mode === "blink") {
            if (typeof value.blink !== "boolean") fail("INVALID_COMMAND", "Blink must be Boolean");
        } else if (value.mode === "half-block") {
            if (!Number.isInteger(value.color) || value.color < 0 || value.color > 15) fail("INVALID_COMMAND", "Invalid Half Block colour");
        } else if (value.mode === "replace") {
            captureColourSelection({fg: value.to, bg: value.from});
        } else {
            if (typeof value.paintFg !== "boolean" || typeof value.paintBg !== "boolean") fail("INVALID_COMMAND", "Invalid line colour flags");
            captureColourSelection({fg:value.fg,bg:value.bg});
        }
        if (Object.hasOwn(value, "right")) value.right = captureColourSelection(record(value.right, ["fg", "bg"]));
    } else if (value.type.startsWith("update")) {
        if (isProxy(value.endpoint)) fail("INVALID_COMMAND", "Proxy shape point");
        value.endpoint = value.endpoint && Object.getOwnPropertyDescriptor(value.endpoint, "hy") ? captureHalfPoint(value.endpoint) : point(value.endpoint);
    }
    return freeze(value);
}
module.exports = {lineCommands, captureLineCommand, rectangleCommands, ellipseCommands, candidateCommands, captureCandidateCommand};
