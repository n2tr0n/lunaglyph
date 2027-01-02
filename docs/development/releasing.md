# Releasing LunaGlyph

## Check dependencies

Use [Node.js 22.24.0](../../.node-version) and [npm 10.9.9](../../package.json).
Run `npm ci` from the repository root, then
`npm audit --package-lock-only --audit-level=high`. Review all advisories.
Block release on unresolved high or critical findings affecting the app
or release tools.

On Electron upgrades, update the [archive hashes](../../electron-builder.yml)
from the official release’s `SHASUMS256.txt`. Keep installer verification
enabled. The pinned electron-builder supplies default NSIS and AppImage tool
checksums. Retain the scoped `tar`, `node-gyp`, `semver` and both `minimatch` security overrides
until the v26 build dependencies resolve to patched versions without them.

## Update the version and artwork

Set the version in `package.json` and `package-lock.json` together. For example:

```sh
npm version 0.1.0-beta.3 --no-git-tag-version
```

In LunaGlyph, update the lower-right version in the
[title artwork](../../assets/ansi/NI-LOGO1.ANS). Keep it at 64×24 cells.
Regenerate `app/img/welcome-art.png` from the repository root on Linux:

```sh
bash scripts/headless-run.sh node_modules/.bin/electron scripts/render-welcome-art.js
```

Commit both artwork files and both package files together.

**Only for illustrated Help changes:** Edit the [shortcuts](../../assets/ansi/shortcuts/)
or [Help](../../assets/ansi/help/) `.ans` sources in LunaGlyph, then run:

```sh
bash scripts/headless-run.sh node_modules/.bin/electron scripts/render-shortcut-art.js
```

Review at native window size. Commit each ANSI with its PNG in
`app/img/shortcuts/` or `app/img/help/`. About reads the app version separately.

## Build the Windows launcher

