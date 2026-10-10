# P2e normal-launch closeout

## Approved current contract

Plain `npm start` automatically loads the accepted full UAO configuration as the
Linux developer default. Configuration precedence is explicit launch override,
then `MOEB5_LOCAL_CONFIG`, then tracked `app/big5/data/default-config.json`.
There is no ordinary user-facing configuration chooser. This is not a portable
packaged asset or bundled font; Windows/macOS availability and font licensing are
not solved. Saved `.mb5` projects keep their exact profile without auto-upgrade;
missing exact resources remain explicit through existing recovery UI.

The tracked default uses the same-directory Ruby UAO mapping profile, fingerprint
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`, and the
installed Linux font `/usr/share/fonts/truetype/arphic/uming.ttc`, face 0, SHA-256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`. Its two
auxiliary configurations refer to the exact original resources. These machine-
local resources do not establish redistribution rights or platform portability.

## Checklist and evidence

- [x] User rejected the previously added File Change default-configuration chooser;
  remove that selector and automatically load accepted full UAO on plain launch.
- [x] Pure4/4 checks passed.
- [x] Native startup regression: initial harness timeout retained as a failed
  attempt; improved missing-configuration RED failed early as intended, then
  automatic-default GREEN passed.
- [x] Final regression matrix and independent current review passed for the
  automatic-startup implementation; details below.
- [ ] Desktop next action: quit, run plain `npm start`, check full banks and
  continued editing of an accepted `.mb5`.

Logs: `/tmp/opencode/p2e-automatic-core-red.log`,
`/tmp/opencode/p2e-automatic-core-green.log`,
`/tmp/opencode/p2e-automatic-startup-red.log`,
`/tmp/opencode/p2e-automatic-startup-red-02.log`, and
`/tmp/opencode/p2e-automatic-startup-green.log`.

## Acceptance carried forward

The user reported the prior P2d Linux checks and refinements accepted, and all five
proposed P2e desktop checks passed: bank/ordinary/split-colour integration, shaped
clipped clipboard, clipped overlapping Move/history, save/Close/reopen with
continued editing, and artwork-only PNG on authentic 503/376 files. These are
user-reported acceptance, not automated proof or screenshot evidence. Additional
combined automated coverage extensions remain pending. P2d/P2e acceptance does not
complete full P2: IME remains pending, as do Windows/macOS, public-release font and
derived-asset licensing, BBS fidelity and faithful ANSI export.

## Historical rejected approach: configuration chooser

The earlier proposal and implementation added a **File → Change default
configuration…** action, validated and remembered a future default, and described
an unconfigured startup chooser. The user explicitly rejected this product behavior
and approved automatic full-UAO normal launch instead. Its earlier test/review and
matrix results are historical evidence for that rejected approach only; they are
not results for the current automatic-default implementation. The selector additions
in `app/menu.js` and `app/big5/controller.js` were removed. Do not interpret those
historical results as verification of the current automatic-startup implementation.

## Current final verification

Independent Sol review and scoped setup-fixture correction review:
`openai/gpt-6.1-sol#medium`, session `ses_ed8843f5effetLMWJneKGZ70Da`; approved
for the agreed Linux development setup, no Critical/Important findings. Optional
auxiliary configs load during registry initialization; failures are recorded as
diagnostics without blocking the default. No native review suites ran concurrently.

The first automatic-startup aggregate passed690/690 core checks but failed the
old setup fixture's assumption that no remembered preference requires a chooser.
`/tmp/opencode/p2e-automatic-final-configured.{log,json}` retains exit5, including
the Xvfb cleanup error. The fixture now selects an explicitly missing config and
asserts no usable panel/fallback; Cancel, retry, persistence failure and lifecycle
assertions remain. Focused UI rerun passed under its original120s bound. The exact
orphaned agent-owned Xvfb was identified by the failed log's authority path and
stopped; no user display or unrelated server was touched.

Final five commands ran sequentially from the repository root; native stages use
the authenticated isolated `scripts/headless-run.sh` wrapper and original bounds.
Complete logs/JSON argv, hashes and identity metadata are
`/tmp/opencode/p2e-automatic-verified-STAGE.{log,json}`.

| Stage | Result | Full-log SHA-256 |
|---|---|---|
| public: `npm run test:big5` | exit0;690 total,689 pass,one optional skip;12.65s | `f212012af598a8d8366b74854997f18a5b654b8caa27801cd91b07d5a8fdb918` |
| configured: `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all` | exit0;690/690,no skips/failures,complete regression stages;207.18s | `f09192fa919ed3c462dfa0727152788ef204cfa7fa4eaac449b7f31d1acd4b9b` |
| config: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/config-harness.js` | exit0;validated resources/IPC/persistence;4.86s | `acb2f23cd88c01412b3ac645a76c9cc4bc819c1767d86670aacc42daf35b80f5` |
| startup: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/startup-process-tests.js` | exit0;10 cases,including clean/old/malformed preferences without environment override;15.76s | `6243b07c9000282c178d42b4252cddecd041924be7c3c3736c7c2fce9ca04157` |
| authentic: `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --authentic --config app/big5/data/default-config.json` | exit0;six original/UAO bank/history/split/move/save/genuine Close/reopen/PNG workflows;31.80s | `0713821aba5bfe0c3fb4397a673335095ff44ff769aba0fec554ed6b948ee1c2` |

All recorded source/test identities remained unchanged during/after each run and
all789 prior local-resource hashes remain exact. The tracked default JSON SHA-256
is `91eb2e14cf37ef50da0f62b14bb1b1a17356220e3b140bb6060fcfae1d005792`;
paths are relocated, but profile/font/face/geometry/palette match the accepted setup.
Previous ignored durable config copy remains an unused historical local artifact;
normal startup does not depend on it. No preferences were changed to enable normal
launch. Existing CSP warnings are retained debt; no timeout/assertion/baseline rules
were relaxed.

Changed product files: `app/moebius.js`, `app/big5/config-selection.js`, new
`app/big5/data/default-config.json`. Focused selection/config/setup/startup tests
and documentation accompany them. The added selector code/tests were removed.
All changes remain unstaged; no commits, staging or pushes.

Next human check: quit existing instances, run plain `npm start` with no environment
override, confirm full character banks, then reopen an accepted `.mb5` and continue
editing. Earlier P2e manual acceptance stands; this normal-launch check remains
pending. Full P2 is still not complete while IME remains deferred.
