const fs = require("node:fs/promises");
const syncFs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const JSON5 = require("json5");

function createBig5PreferenceStore({file, preferences, io = {
    read: file => fs.readFile(file, "utf8"),
    createExclusive: file => fs.open(file, "wx"),
    write: (file, contents) => fs.writeFile(file, contents),
    // No event-loop yield between fresh snapshot, replacement and publication:
    // legacy prefs.set is synchronous and therefore cannot interleave here.
    commitSync: (from, to, contents) => {
        syncFs.writeFileSync(from, contents);
        syncFs.renameSync(from, to);
    },
    unlink: file => fs.unlink(file),
    random: () => crypto.randomBytes(12).toString("hex")
}}) {
    const current = preferences;
    let pending = Promise.resolve();
    function peek(key) { return current[key]; }
    async function transaction(canonicalPath) {
        if (typeof canonicalPath !== "string" || !path.isAbsolute(canonicalPath) || canonicalPath.length < 1 || canonicalPath.length > 4096)
            throw Object.assign(new Error("Invalid canonical configuration path"), {code: "INVALID_RESOURCE"});
        function snapshot() {
            const clone = JSON5.parse(JSON5.stringify(current));
            clone.big5_default_config_path = canonicalPath;
            return JSON5.stringify(clone, undefined, "  ");
        }
        const temporary = `${file}.${process.pid}.${io.random()}.tmp`;
        let owned = false;
        try {
            const handle = await io.createExclusive(temporary); owned = true;
            if (handle?.close) await handle.close();
            await io.write(temporary, snapshot());
            // Refresh after every async operation. commitSync must not return a
            // Promise; adapters implement write + rename in one synchronous turn.
            io.commitSync(temporary, file, snapshot()); owned = false;
            current.big5_default_config_path = canonicalPath;
            return canonicalPath;
        } catch (error) {
            if (owned) {
                try { await io.unlink(temporary); }
                catch (cleanupError) { if (cleanupError.code !== "ENOENT") error.cleanupError = cleanupError; }
            }
            throw error;
        }
    }
    function rememberBig5Config(canonicalPath) {
        const result = pending.then(() => transaction(canonicalPath));
        pending = result.catch(() => {});
        return result;
    }
    return Object.freeze({peek, rememberBig5Config});
}

module.exports = {createBig5PreferenceStore};
