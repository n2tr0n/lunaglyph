"use strict";
const {isProxy} = require("node:util").types;
const {fail, freeze} = require("./util");

const replaceCommands = Object.freeze(["beginReplace", "extendReplace", "endReplace"]);
function record(input, keys) {
    if (!input || isProxy(input) || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) fail("INVALID_COMMAND", "Expected Replace data record");
    const fields = Object.getOwnPropertyDescriptors(input);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_COMMAND", "Unexpected Replace fields or accessors");
    return Object.fromEntries(keys.map(key => [key, fields[key].value]));
}
function point(input) {
    const value = record(input, ["x", "y"]);
    if (!Number.isSafeInteger(value.x) || value.x < 0 || value.x >= 80 || !Number.isSafeInteger(value.y) || value.y < 0 || value.y >= 300) fail("INVALID_COMMAND", "Invalid physical Replace target");
    return value;
}
function colors(value) {
    if (!Number.isInteger(value.from) || value.from < 0 || value.from > 15 || !Number.isInteger(value.to) || value.to < 0 || value.to > 15) fail("INVALID_COMMAND", "Invalid Replace colours");
}
function targets(input) {
    if (isProxy(input) || !Array.isArray(input) || Object.getPrototypeOf(input) !== Array.prototype) fail("INVALID_COMMAND", "Expected Replace targets");
    const fields = Object.getOwnPropertyDescriptors(input), length = fields.length.value;
    if (length < 1 || length > 128 || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Expected dense bounded Replace targets");
    return Array.from({length}, (_, index) => {
        if (!fields[index]?.enumerable || !Object.hasOwn(fields[index], "value")) fail("INVALID_COMMAND", "Invalid Replace target descriptor");
        return point(fields[index].value);
    });
}
function captureReplacePlan(plan) {
    const value = record(plan, ["from", "to", "targets"]);
    colors(value);
    value.targets = targets(value.targets);
    return freeze(value);
}
function captureReplaceCommand(command) {
    if (!command || isProxy(command)) fail("INVALID_COMMAND", "Expected Replace command");
    const type = Object.getOwnPropertyDescriptor(command, "type");
    if (!type?.enumerable || !Object.hasOwn(type, "value") || !replaceCommands.includes(type.value)) fail("INVALID_COMMAND", "Invalid Replace command type");
    const keys = ["type", "strokeId", "documentEpoch", "profileHash", ...(type.value === "beginReplace" ? ["origin", "from", "to"] : type.value === "extendReplace" ? ["targets"] : [])];
    const value = record(command, keys);
    if (!Number.isSafeInteger(value.strokeId) || value.strokeId < 1 || !Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[a-f0-9]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid Replace identity");
    if (value.type === "beginReplace") {
        value.origin = point(value.origin);
        colors(value);
    } else if (value.type === "extendReplace") value.targets = targets(value.targets);
    return freeze(value);
}
module.exports = {replaceCommands, captureReplaceCommand, captureReplacePlan};
