# Select/Text rollout execution

Scope: approved first slice of the upper-bars rollout. User chose work in place
on `p5.1.a`; starting HEAD `a700bc9`, clean. No Git writes authorized.

## Approved brief

Implement the mockup's compact Select/Text bank bar (58px minimum, actual glyphs,
F-labels at left, original arrows, 18px bank numerals, compact subtly framed bank
dropdown), with centred groups and narrow wrapping. Scope presentation to Select;
other tool bar heights/layouts remain unchanged. Remove Choose character entry
buttons and put Manage banks in the shared chooser; empty F-labels must retain
chooser access. Manager/chooser transitions must not produce competing focus
traps or permit artwork edits while modal.

User correction: Select/Text's sampled-colour/Apply controls need not be retained
until retirement. Hide these in Select/Text without temporarily relocating them;
do not retire the standalone Colorize tool, shared core operations or other tools'
existing controls. Bottom status bar and all deferred drawing features untouched.

## Work and evidence

- [x] Read current source, mockup, rollout checklist and test entry points.
- [x] User approved revised scope and working in the existing checkout.
- [x] Baseline core/focused checks; logs under `/tmp/opencode/select-text-rollout/`.
- [x] Focused production tests RED before production edits.
- [x] Implement and migrate fixture access to the retained visible entry points.
- [x] GREEN scoped checks, affected matrix diagnosis and independent review (baseline exclusions below).
- [x] Record final evidence and request scoped desktop acceptance (user acceptance pending).

Pre-flight: shared bank view is used in all tools; only entry cleanup is shared.
Compact DOM/CSS are Select-only. Moving Manage banks into the chooser requires a
guarded chooser-to-manager handoff; assignment chooser must not offer recursive
Manage banks. Preserve exact-byte navigation, personal persistence and modal guards.

Commands/configurations and outcomes will be recorded below as executed. No
mockup/browser result is product proof, and no automated result is user acceptance.

## Initial evidence (superseded by the final results below)

- Public baseline `env -u MOEB5_LOCAL_CONFIG npm run test:big5`: exit 0,
  1085 passed / 1 existing optional skip / 0 failures (`public-baseline.log`).
- New production test RED: compact attribute missing (`layout-red.log`), and
  obsolete chooser button present (`chooser-red.log`), both exit 1 before changes.
- Focused production tests initially GREEN for both resource configurations:
  wrapper-default local profile-v1 and explicit `MOEB5_SELECT_CONFIG=app/big5/data/default-config.json`;
  `focused-local-green.log`, `focused-shipped-green.log`. Real modal/nested
  assignment, native Escape, empty favourites, unchanged artwork/history,
  dark/light visibility, widths 1200/800/533 and 150% zoom covered.
- Six-stage `npm run test:big5-banks -- --config app/big5/data/default-config.json`:
  exit 0 (`banks-second.log`), including genuine process restart and six authentic
  save/Close/reopen/PNG workflows. Earlier `banks-first.log` caught the old
  empty-label-disabled expectation; replaced it with enabled-label chooser access,
  disabled-empty-glyph and exact navigation restoration assertions.
- `test:big5-editing` on the isolated headless display: exit 0 (`editing-second.log`),
  including authentic fixtures and native continued edits/save/Close/reopen/PNG.
  Earlier aggregate caught an obsolete identical-toolbar-height expectation;
  updated checks preserve canvas x/width/height and pin y-offset to toolbar delta.
- Native toolbar captures: `screenshots/select-{1200,800,533,light,dark}.png`.
  Light mode exposed inherited white bank labels/numerals on the light surface;
  compact-only contrast correction and stronger assertions followed below.
- Broader `aggregate-final.log` and `personal-interaction-first.log` currently
  exited 1 because the new fixture helper demanded synchronous chooser opening
  while existing tests deliberately gate a stroke drain. Production's deferred
  beforeOpen flow is expected; preserve those delayed-open assertions and correct
  the helper rather than changing production admission or raising timeouts.
- Independent Sol/medium review requested for production diff plus focused tests.
  See final results below; scoped user desktop acceptance remains pending.

## Independent review and correction pass

Sol/medium found no Critical issues, two Important issues and one Minor issue.

- Light-theme contrast: new native assertions reproduced contrast 1.15 for a
  white F-label on the light surface (`light-contrast-red.log`, exit 1). Added
  Select-only dark ink, matching label borders and dark arrows. Assertions require
  at least 3:1 computed label/page contrast in light mode; final captures show the
  corrected appearance. Other tools' styles are unchanged.
