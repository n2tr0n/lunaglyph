const fs = require("node:fs/promises");
const path = require("node:path");
const {createBlank} = require("./model");
const {encodeProject, decodeProject, projectVersionFor} = require("./project");
const {fail, freeze} = require("./util");

function codecResources(bundle) {
    return {profile: bundle.profile, font: bundle.font, runtimeFingerprint: bundle.rendering.runtimeFingerprint, rendering: bundle.rendering};
}

function freezeResource(value, seen = new WeakSet()) {
    if (!value || (typeof value !== "object" && typeof value !== "function") || seen.has(value)) return value;
    seen.add(value);
    for (const child of Object.values(value)) freezeResource(child, seen);
    return Object.freeze(value);
}

function diagnosticFor(error) {
    let code, message;
    try { code = error != null ? error.code : undefined; } catch {}
    try { message = error != null ? error.message : undefined; } catch {}
    if (typeof code !== "string" || !code.trim()) code = "RESOURCE_UNAVAILABLE";
    if (typeof message !== "string" || !message.trim()) {
        if (typeof error === "string" && error.trim()) message = error;
        else if (error == null) message = `Resource unavailable (${String(error)})`;
        else message = "Resource unavailable";
    }
    return {code, message};
}

function validateBundle(bundle, configPath) {
    if (!bundle || typeof bundle.configPath !== "string" || !path.isAbsolute(bundle.configPath) ||
        !Array.isArray(bundle.resourceConfigPaths) || bundle.resourceConfigPaths.length > 31 ||
        Array.from(bundle.resourceConfigPaths).some(p => typeof p !== "string" || !p.trim() || !path.isAbsolute(p)) ||
        !bundle.profile || typeof bundle.profile.lookup !== "function" || !bundle.font || typeof bundle.font.hasGlyph !== "function" ||
        !bundle.rendering || !bundle.renderer || typeof bundle.renderer.render !== "function" ||
        typeof bundle.renderer.exportPng !== "function") fail("INVALID_RESOURCE", "Incomplete resource bundle");
    // Use the project's strict supported-resource contract, not the renderer's
    // wider experimental baseline range, before a bundle becomes selectable.
    const blank = createBlank({columns: 1, rows: 1, profile: bundle.profile, rendering: bundle.rendering});
    const decoded = decodeProject(encodeProject(blank, bundle.profile), () => codecResources(bundle));
    if (decoded.blockedReasons.length) fail("RESOURCE_MISMATCH", `Unsupported resource bundle: ${decoded.blockedReasons.join(", ")}`);
    const legacyBase = bundle.legacyBase;
    if (legacyBase && (legacyBase.legacyBase || !bundle.rendering.supplement || legacyBase.rendering?.supplement ||
        legacyBase.configPath !== bundle.configPath || legacyBase.profile !== bundle.profile || legacyBase.font !== bundle.font ||
        legacyBase.rendering.runtimeFingerprint !== bundle.rendering.runtimeFingerprint)) fail("INVALID_RESOURCE", "Invalid base rendering companion");
    return Object.freeze({configPath, resourceConfigPaths: Object.freeze([...bundle.resourceConfigPaths]),
        profile: freezeResource(bundle.profile), font: freezeResource(bundle.font),
        rendering: freeze(structuredClone(bundle.rendering)), renderer: freezeResource(bundle.renderer),
        ...(legacyBase ? {legacyBase: validateBundle(legacyBase, configPath)} : {})});
}

function createResourceRegistry({defaultConfigPath, loadBundle, canonicalize = fs.realpath}) {
    if (typeof defaultConfigPath !== "string" || !defaultConfigPath.trim() || typeof loadBundle !== "function" ||
        typeof canonicalize !== "function") fail("INVALID_RESOURCE", "Registry requires a default configuration and loader");
    const entries = new Map(), unavailable = new Map();
    let defaultPending;

    async function load(configPath) {
        const requestedPath = path.resolve(configPath);
        const canonicalPath = await canonicalize(requestedPath);
        if (typeof canonicalPath !== "string" || !path.isAbsolute(canonicalPath)) fail("INVALID_RESOURCE", "Invalid canonical configuration path");
        if (entries.has(canonicalPath)) return entries.get(canonicalPath).promise;
        // Reserve synchronously after canonicalization, before yielding to IO.
        // Published AND pending canonical configurations count toward the bound.
        if (entries.size >= 32) fail("RESOURCE_LIMIT", "At most 32 resource configurations may be registered");
        const entry = {bundle: null, promise: null};
        entries.set(canonicalPath, entry);
        entry.promise = Promise.resolve().then(() => loadBundle(canonicalPath)).then(candidate => {
            const bundle = validateBundle(candidate, canonicalPath);
            entry.bundle = bundle;
            for (const [p, diagnostic] of unavailable) {
                if (p === requestedPath || diagnostic.canonicalPath === canonicalPath) unavailable.delete(p);
            }
            return bundle;
        }).catch(error => {
            entries.delete(canonicalPath);
            throw error;
        });
        return entry.promise;
    }

    function defaultBundle() {
        if (!defaultPending) {
            defaultPending = load(defaultConfigPath).then(async root => {
                // Only the root's explicit declarations are discovered. Loaded
                // auxiliary and explicitly registered bundles never recurse.
                await Promise.all(root.resourceConfigPaths.map(async configPath => {
                    try { await load(configPath); }
                    catch (error) {
                        let canonicalPath;
                        try { canonicalPath = await canonicalize(configPath); } catch {}
                        unavailable.set(configPath, {canonicalPath, ...diagnosticFor(error)});
                    }
                }));
                return root;
            }).catch(error => { defaultPending = undefined; throw error; });
        }
        return defaultPending;
    }

    async function register(configPath) {
        if (typeof configPath !== "string" || !configPath.trim()) fail("INVALID_RESOURCE", "Configuration path is required");
        await defaultBundle();
        return load(configPath);
    }

    async function resolve(state) {
        await defaultBundle();
        for (const {bundle} of entries.values()) {
            if (!bundle || state?.profileId !== bundle.profile.id || state?.profileHash !== bundle.profile.fingerprint) continue;
            // The codec checks all saved supported rendering fields (including
            // case-insensitive palette), source integrity and byte identities.
            const bytes = Buffer.from(JSON.stringify({format: "moeB5ius-experiment", version: projectVersionFor(state), state}));
            for (const candidate of bundle.legacyBase ? [bundle, bundle.legacyBase] : [bundle]) {
                const decoded = decodeProject(bytes, () => codecResources(candidate));
                if (!decoded.blockedReasons.length) return candidate;
            }
        }
        return null;
    }

    function diagnostics() {
        return freeze(Array.from(unavailable, ([path, {code, message}]) => ({path, code, message})));
    }
    return Object.freeze({defaultBundle, resolve, register, diagnostics});
}

module.exports = {createResourceRegistry, codecResources};
