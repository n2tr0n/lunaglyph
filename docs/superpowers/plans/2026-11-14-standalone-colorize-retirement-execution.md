# Standalone Colorize retirement — execution

Approved slice-1 [plan](2026-11-14-standalone-colorize-retirement-implementation.md).
User approved scope and inline Sol implementation plus independent Sol review.
Starting `p5.1.a`, HEAD `430a757`; only the plan was untracked. No Git writes,
installs, worktree changes or Apply colours retirement authorized.

- [x] Task 1: inventory, witnessed retirement RED and visible test helpers.
- [x] Task 2: bounded production retirement and preserved-test migration.
- [x] Task 3: independent review and final matrix.
- [x] Scoped Linux desktop acceptance: user reported “looks good, all ofit”.

Evidence workspace: `.superpowers/sdd/2026-11-14-standalone-colorize-retirement-implementation/`.
Headless: `timeout --kill-after=5s 120s bash scripts/headless-run.sh COMMAND`;
local config `.local-corpus/moebius-experiment/profile-v1/config.json`, shipped
`app/big5/data/default-config.json`; use an inner override for shipped checks.
Keep software rendering, face 0 and 10×20 geometry unchanged.

Pre-flight Task 1→2: explicit `draw-colorize` helper and visible channel helper
match panel's four existing bar IDs; no public production interface changes.
Task 2→3: core Colorize/session operations and independent Apply selectors remain;
verification must port old fixture coverage rather than remove its assertions.

Ruling: work in the explicitly requested checkout with existing dependencies and
local evidence resources, not a new worktree; keep all changes unstaged and retain
scratch/log evidence because commits are user-managed. Cost if wrong: isolation
is review-by-diff rather than a separate checkout; no unrelated work was present.

Inventory: remove only standalone identities in four production files. Retain
generic Colorize shape modes/command families and all core `colors` routes.
No standalone Big5 menu/input shortcut or persisted tool state found. Old checkbox
and sidebar dependencies span Colorize, toolbox, Fill, split drawing, Eyedropper,
artist lifecycle, compact status, personal banks, freehand-input and six bar
fixtures, including ellipse interaction. Run each containing driver, not only
the aggregate; package scripts omit several of these suites.

Witnessed RED before production edits: tool-state 8 pass/1 fail (missing rejection);
new trusted production fixture exit1 at standalone-control absence assertion.
Logs `red-node.log` and `red-native.log` in the workspace. Visible test helpers
now explicitly select Draw Colorize and change masks through active bar buttons.

Initial focused core 46/46 passed; retirement native passed with the exact completion
marker. Initial native matrix: Colorize interaction/authentic, toolbox and Eyedropper
passed. Fill migration stopped at the visible-mask assertion: its local `tool`
wrapper deliberately sets `requestOnly:true`, so awaiting that helper does not wait
for the effective Draw mode. Added the missing `ui.idle()` at the two new mask-setup
sites, matching other settled setup in that suite; production code unchanged.
Failure log retained in `focused/fill.log`, not classified as product RED.

Ruling: Fill tests now set retained masks through visible Draw controls before
returning to Fill. During gated Fill, an attempted inactive Draw channel click is
asserted inert rather than mutating a removed hidden checkbox. Why: no such artist
channel control exists in Fill after retirement. Cost if wrong: the former artificial
hidden-checkbox mutation is no longer reproduced; captured colour and real inactive
control/setting-change protections remain exercised.

Production delta is only the four planned files: standalone sidebar/tool/input
branches removed and shared panel channel booleans replace DOM checkboxes. No core,
session, history, CSS, model, renderer, schema or resource files changed. Apply's
whole/split handler, no-op Redo, Blink retention, editable reopen and PNG passed in
the new retirement fixture (Apply remains intentionally hidden under existing layout).
Supplemental four-family channel gates cover delayed apply versus blur, activation
and failed-drain invalidation with no stale refocus. These additions are guard
coverage, not new product RED/GREEN claims.

Second focused run: Fill now passed. Split interaction exposed fixture-state
leakage: the newly explicit Split-off physical-half Colorize setup was not restored
before the later existing Split-retention assertion. Restore Split on immediately
after that scoped probe; keep both the physical-half oracle and later retained
Split/preview oracle. No production change. Failed `focused-r2/split.log` retained.

## Independent review

Resolved current `openai/gpt-6.1-sol#medium`; requested medium, explicit variant.
Read-only reviewer session `ses_e2396ba87ffeMv1KpoGOex5ZGX` found no Critical,
Important or Minor issues. Independently reran focused Node checks (46/46) and
`git diff --check`; no native launches, helper dispatch, file or Git writes.
Review includes the new retirement fixture and substantive coverage migration.

