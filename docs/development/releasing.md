# Releasing LunaGlyph

Use Node.js `22.23.3` (see [`.node-version`](../../.node-version)) and npm
`10.9.9` (see `packageManager` in [`package.json`](../../package.json)).
Install from the committed lockfile with `npm ci`. Run
`npm audit --package-lock-only --audit-level=high` before packaging; review
remaining advisories and block releases on unresolved high or critical
findings that affect the application or release tooling.

When changing Electron, update the archive SHA-256 pins in
[`electron-builder.yml`](../../electron-builder.yml) from the matching
official release's `SHASUMS256.txt`. Keep the Electron installer's bundled
checksum verification enabled. The pinned electron-builder supplies
checksums for the default NSIS and AppImage tools. The scoped `tar`, `node-gyp`,
and `semver` overrides in `package.json` cover advisories in the v26 packaging
graph; remove them once the builder resolves patched versions on its own.

Set the version in `package.json` and `package-lock.json` together. For example:

```sh
npm version 0.1.0-beta.1 --no-git-tag-version
```

Open [`assets/ansi/NI-LOGO1.ANS`](../../assets/ansi/NI-LOGO1.ANS) in LunaGlyph. Update the
version in the lower-right corner and save the ANSI at its original size of
64×24 cells. This ANSI file is the editable source for the title screen.

From the repository root, regenerate `app/img/welcome-art.png`. On Linux, use
the headless wrapper:

```sh
bash scripts/headless-run.sh node_modules/.bin/electron scripts/render-welcome-art.js
```

Commit the edited ANSI, regenerated PNG, and package version changes together.
Build and test the installers from that commit. Verify that the title screen
and **Help → About** both show the new version.

The illustrated Help screens also ship as PNGs. Edit the `.ans` sources in
[`assets/ansi/shortcuts/`](../../assets/ansi/shortcuts/) or
[`assets/ansi/help/`](../../assets/ansi/help/) in LunaGlyph, then run this command
from the repository root on Linux:

```sh
bash scripts/headless-run.sh node_modules/.bin/electron scripts/render-shortcut-art.js
```

Review the artwork at its native window size and commit the edited ANSI files
with the matching PNGs in `app/img/shortcuts/` or `app/img/help/`. About displays
the running app version separately, so version changes do not require new art.

Windows packaging builds the bundled x64 MCP console launcher. Download Zig
`0.17.1` for the build host and check the archive's SHA-256 before extracting
it. These pins come from the
[official Zig release index](https://ziglang.org/download/index.json):

| Zig archive | SHA-256 |
| --- | --- |
| `zig-x86_64-linux-0.17.1.tar.xz` | `3581863e3cbcfd0fce0efc682ce7e9e93da96668a977791d356a26d2a7e9b17a` |
| `zig-aarch64-linux-0.17.1.tar.xz` | `a1546d5646eb184437918d6635ca6b762a0e889eac09cef720ee7a1ed3fe7795` |
| `zig-x86_64-macos-0.17.1.tar.xz` | `9af07b20319fbd0c92ee46ad23e81d6a782b1aaea2cfb8dcbff35f1d2c7ddbb7` |
| `zig-aarch64-macos-0.17.1.tar.xz` | `75f1bc7a1e9852f17ec9a0c1895f767c4ec56d46bc8a834920eece1d0359dd8d` |
| `zig-x86_64-windows-0.17.1.zip` | `b03f477a1943673e02aca0f570e8030dffd536ce1f45cbc4d3326ec31159562e` |
| `zig-aarch64-windows-0.17.1.zip` | `4789895bdb1e312a2ea73b2a7c0a0cc8d2ab62ba6976e834a7c54cf443377c15` |

Put the verified compiler on `PATH` or set `ZIG` to its executable before
`npm run build-win` or the combined `npm run build`. Installed users do not
need Zig. Windows packages are x64 only; macOS packages require macOS 13 or
later.

Once the build passes testing, create a Git tag for the tested commit with the
matching version, such as `v0.1.0-beta.1`. Create a GitHub release for that tag.
Attach the tested installers and summarize the changes and known limits. Mark
alpha and beta builds as pre-releases.

Use a new version and tag for each update. Keep published release files unchanged.

Before marking MCP supported on a platform, run the
[local drawing API release checks](local-drawing-platform-testing.md) against
the packaged build.
