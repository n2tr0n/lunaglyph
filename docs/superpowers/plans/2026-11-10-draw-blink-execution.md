# Draw Blink execution ledger

Plan: [approved implementation](2026-11-10-draw-blink-implementation.md).
Authority: [approved spec](2026-11-10-blink-design.md).

## Setup

- User confirmed inline Sol implementation, independent Sol review, existing
  checkout on 2026-11-10 (`proceed`). No Git writes authorized.
- Starting branch `p5.1.a`, HEAD `41d4f3d`; index clean. Four existing untracked
  spec/plan/handoff/deferred-design files preserved. Normal checkout, not linked
  worktree; work in place as confirmed. Existing dependencies reused.
- Full test logs and private resource identities: `/tmp/opencode/draw-blink/`.
- Baseline public core: exit 0, 1130 tests / 1129 pass / 1 optional skip / 0 fail,
  48.4 s (`baseline-core.log`); known historical separate Fill failures remain
  subject to Task 6 baseline comparison, not silently excluded.

## Pre-flight shared interfaces

| Producer → consumer | Contract checked |
| --- | --- |
| 1 → 2/3/5 | Canonical physical-cell Boolean; sampled document attrs include blink, colour choices do not. |
| 1 → 4/6 | Project v2 and migrated v1 resource recovery; clipboard v3 and strict legacy migration. |
| 2 → 3/6 | Fill must preserve pixels outside selection in both phases; import snapshots lead attributes. |
| 3 → 4 | Visible `canvases`, nullable `hiddenCanvases`, `hasBlink`, one guarded revision. |
| 4 → 5/6 | Clock is view-only and same-epoch publication does not restart cadence. |
| 5 → 6 | Physical targeting, right-button admission, one stroke Undo and preserved accepted controls. |

No shared-interface conflict found. Repository instructions override generic
commit/scratch-cleanup workflows: all changes remain unstaged and this tracked
ledger, not Git history, records progress.

## Tasks

- [x] 1. Canonical model and strict project/clipboard migration.
- [x] 2. Import and colour/Fill preservation.
- [x] 3. Paired rasterization, static PNG/previews.
- [x] 4. View clock and lifecycle.
- [x] 5. Draw Blink commands/input/controls.
- [x] 6a. Authentic workflow, final automated matrix and independent review.
- [x] 6b. User-reported scoped Linux desktop acceptance (checks below).

## Focused evidence (not final completion)

- Task 1 RED: `node --test test/big5/blink-preservation.test.js
  test/big5/project.test.js test/big5/clipboard-codec.test.js`: 75 pass / 7 fail,
  expected defaults, versions and preservation failures (`task1-red.log`). New
  preservation-only rerun exit 0. Existing fixture migration still in progress.
- Mechanical existing-test fixture migration delegated to resolved
  `openai/gpt-6-luna#medium`, no helpers, production changes kept inline Sol.
  Initial migration incomplete; follow-up explicitly covers shared constructors
  and genuine legacy payload boundaries. No all-core-green claim yet.
- Task 2 literal SGR/import and Fill-preservation RED recorded in `task2-red.log`;
  import 5/25/reset and retained conversion flags now pass the dedicated import,
  Fill and preservation tests (`task2-focused.log`). Existing Fill regression
  assertions are not relaxed.
