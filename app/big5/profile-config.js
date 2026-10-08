const path = require("node:path");
const {createProfile} = require("./profile");
const {fail, hash, parseJson, readBounded} = require("./util");

async function loadLocalConfig(file) {
    const config = parseJson(await readBounded(file, 1024 * 1024), 1024 * 1024);
    if (!config || typeof config !== "object" || typeof config.profilePath !== "string" || typeof config.fontPath !== "string" ||
        !/^[0-9a-f]{64}$/.test(config.profileHash) || !/^[0-9a-f]{64}$/.test(config.fontHash) ||
        !Number.isInteger(config.faceIndex) || config.faceIndex < 0) fail("INVALID_RESOURCE", "Invalid local resource configuration");
    const auxiliaryPaths = config.resourceConfigPaths === undefined ? [] : config.resourceConfigPaths;
    if (!Array.isArray(auxiliaryPaths) || auxiliaryPaths.length > 31 ||
        Array.from(auxiliaryPaths).some(file => typeof file !== "string" || !file.trim())) fail("INVALID_RESOURCE", "Invalid auxiliary resource configurations");
    const resourceConfigPaths = auxiliaryPaths.map(auxiliary => path.resolve(path.dirname(file), auxiliary));
    const profilePath = path.resolve(path.dirname(file), config.profilePath);
    const fontPath = path.resolve(path.dirname(file), config.fontPath);
    const profile = createProfile(parseJson(await readBounded(profilePath, 1024 * 1024), 1024 * 1024));
    const fontBytes = await readBounded(fontPath, 64 * 1024 * 1024);
    if (profile.fingerprint !== config.profileHash || hash(fontBytes) !== config.fontHash) fail("RESOURCE_MISMATCH", "Configured profile or font fingerprint does not match");
    return {profile, profilePath, fontPath, fontHash: config.fontHash, faceIndex: config.faceIndex, resourceConfigPaths};
}
module.exports = {loadLocalConfig};
