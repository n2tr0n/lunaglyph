# SDD ledger — plan: docs/superpowers/plans/2026-11-12-half-block-shapes-implementation.md

## Authorization and setup

- User approved written design after its summary, then separately approved plan
  and inline Sol implementation / independent Sol-medium review / existing checkout
  after the plan summary (2026-11-12: “approved”). No Git writes/publication.
- Rechecked clean tracked tree on `p5.1.a`, HEAD `66647a6`; three untracked design/
  plan/progress documents preserved. Git-dir/common-dir both `.git`: normal checkout,
  explicitly selected by user; no new worktree. Existing dependencies reused.
- Ruling: use this repository ledger plus `/tmp/opencode/half-block-shapes/` evidence,
  not commit-based task/workspace scripts — user prohibits staging/commits and chose
  existing checkout — cost if wrong: bind unstaged identities instead of task commits;
  do not delete evidence on completion.
- Automated Electron: authenticated isolated Xvfb via `scripts/headless-run.sh`,
  focused120s bounds/115s watchdogs, existing240s aggregate per-stage bounds. Original
  local config is wrapper default; shipped override only after wrapper. No installs.

## Pre-flight interfaces

| Producer → consumer | Contract checked |
| --- | --- |
| 1 → 2 | ShapeResult transaction/outcomes/summary; complete-mask solving; HalfPoint hy. |
| 1 → 3 | Outcomes compatible with pair glyph view; pure singleton planning. |
| 2 → 3 | Half-block begin colour/HalfPoint; update union captured then active-mode checked; released ownership survives finish. |
| 1–3 → 4 | Versioned render/feedback; real renderer boundaries; v2/v3/static PNG unchanged. |
| 1–4 → 5 | Exact evidence identities and known Fill signatures separate from passing checks. |

No interface conflict found at setup. Task3 early artist feedback is a required
checkpoint before broad integration, not final acceptance.

## Tasks

- [x] 1. Bounded geometry/shared pair planner and baseline.
- [x] 2. Strict commands/candidate coordination/ordering (production composition in Task3).
- [x] 3. Controls/input/presentation implemented and checkpoint checks pass;
  early artist feedback received: “works great.” Full integration/final acceptance
  remain separate.
- [x] 4. Native races/pixels/authentic workflow.
- [x] 5. Independent review/final matrix/docs/final artist gate.
  - [x] Independent whole-feature review and meaningful correction re-review.
  - [x] Fresh full corrected-state final matrix and reconciliation.
  - [x] Final normal-launch Linux artist checklist, including real Ctrl+S/Z (user-reported acceptance).

## Evidence

- Fresh baseline: public exit0,1210 pass/2 optional skips,74.80s. Separate Fill exit1
  FG/BG0 instead of3 at fill-tests.js:26; split exit1 BG0 instead of4 at
  split-drawing-tests.js:79. Exact argv/exits/log hashes: local baseline-results.json;
  source/test/script/config identities: baseline-identities.json. Known failures remain.
- Task1 RED:9 missing-API assertions (`task1-red.log`). GREEN9/9 (`task1-focused.log`);
  shared Draw/path regressions51pass/1 optional skip (`task1-regressions.log`);
  configured shared solver checks14/14 (`task1-configured.log`). Both literal geometry
  and synthetic/shipped pair-mask colour/BG/Blink matrices pass. Native/authentic
  integration and full final matrix remain pending.
- Task2 RED:7 unsupported half-block mode assertions,1 existing strict-capture pass
  (`task2-red.log`). GREEN8/8 (`task2-focused.log`); ordinary shape/Draw session
  regressions49/49 (`task2-regressions.log`). Includes held/released Save/SaveAs/PNG/
  Undo/selection ordering, complete-candidate cancellation and replacement. This is
  pure session verification, not proof of production controller/input composition.
- Task3 RED:5 missing shape-input/view assertions (`task3-node-red.log`); real startup
  line Half Block still disabled (`task3-native-red.log`). Task3 implementation underway.
- Task3 first focused GREEN:13 Node checks including tool-state (`task3-node-focused.log`)
  and real local all-family controls/both buttons/history (`task3-native-focused.log`).
  Added native coverage validates Outline/Filled styles, replacement/shrink, Escape
  rollback, idle bright approximation and preserved bar height (`task3-native-coverage.log`).
  This controls-only run is intentionally not the unimplemented Task4 default matrix.
