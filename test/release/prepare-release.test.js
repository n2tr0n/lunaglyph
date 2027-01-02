const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const {mkdtemp, mkdir, readFile, rm, writeFile} = require("node:fs/promises");
const {tmpdir} = require("node:os");
const {join} = require("node:path");
const test = require("node:test");
const {prepareRelease} = require("../../scripts/prepare-release.js");

const tag = "v0.1.0-beta.3";
const commit = "a".repeat(40);
const tagObject = "b".repeat(40);
const files = {
    "packages-linux": [
        "LunaGlyph-0.1.0-beta.3-Linux-x64.AppImage",
        "LunaGlyph-0.1.0-beta.3-Linux-x64.deb",
        "LunaGlyph-0.1.0-beta.3-Linux-x64.rpm"
    ],
    "packages-windows": [
        "LunaGlyph-0.1.0-beta.3-Windows-x64-Setup.exe",
        "LunaGlyph-0.1.0-beta.3-Windows-x64-Portable.zip"
    ],
    "packages-macos": ["LunaGlyph-0.1.0-beta.3-macOS-universal.dmg"]
};
const names = Object.values(files).flat();
const contents = "abc";
const digest = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const buildSums = names.map(name => `${digest}  ${name}\n`).join("");

async function fixture(t) {
    const root = await mkdtemp(join(tmpdir(), "lunaglyph-release-test-"));
    t.after(() => rm(root, {recursive: true, force: true}));
    const directory = join(root, "packages");
    await mkdir(directory);
    for (const [platform, packages] of Object.entries(files)) {
        await mkdir(join(directory, platform));
        for (const name of packages) await writeFile(join(directory, platform, name), contents);
    }
    const state = {
        target: commit, releases: [], assets: [], uploads: [],
        summary: "", failUpload: null, corrupt: false
    };
    async function request(path, {method = "GET", json, file} = {}) {
        if (method === "GET") {
            if (path === `/git/ref/tags/${tag}`) return {object: {type: "tag", sha: tagObject}};
            if (path === `/git/tags/${tagObject}`) return {object: {type: "commit", sha: state.target}};
            if (path === "/releases?per_page=100&page=1") return state.releases;
            if (path === "/releases/42") return state.releases[0];
            if (path === "/releases/42/assets?per_page=100&page=1") return state.assets;
        }
        if (method === "POST" && path === "/releases") {
            const release = {...json, id: 42, published_at: null,
                html_url: "https://github.com/example/lunaglyph/releases/tag/draft",
                upload_url: "https://uploads.github.com/repos/example/lunaglyph/releases/42/assets{?name,label}"};
            state.releases.push(release);
            return release;
        }
        if (method === "POST" && path.startsWith("https://uploads.github.com/")) {
            const name = new URL(path).searchParams.get("name");
            if (name === state.failUpload) throw Error("502 Bad Gateway");
            const bytes = await readFile(file);
            const hash = createHash("sha256").update(bytes).digest("hex");
            state.uploads.push(name);
            state.assets.push({name, label: null, size: bytes.length, state: "uploaded",
                digest: `sha256:${state.corrupt ? "0".repeat(64) : hash}`});
            return state.assets.at(-1);
        }
        assert.fail(`Unexpected request: ${method} ${path}`);
    }
    const options = {
        directory, tag, commit, runId: "123", buildSums,
        notes: "# Release notes\n\n## v0.1.0-beta.3\n\n- Beta 3 changes.\n\n## v0.1.0-beta.2\n\n- Older changes.\n",
        sumsPath: join(root, "SHA256SUMS"), request,
        report: async text => { state.summary += text; }
    };
    return {options, state};
}

