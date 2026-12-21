# Linux headless Electron tests

Run Electron UI, lifecycle, renderer, and authentic-workflow checks through the
tracked wrapper:

```sh
scripts/headless-run.sh npm run test:big5-runtime
scripts/headless-run.sh npm run test:big5-authentic-workflow
```

`scripts/headless-run.sh COMMAND [ARG ...]` changes to the repository root and
passes the requested command and arguments to `xvfb-run`. It prefers an
installed `xvfb-run`/`Xvfb` pair; if unavailable it looks under
`$HOME/.local/share/moeb5ius/headless/usr/bin`. `MOEB5_HEADLESS_TOOLS` overrides
that fallback root only (the selected root contains `usr/bin`); an installed
pair remains preferred.
`xauth` is required for authenticated display startup. Missing prerequisites
are reported as errors; the wrapper never installs software or accesses the
network. The compatibility path
`.superpowers/sdd/2026-10-06-p1a-corpus-implementation/task-2-headless-run.sh`
forwards to the tracked wrapper.

The established Linux configuration is an automatically selected authenticated
virtual display, screen `1280x1024x24`, TCP listening disabled with
`-nolisten tcp`, and an Xvfb error log at
`.superpowers/sdd/headless-xvfb-server.log`. The wrapper clears inherited
`DISPLAY`, `XAUTHORITY`, and `ELECTRON_RUN_AS_NODE` only for its command,
sets `TMPDIR=/tmp/opencode`, and supplies the packaged ANSI editor configuration
at `app/big5/data/private-slots-default-config.json` via absolute
`MOEB5_LOCAL_CONFIG`. Tests of the historical converter profile can explicitly
set `MOEB5_HEADLESS_CONFIG=.local-corpus/moebius-experiment/profile-v1/config.json`
before calling the wrapper. Normal editing still requires the packaged resource
identities. The application/harness owns the pinned software-rendering settings.
It does not modify the user's desktop display or persistent shell environment.
Do not run Electron suites concurrently.

## Restoring the approved local Xvfb tooling

`/tmp` is ephemeral (on this host it is a tmpfs cleared at reboot); do not treat
the old `/tmp/opencode/moeb5-xvfb` location as durable. On Ubuntu, the approved
user-owned extraction can be restored without installing packages or running
package scripts. First inspect the configured signed apt metadata and download
the exact version it offers:

```sh
mkdir -p "$HOME/.local/share/moeb5ius/headless/debs"
cd "$HOME/.local/share/moeb5ius/headless/debs"
apt-cache show xvfb xserver-common
apt download xvfb=2:21.1.22-1ubuntu1.2 xserver-common=2:21.1.22-1ubuntu1.2
sha256sum xvfb_2%3a21.1.22-1ubuntu1.2_amd64.deb \
  xserver-common_2%3a21.1.22-1ubuntu1.2_all.deb
# Compare with SHA256 in apt-cache show before extraction:
# xvfb:         fac5e03c7a40668d475178efb85dc63b4b391b020e0e9f499a729d2b62466fe8
# xserver-common: b8c4c5c7d10d3662dd9e1bf65191c35e057adcd4d0d8ed6d76653dbc064eef0e
dpkg-deb -x xvfb_2%3a21.1.22-1ubuntu1.2_amd64.deb \
  "$HOME/.local/share/moeb5ius/headless"
dpkg-deb -x xserver-common_2%3a21.1.22-1ubuntu1.2_all.deb \
  "$HOME/.local/share/moeb5ius/headless"
ldd "$HOME/.local/share/moeb5ius/headless/usr/bin/Xvfb"
```

The hashes above are from the host's configured Ubuntu 26.04 (resolute)
`amd64` apt metadata for version `2:21.1.22-1ubuntu1.2`; the archive paths
were `pool/universe/x/xorg-server/xvfb_21.1.22-1ubuntu1.2_amd64.deb` and
`pool/main/x/xorg-server/xserver-common_21.1.22-1ubuntu1.2_all.deb` on
`http://ca.archive.ubuntu.com/ubuntu`. Recheck candidate version, architecture,
repository, and hashes against the local apt metadata before using these
commands on another system. `xauth`, `libxfont2`, and the Xvfb runtime libraries
were already present on the restoration host; this setup did not download or
install them. If `ldd` reports a missing dependency elsewhere, do not change
the host loader or install packages as a workaround: investigate and explicitly
extract only the required dependency with its verified provenance.

The downloaded `.deb` files and extraction are user-owned local tooling, not
project assets. `/tmp` temporary files and logs are not durable. A clone or
another machine must arrange its own compatible tooling and authentic local
profile; this wrapper does not acquire either automatically. Xvfb tests are not
real desktop IME/interaction tests and do not establish Windows/macOS readiness.
# Aggregate scheduling

`npm run test:big5-all` runs three sequential, fail-fast groups: the configured Node
core (`test:big5`), configured Electron checks (`test:big5-electron`), and configured
workflows (`test:big5-workflows`). Each group is invoked through
`timeout --kill-after=5s 240s bash scripts/headless-run.sh ...`; the wrapper provides
the established authenticated isolated Xvfb display and mandatory local profile.
The core group is intentionally wrapped too, preserving its configured environment.
The Electron group runs its nine checks in order; `test:big5-tools` remains a
backward-compatible composite of core followed by Electron, but is not itself an
aggregate scheduling group. Run `test:big5-all` directly rather than adding another
240-second outer timeout. Focused Electron commands retain their existing 120-second
limits. No checks, deadlines, resource guards, or concurrency rules are relaxed.
