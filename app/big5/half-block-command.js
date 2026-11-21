"use strict";
const {types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const halfBlockCommands = Object.freeze(["beginHalfBlock", "extendHalfBlock", "endHalfBlock", "interruptHalfBlock"]);
function record(value, keys) {
    if (!value || isProxy(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected Half Block data record");
    const fields = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(k => !fields[k]?.enumerable || !Object.hasOwn(fields[k], "value"))) fail("INVALID_COMMAND", "Unexpected Half Block fields");
    return Object.fromEntries(keys.map(k => [k, fields[k].value]));
}
function point(value) {
    const p = record(value, ["x", "hy"]);
    if (!Number.isSafeInteger(p.x) || p.x < 0 || p.x > 79 || !Number.isSafeInteger(p.hy) || p.hy < 0 || p.hy > 599) fail("INVALID_COMMAND", "Invalid half-grid point");
    return p;
}
function identity(value) {
    if (!Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[0-9a-f]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid Half Block identity");
}
function color(value) { if (!Number.isInteger(value) || value < 0 || value > 15) fail("INVALID_COMMAND", "Invalid Half Block colour"); }
function captureHalfBlockCommand(command) {
    if (!command || isProxy(command)) fail("INVALID_COMMAND", "Expected Half Block command");
    const type = Object.getOwnPropertyDescriptor(command, "type");
    if (!type?.enumerable || !Object.hasOwn(type, "value") || !halfBlockCommands.includes(type.value)) fail("INVALID_COMMAND", "Unknown Half Block command");
    const extras = type.value === "beginHalfBlock" ? ["color", "origin"] : type.value === "extendHalfBlock" ? ["targets"] : [];
    const value = record(command, ["type", "strokeId", "documentEpoch", "profileHash", ...extras]);
    identity(value);
    if (!Number.isSafeInteger(value.strokeId) || value.strokeId < 1) fail("INVALID_COMMAND", "Invalid Half Block stroke ID");
    if (value.type === "beginHalfBlock") { color(value.color); value.origin = point(value.origin); }
    if (value.type === "extendHalfBlock") {
        if (!value.targets || isProxy(value.targets) || !Array.isArray(value.targets) || Object.getPrototypeOf(value.targets) !== Array.prototype) fail("INVALID_COMMAND", "Expected Half Block targets");
        const fields = Object.getOwnPropertyDescriptors(value.targets), length = fields.length.value;
        if (length < 1 || length > 128 || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Expected 1–128 dense targets");
        value.targets = Array.from({length}, (_, i) => {
            if (!fields[i]?.enumerable || !Object.hasOwn(fields[i], "value")) fail("INVALID_COMMAND", "Invalid Half Block target");
            return point(fields[i].value);
        });
    }
    return freeze(value);
}
function captureHalfBlockPreview(request) {
    const value = record(request, ["x", "hy", "color", "documentEpoch", "profileHash"]);
    identity(value); color(value.color); point({x: value.x, hy: value.hy}); return freeze(value);
}
module.exports = {halfBlockCommands, captureHalfBlockCommand, captureHalfBlockPreview};