Windows packaging builds the x64 MCP console launcher. The release workflow
downloads and verifies Zig `0.17.1` on the Windows runner. For a local build,
verify the archive before extracting it. Compare its checksum with the
[official Zig release index](https://ziglang.org/download/index.json):

| Zig archive | SHA-256 |
| --- | --- |
| `zig-x86_64-linux-0.17.1.tar.xz` | `3581863e3cbcfd0fce0efc682ce7e9e93da96668a977791d356a26d2a7e9b17a` |
| `zig-aarch64-linux-0.17.1.tar.xz` | `a1546d5646eb184437918d6635ca6b762a0e889eac09cef720ee7a1ed3fe7795` |
| `zig-x86_64-macos-0.17.1.tar.xz` | `9af07b20319fbd0c92ee46ad23e81d6a782b1aaea2cfb8dcbff35f1d2c7ddbb7` |
| `zig-aarch64-macos-0.17.1.tar.xz` | `75f1bc7a1e9852f17ec9a0c1895f767c4ec56d46bc8a834920eece1d0359dd8d` |
| `zig-x86_64-windows-0.17.1.zip` | `b03f477a1943673e02aca0f570e8030dffd536ce1f45cbc4d3326ec31159562e` |
| `zig-aarch64-windows-0.17.1.zip` | `4789895bdb1e312a2ea73b2a7c0a0cc8d2ab62ba6976e834a7c54cf443377c15` |

Put Zig on `PATH` or set `ZIG` to its executable before `npm run build-win`
or `npm run build`. Installed users need no compiler.

## Name release artifacts

Use `LunaGlyph-<version>-<platform>-<arch>[-<variant>].<ext>` for every
uploaded release artifact. Use the full version from `package.json`,
including any prerelease suffix and without the tag's leading `v`.
Use `Windows`, `macOS`, or `Linux` for the platform, and `x64`, `arm64`,
or `universal` as applicable for the architecture.

The workflow attaches these six release packages:

- `LunaGlyph-0.1.0-beta.3-Windows-x64-Setup.exe`
- `LunaGlyph-0.1.0-beta.3-Windows-x64-Portable.zip`
- `LunaGlyph-0.1.0-beta.3-macOS-universal.dmg`
- `LunaGlyph-0.1.0-beta.3-Linux-x64.AppImage`
- `LunaGlyph-0.1.0-beta.3-Linux-x64.deb`
- `LunaGlyph-0.1.0-beta.3-Linux-x64.rpm`

The workflow names the Linux packages and creates the Windows portable ZIP.
It leaves each display label blank so **Assets** shows the full filename.
GitHub adds **Source code (zip)** and **Source code (tar.gz)** separately.

The local default Linux build produces only the AppImage. The release
workflow selects all three Linux targets and wraps the Windows portable
executable in the release ZIP.

## Rehearse and build on GitHub Actions

1. Prepare the version, artwork, and [release notes](../release-notes.md) on
   the release branch. Confirm the notes cover the commit to be released.
2. With approval, push the candidate to `ci/release-rehearsal`. In
   **Actions → Build release packages**, open that run and check every job.
   The workflow builds on Ubuntu x64, Windows x64, and an Intel Mac. An
   Apple silicon runner launches the same DMG built on Intel. The workflow
   cannot create or edit a GitHub release.
3. In the Actions summary, confirm the source commit matches the candidate
   and the review reports **All six packages verified**. GitHub checks the
   six versioned files against the SHA-256 hashes recorded by the build
   jobs. The summary lists each filename, size, and hash. No local download
   is needed for the rehearsal. GitHub retains `rehearsal-review-<version>`
   for seven days.
4. Once the rehearsal passes, get approval to tag and push the frozen
   release commit as `v<version>`, for example `v0.1.0-beta.3`. The tag must
   match `package.json` and the commit must include the workflow and an exact
   `## v<version>` heading in the release notes. Keep the tag on this commit.
   Once all tag-run builds and smoke tests pass, **Prepare draft release**
   validates and attaches the six packages on GitHub. It uses that version's
   notes, includes the unsigned-builds warning, and marks alpha and beta
   builds as prereleases.

### Manual acceptance

Track native desktop acceptance separately from the GitHub rehearsal.
Before requesting tag approval, check the version on the title screen and
in **Help → About**, do the applicable
[packaged MCP checks](local-drawing-platform-testing.md), and test installation
on an RPM-based distribution.

## Review and publish the draft

1. In the **tag run**, check that **Prepare draft release** passed and that
   its summary says **All six assets verified**. The summary lists the
   commit, each filename, its size in bytes, and its SHA-256 digest. The job
   compares the downloads to the checksums from the build jobs, then checks
   GitHub's copies against the same values. The
   `release-checksums-<version>` Actions artifact contains `SHA256SUMS` for
   seven days. It is not a release asset.
2. Follow **Open draft release** from the summary. Confirm the tag,
   description, prerelease setting, and six versioned filenames in **Assets**.
   After approval, select **Publish release** on GitHub. There is no package
   download or re-upload step.
3. Keep published files and names unchanged. Give each update a new version
   and tag.

### Retry failed preparation

If preparation failed, open the original tag run and select
**Re-run failed jobs**. Retry while the original platform artifacts are
still available (seven days). GitHub can show a partial draft after an
interrupted upload. The retry keeps matching assets and adds missing ones
to that run's draft. Wait for successful verification before editing or
publishing it. GitHub checks draft status and uploads assets in separate
requests. To have GitHub enforce the no-changes guarantee even if someone
publishes during an upload, enable **Immutable releases** in the repository
settings before using this workflow.

If GitHub left an empty failed-upload entry, remove only that entry from
the unpublished draft and retry. For other conflicts, check the job log and
inspect the draft before changing anything. The workflow stops on a foreign
draft, a conflicting asset, or a published release. If the build artifacts
expired, a preparation-only retry cannot recover them. Get approval for
a full rerun and review any partial draft first; rebuilt packages may have
different digests.

Run `node --test test/release/prepare-release.test.js` to exercise draft
preparation with a mock GitHub API. Run `actionlint .github/workflows/release-build.yml`
to check the workflow. A live tag run is needed to verify repository token
permissions and GitHub's asset digest reporting.

## Maintain the download page

Keep the previous release links live during build and review. After publishing,
update the heading, six download URLs and User Guide link in
[`docs/index.html`](../index.html) on the release development branch.
Use the new release's exact tag and filenames.
Keep short labels such as
**AppImage** and **User Guide**, and keep **All releases** linked to the release list. For
older releases without a macOS DMG, keep the versioned **Universal DMG**
placeholder.

The site’s title artwork comes from the same ANSI master as the app. If the art
itself changes, regenerate the version-free PNG:

```sh
bash scripts/headless-run.sh node_modules/.bin/electron scripts/render-welcome-art.js --website
```

The exporter erases the version area on row 23, columns 49–62 (counting
from 1). Keep other art outside these cells and check the website PNG if the
version area changes.

Replace `docs/site-assets/icon.png` to update both the footer icon and favicon.

## Land the release through two pull requests

1. After approval, merge the release development branch into the release
   integration branch through the first PR. For Beta 3, this is
   `v0.1.0-beta.3-dev-12-30-2026` into `v0.1.0-beta.3-main`.
2. Review the updated integration-to-`main` PR and check its results after
   the first merge. Merge it after approval. Select **Create a merge
   commit** for both PRs so the exact release-tagged commit stays in
   `main`'s history.
3. After the second merge, confirm **Settings → Pages** serves `main` →
   `/docs`. If needed, switch it to that source. Check the live heading
   and verify the direct links point to the published release assets.