- Task 3 real Xvfb RED: absent `hasBlink` (`task3-red.log`). Paired raster harness
  now exits 0 (`task3-green.log`), nine font/geometric whole/left/right cases,
  exact hidden BG/unmarked/opaque pixels, static PNG/previews and chunk boundary.
  Maximum 80×300: 195 ms measured raster, 38,400,000 phase-canvas bytes (not whole
  process memory). Font SHA-256
  `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, face 0.
  Node preview-contract checks exit 0 (`task3-contract.log`).
- Task 4 injected-clock RED against empty interface, then exit 0
  (`task4-red.log`, `task4-clock.log`). Production paired-publication RED, then
  lifecycle harness exit 0 (`task4-lifecycle-red.log`,
  `task4-lifecycle-green.log`): phase changes, no tick raster/history/dirty,
  hidden/resume and replacement. Broader delayed lifecycle coverage pending.
- Task 5 command/planner/session RED: five expected failures, then five pass
  (`task5-red.log`, `task5-core.log`). Production input RED: Draw Blink disabled
  (`task5-input-red.log`); control/input integration under focused verification.
- All focused Electron commands use `timeout --kill-after=5s 120s bash
  scripts/headless-run.sh node_modules/.bin/electron <harness>`; each log records
  its isolated DISPLAY/auth and wrapper-supplied local profile-v1 config.
- Required architecture, PNG-first/intake/converter reading completed, plus full
  six AAC/Azure routed documents for phase rendering. Their linked probe bundles
  remain unavailable; no external probe/asset acquired or executed.
- Current dedicated Blink core: 29/29 pass (`focused-current.log`), including
  exact schema, resource registry/session canonical-envelope recovery and pending
  render/close/late-extension behavior. Task 1 recovery RED first reproduced the
  additional `resources.resolve` synthetic-v1 defect, then passed after using the
  canonical project version. Missing test-double methods were corrected before
  recording the actual product RED (`task1-recovery-red.log`).
- Trusted Draw Blink now passes (`task5-input-green.log`). Additional genuine RED
  caught 264px versus 58px bar height (`task5-layout-red.log`), corrected through
  the existing compact CSS selectors. Geometry change during a stroke produced
  an unintended additional target (`task5-geometry-red.log`); captured geometry
  and resource ownership now retire that gesture (`task5-geometry-green.log`).
- Authentic shipped/full-UAO workflow passes B5-0022, B5-0021 and B5-0012
  (`task6-authentic-shipped.log`): source hashes retained, independent-half edit,
  Undo/Redo, v2 Save, true window close/reopen, continued colour edit and exact
  visible-phase PNG. Original local profile cannot map B5-0022 at byte58;
  `UNMAPPED_PAIR` is an explicit configuration exclusion, not a passing import.
- Luna's broad fixture migration remained incomplete and added some inappropriate
  blink fields to colour-only commands. Escalated to resolved
  `openai/gpt-6.1-sol#medium` for targeted existing-fixture repair; production work
  remains coordinator-owned. Independent read-only review separately dispatched
  to `openai/gpt-6.1-sol#medium`; no reviewer helpers or Git writes.
- Fresh untouched-HEAD comparison: archived `41d4f3d` under
  `/tmp/opencode/draw-blink/baseline-head/`, with existing dependencies/local
  corpus referenced by symlink (no branch/worktree/Git changes). Both separate
  historical failures reproduce: Fill exit1 (unchanged region/FG0 versus3), split
  drawing exit1 (Fill BG0 versus4). Exact argv/durations in
  `baseline-fill-results.json`, full logs `baseline-fill.log`/`baseline-split.log`.
  Current-state comparison remains part of the final matrix.

## Independent review and scoped correction

Independent Sol review found no confirmed production defect, no Critical/Minor
findings, and one Important verification gap: helpers that always awaited idle
could not exercise delayed production admission/publication. Reviewer independently
ran 29 dedicated tests and 257 selected boundary tests, both exit0 (logs
`review-focused.log`, `review-boundaries.log`). This was not completion approval.

The gap is addressed with `test/electron/blink-race-checks.js`, invoked by the
lifecycle harness. It gates the real renderer's asynchronous yield (not a mock
rasterizer), sends trusted input without awaiting idle, and verifies queued-prefix
history, away/back tool admission, delayed Undo/replacement, canceled close,
selection/paste cancellation and both actual displayed phase collections. A
separate real exact-resource recovery holds its raster while blocked artwork
remains absent, then installs both phases together. Focused run exits0
(`review-lifecycle-gap.log`). These are added verification scenarios for existing
behavior, not a claim of newly reproduced/fixed product RED.

