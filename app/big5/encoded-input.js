const {fail, freeze} = require("./util");

// Capture untrusted caller-owned data before joining the session edit queue.
function captureEncodedInput(command) {
    const keys = ["type", "bytes", "profileHash", "documentEpoch"];
    if (!command || ![Object.prototype, null].includes(Object.getPrototypeOf(command))) fail("INVALID_COMMAND", "Encoded input requires a data record");
    const fields = Object.getOwnPropertyDescriptors(command);
    if (Object.hasOwn(fields, "mode")) keys.push("mode");
    if (Reflect.ownKeys(fields).length !== keys.length || keys.some(key => !fields[key]?.enumerable || !Object.hasOwn(fields[key], "value"))) fail("INVALID_COMMAND", "Unexpected or accessor encoded input fields");
    const value = Object.fromEntries(keys.map(key => [key, fields[key].value]));
    if (Object.hasOwn(value, "mode") && value.mode !== "overwrite") fail("INVALID_COMMAND", "Encoded input only supports an explicit overwrite override");
    if (value.type !== "typeEncoded" || typeof value.profileHash !== "string" || !/^[0-9a-f]{64}$/.test(value.profileHash) ||
        !Number.isSafeInteger(value.documentEpoch) || value.documentEpoch < 0) fail("INVALID_COMMAND", "Invalid encoded input identity");
    const bytes = value.bytes;
    if (!Array.isArray(bytes) || Object.getPrototypeOf(bytes) !== Array.prototype) fail("INVALID_COMMAND", "Encoded bytes require a plain array");
    const descriptors = Object.getOwnPropertyDescriptors(bytes), length = descriptors.length?.value;
    if (![1, 2].includes(length) || Reflect.ownKeys(descriptors).length !== length + 1) fail("INVALID_COMMAND", "Encoded bytes require one or two dense bytes");
    value.bytes = [];
    for (let i = 0; i < length; i++) {
        const field = descriptors[i];
        if (!field?.enumerable || !Object.hasOwn(field, "value") || !Number.isInteger(field.value) || field.value < 0 || field.value > 255) fail("INVALID_COMMAND", "Invalid encoded byte field");
        value.bytes.push(field.value);
    }
    return freeze(value);
}
module.exports = {captureEncodedInput};
