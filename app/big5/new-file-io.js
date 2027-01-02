const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");

async function writeNewFile({bytes, destination, includeCanonicalPath = false, checkDestination}, filesystem = fs) {
    const snapshot = Buffer.from(bytes);
    const selected = path.resolve(destination);
    const directory = await filesystem.realpath(path.dirname(selected));
    const canonical = path.join(directory, path.basename(selected));
    if (checkDestination) await checkDestination(canonical);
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
    try {
        if (checkDestination) await checkDestination(canonical);
        await filesystem.link(temporary, canonical);
    }
    catch (error) {
        if (owned) {
            try { await filesystem.unlink(temporary); } catch (cleanupError) { error.cleanupError = cleanupError; }
        }
        throw error;
    }
    const saved = {path: selected, ...(includeCanonicalPath && {canonicalPath: canonical})};
    try { await filesystem.unlink(temporary); }
    catch (cleanupError) { return {...saved, cleanupError}; }
    return saved;
}

module.exports = {writeNewFile};
