# Linux headless Electron tests

After [installing dependencies](../../README.md#run-from-source), run from
the repository root. **Run Electron suites one at a time.**

```sh
mkdir -p /tmp/opencode
npm run test:big5
scripts/headless-run.sh npm run test:big5-runtime
npm run test:local-drawing-api
```

- **Core:** In a fresh clone, leave `MOEB5_LOCAL_CONFIG` unset to test
  the bundled profile. Core and runtime checks need no private corpus.
- **Shared window:** `test:local-drawing-api` invokes the wrapper itself.
  It tests stdio and desktop Undo using `xwininfo`, Python 3 and X11/XTest.
  Headless results cover neither native desktop interaction in full nor
  Windows or macOS acceptance.

## Private fixtures and full suite

The wrapper supplies the packaged profile. The private import and authentic
workflow checks also need `.local-corpus/intake-manifest.json` and original artwork
under `.local-corpus/intake/`, including `ANS/503.ans` for the authentic
workflow. Under `.local-corpus/moebius-experiment/`, the renderer defaults
to `profile-v1/config.json`. Editing also needs `profile-p1a-v1/config.json`,
both profiles’ resources and `accepted-p1a-v1/acceptance.json`.

```sh
npm run test:big5-private-import
scripts/headless-run.sh npm run test:big5-authentic-workflow
npm run test:big5-all
```

## Corpus assessment

Corpus assessment uses the packaged LunaGlyph mapping, fonts and renderer by
default. To generate candidates for visual review, pass a new output directory:

```sh
scripts/headless-run.sh npm run assess:big5-corpus -- --out /tmp/opencode/corpus-review --check-rendering
```

To verify the reviewed candidates, pass the acceptance manifest with
`--acceptance`. A `lunaglyph-packaged-v1` manifest records the `rendering` object
from the assessment report as well as the reviewed fixtures. Keep older
baselines separate and pass their matching configuration with `--config`.

## Aggregate scheduling

`test:big5-all` stops on failure. Each group runs sequentially under
`timeout --kill-after=5s 240s bash scripts/headless-run.sh …`:

1. `test:big5` — configured core.
2. `test:big5-electron` — nine scripts, ten Electron launches (selection runs twice).
3. `test:big5-workflows` — private ANSI imports, then local and authentic workflows.

Run the aggregate directly, without a 240-second outer timeout.
`test:big5-tools` combines core and Electron only. Individual harnesses
set their own deadlines where applicable; the wrapper sets none.

## Wrapper environment

`scripts/headless-run.sh COMMAND [ARG ...]` changes to the repository root
and passes the command to `xvfb-run`. Install `xauth`, `xvfb-run` and `Xvfb`.
The wrapper prefers the installed pair, then searches `usr/bin` under
`MOEB5_HEADLESS_TOOLS` (default `$HOME/.local/share/moeb5ius/headless`).
Missing prerequisites fail locally. The wrapper installs nothing and
makes no network requests.

For the child process only, it:

- Clears `DISPLAY`, `XAUTHORITY` and `ELECTRON_RUN_AS_NODE`. Xvfb selects
  an authenticated display automatically (`1280x1024x24`, `-nolisten tcp`).
  Errors go to `.superpowers/sdd/headless-xvfb-server.log`.
- Sets `TMPDIR=/tmp/opencode` and `MOEB5_ENABLE_GPU=0` for software rendering.
  Normal launches allow GPU acceleration.
- Sets `MOEB5_LOCAL_CONFIG` to the absolute path of
  `app/big5/data/private-slots-default-config.json`. For historical converter
  tests, set `MOEB5_HEADLESS_CONFIG=.local-corpus/moebius-experiment/profile-v1/config.json`
  before invoking the wrapper. Normal editing requires the packaged resources.
