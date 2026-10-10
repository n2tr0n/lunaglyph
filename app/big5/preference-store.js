const fs = require("node:fs/promises");
const syncFs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const JSON5 = require("json5");
const {validateProfileHash, validateBankNavigation, validateBankPreferences} = require("./bank-preferences");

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
    async function transaction(changes, authorize = () => true) {
        const check = () => { if (!authorize()) throw Object.assign(new Error("Preference write is no longer authorized"), {code: "UNAUTHORIZED"}); };
        function snapshot() {
            const clone = JSON5.parse(JSON5.stringify(current));
            Object.assign(clone, changes());
            return JSON5.stringify(clone, undefined, "  ");
        }
        const temporary = `${file}.${process.pid}.${io.random()}.tmp`;
        let owned = false;
        try {
            check(); snapshot();
            const handle = await io.createExclusive(temporary); owned = true;
            if (handle?.close) await handle.close();
            check();
            await io.write(temporary, snapshot());
            // Refresh after every async operation. commitSync must not return a
            // Promise; adapters implement write + rename in one synchronous turn.
            check();
            const update = changes(), contents = JSON5.stringify({...JSON5.parse(JSON5.stringify(current)), ...update}, undefined, "  ");
            io.commitSync(temporary, file, contents); owned = false;
            Object.assign(current, update);
        } catch (error) {
            if (owned) {
                try { await io.unlink(temporary); }
                catch (cleanupError) { if (cleanupError.code !== "ENOENT") error.cleanupError = cleanupError; }
            }
            throw error;
        }
    }
    function rememberBig5Config(canonicalPath) {
        const result = pending.then(async () => {
            if (typeof canonicalPath !== "string" || !path.isAbsolute(canonicalPath) || canonicalPath.length < 1 || canonicalPath.length > 4096)
                throw Object.assign(new Error("Invalid canonical configuration path"), {code: "INVALID_RESOURCE"});
            await transaction(() => ({big5_default_config_path: canonicalPath}));
            return canonicalPath;
        });
        pending = result.catch(() => {});
        return result;
    }
    function readBankNavigation(profileHash) {
        validateProfileHash(profileHash);
        return validateBankPreferences(current.big5_character_banks).profiles[profileHash] || null;
    }
    function rememberBankNavigation(profileHash, value, authorize) {
        let navigation;
        try { validateProfileHash(profileHash); navigation = validateBankNavigation(value); }
        catch (error) { return Promise.reject(error); }
        const changes = () => {
            const saved = validateBankPreferences(current.big5_character_banks);
            if (!Object.hasOwn(saved.profiles, profileHash) && Object.keys(saved.profiles).length >= 32) throw Object.assign(new Error("At most 32 character-bank profiles can be remembered"), {code: "BANK_PROFILE_LIMIT"});
            return {big5_character_banks: {version: 1, profiles: {...saved.profiles, [profileHash]: navigation}}};
        };
        const result = pending.then(async () => { await transaction(changes, authorize); return navigation; });
        pending = result.catch(() => {});
        return result;
    }
    return Object.freeze({peek, rememberBig5Config, readBankNavigation, rememberBankNavigation});
}

module.exports = {createBig5PreferenceStore};
