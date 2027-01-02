const {createHash} = require("node:crypto");
const {createReadStream} = require("node:fs");
const {appendFile, lstat, readFile, readdir, writeFile} = require("node:fs/promises");
const {join} = require("node:path");

const packageSuffixes = {
    "packages-linux": ["Linux-x64.AppImage", "Linux-x64.deb", "Linux-x64.rpm"],
    "packages-windows": ["Windows-x64-Setup.exe", "Windows-x64-Portable.zip"],
    "packages-macos": ["macOS-universal.dmg"]
};
const maxAssetSize = 2 * 1024 ** 3;
const unsignedWarning = "**Unsigned builds:** Binaries are unsigned. The macOS app is not notarized.";

async function checkEntries(directory, expected) {
    const entries = await readdir(directory, {withFileTypes: true});
    if (entries.length !== expected.length || entries.some(entry => !expected.includes(entry.name))) {
        throw Error(`Unexpected package filenames in ${directory}: ${entries.map(entry => entry.name).join(", ")}`);
    }
    return entries;
}

async function readPackages(directory, version) {
    const platforms = await checkEntries(directory, Object.keys(packageSuffixes));
    const packages = [];
    for (const [platform, suffixes] of Object.entries(packageSuffixes)) {
        if (!platforms.find(entry => entry.name === platform).isDirectory()) {
            throw Error(`Expected an artifact directory for ${platform}`);
        }
        const names = suffixes.map(suffix => `LunaGlyph-${version}-${suffix}`);
        const folder = join(directory, platform);
        await checkEntries(folder, names);
        for (const name of names) {
            const file = join(folder, name);
            const stat = await lstat(file);
            if (!stat.isFile() || stat.size === 0 || stat.size >= maxAssetSize) {
                throw Error(`Expected a regular package file under 2 GiB with nonzero size: ${name}`);
            }
            const hash = createHash("sha256");
            for await (const chunk of createReadStream(file)) hash.update(chunk);
            packages.push({name, file, size: stat.size, digest: hash.digest("hex")});
        }
    }
    return packages;
}

