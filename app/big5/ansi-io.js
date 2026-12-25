const defaultFs = require("node:fs/promises");
const {constants} = require("node:fs");
const path = require("node:path");
const {randomBytes} = require("node:crypto");
const {encodeAnsi} = require("./ansi-write");
const {hasExternalAnsiMetadata} = require("./ansi-sauce");
const {MAX_ANSI_BYTES} = require("./import");
const {writeNewFile} = require("./new-file-io");
const {fail, hash, readBounded} = require("./util");
const {classifyFile} = require("../file-routing");

const sameFile = (left, right) => left.dev === right.dev && left.ino === right.ino;
const ansiChanged = () => fail("ANSI_DESTINATION_CHANGED", "The active ANSI file changed or is missing. Use Save As to save to a new file.");

function createAnsiIO({fs = defaultFs} = {}) {
    let queue = Promise.resolve();
    function enqueue(write) {
        const pending = queue.then(write);
        queue = pending.catch(() => undefined);
        return pending;
    }
    async function replaceFile(canonical, bytes, recheck) {
        const temporary = path.join(path.dirname(canonical), `.${path.basename(canonical)}.${randomBytes(16).toString("hex")}.tmp`);
        let handle = null, created = false;
        try {
            handle = await fs.open(temporary, "wx", 0o600); created = true;
            await handle.writeFile(bytes); await handle.sync(); await handle.close(); handle = null;
            await recheck();
            await fs.rename(temporary, canonical);
        } catch (error) {
            if (handle) { try { await handle.close(); } catch (closeError) { error.closeError = closeError; } }
            if (created) { try { await fs.unlink(temporary); } catch (cleanupError) { error.cleanupError = cleanupError; } }
            throw error;
        }
    }
    async function openAnsi(file) {
        const {path: selected} = classifyFile(file);
        const canonicalPath = path.join(await fs.realpath(path.dirname(selected)), path.basename(selected));
        // Check the opened handle without waiting for a writer on a named pipe.
        const flags = constants.O_RDONLY | (constants.O_NONBLOCK ?? 0);
        return {canonicalPath, bytes: await readBounded(canonicalPath, MAX_ANSI_BYTES, fs, flags)};
    }
    async function checkAnsiDestination(selected, expectedSha256, expectedCanonicalPath) {
        try {
            const directory = await fs.realpath(path.dirname(selected));
            const canonical = path.join(directory, path.basename(selected));
            if (expectedCanonicalPath !== undefined && canonical !== expectedCanonicalPath) ansiChanged();
            const stat = await fs.lstat(canonical);
            if (stat.isSymbolicLink()) fail("SYMLINK_DESTINATION", "Save cannot replace a symbolic link. Use Save As to save to a new file.");
            if (!stat.isFile()) fail("INVALID_DESTINATION", "Save destination is not a regular file.");
            const flags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0);
            const bytes = await readBounded(canonical, MAX_ANSI_BYTES, fs, flags);
            const current = await fs.lstat(canonical);
            if (!current.isFile() || !sameFile(stat, current) || stat.size !== current.size ||
                stat.mtimeMs !== current.mtimeMs || stat.ctimeMs !== current.ctimeMs || hash(bytes) !== expectedSha256) ansiChanged();
            return {canonical, stat: current, bytes};
        } catch (error) {
            if (["ENOENT", "ENOTDIR", "ELOOP", "RESOURCE_LIMIT", "INVALID_RESOURCE"].includes(error.code)) ansiChanged();
            throw error;
        }
    }
    async function saveAnsi({state, defaults, destination, expectedSha256, expectedCanonicalPath}) {
        if (typeof destination !== "string" || path.extname(destination).toLowerCase() !== ".ans") {
            fail("INVALID_EXTENSION", "Big5 ANSI destination must use the .ans extension.");
        }
        const bytes = encodeAnsi(state, defaults);
        const sha256 = hash(bytes);
        if (expectedSha256 !== undefined) {
            const selected = path.resolve(destination);
            return enqueue(async () => {
                const existing = await checkAnsiDestination(selected, expectedSha256, expectedCanonicalPath);
                if (hasExternalAnsiMetadata(existing.bytes)) {
                    fail("ANSI_EXTERNAL_METADATA", "This file has SAUCE metadata that cannot be saved in place. Use Save As to keep the original.");
                }
                await replaceFile(existing.canonical, bytes, async () => {
                    const current = await checkAnsiDestination(selected, expectedSha256, existing.canonical);
                    if (!sameFile(current.stat, existing.stat)) ansiChanged();
                });
                return {path: selected, canonicalPath: existing.canonical, sha256};
            });
        }
        try {
            return {...await writeNewFile({bytes, destination, includeCanonicalPath: true}, fs), sha256};
        } catch (error) {
            if (error.code === "EEXIST") {
                throw Object.assign(new Error("Choose a new .ans filename; existing files are never replaced.", {cause: error}),
                    {code: error.code, cleanupError: error.cleanupError});
            }
            throw error;
        }
    }
    return Object.freeze({openAnsi, saveAnsi});
}
module.exports = {createAnsiIO};