Final: Ruling: reviewer did not judge native runtime outcomes — coordinator must
confirm final matrix exits, markers and identities from actual logs. Cost if wrong:
automated preservation claims could exceed the tested state.

Final: Ruling: reviewer did not judge real-desktop/cross-platform behavior — keep
Linux user desktop acceptance pending; no Windows/macOS claims. Cost if wrong:
display/event-stream differences could remain undetected by headless checks.

Final: Ruling: reviewer did not judge visible Apply usability — preserve its existing
hidden presentation; handler tests are not visible-UI acceptance and no new exposure
is authorized. Cost if wrong: no new artist-accessible Apply workflow is supplied;
this is intentionally left to separately approved slice 2, not quietly redesigned.

No deferred reviewer minors. No review-driven production corrections required.
Final 46-command sequential verifier is running; no final aggregate claim yet.

## Final matrix reconciliation

First final run completed 17 successful commands: migrated Colorize interaction/
authentic, toolbox, Eyedropper, full Fill, Split interaction, freehand input, full
Ellipse interaction/authentic, personal banks, compact status, public core,
configured aggregate, shipped banks and Draw/Line/Rectangle/Ellipse bars.
It stopped at Select/Text's old 264px standalone-height expectation after the
fixture now selected Draw Colorize. Actual 58px is the accepted compact Draw bar.
Add `draw-colorize` to that fixture's existing 58px list; no production change or
layout relaxation. Original failure remains `final/select-text-bar.log`.

Ruling: resume in `final-r2/` reusing only the 17 successful commands after checking
all 585 source/test/config/resource/original identities and retained log hashes.
The sole changed file is the directly launched Select/Text fixture; none of those
17 drivers loads it. Rerun that fixture and all remaining matrix commands; record
reuse explicitly, not as fresh automation. Cost if wrong: a hidden dependency could
invalidate evidence, so source-reference audit and identity checks are mandatory.

Retained core evidence: public **1299 pass / 3 optional skips / 0 fail of 1302**;
configured aggregate **1302/1302, no skips/failures**, with all aggregate Electron
and authentic stages completing. These are completed-command results, not a claim
that the still-running standalone native matrix is entirely green.

`final-r2` corrected Select/Text and passed closeout, shape Split, local retirement
(including all four-family delayed-mask/refocus guards), Draw Colorize, bright BG,
Replace, Colorize interaction/authentic and all three Split modes. It then found
older artist-new expectations untouched since the previous accepted behavior changes:
Fill was configured FG7/BG3 but expected destination3 (accepted Fill uses FG), and
two-half sampling expected clicked-right sidebar9/6 rather than physical-left12/1.
Root causes confirmed against the real Fill capture and existing exact two-half
sampling suites. Keep the authored Fill destination3 oracle by selecting FG3/BG7;
update sampling to literal sidebar12/1, Right9/6 and subsequent Split-off ordinary
Stamp12/1. Preserve complete document/history/reopen/PNG assertions. The new local
artist workflow then passed (`artist-migration-second.log`). First failures retained.

Ruling: these are test-only migrations to already accepted Fill/Eyedropper contracts,
not permission to change production semantics. Cost if wrong: a workflow oracle
could hide a regression; exact literal states, independent existing consumer tests
and subsequent full artist matrix are retained, not replaced with planner-derived
expectations. They postdate independent review, whose verdict is not extended to
these later fixture corrections.

`final-r3` reruns every artist scenario under both profiles and all still-unrun
shipped checks. It may reuse 29 successful commands only after comparing all 585
identities: the sole new change is `artist-workflow-tests.js`, not loaded by those
29 drivers; original log hashes must match. Original failed logs remain retained.

`final-r3` passed local artist new/ordinary/split, including genuine continued
editing and native PNG. Its extra local comparison-sheet invocation failed because
that fixed twelve-example sheet requires `a27e`, `a141`, `a4a4`, absent from the
subset profile. Read-only mapping inspection confirmed all three are unsupported;
the shipped profile is the comparison harness's original default. This is a
fixture/profile prerequisite mismatch, not an artwork regression or passing test.

Ruling: run the unchanged comparison sheet under its intended shipped profile only;
keep all three affected artist editing/lifecycle scenarios under both profiles.
Do not change entries, add mappings, substitute glyphs, weaken availability checks
or claim local comparison success. The extra local comparison was not a Colorize
path; the plan requires affected suites, not expanding the subset's repertoire.
Cost if wrong: this twelve-example comparison is not covered on the local subset;
the lack of those three identities is explicit, not masked by skips or normalization.
`final-r4` continues the remaining shipped checks, reusing 32 successes only with
unchanged 585-input identities and matching retained log hashes. Final matrix has
45 applicable commands; the failed extra local comparison remains recorded above.

## Final verified outcome — scoped Linux desktop gate accepted

