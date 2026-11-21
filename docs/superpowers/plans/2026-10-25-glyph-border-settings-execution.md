# Glyph-border settings execution

Status: **Settings-panel A implemented and verified; Linux user acceptance recorded 2026-10-28. Explicit extra-bank matrix exceptions retained below.**

## Latest user acceptance — 2026-10-28

After the default-off adjustment and removal of cyan decorative frames from Fill's
foreground/background swatches, the user stated: “looks good, accepted for the
picker feature”. This records scoped Linux user acceptance of the picker feature,
including the current visual refinement; it does not assert that every earlier
suggested manual scenario was individually performed. Automated verification is
recorded separately below. Earlier pending-acceptance notes are historical and
superseded by this acceptance. Windows/macOS, whole-P5 and release approval remain
outside this acceptance. The P5 backlog item is now checked.

Authority: [approved design](2026-10-25-glyph-border-settings-design.md) and
[approved plan](2026-10-25-glyph-border-settings-implementation.md). The user selected
Sol-led delegated execution and explicitly approved existing branch `p5.1.a`.
Starting user-created HEAD: `d6c0791` (`fill_final`). No Git writes authorized.

## Checklist

- [x] Required project reading, current menu/preferences/border inspection.
- [x] Plan preflight and existing-branch consent.
- [x] Public baseline: exit0, 932 passed/1 optional skip, zero failures.
- [x] Task1: pure schema and colour conversions; independent scoped review.
- [x] Task2: durable preferences/IPC/client; independent Sol review.
- [x] Task3: isolated picker; review and early user visual feedback (menu adaptation follows in Task4).
- [x] Task4: production Settings menu/modal/guide integration; independent correction review.
- [x] Task5: multi-window/restart/authentic matrix, one final review and concrete correction; documentation (matrix exceptions below).
- [ ] Final Linux desktop acceptance, distinct from automation.

Baseline log: `/tmp/opencode/glyph-border-settings-baseline.log`.
Per-plan recovery ledger, briefs and scoped reports:
`.superpowers/sdd/2026-10-25-glyph-border-settings-implementation/` (ignored).
Final matrix/evidence logs: `/tmp/opencode/glyph-border-settings/`.
No implementation, product GREEN or desktop acceptance is claimed by this setup.
No new dependencies, font/assets or release/platform claims are authorized.

## Task1 — pure contract

Implemented only `app/big5/glyph-border-settings.js` and
`test/big5/glyph-border-settings.test.js`. Review caught acceptance of decorated
Date/class/custom-prototype objects; genuine regression RED and minimal prototype
validation fixed it. Plain and null-prototype data records remain supported.
Independent scoped Sol re-review: **Spec PASS / Quality PASS**, no remaining
findings. Final focused6/6; public939 total,938 passed,0 failed,1 optional skip;
both commands exit0. Full report/hashes in the ignored ledger directory's
`task-1-report.md`; logs under `/tmp/opencode/glyph-border-settings/task1/`.
No Settings UI/integration or user acceptance is claimed yet.

## Task2 — shared preference boundary

Implemented the narrow queued atomic preference methods, strict document/main-frame
IPC and ordered renderer client. Main/controller/menu wiring remains Task4.
Focused29/29 and existing preference/IPC36/36 pass; public968 total,967 passed,
zero failures,1 optional local-resource skip. Commands exit0; exact logs/source
hashes/delta in `task-2-report.md` under the ignored per-plan ledger directory,
with full logs at `/tmp/opencode/glyph-border-settings/task2/`.
Independent Sol/medium review: **Spec PASS / Quality PASS**, no findings; it
checked commit-before-publication, authorization loss, strict payload capture,
revision conflicts, stale replies and listener disposal. This does not establish
UI, actual multi-window restart, native desktop or cross-platform acceptance.

## Task3 — isolated picker, reviewed; early user feedback pending

First implementation provided a concrete picker screenshot and synthetic DOM
tests, but explicitly lacked trusted-input and async/state-failure coverage.
Independent Sol review found wheel paint/hit-test/marker disagreement plus draft,
initial-hidden, failure/conflict, black-colour retention, Escape and native-sample
visibility defects. It is **not accepted or ready for integration** on that
evidence. Full findings are in the ignored ledger's `task-3-review.md`.
Sol/medium now owns the coupled correction and required genuine-input/lifecycle
tests within the same four isolated-picker files. Tasks1/2 remain reviewed;
Task4 integration and early user feedback remain pending.

### Resume checkpoint — 2026-10-27

