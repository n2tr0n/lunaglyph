# Bank-click stamping execution

## Approved interaction

Approved in chat: remove Stamp into spaces, Replace unit and the separate Stamp
character display. Keep Choose character and Apply colours. Clicking a lower
F1–F12 glyph selects/highlights the drawing character and overwrites at the blue
cursor with Typing colours. Advance one ASCII cell or two Big5 cells without
wrapping; refuse a two-cell character that cannot fit. Keyboard F-keys retain
their existing Insert/Overwrite behavior. No commits or staging authorized.

## User acceptance — 2026-10-24

After trying the change, the user said **“looks great”**, then requested that the
feature be acknowledged before they commit. This records acceptance of the scoped
stamping UI/workflow described above, not a claim that the user independently
checked every automated edge case. The platform was not specified in this
acceptance message; it does not establish additional platform, milestone or
release approval. Committing remains the user's action.

## Checks and resources

- RED: new bank-view assertion failed on missing persistent click highlight;
  session overwrite test failed because the explicit overwrite override was not
  supported. Panel removal assertion failed while Stamp into spaces existed.
- GREEN: focused session editing/encoded-input checks, bank view/input, production
  ASCII/Big5 click/Undo/Redo checks, and six authentic original/UAO bank workflows.
- Independent Sol review found weakened brush-integrity tests after removal of the
  display. Editing and Eyedropper now probe the retained brush through actual
  drawing and Undo, with distinct ASCII-versus-Big5 choices for canceled sampling.
  Focused corrected panel and Eyedropper runs passed; independent Sol correction
  review cleared these and the final workflow adaptation without must-fix issues.

Electron invocations use `timeout --kill-after=5s 120s bash
scripts/headless-run.sh COMMAND`, retaining the harness's software rendering.
The wrapper supplies the original `profile-v1/config.json`; full bank view,
persistence and authentic checks explicitly pass
`--config .local-corpus/moebius-experiment/default-uao-v1/config.json`.
The small default configuration is not valid for full-bank geometry/page-1600
expectations: both the original and modified view tests failed its 480px selector
reachability assertion. No layout assertions or timeouts were relaxed.

Configuration SHA-256:

- `profile-v1/config.json`: `182228fc0dbaaaaf6fb5647c08f9470002c381abbcc42bba9ecaf169167ccd5a`
- `default-uao-v1/config.json`: `c3767e2b71ce75332dd2b985a43d2ae164d024e304a1d7a35f622bb8db48bab7`
- UAO profile identity: `c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`
- Local font identity: `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face 0.

Local logs under `/tmp/opencode/stamping-*` are ephemeral. Earlier exploratory
Electron invocations overlapped on separate virtual displays before the explicit
sequential rule in `docs/development/headless-testing.md` was read; final relevant
Electron checks must run sequentially. An external baseline probe initially used
an incorrect Electron import and timed out before test execution, then a
non-cloneable load-event result; correcting only that probe reproduced the
original small-config geometry failure. These were invocation failures, not
product failures.

## Final verification

The first aggregate exited 1 at `selection-tests.js:198`: an adapted assertion
incorrectly expected the tool dropdown to be disabled during rectangle selection.
The removed Stamp button's actual placement guard is instead checked on the bank
glyph, which is disabled in that state. No production selection behavior changed.
The first real panel drawing probe also correctly distinguished the default `#`
drawing brush from the removed legacy top picker's default Big5 character; its
literal expected bytes were corrected to `[35]`. The first Eyedropper probe ran
while the sample mouse gesture was still held; probes now run after gesture and
no-mutation assertions, and their Undo explicitly expects the new probe Redo.

Fresh core run: exit 0, 926 tests, 925 passed, 1 skipped, no failures
(`/tmp/opencode/stamping-final-core.log`). Focused corrected panel and Eyedropper:
exit 0 (`stamping-correction-panel.log`, `stamping-correction-eyedropper.log`).
The aggregate rerun (`/tmp/opencode/stamping-final-matrix-rerun.log`) passed
configured core (926/926, no skips) and the complete `test:big5-electron` group,
then exited 1 in the workflow group. Its legacy-button test adaptation had
incorrectly hard-coded the replacement at `(0,0)` instead of the selected unit.
Both affected workflows now use the real lower bank glyph click, independently
assert its exact bytes/advance, and return to the edited unit before Apply colours.
An intermediate helper confused 96-entry chooser pages with 12-slot bank pages;
correcting the divisor fixed the missing-slot assertion.

The affected final group was rerun with
`timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-workflows`:
exit 0, including local and authentic save/reopen/continued-edit/PNG workflows
(`/tmp/opencode/stamping-final-workflows.log`). Core/Electron evidence is reused:
their tested production sources, tests, resource configs and renderer were
unchanged by this final correction to the workflow-only helper; README and this
ledger do not affect those checks. The aggregate itself was not rerun a third time;
all three constituent groups have passing evidence for the final affected state.

Final focused Electron checks ran **sequentially**, each using the 120-second
wrapper invocation above, all exit 0. Exact command tails and local log suffixes:

| Command after wrapper | `/tmp/opencode/stamping-sequential-` log suffix |
| --- | --- |
| `node_modules/.bin/electron test/electron/character-banks-harness.js --view --config .local-corpus/moebius-experiment/default-uao-v1/config.json` | `bank-view.log` |
| `node_modules/.bin/electron test/electron/character-banks-harness.js --input` | `bank-input.log` |
| `node_modules/.bin/electron test/electron/character-banks-harness.js --persistence --config .local-corpus/moebius-experiment/default-uao-v1/config.json` | `bank-production.log` |
| `node_modules/.bin/electron test/electron/character-banks-harness.js --authentic --config .local-corpus/moebius-experiment/default-uao-v1/config.json` | `bank-authentic.log` |
| `node_modules/.bin/electron test/electron/split-drawing-harness.js` | `split-drawing.log` |
| `node_modules/.bin/electron test/electron/eyedropper-harness.js` | `eyedropper.log` |
| `npm run test:big5-editing -- --panel` | `editing-panel.log` |

Production bank checks include ASCII/Big5 click-to-type, persistent highlight,
Typing colours, character-width advance, focus, Undo/Redo and actual native Stamp
drawing with the clicked brush. Authentic bank checks passed six original/UAO
workflows. `git diff --check` passed. Changes remain unstaged and uncommitted.

Changed production files: `app/big5/{panel,character-bank-view,controller,input,
encoded-input,session}.js`; README and affected Node/Electron regressions were
updated alongside this ledger.

Xvfb results are
automated Linux evidence, not user desktop acceptance, Windows/macOS validation,
or BBS compatibility evidence.
