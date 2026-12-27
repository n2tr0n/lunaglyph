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
checksums. Retain the scoped `tar`, `node-gyp` and `semver` security overrides
until the v26 build dependencies resolve to patched versions without them.

## Update the version and artwork

Set the version in `package.json` and `package-lock.json` together. For example:

```sh
npm version 0.1.0-beta.1 --no-git-tag-version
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

Windows packaging builds the x64 MCP console launcher. Before extracting
Zig `0.17.1`, manually verify the build host’s archive against the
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

For example:

- `LunaGlyph-0.1.0-beta.2-Windows-x64-Setup.exe`
- `LunaGlyph-0.1.0-beta.2-Windows-x64-Portable.zip`
- `LunaGlyph-0.1.0-beta.2-macOS-universal.dmg`
- `LunaGlyph-0.1.0-beta.2-Linux-x64.AppImage`
- `LunaGlyph-0.1.0-beta.2-Linux-x64.deb`
- `LunaGlyph-0.1.0-beta.2-Linux-x64.rpm`
- `LunaGlyph-0.1.0-beta.2-Linux-x64-Ubuntu-Libraries-Source.tar.gz`

The build configuration supplies versioned filenames. Before upload, use
`x64` in Linux filenames where the build emits `amd64` or `x86_64`.
Leave the GitHub release asset's display label blank so the versioned
filename is visible in the **Assets** list.
Name the manually prepared portable ZIP and Ubuntu source archive using
the same convention. Verify the SHA-256 digest before and after any
filename-only change. GitHub's automatically generated source archives
are outside this convention.

The default Linux build produces only the AppImage. The DEB and RPM names
above apply when those targets are selected explicitly.

## Test and publish

1. Start the target version's section at the top of
   [Release notes](../release-notes.md) on its development branch. Before
   publishing a beta or stable release, review that section and include it
   in the release commit.
2. Build and test the release commit with publishing disabled:
   `npm run build-linux -- --publish never` (AppImage),
   `npm run build-win -- --publish never` (x64 installer and portable), or
   `npm run build-mac -- --publish never` (universal DMG, macOS 13 or later).
3. Verify the new version on the title screen and in **Help → About**.
   Run [packaged MCP checks](local-drawing-platform-testing.md) before
   claiming platform support.
4. Tag the tested release commit with its version (e.g. `v0.1.0-beta.1`).
   Copy that version's notes into the GitHub release, list any known limits,
   and attach tested builds. Mark alpha and beta builds as pre-releases.
5. For website distribution, publish the verified
   [Ubuntu source archive](../../third-party/appimage/notices/README.md#ubuntu-libraries)
   beside the AppImage as **Source for bundled Ubuntu libraries**.
6. Keep published files and names unchanged. Give each update a new version
   and tag. The Beta 1 migration to versioned names is a one-time exception:
   rename existing assets in place, keep the tag and file contents unchanged,
   and confirm the asset IDs and SHA-256 digests still match.

## Maintain the download page

Publish from `/docs` on the branch configured under **Settings → Pages**.
In [`docs/index.html`](../index.html), use the exact release tag and filename
in each direct download link. Check the release's **Assets** list and test
the downloads before adding links. Add or update the AppImage and **Source
for bundled Ubuntu libraries** links together for the same release.
Keep **All releases** linked to the release list.

For the Beta 1 rename, first deploy and verify the link to the Beta 1 release
page so downloads remain available throughout the change. After renaming,
verify the new asset URLs before deploying direct links. Restore the Windows
links once verified. Keep the release-page link for Linux until the matching
Ubuntu source archive is available for the direct AppImage link. If verification
fails, leave the release-page link in place and restore any renamed assets to
their original names. Old direct URLs shared outside the website may stop
working.

The site’s title artwork comes from the same ANSI master as the app. If the art
itself changes, regenerate the version-free PNG:

```sh
bash scripts/headless-run.sh node_modules/.bin/electron scripts/render-welcome-art.js --website
```

The exporter erases the version area on row 23, columns 49–62 (counting
from 1). Keep other art outside these cells and check the website PNG if the
version area changes.

Replace `docs/site-assets/icon.png` to update both the footer icon and favicon.
