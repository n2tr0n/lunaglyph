# Releasing LunaGlyph

Set the version in `package.json` and `package-lock.json` together. For example:

```sh
npm version 0.1.0-beta.1 --no-git-tag-version
```

Open [`assets/NI-LOGO1.ANS`](../../assets/NI-LOGO1.ANS) in LunaGlyph. Update the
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

Windows packaging builds the bundled MCP console launcher. Install Zig on the
build host (or set `ZIG` to its executable) before running `npm run build-win`
or the combined `npm run build`. Installed users do not need Zig.

Once the build passes testing, create a Git tag for the tested commit with the
matching version, such as `v0.1.0-beta.1`. Create a GitHub release for that tag.
Attach the tested installers and summarize the changes and known limits. Mark
alpha and beta builds as pre-releases.

Use a new version and tag for each update. Keep published release files unchanged.

Before marking MCP supported on a platform, run the
[local drawing API release checks](local-drawing-platform-testing.md) against
the packaged build.