- Deferred chooser admission: existing gated Freehand/personal tests reproduced
  the test helper's incorrect synchronous-open assumption. Removed only that
  helper assertion, retaining the real visible label click and the existing
  delayed-opening/stale-document checks. Personal production interaction now
  passes (`personal-interaction-verified.log`, exit 0).
- Compact dropdown modal state: new production assertion reproduced the enabled
  dropdown behind an open chooser (`dropdown-modal-red.log`, exit 1). Explicitly
  publish its disabled state independent of DOM parent. Re-enable after closing.
  Ruling: address this Minor as a guard-consistency requirement for the relocated
  interactive control; setGroup already prevented changes, so cost if wrong is
  only stricter UI availability while the modal is open, not changed artwork.
- Focused final tests pass with both profile-v1 and shipped resources, including
  the new contrast and modal-state regressions (`focused-local-final.log` and
  `focused-shipped-final.log`, exit 0). `screenshots-final/` contains final native
  toolbar crops. Matrix reruns on the corrected source are recorded below.

Review exclusions remain honest: no native desktop/Windows/macOS acceptance,
no exhaustive lifecycle proof, and no deferred-feature/BBS implementation claim.
Authentic resource/workflow evidence is verified by the coordinator's final
matrix, not described as independently rerun by the reviewer.

## Final verification and remaining acceptance

All logs below are local under `/tmp/opencode/select-text-rollout/`. Production
source remained unchanged during the final additional-fixture diagnosis.