Review limits retained: final full matrix pending; Linux desktop temporal/gesture
acceptance needs the user; Windows/macOS and packaging untested; original-local
B5-0022 successful import excluded. Reviewer inspected but did not independently
rerun authentic/raster Electron evidence. AAC/PTT/PCMan fidelity, ANSI output,
shape Blink, Half Block, Replace and IME remain outside this slice. No silent
compatibility or platform judgment is inferred from the review.

## Corpus-gate migration rulings

- Ruling: preserve the historical acceptance manifest and production corpus
  verifier, while the two integrated regression fixtures use a test-only adapter
  retaining all 28 exact frozen snapshots and both unchanged exclusions. Assert
  B5-0022 separately as newly supported Blink (old SGR5 exclusion at byte137),
  never as a 29th approved pixel baseline — approved SGR5 support intentionally
  supersedes that rejection, but does not approve a new visual oracle — cost if
  wrong: B5-0022 still lacks separate frozen-pixel approval; that remains unclaimed.
- Same-seat independent scoped review confirmed no Critical/Important issue and
  preservation of all 28 snapshot/context/hash checks. It noted a Minor
  supplemental source reread binding/bounds concern.
- Ruling: treat the test-only unbounded supplemental reread as requiring correction,
  rather than defer it, because the repository explicitly retains read limits.
  Bind supplemental reads to the assessor's same paths, confinement and raw hash;
  retain 2 MiB raw / 16 MiB inventory/reference limits — cost if wrong: a test-only
  overly strict cap may reject a candidate, never silently accept changed data.
  No production resource cap or assertion was weakened. This helper-only correction
  happened during the matrix, so affected configured aggregate checks must rerun
  against its final identity before completion; unrelated unchanged evidence may
  be retained only after the recorded identity comparison.
- Additional fallback-path test first exposed the Electron test driver's
  unspecified pointer kind (`pointerType: ""`), not a demonstrated product defect.
  Explicit trusted CDP mouse admission (`pointerType: "mouse"`) now exercises a
  held right `mousemove` without `pointermove`, and passes. No production pointer
  admission was broadened (`task5-fallback.log`).

## First final-matrix result (not closeout)

- `matrix-results.json`: 23 sequential commands, 19 exit0 / 4 exit1. Public core:
  1160 total / 1159 pass / 1 labelled optional skip / 0 fail. All six dedicated
  Blink Electron runs pass (four local harnesses plus shipped Draw/authentic
  repeats), renderer regression, shape/Colorize/Eyedropper/Fill-wrap regressions
  pass. The two separate Fill failures match freshly reproduced untouched HEAD.
- Draw-bar failure came from its remaining assertion that Draw Blink was pending;
  migrated only that expectation to require enabled Blink, keeping Half Block /
  Replace disabled and artwork-no-mutation assertions intact. Focused rerun pending.
- Configured aggregate passed its 1160-test core stage and 28 frozen corpus
  snapshots, then stopped at `editing-tests.js:471`, native Right cursor assertion
  on B5-0030. This is not yet classified as baseline or regression. Focused current
  and untouched-HEAD native editing reruns are running; no timeout/assertion relaxed.
- Matrix before/after identity comparison found only the already recorded
  `pre-blink-corpus-check.js` bounded-reread correction. All other captured source,
  test, configuration, font and 62 corpus-original identities matched. Subsequent
  Draw fixture correction and added failure detail also require affected reruns.
  Full argv/durations/log SHA-256 values remain in `matrix-results.json`.
- Focused diagnostic comparisons: untouched-HEAD native editing exit0 (41.7s),
  current native editing exit0 (49.5s), corrected Draw bar exit0 (25.7s). The
  initial Right-key assertion is currently unreproduced; no production fix or
  baseline classification is claimed. Added cursor/focus failure detail only.
  Full configured aggregate rerun is pending with pre/post identity capture in
  `aggregate-rerun-*`; original 240s per-stage bounds remain unchanged.

## Scoped Linux desktop acceptance

The requested checks used normal `npm start` with valid existing resources
(not a diagnostic launch):

1. Draw a visible two-cell glyph with different left/right backgrounds. Enable
   Draw Blink and left-click only one half. Confirm only its ink disappears and
   returns at the editor cadence, retaining its own BG and the other half.
