"use strict";
const blinkCommands = Object.freeze(["beginBlink", "extendBlink", "endBlink"]);
const {fail, freeze} = require("./util");
const {isProxy} = require("node:util").types;
function record(input, keys) {
    if (!input || isProxy(input) || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) fail("INVALID_COMMAND", "Expected Blink data record");
    const fields = Object.getOwnPropertyDescriptors(input);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_COMMAND", "Unexpected Blink fields or accessors");
    return Object.fromEntries(keys.map(key => [key, fields[key].value]));
}
function point(input) {
    const value = record(input, ["x", "y"]);
    if (!Number.isSafeInteger(value.x) || value.x < 0 || value.x >= 80 || !Number.isSafeInteger(value.y) || value.y < 0 || value.y >= 300) fail("INVALID_COMMAND", "Invalid physical Blink target");
    return value;
}
function captureBlinkPlan(plan) {
    const value = record(plan, ["blink", "targets"]);
    if (typeof value.blink !== "boolean") fail("INVALID_COMMAND", "Blink must be Boolean");
    value.targets = targets(value.targets);
    return freeze(value);
}
function targets(input) {
    if (isProxy(input) || !Array.isArray(input) || Object.getPrototypeOf(input) !== Array.prototype) fail("INVALID_COMMAND", "Expected Blink targets");
    const fields = Object.getOwnPropertyDescriptors(input), length = fields.length.value;
    if (length < 1 || length > 128 || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Expected dense bounded Blink targets");
    return Array.from({length}, (_, i) => {
        if (!fields[i]?.enumerable || !Object.hasOwn(fields[i], "value")) fail("INVALID_COMMAND", "Invalid Blink target descriptor");
        return point(fields[i].value);
    });
}
function captureBlinkCommand(command) {
    if (!command || isProxy(command)) fail("INVALID_COMMAND", "Expected Blink command");
    const type = Object.getOwnPropertyDescriptor(command, "type");
    if (!type?.enumerable || !Object.hasOwn(type, "value") || !blinkCommands.includes(type.value)) fail("INVALID_COMMAND", "Invalid Blink command type");
    const value = record(command, ["type", "strokeId", "documentEpoch", "profileHash", ...(type.value === "beginBlink" ? ["origin", "blink"] : type.value === "extendBlink" ? ["targets"] : [])]);
    if (!Number.isSafeInteger(value.strokeId) || value.strokeId < 1 || !Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[a-f0-9]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid Blink identity");
    if (value.type === "beginBlink") {
        value.origin = point(value.origin);
        if (typeof value.blink !== "boolean") fail("INVALID_COMMAND", "Blink must be Boolean");
    } else if (value.type === "extendBlink") value.targets = targets(value.targets);
    return freeze(value);
}
module.exports = {blinkCommands, captureBlinkCommand, captureBlinkPlan};