function releaseBody(notes, tag, marker) {
    const headings = [...notes.matchAll(/^##[ \t]+(.+)\r?$/gm)];
    const matches = headings.filter(heading => heading[1].trim() === tag);
    if (matches.length !== 1) throw Error(`Expected one release notes section for ${tag}`);
    const heading = matches[0];
    const next = headings[headings.indexOf(heading) + 1];
    const section = notes.slice(heading.index + heading[0].length, next?.index).trim().replace(/\r\n/g, "\n");
    if (!section) throw Error(`Empty release notes section for ${tag}`);
    const warning = section.includes(unsignedWarning) ? "" : `\n\n${unsignedWarning}`;
    return `${section}${warning}\n\n${marker}`;
}

async function listAll(request, path) {
    const entries = [];
    for (let page = 1; ; page++) {
        const batch = await request(`${path}?per_page=100&page=${page}`);
        entries.push(...batch);
        if (batch.length < 100) return entries;
    }
}

async function checkTag(request, tag, commit) {
    let {object} = await request(`/git/ref/tags/${encodeURIComponent(tag)}`);
    while (object.type === "tag") {
        ({object} = await request(`/git/tags/${object.sha}`));
    }
    if (object.type !== "commit" || object.sha !== commit) {
        throw Error(`Release tag ${tag} no longer points to the tested commit ${commit}`);
    }
}

async function prepareRelease({directory, tag, commit, runId, notes, buildSums, sumsPath, request, report}) {
    if (!/^v\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?$/.test(tag) ||
        !/^[a-f0-9]{40}$/.test(commit) || !/^\d+$/.test(runId)) {
        throw Error("Expected a version tag, tested commit, and Actions run ID");
    }
    const packages = await readPackages(directory, tag.slice(1));
    const sums = packages.map(pkg => `${pkg.digest}  ${pkg.name}\n`).join("");
    if (buildSums?.replace(/\r\n/g, "\n").trim() !== sums.trim()) {
        throw Error("Downloaded packages do not match the build checksums");
    }
    await writeFile(sumsPath, sums);
    const marker = `<!-- LunaGlyph release run ${runId}, commit ${commit} -->`;
    const body = releaseBody(notes, tag, marker);
    const prerelease = /^v\d+\.\d+\.\d+-(?:alpha|beta)(?:[.-]|\d|$)/i.test(tag);
    await report(`### Release preparation: ${tag}\n\nTested commit: \`${commit}\`\n\n`);

    const releases = (await listAll(request, "/releases")).filter(release => release.tag_name === tag);
    function checkDraft(release) {
        if (release.draft !== true || release.published_at != null) {
            throw Error(`Release ${tag} has already been published`);
        }
        if (release.tag_name !== tag || release.body?.trimEnd() !== body || release.prerelease !== prerelease) {
            throw Error(`Conflicting draft for ${tag}: different run, commit, notes, or prerelease setting`);
        }
    }
    for (const release of releases) checkDraft(release);
    if (releases.length > 1) throw Error(`Multiple drafts found for ${tag}`);
    await checkTag(request, tag, commit);
    // The tag already exists; do not ask GitHub to create it from a commitish.
    const draft = releases[0] ?? await request("/releases", {
        method: "POST", json: {tag_name: tag, name: `LunaGlyph ${tag}`, body, draft: true, prerelease}
    });
    checkDraft(draft);
    await report(`[Open draft release](${draft.html_url})\n\n`);
    const releasePath = `/releases/${draft.id}`;
    const assetsPath = `${releasePath}/assets`;

    function checkAssets(assets) {
        const seen = new Set();
        for (const asset of assets) {
            const pkg = packages.find(pkg => pkg.name === asset.name);
            if (!pkg || seen.has(asset.name) || asset.label || asset.state !== "uploaded" ||
                asset.size !== pkg.size || asset.digest !== `sha256:${pkg.digest}`) {
                throw Error(`Conflicting asset ${asset.name}: unexpected name, label, state, size, or SHA-256 digest`);
            }
            seen.add(asset.name);
        }
        return seen;
    }

    const uploaded = checkAssets(await listAll(request, assetsPath));
    for (const pkg of packages) {
        if (uploaded.has(pkg.name)) continue;
        // Check again before each write in case someone edited or published the draft.
        checkDraft(await request(releasePath));
        const url = new URL(draft.upload_url.replace(/\{\?name,label\}$/, ""));
        url.searchParams.set("name", pkg.name);
        await request(url.href, {method: "POST", file: pkg.file, size: pkg.size});
    }
    if (checkAssets(await listAll(request, assetsPath)).size !== packages.length) {
        throw Error("GitHub did not list all six uploaded release assets");
    }
    checkDraft(await request(releasePath));
    await checkTag(request, tag, commit);
    const rows = packages.map(pkg => `| ${pkg.name} | ${pkg.size} | \`${pkg.digest}\` |`);
    await report(`**All six assets verified. Ready for manual review.**\n\n` +
        `| Asset | Bytes | SHA-256 |\n| --- | ---: | --- |\n${rows.join("\n")}\n`);
}

async function main() {
    const {GITHUB_EVENT_NAME, GITHUB_REF_TYPE, GITHUB_REF_NAME, GITHUB_RUN_ID, GITHUB_REPOSITORY,
        GITHUB_API_URL, GITHUB_STEP_SUMMARY, GH_TOKEN, SOURCE_COMMIT, VERSION, BUILD_SHA256SUMS} = process.env;
    const [directory, sumsPath] = process.argv.slice(2);
    if (GITHUB_EVENT_NAME !== "push" || GITHUB_REF_TYPE !== "tag" || GITHUB_REF_NAME !== `v${VERSION}` ||
        !GH_TOKEN || !GITHUB_STEP_SUMMARY || !directory || !sumsPath) {
        throw Error("Run release preparation from the matching version tag push in GitHub Actions");
    }
    async function request(path, {method = "GET", json, file, size} = {}) {
        const url = new URL(path.startsWith("/") ? `${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}${path}` : path);
        if (url.origin !== new URL(GITHUB_API_URL).origin && url.origin !== "https://uploads.github.com") {
            throw Error(`Unexpected GitHub API host: ${url.origin}`);
        }
        const headers = {
            Authorization: `Bearer ${GH_TOKEN}`,
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28"
        };
        let body;
        if (file) {
            headers["Content-Type"] = "application/octet-stream";
            headers["Content-Length"] = String(size);
            body = createReadStream(file);
        } else if (json) {
            headers["Content-Type"] = "application/json";
            body = JSON.stringify(json);
        }
        const response = await fetch(url, {method, headers, body, duplex: file ? "half" : undefined, redirect: "error"});
        if (!response.ok) {
            const details = await response.json().catch(() => null);
            throw Error(`GitHub ${method} ${url.pathname}: HTTP ${response.status}${details?.message ? ` (${details.message})` : ""}`);
        }
        return response.json();
    }
    await prepareRelease({
        directory, tag: GITHUB_REF_NAME, commit: SOURCE_COMMIT, runId: GITHUB_RUN_ID, sumsPath, request,
        buildSums: BUILD_SHA256SUMS,
        notes: await readFile("docs/release-notes.md", "utf8"),
        report: text => appendFile(GITHUB_STEP_SUMMARY, text)
    });
}

module.exports = {prepareRelease};
if (require.main === module) {
    main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
