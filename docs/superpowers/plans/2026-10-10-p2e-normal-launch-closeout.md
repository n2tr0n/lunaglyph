# P2e normal-launch closeout

## Current scope and acceptance update (2026-10-10)

The user confirmed that plain `npm start` shows the full character banks and that
an accepted `.mb5` reopens for continued editing. This meets the remaining P2e
Linux manual gate and the currently revised P2 Linux acceptance scope. It is
user-reported acceptance, not additional automated evidence. OS-level Traditional
Chinese IME is optional future work, not a mandatory P2/P5 requirement; incidental
IME behavior is unvalidated and unsupported. Ordinary text input, Big5 character-bank
drawing, and import/preservation of Chinese characters and byte semantics remain
required. Windows/macOS validation, rights clearance, and BBS/export claims remain
open release/workstream gates.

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
- [x] User confirmed plain `npm start` shows full banks and an accepted `.mb5`
  reopens for continued editing (manual Linux acceptance; not automated proof).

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
combined automated coverage extensions are now complete and verified below. With
the subsequent plain-start confirmation, acceptance meets the remaining P2e Linux
manual gate and current revised P2 Linux scope. IME is
optional future work, not a mandatory acceptance requirement. Windows/macOS,
public-release font and derived-asset licensing, BBS fidelity and faithful ANSI
export remain open.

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

The user subsequently confirmed the plain-start full-bank and `.mb5` reopen/continued-
editing check described above. This closes the remaining P2e Linux manual gate and
current revised P2 Linux acceptance scope; it does not add automated proof. IME is
optional future work and remains unvalidated/unsupported. Cross-platform release,
rights, and BBS/export validation remain pending.

## Combined-workflow test closeout

User approved strengthening existing tests only, not new features or a new matrix.
`test/electron/character-bank-authentic-tests.js` now combines full-UAO503/376
trusted bank input, ordinary/split colours, literal row-shaped internal clipboard
and partially clipped Paste, overlapping clipped Move with complete black source
clearing/dropped bank-glyph recovery, full-context Undo/Redo, editable save/genuine
Close/reopen, continued trusted bank edit/history/second save/genuine Close/reopen,
and exact decoded artwork PNG with visible selection first, then floating preview,
styled nonzero guides, zoom/reference and bank UI. Existing four original/diagnostic
workflows remain. No product code changed in this test extension.

Test-only `MOEB5_P2E_CALIBRATION=paste|move|continued-save` deliberately omits that
operation: each exits1 at its specific full-state/persisted-state assertion. This
is assertion sensitivity calibration, not a new product defect or product RED/GREEN.
Logs are `/tmp/opencode/p2e-combined-paste-calibration-02.log`,
`p2e-combined-move-calibration.{log,json}` and
`p2e-combined-continued-save-calibration.{log,json}`. Initial paste calibration
failed on a duplicate test-local variable; retained initial log, fixed only the
harness. Normal focused authentic GREEN then passed.

Independent Sol review `openai/gpt-6.1-sol#medium`, session
`ses_ed8773d37ffe9FujegvzIC7F2b`, found one Important coverage gap: the preview
hid selection before export, and an empty guide painted nothing. Corrected by
separate selected-artwork export and explicitly styled nonzero guide assertions.
First correction fixture expected computed1px despite native zoom returning
0.909091px; retained failure, corrected setup assertion to solid/dashed positive
border widths. PNG equality remains exact. Focused correction GREEN and scoped
re-review approved; no Critical/Important/Minor findings remain. The earlier
pre-correction three-stage passing matrix is retained as earlier-state evidence,
not the final accepted coverage.

Final current-source commands ran sequentially; native tests use authenticated
isolated Xvfb, original120s per bank stage and240s aggregate bounds. Full logs and
JSON command/source/config/resource identities:
`/tmp/opencode/p2e-combined-verified-STAGE.{log,json}`.

| Stage | Result | Full-log SHA-256 |
|---|---|---|
| `npm run test:big5` | exit0;690 total/689pass/one optional skip;12.58s | `02f203eee577daf06f04e4fb774b1ce2b9b739c8ff238522e3ad9c55d61fb91f` |
| `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all` | exit0;690/690,no skips/failures,all regression native stages;208.61s | `a8b8edf74d0c20685833cab8dc834c5bb5af3d8a61df398b0fe058097b0d0a83` |
| `npm run test:big5-banks -- --config app/big5/data/default-config.json` | exit0;all six renderer/view/input/persistence/authentic/process stages,including both strengthened combined workflows and second genuine Close/reopen;57.12s | `03c500292ae319f8161d6092d87234af9519a27c500727d0612597ae9d60d4dc` |

All recorded source/test identities stayed exact during/after runs; all789 prior
local-resource hashes and application config hash remain exact. Prior10-case
plain-start/process evidence is unchanged-source coverage for startup code, not
invented fresh desktop acceptance. Source/test file changes do not replace the
five earlier user-reported desktop passes. The user has now also confirmed the
normal plain-start desktop check; this remains reported manual acceptance only.
IME is optional future work; Windows/macOS, rights and BBS/export limits remain.
Changes are unstaged; user owns commits/merge.

Final Git recheck: `P2e` now at `e0ec73e` (`origin/P2e`), user commit message
“HITL final acceptance; some more tests to write still”. That Git change was not
performed by the agent and is not independently treated as a desktop result.
Only the combined-test file and three associated documentation files remain
unstaged. Tested source identities still reconcile exactly after that commit.