| Check | Result / evidence |
| --- | --- |
| Public Node: `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | Exit 0; 1085 pass, 1 existing optional skip, 0 failures (`public-final.log`) |
| Configured aggregate: `npm run test:big5-all` | Exit 0; core 1086/1086 plus runtime/render/UI/editing/selection/freehand/workflow/authentic stages (`aggregate-verified.log`) |
| Shipped banks: `npm run test:big5-banks -- --config app/big5/data/default-config.json` | Exit 0; six-stage matrix including authentic save/Close/reopen/PNG and real process restart (`banks-verified.log`) |
| Personal banks production interaction | Exit 0; manager/assignment/modal, gated chooser, persistence failures and trusted slots (`personal-interaction-verified.log`) |
| Select/Text production process test | Exit 0 with local profile-v1 and shipped config (`focused-local-final.log`, `focused-shipped-final.log`) |
| Additional affected matrix | Lines, Rectangles, Ellipses, Eyedropper, Colorize, artist ordinary/split/comparison exit 0 (`affected-matrix.json`, individual `*-final.log`) |

Electron focused invocation is
`timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/NAME.js`.
The wrapper uses isolated authenticated Xvfb, local profile-v1 by default, and
pinned software rendering. The Select/Text shipped run additionally sets
`MOEB5_SELECT_CONFIG=app/big5/data/default-config.json`; personal interaction uses
`personal-bank-harness.js --interaction --config app/big5/data/default-config.json`.
Runtime: Linux / Electron 28.0.0 / Chrome 120.0.6099.56 / software.

### Additional matrix diagnosis

The first extra matrix had four failures; none is concealed as a passing suite:

- Split-drawing: `0 !== 4` at its Fill assertion. Independently reproduced on
  unchanged HEAD `a700bc9` with the same resource identities
  (`split-drawing-head-baseline.log`). Keep this existing Fill expectation intact.
- Artist-new: `new literal enclosed Fill` likewise reproduced on unchanged HEAD
  (`artist-new-head-baseline.log`) with the same shipped profile/font identities.
- Fill initially expected Select to retain 264px. This is obsolete for the approved
  compact Select slice; corrected only layout expectations, retaining other-tool
  heights, artwork dimensions and logical-state checks. The original HEAD Fill
  harness separately fails its legacy Fill semantic oracle at interactions line25
  (`fill-head-baseline.log`); do not change that semantic expectation in this slice.
- Notifications compared artwork position after opening a source-warning file to
  the earlier blank document. Compact Select intentionally grows to keep source
  warnings visible. Test correction captures settled warning-document geometry,
  preserves canvas x/width/height, and requires notifications not to move that
  geometry; no production change or timeout relaxation.

Final corrected fixture outcomes:

- Notifications: exit 0 (`notifications-closeout.log`), all 33 catalogue examples,
  native hover/focus, settings/resource replacement, source/blocker visibility,
  canceled and genuine Close. The first correction accidentally captured the
  initial toolbar height after Open; scoped Sol inspection moved that measurement
  before Open, then reran the complete harness successfully.
- Fill: corrected compact/layout/hover checks pass, including manager admission,
  pending rendering, resource retirement and trusted CDP hover. The harness still
  exits 1 at interactions line26 with the same legacy Fill oracle mismatch as
  unchanged HEAD line25 (`fill-closeout.log` versus `fill-head-baseline.log`).
  Together with split-drawing and artist-new, this is an explicitly reproduced
  baseline exclusion, not an all-tests-green claim. Later assertions beyond each
  early failure remain unexecuted.
- Final Select/Text production rerun: exit 0 (`focused-closeout.log`).
- Final `git diff --check`: exit 0. No staging, commits or pushes performed.

Baseline probes used a read-only `git archive HEAD` snapshot extracted to
`/tmp/opencode/select-text-baseline/`, with symlinks to existing local resources
and dependencies. The current checkout and user Git state were not rewritten.
`verification.json` in the log directory records final source/test/resource and
log SHA-256 identities; it is a closeout snapshot, not a claim that earlier runs
generated their own contemporaneous manifests. The two final fixture-only edits
do not change aggregate-suite production, scripts, configuration or resources;
their affected harnesses were rerun as above.

Changed files: production `app/big5/{panel,character-bank-view}.js` and
`app/css/big5.css`; Electron chooser-entry fixtures plus new `chooser-controls.js`
and `select-text-bar-process-tests.js`; UI style/backlog/rollout documentation and
this execution record. All changes remain unstaged on `p5.1.a`.

### Scoped desktop acceptance requested (not yet performed)

Launch normally with `npm start` and the existing valid local configuration:

1. In Select/Text, compare the bar to the approved mockup: real glyphs, left-side
   F labels, dropdown/paging, centring, light/dark readability, narrow wrapping.
2. Open the chooser through populated and empty F labels; cancel without changing
   artwork. Open Manage banks there, exercise assignment and Escape, then close.
3. Choose/type a character, Undo/Redo, save/reopen the editable project and export
   PNG. Confirm focus and artwork remain usable after closing dialogs.
4. Switch other tools: retain their unmigrated bars; return to compact Select.
   Confirm the accepted bottom strip is unchanged and source warnings stay visible.

No native desktop or Windows/macOS acceptance is claimed. Do not begin the next
bar until the user accepts this production slice and authorizes further work.

## Follow-up — quiet navigation saving (2026-11-02)

User reported the Select/Text bar looked good, then identified a brief
“Saving personal banks…” row when changing the bank dropdown and requested that
it not be visible. This approves only the narrow feedback correction, not another
bar. `panel.js` now omits status text during saving of a `navigate` operation;
actual persistence, non-navigation saving, errors and Retry/Discard are unchanged.

Added a gated real preferences-write regression in
`test/electron/personal-bank-interaction-tests.js` for empty navigation status,
stable toolbar height, retained non-navigation saving and error recovery controls.
Luna/medium reported RED before the presentation fix and GREEN afterward; Sol
reviewed the delta and independently reran final checks on the fixed source:

- Public `env -u MOEB5_LOCAL_CONFIG npm run test:big5`: exit 0, 1085 pass,
  one existing optional skip, zero failures.
- Headless personal interaction with `--config app/big5/data/default-config.json`:
  exit 0, including real gated writes and persistence failures.
- Headless Select/Text process test with
  `MOEB5_SELECT_CONFIG=app/big5/data/default-config.json`: exit 0.

Current logs: `/tmp/opencode/select-text-rollout/navigation-flash-{public,personal-shipped,layout-shipped}-final.log`.
The temporary log directory was absent after the server restart; older referenced
logs/manifests are historical evidence, not asserted to remain available. This
follow-up does not rerun or resolve the three documented Fill baseline failures.
No staging or commits; native desktop confirmation of the flash correction pending.

## Follow-up — bank recovery in the bottom error area (2026-11-02)

User directed that all errors belong in the bottom error space and approved the
narrow immediate follow-up: move bank-save errors and Retry/Discard out of the
upper toolbar without changing persistence semantics. Dismissing transient errors
must not strand unresolved bank changes. This does not authorize the next bar.

- [x] Approved bounded chat brief; inspected notification, panel and client ownership.
- [x] Assigned cross-layer ownership/lifecycle implementation to Sol/medium.
- [x] Regression RED and minimal presentation integration.
- [x] Focused recovery/notification/layout checks and coordinator review.
- [x] Record final evidence and request desktop confirmation (user confirmation pending).

Keep transient expiry, dismissal and bounded history unchanged; unresolved bank
recovery remains a distinct section of the same bottom error area. Preserve
modal, document-departure and resource-retirement guards. No Git writes.

Implementation moves the existing status and recovery controls into an owned,
bounded persistent section of `#big5-notifications`. Client state still determines
its lifetime; dismiss/expiry only affects the unchanged transient store. Panel
retirement detaches its section and clears action handlers synchronously. Recovery
actions remain unavailable behind chooser/manager/settings and document departure;
the bottom failure text stays readable above bank dialogs. Resolved recovery
releases focus safely rather than leaving input ownership in a hidden overlay.