test("creates a prerelease draft with tagged notes and verifies exactly six uploads", async t => {
    const {options, state} = await fixture(t);
    await prepareRelease(options);
    assert.equal(state.releases.length, 1);
    const release = state.releases[0];
    assert.equal(release.tag_name, tag);
    assert.equal(release.draft, true);
    assert.equal(release.prerelease, true);
    assert.match(release.body, /Beta 3 changes/);
    assert.match(release.body, /unsigned/i);
    assert.doesNotMatch(release.body, /Older changes/);
    assert.deepEqual(state.uploads, names);
    assert.equal(await readFile(options.sumsPath, "utf8"), buildSums);
    assert.match(state.summary, /https:\/\/github\.com\/example\/lunaglyph\/releases\/tag\/draft/);
    assert.match(state.summary, /All six assets verified/);
});

test("resumes an interrupted upload without replacing matching files", async t => {
    const {options, state} = await fixture(t);
    state.failUpload = names[2];
    await assert.rejects(prepareRelease(options), /502/);
    assert.deepEqual(state.uploads, names.slice(0, 2));
    assert.doesNotMatch(state.summary, /All six assets verified/);
    state.failUpload = null;
    await prepareRelease(options);
    assert.equal(state.releases.length, 1);
    assert.deepEqual(state.uploads, names);
});

test("leaves published releases and drafts from another run untouched", async t => {
    const {options, state} = await fixture(t);
    await prepareRelease(options);
    await assert.rejects(prepareRelease({...options, runId: "124"}), /different run|conflicting draft/i);
    state.releases[0].draft = false;
    state.releases[0].published_at = "2027-01-01T00:00:00Z";
    await assert.rejects(prepareRelease(options), /published/i);
    state.releases[0].draft = true;
    await assert.rejects(prepareRelease(options), /published/i);
    assert.equal(state.releases.length, 1);
    assert.deepEqual(state.uploads, names);
});

test("rejects an existing asset with a different hash before uploading the rest", async t => {
    const {options, state} = await fixture(t);
    state.failUpload = names[1];
    await assert.rejects(prepareRelease(options), /502/);
    state.assets[0].digest = `sha256:${"0".repeat(64)}`;
    state.failUpload = null;
    await assert.rejects(prepareRelease(options), /conflicting asset/i);
    assert.deepEqual(state.uploads, names.slice(0, 1));
});

test("fails verification when GitHub reports different uploaded bytes", async t => {
    const {options, state} = await fixture(t);
    state.corrupt = true;
    await assert.rejects(prepareRelease(options), /digest/i);
    assert.doesNotMatch(state.summary, /All six assets verified/);
});

test("rejects a moved tag before creating a draft", async t => {
    const {options, state} = await fixture(t);
    state.target = "c".repeat(40);
    await assert.rejects(prepareRelease(options), /tag.*commit/i);
    assert.equal(state.releases.length, 0);
});

test("rejects a missing package, wrong version filename, or empty package before draft creation", async t => {
    const {options, state} = await fixture(t);
    const platform = join(options.directory, "packages-linux");
    await rm(join(platform, names[0]));
    await assert.rejects(prepareRelease(options), /package filenames/i);
    await writeFile(join(platform, names[0].replace("beta.3", "beta.2")), contents);
    await assert.rejects(prepareRelease(options), /package filenames/i);
    await rm(join(platform, names[0].replace("beta.3", "beta.2")));
    await writeFile(join(platform, names[0]), "");
    await assert.rejects(prepareRelease(options), /size/i);
    assert.equal(state.releases.length, 0);
});

test("rejects a missing or duplicate release notes section before draft creation", async t => {
    const {options, state} = await fixture(t);
    await assert.rejects(prepareRelease({...options, notes: "## v0.1.0-beta.2\n\n- Older changes."}), /release notes/i);
    await assert.rejects(prepareRelease({...options, notes: options.notes.repeat(2)}), /release notes/i);
    assert.equal(state.releases.length, 0);
});

test("rejects altered or unverified build bytes before draft creation", async t => {
    const {options, state} = await fixture(t);
    await assert.rejects(prepareRelease({...options, buildSums: ""}), /build checksums/i);
    await writeFile(join(options.directory, "packages-linux", names[0]), "xyz");
    await assert.rejects(prepareRelease(options), /build checksums/i);
    assert.equal(state.releases.length, 0);
});
