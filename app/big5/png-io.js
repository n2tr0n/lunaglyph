const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const {fail} = require("./util");

async function writePng({bytes, destination}, options = {}) {
    if (!(bytes instanceof Uint8Array)) fail("INVALID_PNG", "PNG bytes must be a Uint8Array");
    if (typeof destination !== "string" || path.extname(destination).toLowerCase() !== ".png") fail("INVALID_EXTENSION", "PNG destination must use the .png extension");
    const filesystem = options.fs || fs;
    const snapshot = Buffer.from(bytes);
    const selected = path.resolve(destination);
    const directory = await filesystem.realpath(path.dirname(selected));
    const canonical = path.join(directory, path.basename(selected));
    const temporary = path.join(directory, `.${path.basename(selected)}.${crypto.randomBytes(16).toString("hex")}.tmp`);
    let handle;
    let owned = false;
    let primary;
    let closeError;
    try {
        handle = await filesystem.open(temporary, "wx", 0o600);
        owned = true;
        await handle.writeFile(snapshot);
        await handle.sync();
    } catch (error) { primary = error; }
    if (handle) {
        try { await handle.close(); } catch (error) { closeError = error; }
    }
    if (!primary && closeError) primary = closeError;
    if (primary) {
        if (closeError && primary !== closeError) primary.closeError = closeError;
        if (owned) {
            try { await filesystem.unlink(temporary); } catch (error) { primary.cleanupError = error; }
        }
        throw primary;
    }
    try { await filesystem.link(temporary, canonical); }
    catch (error) {
        if (owned) {
            try { await filesystem.unlink(temporary); } catch (cleanupError) { error.cleanupError = cleanupError; }
        }
        throw error;
    }
    try { await filesystem.unlink(temporary); }
    catch (cleanupError) { return {path: selected, cleanupError}; }
    return {path: selected};
}

module.exports = {writePng};