Initial RED logs: `bottom-bank-{personal,notifications,layer,focus}-red.log`.
Implementer GREEN checks cover both profiles for personal interaction and
Select/Text, plus real-clock notifications and controlled-clock recovery lifetime.
Logs live under `/tmp/opencode/select-text-rollout/`. Coordinator inspected the
production/test delta independently.

The first broad aggregate (`bottom-bank-aggregate-final.log`) exited 1 in
`typing-palette-production-tests.js:78`: artwork focus assertion after trusted
click at 150% UI zoom. Its preceding configured core/runtime/render/UI checks
passed. A complete focused `test:big5-editing` rerun with unchanged timeouts and
assertions exited 0 (`bottom-bank-editing-reproduce.log`), including that palette
check and authentic editing workflows. The initial focus failure is recorded,
not silently relabelled as a passing run; no cause is established by the rerun.

Review also identified separate fixed-bank navigation read/write failures still
using toolbar feedback. Those now route through the bottom transient
notifier (no pending personal proposal or Retry/Discard applies). Unrelated
preview diagnostics and inline field validation are outside this bounded
bank-persistence change; this is not a blanket claim that every app diagnostic
has been audited or relocated.

Final coordinator verification on the completed production source:

| Command | Result / log under `/tmp/opencode/select-text-rollout/` |
| --- | --- |
| `npm run test:big5-all` | Exit 0; configured core 1086/1086 plus complete Electron and authentic-workflow stages; `bottom-bank-aggregate-verified.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/personal-bank-harness.js --interaction --config app/big5/data/default-config.json` | Exit 0; navigation read/write failures, persistent recovery, modal/departure guards, real disk failures, direct Retry/Discard, exact revision reconciliation; `bottom-bank-personal-verified.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/notifications-harness.js` | Exit 0; transient expiry/dismissal unchanged, persistent recovery replacement/disposal, all 33 catalogue examples, real-clock timing and resource-panel replacement; `bottom-bank-notifications-verified.log` |
| Public `env -u MOEB5_LOCAL_CONFIG npm run test:big5` | Exit 0; 1085 pass, one existing optional skip; `bottom-bank-public-final.log` |

Final full aggregate includes a successful rerun of the zoom/focus check that
failed in the first aggregate. This does not establish a cause for that earlier
failure. Timeouts/assertions were not relaxed. The known separate Fill baseline
failures were not rerun or fixed by this follow-up.

Additional fixed-bank RED evidence: `bottom-bank-navigation-red.log` failed
specifically because the restore error was absent from the bottom area.
Implementer GREEN evidence includes both personal interaction profiles,
notifications, Select/Text and 4/4 standalone navigation lifecycle tests
(`bottom-bank-navigation-*-green.log`). Coordinator independently reviewed the
final routing: nonempty guarded warnings only; empty success publications never
clear unrelated notifications; disposed panels cannot publish.

Production files changed in this follow-up:
`app/big5/{panel,controller,notification-view,character-bank-view}.js` and
`app/css/big5.css`. Regression fixtures:
`test/electron/{personal-bank-interaction-tests,notifications-tests}.js`.
Documentation: this record and `docs/development/ui-style.md`.
Changes remain unstaged, with no commits or pushes.

Desktop confirmation: normal launch should keep the upper bar steady. If a bank
save fails, its text appears in the bottom area; close any bank dialog to enable
Retry/Discard. Dismissing other errors must not remove these unresolved recovery
controls; successful Retry or Discard clears the bank error. Linux headless checks
are not native desktop or Windows/macOS acceptance.

## User acceptance (2026-11-02)

User explicitly accepted the completed Select/Text slice and bottom bank-error
follow-up, requested a commit name, and directed moving to the next bar. This is
user-reported scoped acceptance, separate from automated evidence; it does not
establish Windows/macOS readiness or fix the documented Fill baseline failures.
Suggested commit title: `Refine Select/Text toolbar and move bank errors to bottom notifications`.
User retains staging/commit ownership; no commit is assumed. Next slice is Draw,
subject to its short production integration brief and approval.