- Native no-op hidden-phase regression reproduced: a held Half Block candidate had
  mode half-block/render false but visible container remained none because no-op
  publication neither installs a new render nor advances the clock callback. Explicit
  enter/exit static presentation at publication fixes it without restarting cadence.
  Preserved RED/diagnostic/GREEN: task3-noop-phase-{red,diagnosis,green}.log.
- Ruling: use the existing preview.js render-only line slot unchanged and implement
  static mode projection in its controller presentation owner — no new preview slot
  or renderer/clock semantics are needed — cost if wrong: delayed/native phase tests
  must expose any missing publication/restore path before final acceptance.
- Shared inventory mutation regression: extracted entries were individually frozen
  but the cached array remained mutable; direct pop reproduced missing TypeError
  (`task1-cache-red.log`). Freeze the array too; corrected-state checks pending below.
- Checkpoint verification runner is executing sequential public core, configured
  pair matrices, affected bars/Blink/Eyedropper/Draw Half Block and local/shipped
  shape controls under unchanged focused bounds. No final completion claim yet.

## Corrected-state early artist checkpoint

- First checkpoint runner completed11/11 exit0: public1233pass/3 optional skips,
  configured pair matrices16/16 and nine native runs including local/shipped shape
  controls. Exact argv/counts/durations/log hashes: `checkpoint-results.json`.
- Subsequent scoped RED→GREEN corrections: shared candidate array immutability
  (`task1-cache-red.log`, then public/configured GREEN); missing fixed/event-transparent
  shape status styling (`task3-status-{red,green}.log`); two generic completion notices
  without counts replaced by one shape-specific final distinct-quarter summary with
  requested→actual colour (`task3-summary-red.log`, `task3-summary-native-red.log`,
  `task3-summary-green.log`, `task3-summary-native-green.log`). No Draw summary change.
- Fresh corrected-state checkpoint:10/10 commands exit0. Public core1234pass/
  3 labelled optional local-config skips/0fail,72.16s. Local and shipped shape
  controls-only runs pass all three families, both buttons, Outline/Filled examples,
  replacement/shrink, Escape cancellation, exact history, actual idle feedback,
  nonintercepting status, completion counts and no-op static/restore Blink phase.
  Existing Draw/Line/Rectangle/Ellipse bars, Shape Blink including required delayed
  races, Eyedropper bar and complete Draw Half Block native/race/pixel checks pass.
- Exact final checkpoint argv/exits/durations/log hashes:
  `/tmp/opencode/half-block-shapes/corrected-checkpoint-results.json`.
  Public log SHA256 `5c67e53c0b91afcdbe68abeb06898b2d63c6b2719478d8f29aa31618d8161f31`.
  All397 captured source/test/script/config/font/original identities match before/
  after (`corrected-checkpoint-identity-changes.json` is empty). Initial checkpoint
  configured pair16/16 evidence reused: its source/test/config/mapping/font dependencies
  are unchanged; only session-line/panel/catalogue/CSS and shape session/native tests
  changed afterward. Affected core/native checks were rerun, not reused.
- Ruling: pause here for the plan's explicit early human feedback gate — automated
  controls checks cannot establish unfamiliar artist interaction suitability — cost
  if wrong: broad Task4 integration waits for feedback rather than presuming acceptance.
  No final artist acceptance, independent review, configured aggregate or complete
  shape native/authentic matrix has occurred. Default shape process execution
  intentionally requires still-unwritten Task4 race/raster modules; controls-only
  success is not a passing default/full run.
- Pending: user feedback on normal-launch Line and Outline/Filled Rectangle/Ellipse,
  centre-out circle, both colours, shrink/cancel and skipped/approximated examples;
  then Tasks4–5, full final matrix and independent Sol review before final acceptance.
  Both baseline Fill failures remain, with no all-tests-green claim. No staging,
  commits, dependency/resource/format changes, desktop automation or publication.

## Early artist feedback and overnight pause — 2026-11-13

- User replied **“works great”** to the early normal-launch interaction checklist.
  This satisfies the plan's early interaction feedback checkpoint, not final
  acceptance, per-case attestation, screenshots or additional automated evidence.
- User then requested an overnight pause. Execution is stopped; no background test
  runner remains active. Task4 essential reference harnesses were read, but no Task4
  race/raster/authentic modules were created and no further product edits occurred.
- Resume via [overnight handoff](2026-11-13-half-block-shapes-resume-handoff.md).
  Git rechecked: `p5.1.a`, HEAD `66647a6`, index empty. All implementation/tests and
  design/ledger documents remain unstaged; do not assume the user commits them later.

## Resume — 2026-11-13

