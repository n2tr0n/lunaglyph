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
network.

In a fresh clone, `npm run test:big5` without `MOEB5_LOCAL_CONFIG` runs the
public core tests and skips checks that need a configured profile. The runtime
check above also works without the private corpus. The authentic workflow and
full aggregate require private artwork and evidence from `.local-corpus/`;
the wrapper supplies the packaged profile, but those inputs are separate.
Headless runs do not replace native desktop interaction checks or Windows/macOS
validation.

Run `npm run test:local-drawing-api` to check the stdio connection and native
Undo in the shared window. This test also uses `xwininfo`, Python 3, and
the X11/XTest libraries to send the desktop shortcut.

The established Linux configuration is an automatically selected authenticated
virtual display, screen `1280x1024x24`, TCP listening disabled with
`-nolisten tcp`, and an Xvfb error log at
`.superpowers/sdd/headless-xvfb-server.log`. The wrapper clears inherited
`DISPLAY`, `XAUTHORITY`, and `ELECTRON_RUN_AS_NODE` only for its command,
sets `TMPDIR=/tmp/opencode`, and supplies the packaged ANSI editor configuration
at `app/big5/data/private-slots-default-config.json` via absolute
`MOEB5_LOCAL_CONFIG`. It sets `MOEB5_ENABLE_GPU=0` so the tests use software
rendering even though normal launches allow GPU acceleration.
Tests of the historical converter profile can explicitly
set `MOEB5_HEADLESS_CONFIG=.local-corpus/moebius-experiment/profile-v1/config.json`
before calling the wrapper. Normal editing still requires the packaged resource
identities. The wrapper does not modify the user's desktop display or persistent
shell environment.
Do not run Electron suites concurrently.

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
