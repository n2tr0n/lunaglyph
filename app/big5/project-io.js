const defaultFs = require("node:fs/promises");
const path = require("node:path");
const {randomBytes} = require("node:crypto");
const {encodeProject, decodeProject} = require("./project");
const {encodeAnsi} = require("./ansi-write");
const {writeNewFile} = require("./new-file-io");
const {fail, freeze, readBounded} = require("./util");

function projectPath(file) {
    if (typeof file !== "string" || path.extname(file).toLowerCase() !== ".mb5") fail("INVALID_EXTENSION", "Editable projects require .mb5");
    return path.resolve(file);
}

function createProjectIO({fs = defaultFs, resolveResources = async () => null} = {}) {
    let queue = Promise.resolve();
    async function checkDestination(destination, sourcePath) {
        let dest;
        try { dest = await fs.lstat(destination); } catch (error) { if (error.code !== "ENOENT") throw error; }
        if (dest?.isSymbolicLink()) fail("SYMLINK_DESTINATION", "Save cannot replace a symbolic-link destination");
        if (dest && !dest.isFile()) fail("INVALID_DESTINATION", "Save destination is not a regular file");
        const parent = await fs.realpath(path.dirname(destination));
        const canonical = path.join(parent, path.basename(destination));
        if (sourcePath) {
            const original = await fs.stat(sourcePath), originalPath = await fs.realpath(sourcePath);
            if (canonical === originalPath || (dest && dest.dev === original.dev && dest.ino === original.ino)) fail("SOURCE_OVERWRITE", "Editable save cannot overwrite the original ANSI source");
        }
        return canonical;
    }
    function save({state, profile, destination, sourcePath}) {
        let savedState, encoded, selected;
        // Capture before queuing: later edits and mutable external input must not
        // change either the written bytes or the returned saved checkpoint.
        try { selected = projectPath(destination); savedState = freeze(structuredClone(state)); encoded = encodeProject(savedState, profile); }
        catch (error) { return Promise.reject(error); }
        const pending = queue.then(async () => {
            const canonical = await checkDestination(selected, sourcePath);
            const temporary = path.join(path.dirname(canonical), `.${path.basename(canonical)}.${randomBytes(16).toString("hex")}.tmp`);
            let handle = null, created = false;
            try {
                handle = await fs.open(temporary, "wx", 0o600); created = true;
                await handle.writeFile(encoded); await handle.sync(); await handle.close(); handle = null;
                await checkDestination(selected, sourcePath);
                await fs.rename(temporary, canonical); created = false;
                return {savedState, path: selected};
            } catch (error) {
                if (handle) { try { await handle.close(); } catch (closeError) { error.closeError = closeError; } }
                if (created) { try { await fs.unlink(temporary); } catch (cleanupError) { error.cleanupError = cleanupError; } }
                throw error;
            }
        });
        queue = pending.catch(() => undefined); // Only the queue recovers; caller sees failure.
        return pending;
    }
    async function open(file, {resolveResources: resolve = resolveResources} = {}) {
        const selected = projectPath(file);
        const bytes = await readBounded(selected, 16 * 1024 * 1024, fs);
        const initial = decodeProject(bytes);
        const resources = await resolve(initial.state);
        return decodeProject(bytes, () => resources);
    }
    async function saveAnsi({state, defaults, destination}) {
        if (typeof destination !== "string" || path.extname(destination).toLowerCase() !== ".ans") {
            fail("INVALID_EXTENSION", "Big5 ANSI destination must use the .ans extension.");
        }
        const bytes = encodeAnsi(state, defaults);
        try {
            return await writeNewFile({bytes, destination}, fs);
        } catch (error) {
            if (error.code === "EEXIST") {
                throw Object.assign(new Error("Choose a new .ans filename; existing files are never replaced.", {cause: error}),
                    {code: error.code, cleanupError: error.cleanupError});
            }
            throw error;
        }
    }
    return Object.freeze({save, saveAnsi, open});
}
module.exports = {createProjectIO};
