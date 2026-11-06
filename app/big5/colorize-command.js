"use strict";
const {fail, freeze} = require("./util");
const colorizeCommands = Object.freeze(["beginColorize", "extendColorize", "endColorize"]);
const MAX_COLORIZE_BATCH = 128;
function record(value, keys) {
    if (!value || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected Colorize data record");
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
    const type = command && Object.getOwnPropertyDescriptor(command, "type");
    if (!type?.enumerable || !Object.hasOwn(type, "value") || !colorizeCommands.includes(type.value)) fail("INVALID_COMMAND", "Invalid Colorize command");
    const extras = type.value === "beginColorize" ? ["origin", "paintFg", "paintBg", "fg", "bg"] : type.value === "extendColorize" ? ["targets"] : [];
    const split = type.value === "beginColorize" && Object.hasOwn(command, "right");
    const value = record(command, ["type", "strokeId", "documentEpoch", "profileHash", ...extras, ...(split ? ["right"] : [])]);
    if (!Number.isSafeInteger(value.strokeId) || value.strokeId < 1 || !Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[0-9a-f]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid Colorize identity");
    if (value.type === "beginColorize") {
        value.origin = point(value.origin);
        if (typeof value.paintFg !== "boolean" || typeof value.paintBg !== "boolean" || !Number.isInteger(value.fg) || value.fg < 0 || value.fg > 15 || !Number.isInteger(value.bg) || value.bg < 0 || value.bg > 7) fail("INVALID_COMMAND", "Invalid Colorize channels");
        if (split) {
            value.right = record(value.right, ["fg", "bg"]);
            if (!Number.isInteger(value.right.fg) || value.right.fg < 0 || value.right.fg > 15 || !Number.isInteger(value.right.bg) || value.right.bg < 0 || value.right.bg > 7) fail("INVALID_COMMAND", "Invalid Colorize Right colours");
        }
    } else if (value.type === "extendColorize") {
        if (!Array.isArray(value.targets) || Object.getPrototypeOf(value.targets) !== Array.prototype) fail("INVALID_COMMAND", "Expected target array");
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