The Sol correction completed before shutdown. After rechecking branch `p5.1.a`,
HEAD `d6c0791` and current unstaged/untracked files, independent Sol/medium review
reports **Spec PASS / Quality PASS**, all eight recorded defects plus missing
coverage/accessibility addressed. Four file hashes match the correction report.
Fresh focused Electron verification on isolated Xvfb: **16 groups,254 measured
assertions,zero failures**, exit0, unchanged internal30s/external120s bounds.
Native 20×20 sample and trusted mouse/touch/keyboard, accessibility, actual canvas
pixels, Apply/failure/conflict and disposal checks are covered. Exact command,
resource identities and scoped conclusions are in the ignored ledger's
`task-3-fix-review.md`.

Overnight `/tmp/opencode` artifacts were missing: historical RED/public logs and
the exact old fix diff cannot be independently authenticated. Those are reported
historical claims, not reused verification. The reviewer assessed the current
hash-matching source/tests and reran the focused suite; final matrices will be
fresh. The screenshot was regenerated at
`/tmp/opencode/glyph-border-settings/task3/fix-round1/picker-native-preview.png`.

Next is the approved early picker-feedback checkpoint, not Task4 integration yet.
The user can launch the disposable isolated picker with
`node_modules/.bin/electron test/electron/glyph-border-picker-harness.js --interactive`.
It does not save preferences; no agent desktop launch or user acceptance claimed.

### User feedback — colour-field refinement approved

The user requested a colour field plus a visual black-to-white brightness slider.
They approved the concrete proposal to replace the wheel with a rectangular field
and show **black → selected colour → white** on the slider (“sure”). This is
feedback on the isolated picker, not acceptance of the previous wheel or permission
to skip integration safeguards.

Sol/medium is implementing the bounded six-file colour/preview adjustment with
test-first HSL endpoints and actual field/slider pixel/input checks. Stored
`{version,visible,color}`, main/IPC/client behavior, default/reset wording and
Apply/Cancel remain unchanged. Earlier HSV/wheel evidence is historical for those
changed mechanics; fresh focused/public verification and independent review are
required. New baseline/diff/logs/screenshots are kept persistently under
`.superpowers/sdd/2026-10-25-glyph-border-settings-implementation/field-refinement/`.
Task4 integration still awaits feedback on the revised concrete picker.

The approved six-file refinement is now implemented and independently reviewed:
**Spec PASS / Quality PASS**, no findings. Fresh pure9/9, picker17groups with
297 measured assertions and zero failures; public971 total,970 passed,1 expected
optional local-fixture skip,zero failures. All verification commands exited0.
Full baseline/diff/RED/GREEN/hashes/resource identities and native screenshot are
retained in the persistent ignored field-refinement directory above, with reports
`field-refinement-report.md` and `field-refinement-review.md` beside it.
The rectangle selects hue/saturation; the visibly coloured gradient slider reaches
black, the midpoint selected colour and white. Only local picker colour mechanics
changed; the saved RGB record and previous draft/lifecycle/guide invariants remain.
Revised picker feedback is pending; no integration or final desktop acceptance
is inferred from this automated/review evidence.

### Early feedback accepted; menu adaptation approved

The user said the current field/horizontal gradient is fine and approved **Edit →
Settings →** with checkbox **Show glyph preview borders**, plus **Choose border
color…** opening this colour-only dialog. Remove the dialog visibility checkbox;
keep Reset to default/Apply/Cancel. Toggle immediately persists and updates all
windows; colours keep draft/apply semantics. The user confirmed the exact proposed
tree (“sure”). This completes early preview feedback and authorizes Task4 with
the narrow menu/picker adaptation; it is not final integrated product acceptance.

## Task4 — integrated, two review corrections pending

The 13-file integration implements the approved Settings submenu and colour-only
dialog, scoped glyph CSS and resource-independent focus/input/close guards.
Focused configured/local Settings13groups each, both Fill18PASS each, isolated
picker17groups/293assertions, pure38pass and public970pass/1optional skip all exit0.
Persistent evidence and exact resource/source identities are in the ignored
ledger's `task4/` and `task-4-report.md`. The report explicitly discloses incomplete
contract-wide test-first sequencing; supplementary baseline replay is not relabelled
as original test-first evidence.

Independent Sol/medium review verified evidence identities and found two concrete
publication/admission races: a window awaiting native New/Open can miss another
window's settings commit, and a rejected toggle during failed initial dialog
admission can leave its native checkbox uncommitted. **Spec/Quality changes
required**, not Task4 acceptance. The original Sol implementer is adding gated
production regressions and correcting both without weakening authorization or
queuing rejected input. Task5 restart/final matrix and final user acceptance remain
pending; all work remains unstaged.

