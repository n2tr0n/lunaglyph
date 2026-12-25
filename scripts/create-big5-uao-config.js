#!/usr/bin/env node
const fs = require("node:fs/promises");
const path = require("node:path");
const {randomBytes} = require("node:crypto");
const {createProfile} = require("../app/big5/profile");
const {loadLocalConfig} = require("../app/big5/profile-config");

function parseArgs(args) {
    const result = {resources: []};
    for (let i = 0; i < args.length; i++) {
        const key = args[i];
        if (key === "--resource-config") {
            if (!args[i + 1]) throw new Error("--resource-config requires a path");
            result.resources.push(args[++i]);
        } else if (["--source-config", "--output-config"].includes(key)) {
            if (result[key.slice(2)] || !args[i + 1] || args[i + 1].startsWith("--")) throw new Error(`${key} requires one path`);
            result[key.slice(2)] = args[++i];
        } else throw new Error(`Unknown option: ${key}`);
    }
    if (!result["source-config"] || !result["output-config"]) throw new Error("Usage: --source-config PATH --output-config PATH [--resource-config PATH ...]");
    if (result.resources.length > 30) throw new Error("At most 30 additional resource configs are allowed");
    return result;
}

async function main(args) {
    const options = parseArgs(args);
    const sourcePath = path.resolve(options["source-config"]);
    const outputPath = path.resolve(options["output-config"]);
    const source = await loadLocalConfig(sourcePath);
    const profilePath = path.resolve(__dirname, "../app/big5/data/ruby-uao-v1.json");
    const profileData = JSON.parse(await fs.readFile(profilePath, "utf8"));
    const profile = createProfile(profileData);
    const resources = [sourcePath];
    for (const file of options.resources) {
        const absolute = path.resolve(file);
        await loadLocalConfig(absolute);
        if (!resources.includes(absolute)) resources.push(absolute);
    }
    if (resources.length > 31) throw new Error("At most 31 auxiliary resource configs are allowed");
    const config = {
        profilePath,
        profileHash: profile.fingerprint,
        fontPath: source.fontPath,
        fontHash: source.fontHash,
        faceIndex: source.faceIndex,
        resourceConfigPaths: resources
    };
    const bytes = Buffer.from(`${JSON.stringify(config, null, 2)}\n`);
    if (bytes.length > 1024 * 1024) throw new Error("Generated config exceeds 1 MiB");
    const temporary = path.join(path.dirname(outputPath), `.${path.basename(outputPath)}.${randomBytes(16).toString("hex")}.tmp`);
    let handle, created = false;
    try {
        handle = await fs.open(temporary, "wx", 0o600); created = true;
        await handle.writeFile(bytes);
        await handle.sync();
        await handle.close(); handle = null;
        // Publish only complete, flushed bytes. Unlike rename, link refuses any
        // existing destination instead of overwriting it in a race.
        await fs.link(temporary, outputPath);
        await fs.unlink(temporary); created = false;
    } catch (error) {
        if (handle) { try { await handle.close(); } catch (closeError) { error.closeError = closeError; } }
        if (created) { try { await fs.unlink(temporary); } catch (cleanupError) { error.cleanupError = cleanupError; } }
        throw error;
    }
}

if (require.main === module) main(process.argv.slice(2)).catch(error => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
});

module.exports = {main, parseArgs};