- User requested continuation. Fresh Git inspection: clean `p5.1.a`, HEAD `849bfbd`
  (`fill/rect/ellipse - half block  feature partial`), tracking ref aligned without
  fetch. User committed the prior work; preserve it. Agent still has no Git-write
  authorization. Continue inline in the existing checkout.
- Previous `/tmp/opencode/half-block-shapes/corrected-checkpoint-identities.json`
  is unavailable in this environment. Prior results remain historical reported
  evidence only, not reusable verified logs. Run fresh affected/final checks and
  retain new evidence under `/tmp/opencode/half-block-shapes/resume/`.
- Early “works great” feedback remains accepted; Task4 starts with new native
  validation modules, then Task5 review/final matrix. No replanning or new semantics.

## Task4 and review corrections — 2026-11-13

- Added mandatory native race/raster modules and authentic workflow harness. Initial
  native tests exposed Settings refusing to open after canceled work: the input
  finish promise did not await its retired pump, and the public finish wrapper's
  ordinary-freehand branch canceled the shape before the shape-specific finish saw
  it. Separate RED→GREEN Node regressions (`settings-order-red.log`,
  `public-finish-red.log`, `public-finish-green.log`) and native delayed Settings
  checks pin synchronous revocation plus completed pump drain. Temporary Boolean
  busy-field diagnosis was removed; no product diagnostic hook remains.
- Retained harness failures/corrections, not product RED: canceled-close fixture was
  clean and correctly bypassed confirmation, so it now authors a dirty sentinel;
  the clipped-ellipse fixture accidentally targeted protected ASCII A and now uses
  a blank source, with protection tested separately; repeated `place` requires
  bounded spaces-only setup; new-glyph placement clears Blink, so the four physical
  flag combinations are authored through the real Blink tool and asserted first.
  No assertion/timeout/resource cap was weakened; full logs are distinct.
- Task4 first successful complete local/shipped runs: `task4-corrected-results.json`
  exits0/0,44.52s/45.75s. Includes trusted input, actual real-render gates, whole-
  candidate retirement, held/released lifecycle actions, preview source/resource
  invalidation, maximum end cell, full48000-target planner/real raster, disposal,
  exact-resource recovery,11 literal preview/commit/decoded-PNG cases and four Blink
  combinations. Both active profiles contain zero rectangular byte aliases; synthetic
  core alias coverage remains distinct. No native full-grid performance claim.
- Authentic first runs: local2pass/1 explicit original-local B5-0022 byte58 exclusion,
  shipped3pass/0exclusions. Source originals are manifest-confined/read-only and retain
  their recorded hashes. All three shape tools/styles, full-context Undo/Redo,
  shaped clipboard holes/clipping/overlapping Move, v2 true Close/reopen/fresh
  history, continued shape/Draw edits and both-phase-start artwork-only PNG pass.
  Exact argv/exits/durations/log hashes in `task4-results.json`; these predate the
  review corrections below and will be rerun in the final matrix.
- Independent whole-feature review: explicitly resolved `openai/gpt-6.1-sol#medium`,
  session `ses_e282614a5ffeapFtN7lHtdKXM8`; read-only, no helpers/Git/Electron.
  Reviewer ran113pass/2optional skips. No Critical/Minor; two Important released-
  input defects and one Important coverage gap identified.
- Review correction1: Control prefix previously canceled a normally released
  pending shape before Save/Undo ordering. Node `review-keyboard-red.log` reproduces;
  released Half Block now preserves only Control/Meta prefixes and ordered shortcuts,
  not arbitrary keys or held gestures. Trusted renderer Ctrl+Z and trusted Control
  prefix plus native Save receipt now pass in the expanded native run.
- Review correction2: palette away/back could revive released ownership; both real
  palette receipt and direct colour commands now retire it irreversibly. Native
  `review-palette-red.log` and `review-released-colour-red.log` reproduce old commits;
  captured generation advances, retiring-finish options pass through controller,
  and session direct colour receipt retires too. Draw semantics remain separate.
- Added required successful delayed shrink/reverse coverage: stale large render
  finishes after a new endpoint, final feedback counts agree with the new shape,
  remote residue clears and one exact transaction remains. Expanded interruption
  checks exercise held and released stages; expected post-release capture loss and
  new chord admission are not falsely labeled interruption of completed admission.
- Scoped correction verification: Node14/14 (`review-focused-green.log`), complete
  local native exit0 (`review-native-corrected.log`). Native re-review correction
  stage preserved failures separately; no final matrix success inferred yet.
