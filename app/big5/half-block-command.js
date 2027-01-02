"use strict";
const {types: {isProxy}} = require("node:util");
const {fail, freeze} = require("./util");
const {captureHalfPoint} = require("./half-block-shape-path");
const {captureStairOptions, validateStairPixels, captureStairTangent, isHorizontal} = require("./stair-step");
const halfBlockCommands = Object.freeze(["beginHalfBlock", "extendHalfBlock", "endHalfBlock", "interruptHalfBlock"]);
function record(value, keys) {
    if (!value || isProxy(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID_COMMAND", "Expected Half Block data record");
    const fields = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(k => !fields[k]?.enumerable || !Object.hasOwn(fields[k], "value"))) fail("INVALID_COMMAND", "Unexpected Half Block fields");
    return Object.fromEntries(keys.map(k => [k, fields[k].value]));
}
function identity(value) {
    if (!Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0 || typeof value.profileHash !== "string" || !/^[0-9a-f]{64}$/.test(value.profileHash)) fail("INVALID_COMMAND", "Invalid Half Block identity");
}
function color(value) { if (!Number.isInteger(value) || value < 0 || value > 15) fail("INVALID_COMMAND", "Invalid Half Block colour"); }
function captureStrokePoint(point) {
    if (!point || isProxy(point) || !Object.hasOwn(point, "pixelX")) return captureHalfPoint(point);
    const keys = ["x", "hy", "pixelX", "pixelY"];
    if (Object.hasOwn(point, "tangent")) keys.push("tangent");
    const value = record(point, keys);
    captureHalfPoint({x: value.x, hy: value.hy});
    validateStairPixels(value);
    if (Object.hasOwn(value, "tangent")) value.tangent = captureStairTangent(value.tangent);
    return freeze(value);
}
function captureHalfBlockCommand(command) {
    if (!command || isProxy(command)) fail("INVALID_COMMAND", "Expected Half Block command");
    const type = Object.getOwnPropertyDescriptor(command, "type");
    if (!type?.enumerable || !Object.hasOwn(type, "value") || !halfBlockCommands.includes(type.value)) fail("INVALID_COMMAND", "Unknown Half Block command");
    const extras = type.value === "beginHalfBlock" ? ["color", "origin"] : type.value === "extendHalfBlock" ? ["targets"] : [];
    if (type.value === "beginHalfBlock" && Object.hasOwn(command, "stair")) extras.push("stair");
    if (type.value === "beginHalfBlock" && Object.hasOwn(command, "path")) extras.push("path");
    const value = record(command, ["type", "strokeId", "documentEpoch", "profileHash", ...extras]);
    identity(value);
    if (!Number.isSafeInteger(value.strokeId) || value.strokeId < 1) fail("INVALID_COMMAND", "Invalid Half Block stroke ID");
    if (value.type === "beginHalfBlock") {
        color(value.color);
        value.origin = captureStrokePoint(value.origin);
        if (Object.hasOwn(value, "stair")) value.stair = captureStairOptions(value.stair);
        if (!!value.stair !== Object.hasOwn(value.origin, "pixelX")) fail("INVALID_COMMAND", "Half Block origin does not match its mode");
        if (Object.hasOwn(value, "path")) {
            if (!value.stair) fail("INVALID_COMMAND", "Blocks path requires a Stair Step mode");
            const keys = ["endpoint", "bend"];
            if (value.path && !isProxy(value.path) && Object.hasOwn(value.path, "verticalEdge")) keys.push("verticalEdge");
            const {endpoint, bend, verticalEdge} = record(value.path, keys);
            value.path = {endpoint: captureStrokePoint(endpoint), bend: bend === null ? null : captureStrokePoint(bend)};
            if (keys.includes("verticalEdge")) {
                if (!["left", "right"].includes(verticalEdge) || !isHorizontal(value.stair.edge) || value.stair.triangles) {
                    fail("INVALID_COMMAND", "Invalid Auto Curve directions");
                }
                value.path.verticalEdge = verticalEdge;
            }
            for (const point of [value.path.endpoint, value.path.bend].filter(Boolean)) {
                if (!Object.hasOwn(point, "pixelX") || point.tangent) fail("INVALID_COMMAND", "Invalid Blocks path point");
            }
        }
    }
    if (value.type === "extendHalfBlock") {
        if (!value.targets || isProxy(value.targets) || !Array.isArray(value.targets) || Object.getPrototypeOf(value.targets) !== Array.prototype) fail("INVALID_COMMAND", "Expected Half Block targets");
        const fields = Object.getOwnPropertyDescriptors(value.targets), length = fields.length.value;
        if (length < 1 || length > 128 || Reflect.ownKeys(fields).length !== length + 1) fail("INVALID_COMMAND", "Expected 1–128 dense targets");
        value.targets = Array.from({length}, (_, i) => {
            if (!fields[i]?.enumerable || !Object.hasOwn(fields[i], "value")) fail("INVALID_COMMAND", "Invalid Half Block target");
            return captureStrokePoint(fields[i].value);
        });
    }
    return freeze(value);
}
function captureHalfBlockPreview(request) {
    const keys = ["x", "hy", "color", "documentEpoch", "profileHash"];
    if (request && !isProxy(request) && Object.hasOwn(request, "stair")) {
        keys.push("stair", "pixelX", "pixelY");
        if (Object.hasOwn(request, "tangent")) keys.push("tangent");
    }
    const value = record(request, keys);
    identity(value); color(value.color); captureHalfPoint({x: value.x, hy: value.hy});
    if (Object.hasOwn(value, "stair")) {
        value.stair = captureStairOptions(value.stair);
        validateStairPixels(value);
        if (Object.hasOwn(value, "tangent")) value.tangent = captureStairTangent(value.tangent);
    }
    return freeze(value);
}
module.exports = {halfBlockCommands, captureHalfBlockCommand, captureHalfBlockPreview};
