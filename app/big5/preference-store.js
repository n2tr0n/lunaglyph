const fs = require("node:fs/promises");
const syncFs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const JSON5 = require("json5");
const {validateProfileHash, validateBankNavigation, validateBankPreferences} = require("./bank-preferences");
const {dataRecord} = require("./bank-preferences");
const {captureGlyphBorders, readGlyphBorders} = require("./glyph-border-settings");
const {emptyPersonalProfile, capturePersonalOperation, capturePersonalRecord, validatePersonalProfileHash,
    validatePersonalPreferences, reducePersonalBanks} = require("./personal-banks");

function commitPreferenceSync(from, to, contents) {
    syncFs.writeFileSync(from, contents);
    // No work follows a successful local rename inside the default adapter.
    syncFs.renameSync(from, to);
}
const confirmedPersonalNoncommits = new WeakSet();
const isConfirmedPersonalNoncommit = error => confirmedPersonalNoncommits.has(error);

function createBig5PreferenceStore({file, preferences, io = {
    read: file => fs.readFile(file, "utf8"),
    createExclusive: file => fs.open(file, "wx"),
    write: (file, contents) => fs.writeFile(file, contents),
    // No event-loop yield between fresh snapshot, replacement and publication:
    // legacy prefs.set is synchronous and therefore cannot interleave here.
    commitSync: commitPreferenceSync,
    unlink: file => fs.unlink(file),
    random: () => crypto.randomBytes(12).toString("hex")
}}) {
    const current = preferences;
    let pending = Promise.resolve();
    let glyphRevision = 0;
    function readGlyphBorderSettings() {
        return {revision: glyphRevision, settings: readGlyphBorders(current.big5_glyph_borders)};
    }
    function rememberGlyphBorderSettings(value, authorize = () => true) {
        let request, settings;
        try {
            request = dataRecord(value, ["expectedRevision", "settings"]);
            if (!Number.isSafeInteger(request.expectedRevision) || request.expectedRevision < 0) throw Error("Invalid expected revision");
            settings = captureGlyphBorders(request.settings);
        } catch (cause) {
            return Promise.reject(Object.assign(Error("Invalid glyph border request", {cause}), {code: "GLYPH_BORDER_INVALID"}));
        }
        const result = pending.then(async () => {
            try {
                if (!authorize()) throw Object.assign(Error("Settings write is no longer authorized"), {code: "UNAUTHORIZED"});
                if (request.expectedRevision !== glyphRevision) throw Object.assign(Error("Settings changed in another window; review before retrying"), {code: "GLYPH_BORDER_CONFLICT"});
                const before = readGlyphBorderSettings().settings;
                if (before.visible === settings.visible && before.color === settings.color &&
                    before.theme === settings.theme &&
                    before.revealSampledGlyph === settings.revealSampledGlyph &&
                    before.closeFavoritesOnBankSelect === settings.closeFavoritesOnBankSelect &&
                    before.allowBlockOverwrite === settings.allowBlockOverwrite) return readGlyphBorderSettings();
                await transaction(() => ({big5_glyph_borders: {...settings}}), authorize);
                glyphRevision++;
                return readGlyphBorderSettings();
            } catch (cause) {
                const error = ["UNAUTHORIZED", "GLYPH_BORDER_CONFLICT", "GLYPH_BORDER_INVALID"].includes(cause.code) ? cause :
                    Object.assign(Error(`Settings were not saved: ${cause.message}`, {cause}), {code: "GLYPH_BORDER_SAVE_FAILED"});
                if (cause.cleanupError) error.cleanupError = cause.cleanupError;
                error.snapshot = readGlyphBorderSettings();
                throw error;
            }
        });
        pending = result.catch(() => {});
        return result;
    }
    function peek(key) { return current[key]; }
    async function transaction(changes, authorize = () => true, markPossibleReplacement = () => {}) {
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
            // A custom adapter could replace the file and then throw.
            if (io.commitSync !== commitPreferenceSync) markPossibleReplacement();
            io.commitSync(temporary, file, contents);
            markPossibleReplacement();
            owned = false;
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
            return {big5_character_banks: {version: saved.version, profiles: {...saved.profiles, [profileHash]: navigation}}};
        };
        const result = pending.then(async () => { await transaction(changes, authorize); return navigation; });
        pending = result.catch(() => {});
        return result;
    }
    function readPersonalBanks(profileHash) {
        validatePersonalProfileHash(profileHash);
        return validatePersonalPreferences(current.big5_personal_character_banks).profiles[profileHash] || emptyPersonalProfile();
    }
    function mutatePersonalBanks(profileHash, value, {authorize = () => true, createBankId = () => crypto.randomBytes(16).toString("hex"), lookupEntry} = {}) {
        let request, operation;
        try {
            validatePersonalProfileHash(profileHash);
            request = capturePersonalRecord(value, ["expectedRevision", "operation"]);
            if (!Number.isSafeInteger(request.expectedRevision) || request.expectedRevision < 0) throw Object.assign(Error("Invalid expected revision"), {code: "PERSONAL_BANK_INVALID"});
            operation = capturePersonalOperation(request.operation);
        } catch (error) { return Promise.reject(error); }
        const result = pending.then(async () => {
            const check = () => { if (!authorize()) throw Object.assign(Error("Personal-bank write is no longer authorized"), {code: "UNAUTHORIZED"}); };
            let next, allocatedId, possibleReplacement = false;
            const changes = () => {
                const saved = validatePersonalPreferences(current.big5_personal_character_banks);
                const before = saved.profiles[profileHash] || emptyPersonalProfile();
                if (before.revision !== request.expectedRevision) throw Object.assign(Error("Personal banks changed in another window; review before retrying"), {code: "PERSONAL_BANK_CONFLICT", state: before});
                const reduced = reducePersonalBanks(before, operation, {createBankId: allocatedId ? () => allocatedId : createBankId, lookupEntry});
                next = reduced.state;
                if ((operation.type === "createBank" || operation.type === "transferFavourites") && reduced.changed)
                    allocatedId = next.banks[next.banks.length - 1].id;
                if (!reduced.changed) return null;
                return {big5_personal_character_banks: validatePersonalPreferences({version: 1, profiles: {...saved.profiles, [profileHash]: next}})};
            };
            try {
                check();
                if (!changes()) return next;
                await transaction(changes, authorize, () => { possibleReplacement = true; });
                return next;
            } catch (error) {
                const known = ["UNAUTHORIZED", "PERSONAL_BANK_INVALID", "PERSONAL_BANK_LIMIT", "PERSONAL_BANK_CONFLICT", "PERSONAL_BANK_TARGET_MISSING"];
                if (!known.includes(error.code)) {
                    const failure = Object.assign(new Error(`Personal banks were not saved: ${error.message}`, {cause: error}), {code: "PERSONAL_BANK_SAVE_FAILED"});
                    if (error.cleanupError) failure.cleanupError = error.cleanupError;
                    error = failure;
                }
                try { error.state = readPersonalBanks(profileHash); } catch { /* Preserve malformed records without publishing defaults. */ }
                if (!possibleReplacement) confirmedPersonalNoncommits.add(error);
                throw error;
            }
        });
        pending = result.catch(() => {});
        return result;
    }
    return Object.freeze({peek, rememberBig5Config, readBankNavigation, rememberBankNavigation, readPersonalBanks, mutatePersonalBanks,
        readGlyphBorderSettings, rememberGlyphBorderSettings});
}

module.exports = {createBig5PreferenceStore, isConfirmedPersonalNoncommit};
