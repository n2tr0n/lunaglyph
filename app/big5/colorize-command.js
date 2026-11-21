"use strict";
const {fail, freeze} = require("./util");
const {isProxy} = require("node:util").types;
const {captureColourSelection} = require("./colour-selection");
const colorizeCommands = Object.freeze(["beginColorize", "extendColorize", "endColorize"]);
const MAX_COLORIZE_BATCH = 128;
function record(value, keys) {
    if (!value || isProxy(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected Colorize data record");
    const fields = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(k => !fields[k]?.enumerable || !Object.hasOwn(fields[k], "value"))) fail("INVALID_COMMAND", "Unexpected or accessor Colorize fields");
    return Object.fromEntries(keys.map(k => [k, fields[k].value]));
}
function point(value) {
    const p = record(value, ["x", "y"]);
    if (!Number.isSafeInteger(p.x) || p.x < 0 || p.x > 79 || !Number.isSafeInteger(p.y) || p.y < 0 || p.y > 299) fail("INVALID_COMMAND", "Invalid Colorize point");
    return p;
}
function captureColorizeCommand(command) {
    if (isProxy(command)) fail("INVALID_COMMAND", "Proxy Colorize command");
    const type = command && Object.getOwnPropertyDescriptor(command, "type");
    if (!type?.enumerable || !Object.hasOwn(type, "value") || !colorizeCommands.includes(type.value)) fail("INVALID_COMMAND", "Invalid Colorize command");
    const extras = type.value === "beginColorize" ? ["origin", "paintFg", "paintBg", "fg", "bg"] : type.value === "extendColorize" ? ["targets"] : [];
    const split = type.value === "beginColorize" && Object.hasOwn(command, "right");
    const value = record(command, ["type", "strokeId", "documentEpoch", "profileHash", ...extras, ...(split ? ["right"] : [])]);
    if (!Number.isSafeInteger(value.strokeId) || value.strokeId < 1 || !Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[0-9a-f]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid Colorize identity");
    if (value.type === "beginColorize") {
        value.origin = point(value.origin);
        if (typeof value.paintFg !== "boolean" || typeof value.paintBg !== "boolean") fail("INVALID_COMMAND", "Invalid Colorize channels");
        captureColourSelection({fg:value.fg,bg:value.bg});
        if (split) {
            value.right = captureColourSelection(record(value.right, ["fg", "bg"]));
        }
    } else if (value.type === "extendColorize") {
        if (isProxy(value.targets) || !Array.isArray(value.targets) || Object.getPrototypeOf(value.targets) !== Array.prototype) fail("INVALID_COMMAND", "Expected target array");
        const fields = Object.getOwnPropertyDescriptors(value.targets), length = fields.length.value;
        if (length < 1 || length > MAX_COLORIZE_BATCH || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Expected bounded dense targets");
        value.targets = Array.from({length}, (_, i) => {
            if (!fields[i]?.enumerable || !Object.hasOwn(fields[i], "value")) fail("INVALID_COMMAND", "Invalid target field");
            return point(fields[i].value);
        });
    }
    return freeze(value);
}
module.exports = {captureColorizeCommand, colorizeCommands, MAX_COLORIZE_BATCH};