- Independent correction re-review in the same resolved Sol/medium session ran28/28
  pure checks; original Important findings addressed, no new Critical/Important/Minor.
  It reviewed delayed native assertions as coverage, not passing native evidence.
- Ruling: the isolated harness's CDP Ctrl+S did not dispatch the platform Save
  accelerator (the shape committed correctly but the file stayed unchanged), so
  test trusted Control plus native Save receipt separately and retain full real
  Ctrl+S/Z in final manual acceptance — cost if wrong: platform accelerator behavior
  cannot be claimed from IPC/renderer ordering tests alone. Ctrl+Z additionally
  traverses the real trusted renderer shortcut route.

## Final verification in progress

- Full sequential plan matrix started using local `resume/run-final.py`; each
  focused native command retains its120s bound and aggregate stages retain240s.
  Fresh identities/logs/results are under `resume/final/`. No previous missing
  checkpoint logs reused. Only documentation changes while the matrix runs.
- Final: Ruling: reviewers declined current native/complete-matrix outcomes — require
  coordinator-owned fresh results and exact identity reconciliation — cost if wrong:
  review alone cannot establish native integration correctness.
- Final: Ruling: final Linux acceptance/full Save accelerator/native compositor were
  not judged — request the final manual checklist with real Ctrl+S/Z and distinguish
  user report from automated evidence — cost if wrong: early feedback/headless tests
  cannot establish those behaviors.
- Final: Ruling: both historical Fill failures and the historical unreproduced native
  Right assertion were not judged — compare fresh baseline/final Fill signatures and
  retain the Right observation without claiming its cause fixed — cost if wrong:
  a passing aggregate could conceal unrelated failures or overstate regression proof.
- Final: Ruling: Windows/macOS, BBS/ANSI, rights/portability/publication were not judged —
  keep all separate gates and make no compatibility/release claim — cost if wrong:
  this Linux feature verification provides no authority for broader distribution.

## Initial matrix finding and scoped correction

- Initial35-row final matrix:32exit0/2known Fill exit1/1new configured aggregate
  exit1. Public1237pass/3optional skips; configured core1240/1240, but the later
  production selection stage failed `selection-tests.js:256`: an intentionally
  superseded render returned ok instead of STALE_RENDER. All new local/shipped
  shape native/authentic stages and all separately listed legacy checks passed.
  Initial matrix logs/manifests remain intact under `resume/final/`, with zero
  source/resource identity changes during that run. Do not label it passing.
- Root cause: non-line dispatch added a resolved-Promise queue hop even with no
  Half Block candidate, shifting the existing selection render's admission behind
  its superseding request. Restrict async finishing to an active Half Block shape;
  inactive/ordinary shapes retain the original synchronous cancellation ordering.
  Existing stale-render assertion is unchanged, not weakened. Focused real native
  selection `--interaction` now exits0 (`selection-order-green.log`); shape/ordinary
  session Node18/18 pass (`selection-order-core.log`).
- Independent scoped ordering re-review in the same Sol/medium session found no
  findings, independently ran18/18 Node checks and approved the smallest delta.
  It did not judge native or final matrix outcomes. No new Minor deferred.
- Fresh complete corrected-state matrix is running under `resume/final-corrected/`;
  no passing native result from the old source state is substituted for this rerun.
  All per-command bounds/assertions/resources remain unchanged.
- Effective-profile clarification: inherited Draw/Line/Rectangle/Ellipse bars,
  Eyedropper bar, Fill-wrap and preview-feedback harnesses pin shipped resources,
  regardless of the wrapper's printed local config. Draw Colorize defaults to
  shipped via its own DRAW_COLORIZE_CONFIG route. Final reconciliation records
  these effective profiles separately; wrapper invocation labels are not proof of
  the harness's actual rendering profile.

## Final automated outcome — scoped Linux artist acceptance recorded

- Fresh corrected-state35-row matrix: **33exit0 /2known baseline Fill exit1**.
  No timeout/assertion/resource relaxation. Initial failed aggregate remains in
  `resume/final/`; the full rerun is separately retained in `resume/final-corrected/`.
- Public core **exit0,1237pass/3 labelled optional local-config skips/0fail**,78.98s.
  Configured `npm run test:big5-all` **exit0**,321.43s with unchanged240s per-stage
  limits; configured core **1240/1240**, zero skips/failures. Remaining runtime,
  rendering, UI, editing, selection, drawing and authentic workflow stages pass.
