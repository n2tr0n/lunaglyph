"use strict";
const {fail, freeze} = require("./util");
const {captureEncodedInput} = require("./encoded-input");
const lineCommands = Object.freeze(["beginLine", "updateLine", "commitLine", "cancelLine"]);
function record(value, keys) {
    if (!value || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected line data record");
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
    const type = command && Object.getOwnPropertyDescriptor(command, "type");
    if (!type?.enumerable || !Object.hasOwn(type, "value") || !lineCommands.includes(type.value)) fail("INVALID_COMMAND", "Invalid line command");
    let extras = type.value === "updateLine" ? ["endpoint"] : [];
    if (type.value === "beginLine") {
        const mode = Object.getOwnPropertyDescriptor(command, "mode");
        if (!mode?.enumerable || !Object.hasOwn(mode, "value") || !["character", "colorize"].includes(mode.value)) fail("INVALID_COMMAND", "Invalid line mode");
        extras = ["mode", "origin", "fg", "bg", ...(mode.value === "character" ? ["bytes"] : ["paintFg", "paintBg"])];
    }
    const value = record(command, ["type", "lineId", "documentEpoch", "profileHash", ...extras]);
    if (!Number.isSafeInteger(value.lineId) || value.lineId < 1 || !Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[0-9a-f]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid line identity");
    if (value.type === "beginLine") {
        value.origin = point(value.origin);
        if (!Number.isInteger(value.fg) || value.fg < 0 || value.fg > 15 || !Number.isInteger(value.bg) || value.bg < 0 || value.bg > 7) fail("INVALID_COMMAND", "Invalid line colours");
        if (value.mode === "character") value.bytes = captureEncodedInput({type: "typeEncoded", bytes: value.bytes, documentEpoch: value.documentEpoch, profileHash: value.profileHash}).bytes;
        else if (typeof value.paintFg !== "boolean" || typeof value.paintBg !== "boolean") fail("INVALID_COMMAND", "Invalid line colour flags");
    } else if (value.type === "updateLine") value.endpoint = point(value.endpoint);
    return freeze(value);
}
module.exports = {lineCommands, captureLineCommand};