Both review findings are corrected with genuine gated production RED/GREEN tests.
Independent scoped re-review: **Spec PASS / Quality PASS**, no new findings.
Configured/local Settings16PASS groups each, Fill18PASS each, picker17groups/
293assertions, pure38pass, public970pass/1optional skip all exit0. Main sends a
committed catch-up snapshot when native New/Open settles; checkbox callbacks
reconcile from main-owned authority before forwarding the requested boolean.
No Task1/2 source or authorization weakening. Fresh baseline/fix diff,36identities,
22loghashes and screenshots are retained under the ignored `task4/fix-round1/`;
`task-4-fix-review.md` records the scoped approval. Historical TDD process limitation
is retained, not erased by this fix. Task5 restart and final verification now starts.

Task5's first aggregate run exposed an integration regression in the internal menu
builder: existing callers pass obsolete `"big5"` / `"legacy"` arguments, previously
ignored, now dereferenced as a settings snapshot. The routing test intentionally
checks that a legacy argument cannot re-enable retired menus. The coordinator
authorized a minimal menu compatibility guard and focused regressions, preserving
that assertion and all strict settings/IPC validation. The failed aggregate log
is retained under `task5/matrix-02/`; remaining final checks are not claimed green.

## User-directed short finish — 2026-10-27

The menu compatibility correction is complete and covered by eight focused
Electron cases, preserving ignored obsolete backend arguments, legacy-retirement
assertions and strict settings validation. One final aggregate run passed:
**971 configured Node tests and106 Electron PASS records**. Public970passed/
1optional skip; configured and local Settings22PASS records each, including
16authentic guide-setting combinations; genuine two-process quit/relaunch checks
passed independently with both configs; both Fill workflows and all six shipped
full-UAO bank stages passed. Logs/counts/exits are in the ignored
`task-5-report.md` and `task5/round3-01` through `round3-10`.

After the user's pause/redirection, no agent-owned test process remained running.
All472source/test/config/resource/artifact identities were recomputed before/after
the missing checks, with zero mismatches, so completed results were reused rather
than repeat the aggregate/feature/restart matrix. The manager DOM check and local
bank input check passed; `git diff --check` is clean. No Git writes or reverts.

### Explicit matrix exceptions, not settings regressions

The extra local bank view fails at480px by0.359375px. An isolated read-only baseline
probe reproduced the exact assertion/coordinates with **pre-feature d6c0791 CSS**
as well as current CSS; no layout change or relaxed assertion was made. Local bank
persistence also fails: it requests All page1600, but the local config is
`converter-subset-v1` with76pairs/10picker entries, not the full-UAO repertoire
required by that bank matrix. Prior descriptions calling this local config
“full-UAO” were inaccurate. Shipped config full-UAO coverage passed; both actual
profiles passed the feature-specific Settings/restart/Fill checks. Local extra
bank authentic/process stages were not continued with an incompatible repertoire.
All failures and baseline geometry evidence are retained in `task5/`.

Feature checks and the applicable final aggregate are verified; the overall extra
bank matrix is **not all green**. One independent final review remains; final Linux
desktop acceptance and Windows/macOS readiness remain pending. No unrelated polish
or repertoire changes were added to make this task's report appear clean.

## Final corrected state

The one user-authorized final independent review found a modal-admission race:
another window could commit after the shell captured its snapshot but before the
picker mounted. Revision checks prevented data loss, but the untouched dialog
could open stale. The coordinator corrected only that ordering inline and added
a gated production two-window regression, observing RED before the production
change and GREEN afterward. The picker now mounts the latest committed colour,
visibility and revision; unchanged Apply is a durable no-op without conflict.
No additional implementation or review agents were launched for the correction.

Fresh corrected-state verification, exact commands/exits/hashes and actual3file
correction diff are retained under the ignored per-plan `final-correction/`:
- `npm run test:big5-all`: exit0; **971Node passed,106Electron PASS records**.
- Shipped and local-subset Settings suites: exit0; **23PASS records each**, including
  synchronization, rollback, modal/input safety and16authentic combinations comparing
  full state/history, encoded identities/split attrs, `.mb5`bytes and PNGpixels/bytes.
- Genuine separate-process quit/relaunch: exit0 for **bothactual configs**.
- `git diff --check`: clean. All472captured identities unchanged during these checks.

Only the shell and its two tests changed for the final finding. Matching-identity
unaffected picker, shippedfull-UAO six-stage banks and manager results were reused;
the final aggregate was rerun once because the shell changed. The local extra-bank
failures above remain failed/incomplete and are not claimed green. Historical TDD
and temporary-artifact provenance limitations remain recorded.

