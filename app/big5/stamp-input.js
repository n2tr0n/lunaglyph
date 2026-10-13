const {captureEncodedInput} = require("./encoded-input");
const {fail, freeze} = require("./util");
const {isProxy} = require("node:util").types;
const {captureDrawingAttrs} = require("./drawing-attributes");

// The physical target and typing attributes belong to receipt, not execution.
function captureStampInput(command) {
    if (!command || isProxy(command) || ![Object.prototype, null].includes(Object.getPrototypeOf(command))) fail("INVALID_COMMAND", "Stamp input requires a data record");
    const fields = Object.getOwnPropertyDescriptors(command);
    const split = Object.hasOwn(fields, "attrs");
    const keys = ["type", "bytes", "profileHash", "documentEpoch", "x", "y", ...(split ? ["attrs"] : ["fg", "bg"])];
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_COMMAND", "Unexpected or accessor stamp fields");
    const value = Object.fromEntries(keys.map(key => [key, fields[key].value]));
    if (value.type !== "stampEncoded" || !Number.isSafeInteger(value.x) || value.x < 0 || !Number.isSafeInteger(value.y) || value.y < 0 ||
        (!split && (!Number.isInteger(value.fg) || value.fg < 0 || value.fg > 15 || !Number.isInteger(value.bg) || value.bg < 0 || value.bg > 7))) fail("INVALID_COMMAND", "Invalid stamp coordinates or colours");
    const encoded = captureEncodedInput({type: "typeEncoded", bytes: value.bytes, profileHash: value.profileHash, documentEpoch: value.documentEpoch});
    if (split) value.attrs = captureDrawingAttrs(value.attrs, encoded.bytes.length);
    return freeze({...value, bytes: encoded.bytes});
}
module.exports = {captureStampInput};