The reconciled **45/45 applicable commands exited 0**. `audit.py final-r4` verified
all completion markers/log hashes and all **585** recorded source/test/config/
mapping/font/authentic-original identities against the final tested state, with
zero mismatches (`final-r4/identity-changes.json` is empty). This comprises **32
identity-checked reused successes** and **13 fresh shipped checks** in the last
invocation, not 45 fresh reruns. The prior logs and failed runs remain intact.

| Check | Final evidence |
| --- | --- |
| Public core | 1299 pass / 3 optional skips / 0 fail of 1302; `final/public.log` |
| Configured aggregate | 1302/1302 core, no skips/failures; all aggregate Electron/authentic stages exit0; `final/aggregate.log` |
| Shipped character banks | Six-stage matrix exit0/completion; `final/shipped-banks.log` |
| Migrated interactions and six retained bars/closeout | Exit0/completion; `final/` and `final-r2/` |
| Retirement/Apply preservation, Draw Colorize, bright BG and Replace | Both actual profiles exit0/completion; local `final-r2/`, shipped `final-r4/` |
| Colorize interaction/authentic and Split interaction/authentic/controls | Both actual profiles exit0/completion; local `final-r2/`, shipped `final-r4/` |
| Artist new/ordinary/split | Both profiles exit0; true Close/reopen, continued editing, combined history/native PNG; local `final-r3/`, shipped `final-r4/` |
| Fixed twelve-example comparison | Shipped full profile exit0; local subset prerequisite mismatch explicitly recorded, not a pass |
| Scoped independent review | No Critical/Important/Minor; reviewer independently 46/46 focused Node, `git diff --check` |

Paths above are relative to the evidence workspace. Final reconciled records:
`final-r4/verified-results.json`, SHA256
`728c023c4bd9a6b2bc3e576dd20f15daa5e6540d31a97963082fd4a7f00202c4`;
`identity-final-r4.json`, SHA256
`20e03a8e783deb5d7fc7fd6a8fc6bb4be94b0674fdf8e3b975f2bb7d5eef5a7e`.
Authentic originals unchanged: B5-0021
`c81d64f4b269847e10609d3b8a4e9b0b377dd2a979eaf0ef9733d85026b9a3e0`, B5-0012
`c73415d547e21cf9e0685ac15802796a8678fa0dee284b3adf76d949dbfdf4b5`.

All 24 changed/new JavaScript syntax checks, changed Markdown local targets and
whitespace, and `git diff --check` passed before final documentation reconciliation;
documentation receives a final recheck. Changes remain unstaged in the requested
checkout; no stage, commit, push, merge, install, branch/worktree cleanup or release.
The finishing workflow preserves the branch/checkout and scratch evidence under
the repository's user-managed Git policy rather than offering integration actions.

Changed production files: `app/big5/{input,panel,tool-state,toolbox-view}.js` only.
Tests migrated in `test/big5/tool-state.test.js` and the 18 affected Electron helper/
fixture files; new `test/electron/colorize-retirement-process-tests.js` preserves
Apply and covers shared mask/lifecycle behavior. Documentation: this ledger, plan,
`docs/final-polish.md`, `docs/architecture/project-spec.md`, `docs/development/ui-style.md`.
Core/session/history/renderer/storage and Apply controls/handler remain unchanged.

### Desktop checkpoint sent to user

Normal `npm start`, scratch artwork: standalone entry absent; compact Draw Colorize;
Split-off physical-half and Split-on two-half recolouring; FG-only/BG-only/both-off
and shared mask retention across Draw/shapes; Eyedropper return and sampled colours;
one gesture Undo/Redo, editable save/reopen/continued edit and PNG; quick accepted
Replace/bright-BG regression. No visible Apply check is claimed because its existing
hidden presentation is intentionally preserved. Acceptance was subsequently reported
below. Do not start slice 2 without its separate design/plan approval.

### Scoped Linux user acceptance

After the six-part normal-launch/scratch-artwork checklist, the user reported
**“looks good, all ofit”**. This accepts the scoped Linux standalone retirement,
compact Draw Colorize, physical-half/split targeting, channel masks/retention,
Eyedropper return/sampling, Undo/Redo, editable reopen/continued edit/PNG and quick
Replace/bright-BG regression checks. It is user-reported acceptance, not another
automated run, per-fixture attestation, screenshot or independent compositor proof.
Apply's hidden presentation was excluded from this visible checklist; its handler
preservation has the separate automated evidence above. Windows/macOS, BBS and
release approval remain outside scope. Slice 1 is accepted; slice 2 remains
unimplemented and requires separate design/plan approval.

On recording acceptance, Git status showed the existing changes user-staged.
Their index entries were preserved unchanged; only this acceptance documentation
was edited unstaged. No agent staging, commit, push or other Git write occurred.