Single final review: ignored `final-review.md`; its coordinator-resolution appendix
records the exact finding/correction/evidence, not a second independent verdict.
No known outstanding glyph-border settings defect. **Ready for normal Linux
desktop testing; final user acceptance pending.** Windows/macOS/BBS/release approval
is not implied. Changes remain unstaged; no commits, reverts or cleanup/deletion.

## Latest user clarification — Settings panel A

After normal testing, the user clarified **Edit → Settings… should open a panel**,
not a native cascading submenu. They chose the inexpensive chat sketch A and
explicitly approved implementation: Settings title, DISPLAY section, **Show glyph
preview borders** checkbox, indented **Border color** swatch and **Choose border
color…** button, then **Close**. The existing colour picker opens from the button;
Apply/Cancel returns to the parent Settings panel. Existing horizontal colour
field/gradient, storage/sync/validation and immediate visibility persistence stay.

This is a bounded reorganization of the existing UI, not a new settings framework.
The previous submenu verification remains historical. Current implementation,
focused test-first regression, affected Settings/restart checks and one applicable
final aggregate are in progress; records will be retained in the ignored
`panel-A/` directory and `panel-A-report.md`. No additional feature/polish, new
planning documents, Git writes or native user launches are authorized.

### Panel A completed

**Edit → Settings…** now opens the approved panel, not a cascading menu. Its
checkbox immediately saves visibility; the indented colour-button row opens the
existing picker. Apply/Cancel/Escape in the picker returns to Settings and focuses
Choose; parent Close/Escape returns to artwork. Store/IPC/client/schema, field/
gradient, defaults and native glyph/export rules are unchanged.

One scoped review found checkbox-write focus recovery missing. Corrected inline
with real trusted-Space RED/GREEN success/failure/Escape regressions, preserving
pending guards. Final Settings checks pass for both actual configs (28PASS each,
including explicit suite-completion marker), genuine restart passes for both,
and final product-state aggregate passes971Node tests +106Electron PASS records.
Full authentic snapshot/history/source/split-attribute, editable-byte and PNG-byte/
native-pixel oracles remain. Test-only fixture/completion-marker corrections and
earlier incomplete exit0 runs are explicitly disclosed, not counted as green suites.
Persistent details: ignored `panel-A-report.md`, `panel-A-review.md`, `panel-A/`
and `panel-A/focus-fix/`. Matching unaffected evidence reused, no unrelated polish.

Current user guides/backlog describe panel A. **Ready for normal Linux desktop
testing; final user acceptance pending.** No agents/test processes intentionally
left running, no staging/commits/reverts/deletion or release/platform claims.

### Approved default-off adjustment

The user requested borders off by default and approved preserving existing saved
choices. Only the missing/invalid-preference default and initial CSS fallback
change to off; valid saved on/off choices, pale-cyan colour and colour-only Reset
remain unchanged. Focused test-first startup/persistence regressions and affected
Settings/restart/Fill checks are in progress; previous default-on evidence remains
historical for that expectation. No further feature or UI reorganization authorized.

#### Default-off completed

Missing/invalid preferences now default to hidden in
`app/big5/glyph-border-settings.js`; the two glyph-guide CSS fallbacks in
`app/css/big5.css` are `0px`. Valid saved true/false, colour-only reset, swatches,
artwork and PNG behavior remain unchanged. Current user/style guides document it.

Coordinator reviewed the exact three-line production delta and saved-on coverage.
The bank-view fixture additionally now asserts default-hidden guides, then explicitly
enables them for its existing 1px geometry checks. Its old default-on assumption
failed before correction; the shipped-profile headless view check now passes.
The unrelated local subset/profile and fractional-overflow exceptions remain.

Final coordinator checks: public Big5 suite **972 passed, 1 skipped, 0 failed**;
shipped-profile bank view and `git diff --check` exit0. Retained complete Settings
logs have **28 PASS records per configuration**, including completion markers;
restart write/read logs for both profiles contain their expected PASS markers.
The implementer also reported both Fill harnesses passing, but did not retain
standalone Fill logs here; do not treat that report as hash-authenticated evidence.
No aggregate rerun was needed for this bounded default/fixture change.

Evidence is under ignored `default-off/` inside the implementation workspace:
`default-off-report.md`, coordinator final logs, verification manifest and current
443-file source/test/config identity snapshot. Earlier evidence has not been
retroactively authenticated by that snapshot. Changes remain unstaged; Linux
desktop acceptance of this adjustment remains pending.
