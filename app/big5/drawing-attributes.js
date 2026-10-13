"use strict";
const {isProxy} = require("node:util").types;
const {fail, freeze} = require("./util");

function captureDrawingAttrs(attrs, width) {
    if (![1, 2].includes(width) || isProxy(attrs) || !Array.isArray(attrs) || Object.getPrototypeOf(attrs) !== Array.prototype) fail("INVALID_COMMAND", "Expected per-cell drawing colours");
    const fields = Object.getOwnPropertyDescriptors(attrs);
    if (fields.length.value !== width || Reflect.ownKeys(fields).length !== width + 1) fail("INVALID_COMMAND", "Drawing colours must match character width");
    const captured = Array.from({length: width}, (_, i) => {
        const field = fields[i];
        if (!field?.enumerable || !Object.hasOwn(field, "value")) fail("INVALID_COMMAND", "Drawing colours require dense data fields");
        const pair = field.value;
        if (!pair || isProxy(pair) || ![Object.prototype, null].includes(Object.getPrototypeOf(pair))) fail("INVALID_COMMAND", "Expected drawing colour pair");
        const values = Object.getOwnPropertyDescriptors(pair);
        if (Reflect.ownKeys(values).length !== 2 || ["fg", "bg"].some(key => !values[key]?.enumerable || !Object.hasOwn(values[key], "value"))) fail("INVALID_COMMAND", "Drawing colour pairs require FG and BG data");
        const fg = values.fg.value, bg = values.bg.value;
        if (!Number.isInteger(fg) || fg < 0 || fg > 15 || !Number.isInteger(bg) || bg < 0 || bg > 7) fail("INVALID_COMMAND", "Invalid drawing colours");
        return {fg, bg};
    });
    return freeze(captured);
}
function uniformDrawingAttrs(fg, bg, width) {
    if (![1, 2].includes(width)) fail("INVALID_COMMAND", "Invalid drawing width");
    return captureDrawingAttrs(Array.from({length: width}, () => ({fg, bg})), width);
}
module.exports = {captureDrawingAttrs, uniformDrawingAttrs};
