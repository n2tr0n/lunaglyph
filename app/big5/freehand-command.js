"use strict";
const {fail, freeze} = require("./util");
const {captureEncodedInput} = require("./encoded-input");
const {isProxy} = require("node:util").types;
const {captureDrawingAttrs} = require("./drawing-attributes");
const {gridContains} = require("./model");
const freehandCommands = Object.freeze(["beginFreehand", "extendFreehand", "endFreehand"]);
const MAX_FREEHAND_BATCH = 128;
function record(value, keys) {
    if (!value || isProxy(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected freehand data record");
    const fields = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(k => !fields[k]?.enumerable || !Object.hasOwn(fields[k], "value"))) fail("INVALID_COMMAND", "Unexpected or accessor freehand fields");
    return Object.fromEntries(keys.map(k => [k, fields[k].value]));
}
function point(value, allowLeftEdge = true) {
    const p = record(value, ["x", "y"]);
    if (!gridContains(allowLeftEdge && p.x === -1 ? 0 : p.x, p.y)) fail("INVALID_COMMAND", "Invalid freehand point");
    return p;
}
function captureFreehandCommand(command) {
    if (isProxy(command)) fail("INVALID_COMMAND", "Freehand command must not be a proxy");
    const type = command && Object.getOwnPropertyDescriptor(command, "type");
    if (!type?.enumerable || !Object.hasOwn(type, "value") || !freehandCommands.includes(type.value)) fail("INVALID_COMMAND", "Invalid freehand command");
    const split = type.value === "beginFreehand" && !!Object.getOwnPropertyDescriptor(command, "attrs");
    const extras = type.value === "beginFreehand" ? ["bytes", ...(split ? ["attrs"] : ["fg", "bg"]), "origin"] : type.value === "extendFreehand" ? ["targets"] : [];
    const value = record(command, ["type", "strokeId", "documentEpoch", "profileHash", ...extras]);
    if (!Number.isSafeInteger(value.strokeId) || value.strokeId < 1 || !Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[0-9a-f]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid freehand identity");
    if (value.type === "beginFreehand") {
        const encoded = captureEncodedInput({type: "typeEncoded", bytes: value.bytes, documentEpoch: value.documentEpoch, profileHash: value.profileHash});
        value.bytes = encoded.bytes; value.origin = point(value.origin, false);
        if (split) value.attrs = captureDrawingAttrs(value.attrs, value.bytes.length);
        else if (!Number.isInteger(value.fg) || value.fg < 0 || value.fg > 15 || !Number.isInteger(value.bg) || value.bg < 0 || value.bg > 7) fail("INVALID_COMMAND", "Invalid freehand colours");
    } else if (value.type === "extendFreehand") {
        if (!Array.isArray(value.targets) || Object.getPrototypeOf(value.targets) !== Array.prototype) fail("INVALID_COMMAND", "Expected target array");
        const fields = Object.getOwnPropertyDescriptors(value.targets), length = fields.length.value;
        if (length < 1 || length > MAX_FREEHAND_BATCH || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Expected bounded dense targets");
        value.targets = Array.from({length}, (_, i) => {
            if (!fields[i]?.enumerable || !Object.hasOwn(fields[i], "value")) fail("INVALID_COMMAND", "Invalid target field");
            return point(fields[i].value);
        });
    }
    return freeze(value);
}
const {colorizeCommands, captureColorizeCommand} = require("./colorize-command");
const {blinkCommands, captureBlinkCommand} = require("./blink-command");
const {replaceCommands, captureReplaceCommand} = require("./replace-command");
const strokeCommands = Object.freeze([...freehandCommands, ...colorizeCommands, ...blinkCommands, ...replaceCommands]);
function captureStrokeCommand(command) {
    if (isProxy(command)) fail("INVALID_COMMAND", "Stroke command must not be a proxy");
    const type = command && Object.getOwnPropertyDescriptor(command, "type");
    if (type && Object.hasOwn(type, "value")) {
        if (colorizeCommands.includes(type.value)) return captureColorizeCommand(command);
        if (blinkCommands.includes(type.value)) return captureBlinkCommand(command);
        if (replaceCommands.includes(type.value)) return captureReplaceCommand(command);
        if (freehandCommands.includes(type.value)) return captureFreehandCommand(command);
    }
    fail("INVALID_COMMAND", "Unknown stroke family");
}
module.exports = {captureFreehandCommand, freehandCommands, MAX_FREEHAND_BATCH, strokeCommands, captureStrokeCommand};
