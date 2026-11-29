"use strict";
const {types: {isProxy}} = require("node:util");
const {fail} = require("./util");

const COLOUR_ARROW_STEPS = {ArrowUp: ["fg", -1], ArrowDown: ["fg", 1], ArrowLeft: ["bg", -1], ArrowRight: ["bg", 1]};
const stepColour = (index, delta) => (index + delta + 16) % 16;

function record(value, keys) {
    if (!value || typeof value !== "object" || isProxy(value) || Object.getPrototypeOf(value) !== Object.prototype) fail("INVALID_COMMAND", "Invalid colour attributes");
    const descriptors = Object.getOwnPropertyDescriptors(value), ownKeys = Reflect.ownKeys(descriptors);
    if (ownKeys.length !== keys.length || keys.some(key => !Object.hasOwn(descriptors, key))) fail("INVALID_COMMAND", "Invalid colour attributes");
    const result = {};
    for (const key of keys) {
        const descriptor = descriptors[key];
        if (!descriptor.enumerable || !Object.hasOwn(descriptor, "value")) fail("INVALID_COMMAND", "Invalid colour attributes");
        result[key] = descriptor.value;
    }
    return result;
}
function colour(value) { return Number.isInteger(value) && value >= 0 && value <= 15; }
function captureColourSelection(value) {
    const result = record(value, ["fg", "bg"]);
    if (!colour(result.fg) || !colour(result.bg)) fail("INVALID_COMMAND", "Invalid colour selection");
    return Object.freeze(result);
}
function characterAttrs(selection) {
    const {fg, bg} = captureColourSelection(selection);
    return Object.freeze({fg, bg: bg % 8, blink: bg >= 8});
}
function colorizeAttrs(selection, previousBlink) {
    if (typeof previousBlink !== "boolean") fail("INVALID_COMMAND", "Invalid previous Blink value");
    const {fg, bg, blink} = characterAttrs(selection);
    return Object.freeze({fg, bg, blink: previousBlink || blink});
}
function cleanupAttrs(selection) {
    const {fg, bg} = characterAttrs(selection);
    return Object.freeze({fg, bg, blink: false});
}
function previewColours(attrs) {
    const result = record(attrs, ["fg", "bg", "blink"]);
    if (!colour(result.fg) || !Number.isInteger(result.bg) || result.bg < 0 || result.bg > 7 || typeof result.blink !== "boolean") fail("INVALID_COMMAND", "Invalid canonical preview attributes");
    return Object.freeze({fg: result.fg, bg: result.bg});
}
module.exports = {captureColourSelection, characterAttrs, colorizeAttrs, cleanupAttrs, previewColours, COLOUR_ARROW_STEPS, stepColour};
