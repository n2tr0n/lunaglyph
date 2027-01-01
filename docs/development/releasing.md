# Releasing LunaGlyph

## Check dependencies

Use [Node.js 22.23.3](../../.node-version) and [npm 10.9.9](../../package.json).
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

The six release downloads we prepare and upload are:

- `LunaGlyph-0.1.0-beta.3-Windows-x64-Setup.exe`
- `LunaGlyph-0.1.0-beta.3-Windows-x64-Portable.zip`
- `LunaGlyph-0.1.0-beta.3-macOS-universal.dmg`
- `LunaGlyph-0.1.0-beta.3-Linux-x64.AppImage`
- `LunaGlyph-0.1.0-beta.3-Linux-x64.deb`
- `LunaGlyph-0.1.0-beta.3-Linux-x64.rpm`

The release workflow names the Linux artifacts and creates the Windows
portable ZIP. For local builds, use `x64` in Linux filenames where the
build emits `amd64` or `x86_64`. Name the portable ZIP as shown above.
Verify the SHA-256 digest before and after any filename-only change.

Leave the GitHub display label blank for each uploaded file. The text
users see in **Assets** must match the full versioned filename, including
the extension. GitHub adds **Source code (zip)** and **Source code (tar.gz)**
automatically; leave those two entries as they are.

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
   does not publish a release or change the website.
3. Download `rehearsal-review-<version>` before it expires (seven days).
   Check `SHA256SUMS`, confirm all six files are present, and review the
   source commit in the run summary. Verify the version on the title screen
   and in **Help → About**. Do the applicable
   [packaged MCP checks](local-drawing-platform-testing.md) on the intended
   platforms; a runner smoke test does not replace interactive testing or
   an install test on an RPM-based distribution.
4. Once the rehearsal passes, get approval to tag and push the frozen
   release commit as `v<version>`, for example `v0.1.0-beta.3`. The tag must
   match `package.json` and the commit must include the workflow. Repeat
   the review using `release-review-<version>` from the **tag run**. Use its
   files for the release, not the rehearsal files. A failed job prevents the
   review bundle from being produced.

## Publish the reviewed build

1. After approval, attach only the six package files from the verified tag
   run to a GitHub release for that tag. Keep `SHA256SUMS` for review.
   Copy the release notes, list any known limits (including unsigned or
   unnotarized builds), and mark alpha and beta builds as pre-releases.
2. Open the release's **Assets** list and confirm every uploaded file shows
   its full versioned filename. Clear any display label that hides it, then
   test the public downloads and compare their hashes to the tag run.
3. Keep published files and names unchanged. Give each update a new version
   and tag.

## Maintain the download page

Keep the previous release links live during build and review. After publishing,
update the heading, six download URLs and User Guide label and link in
[`docs/index.html`](../index.html) on the release development branch.
Use the new release's exact tag and filenames.
Keep short labels such as
**AppImage**, and keep **All releases** linked to the release list. If the
macOS DMG is deliberately pending, keep its versioned **Universal DMG** link
in place; it will return 404 until the file is uploaded.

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
