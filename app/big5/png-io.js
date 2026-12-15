const path = require("node:path");
const {writeNewFile} = require("./new-file-io");
const {fail} = require("./util");

async function writePng({bytes, destination}, options = {}) {
    if (!(bytes instanceof Uint8Array)) fail("INVALID_PNG", "PNG bytes must be a Uint8Array");
    if (typeof destination !== "string" || path.extname(destination).toLowerCase() !== ".png") fail("INVALID_EXTENSION", "PNG destination must use the .png extension");
    return writeNewFile({bytes, destination}, options.fs || undefined);
}

module.exports = {writePng};