2. Left-drag to apply, right-drag to remove. Confirm physical-cell targeting and
   one exact Undo/Redo per changed stroke, without changing glyphs or colours.
3. Save `.mb5`, close/reopen and continue painting Blink. Confirm PNG remains the
   static visible artwork even when export begins during the hidden phase.
4. Briefly check accepted shape Split/Right, Draw Colorize, Eyedropper return/
   exact-byte readout and ordinary Fill. Report any regression separately from
   the two already documented automated Fill fixture failures.

On 2026-11-10, the user confirmed “yes” when asked whether their approval meant
the scoped Linux Blink desktop checks passed. This records user-reported scoped
acceptance of the checklist, not screenshots, per-case attestation or new
automated/native-compositor proof. Headless checks and this user report do not
establish Windows/macOS, BBS or release acceptance.

## Final automated outcome

- `npm run test:big5-all` final rerun: **exit0**, 357.775s total with unchanged
  240s per-stage bounds. Configured core **1160/1160**, zero skips/failures;
  complete runtime/render/UI/editing/selection/Stamp/Freehand and authentic
  workflow stages pass. Both integrated corpus checks retain **28 exact frozen
  snapshots / 2 unchanged exclusions / 1 newly supported Blink case**, without
  altering the historical acceptance manifest or approving B5-0022 pixels.
- Aggregate log: `/tmp/opencode/draw-blink/final-configured-all-rerun.log`,
  SHA-256 `ad3be0bc159fbe76067b88e4271eda71df2f912cfa1f7ff09c998457c187d6ea`.
  Exact argv/exit/duration and empty identity-change list are in
  `aggregate-rerun-result.json`.
- Public core: **1159 pass / 1 optional local skip / 0 fail**. All six dedicated
  Blink Electron invocations pass, including original-local and explicit shipped
  Draw/authentic runs. All affected focused tool/renderer regressions pass after
  the Draw fixture expectation correction. Original-local B5-0022 remains the
  explicit byte58 mapping exclusion; shipped B5-0022 workflow passes.
- The first aggregate's native Right assertion did not recur in the focused
  current rerun or the complete aggregate rerun; untouched-HEAD focused editing
  also passed. Its cause remains unknown. No production fix, timeout relaxation,
  baseline classification or erasure of that failure is claimed.
- **Not all tests are green:** separate `fill-process-tests.js` and
  `split-drawing-harness.js` still exit1 with the same original FG/BG failures
  reproduced on untouched `41d4f3d`. They are not silently omitted or repaired by
  this slice. Logs and matched baseline/current argv are retained above.
- `final-evidence-reconciliation.json` verifies **590** final source/test/script/
  config/font/corpus identities still match. Only the corrected Draw fixture and
  richer editing failure detail differ from the first matrix's after-snapshot;
  both have affected fresh checks. No implementation/resource/corpus identity
  changed. Full log hashes are recorded locally, not corpus content published.
- Independent Sol review and the scoped corpus-adapter review are recorded above.
  No remaining production defect or deferred minor is identified. The reread
  concern was corrected under the retained resource limits; asynchronous coverage
  was added and passes. The user subsequently confirmed scoped Linux desktop
  acceptance as recorded above; that report remains separate from automation.
- Final whitespace check passes. Index is empty and HEAD remains `41d4f3d` on
  `p5.1.a`. No staging, commits, branch/worktree changes, pushes or publication.
  All source, test and documentation work remains unstaged for user review.

## Acceptance follow-up

Scoped Draw-only Blink Linux implementation, automated verification, independent
review and user-reported desktop acceptance are recorded. The two baseline Fill
fixture failures and unreproduced native Right-key assertion remain in the
evidence record. Shape Blink, ANSI output, Half Block, colour Replace, platform/
BBS validation and broader P5/release acceptance remain separate follow-ups.
This follow-up changes documentation only; no product tests were rerun or new
automated evidence claimed. Git was rechecked at `p5.1.a` / `41d4f3d`; existing
source/test work was preserved. No staging, commits or publication.