- All four final shape-specific local/shipped native/authentic commands exit0.
  Complete native process runs cover held/released interruptions and lifecycle,
  successful delayed shrink/reverse, trusted Control-prefix/renderer Undo ordering,
  literal preview/commit/PNG output, four physical Blink combinations, source/
  resource retirement, exact-resource recovery, max-grid publication/disposal and
  full48000-target planning/one real raster. Native full-grid interaction latency
  and a full Ctrl+S platform accelerator are not claimed.
- Authentic shapes: local2pass/1 explicit B5-0022 original-local byte58 exclusion;
  shipped3pass/0exclusions. True Close/reopen/fresh history, continued shape/Draw,
  shaped clipped clipboard/overlapping Move and both-phase-start static PNG pass.
  Original byte identities/hashes remain intact. No new frozen B5-0022 visual
  baseline or BBS/platform/redistribution approval is inferred.
- Both separate Fill assertion bodies match the fresh resume baseline **exactly**:
  `fill-tests.js:26` FG/BG0 instead of3, body SHA256
  `a51c0e3cf8d10735e4d256918cb2a37755130841f1f790a329a64c7160ee896e`;
  `split-drawing-tests.js:79` BG0 instead of4, body SHA256
  `f5d98901ed8995db5aa24a716baef7b0f146cf46d275745679fbf7323432cf96`.
  **Not all tests are green.** No unrelated Fill fix claimed. The historical native
  Right assertion did not recur in this matrix; its cause remains unknown.
- Final logs/argv/exits/durations/counts/hashes:
  `/tmp/opencode/half-block-shapes/resume/final-corrected/results.json`.
  Public log SHA256 `a2f264b4ade886484777c2e1b1c5f4a9659e064fea1dd375174406bddc8ac52f`;
  configured aggregate log SHA256
  `92b9ac46af7f2f9f92fe2f76ae47ee59bb26f73fc7b594226e240411a5bd04b9`.
  All401 captured source/test/script/config/font/original identities match before/
  after and at reconciliation. `identity-changes.json` is empty. All final log hashes
  reconcile; no missing-checkpoint evidence was reused for these final outcomes.
- Reconciliation explicitly records effective shipped-pinned harness profiles,
  baseline failure signatures, all35 rows and401 identities:
  `resume/final-corrected/reconciliation.json`, SHA256
  `3a7909abe7c33452be3297f2c228783ef025e78db9a2fc924da3ce6bd46f86f7`.
- Independent whole-feature review and scoped lifecycle/ordering correction
  re-reviews are complete with no remaining reported findings or new deferred Minor.
  Coordinator owns final automated verification; reviewers did not judge this
  later matrix, desktop compositor, final artist acceptance or broader release gates.
- Resume changes: `app/big5/{input,controller,panel,session}.js`; extended
  `test/big5/half-block-shape-input.test.js`; new three
  `test/electron/half-block-shape-{race-checks,raster-checks,authentic-workflow-harness}.js`;
  workflow/UI docs, progress/ledger and historical handoff clarification. The user's
  partial-feature commit `849bfbd` and existing work remain preserved. No staging,
  agent commits, branches/worktrees, dependencies/resources/formats or publication.

## Final normal-launch Linux artist checklist — accepted by user

Use normal `npm start` with the existing valid resources, no diagnostic flag:

1. Line and Outline/Filled Rectangle/Ellipse, centre-out circles and reverse/shrink.
2. Left-FG/right-BG, actual preview and bright/gray approximation/skipped-text feedback.
3. Protected text/partner appearance and independent Blink remain intact.
4. Quick release, Escape/Settings/colour interruption, exact Undo/Redo; real desktop
   **Ctrl+S and Ctrl+Z** immediately after release. Held commands cancel the candidate.
5. Editable Save, true Close/reopen, continued shape/Draw edits, clipboard/Move and
   artwork-only PNG without previews/markers.
6. Existing Draw Half Block, ordinary shapes, Blink, Colorize/Split, Eyedropper and
   ordinary Fill interactions, separate from the two known automated Fill failures.

Early “works great” remains early feedback only. Record subsequent acceptance as
user-reported scoped Linux acceptance, not named-fixture/per-operation attestation,
screenshots, automated/native compositor proof, Windows/macOS/BBS or release approval.

### Final user acceptance — 2026-11-13

After receiving a summary of all six items above, the user reported **“all test ok”**.
This records final user-reported acceptance of the scoped normal-launch Linux
checklist, including its real Ctrl+S/Ctrl+Z checks. It is separate from the earlier
“works great” checkpoint and automated verification, not detailed per-operation
evidence. The two known automated Fill failures remain unchanged; Windows/macOS,
BBS/ANSI compatibility and public release approval remain outside this acceptance.
