# Draw brush width — execution record

## Scope and current state

The user approved the [short design](2026-11-15-draw-brush-width-design.md)
and [implementation plan](2026-11-15-draw-brush-width-implementation.md),
then said “proceed.” Execution is inline with independent Sol review.

**Checkpoint1 character drawing and corrected centered layout are user-reported
accepted. Checkpoint2 implementation, final verification and the independent
review/fix pass are complete. On2026-11-17 the user reported “yep all works,”
accepting the scoped Linux all-mode brush-width feature.** This is user-reported
acceptance, not independent observation, screenshots or individual-case attestation.
On2026-11-16 the user explicitly approved proceeding
with checkpoint2. Its arrows now apply the shared size to all five Draw modes.

Work is in the requested `/home/me/repo/moeB5ius` checkout, branch `p5.1.a`,
starting HEAD `b53d10ddd4f85a79e14e0b4fcc277471e530e087`. Initial changes
were only this task's untracked approved design/plan. No worktree creation,
staging, commits or pushes. Accepted sidebar refinements remain untouched.

## Changed files

- `app/big5/brush-footprint.js`: shared, immutable, clipped N×N target geometry.
- `app/big5/stroke-path.js`: press-phase expansion, separate center/target
  visitation, origin-first queue and unchanged bounded command delivery.
- `app/big5/controller.js`: window-local1–9 size, independent of panel lifetime.
- `app/big5/panel.js`: guarded arrow intents, mode/limit/modal availability.
- `app/big5/draw-bar-view.js`: Draw-only arrows and read-only numeral.
- `app/big5/input.js`: capture size at character-stroke press.
- `app/css/big5.css`: scoped Draw selector, bank-style assets/type/theme,
  right alignment and responsive wrapping; no sidebar selector changes.
- `test/big5/brush-footprint.test.js`, `test/big5/stroke-path.test.js`:
  literal footprints, edges, phase, overlap, immutable bounds and invalid inputs.
- `test/electron/brush-width-process-tests.js`: trusted production controls and
  drawing, Split/overwrite/history, races, window/resource lifetime and layout.
- `test/electron/draw-bar-process-tests.js`: additional geometry diagnostics on
  the unchanged compact-height assertion; no relaxed expectations.
- Design/plan and this execution record: approval, constraints and evidence.

## Verification evidence

Complete logs are local under `/tmp/opencode/brush-width-*.log`.

- Baseline public core: exit0;1382 tests,1379pass/3explicit skips/0failures.
- Task1 RED: exit1; missing shared expansion and ignored size caused expected
  assertions;6pass/9fail. `/tmp/opencode/brush-width-path-red.log`.
- Task1 GREEN: exit0;15/15 focused geometry/path tests.
  `/tmp/opencode/brush-width-path-green.log`.
- Task1 public core: exit0;1390 tests,1387pass/3skips/0failures.
  `/tmp/opencode/brush-width-task1-core.log`.
- Task2 RED: production startup succeeds, assertion fails because the width
  control/default1 is absent. `/tmp/opencode/brush-width-ui-red.log`.
- Task2 focused GREEN before final matrix: exit0, three native assertion groups:
  control/footprints/history; delayed/cross-batch/settings/document/resource/window
  ownership; responsive both-theme1200/800/533 CSS widths at100/150% zoom.
  `/tmp/opencode/brush-width-ui-green.log`.
- Production CSS correction had an observed computed-style RED: background
  shorthand hid arrow images. Scoped image-selector specificity fixes it.
- Initial final matrix: public/configured core and new native UI passed;
  existing Draw-bar regression failed its unchanged58px-height assertion at
  150% zoom. Measured bar660px, required width about671px: the added70px
  selector wrapped onto a second row. RED log:
  `/tmp/opencode/brush-width-layout-red.log`.
- Scoped fix: Draw-only column gaps8px rather than12px retain the bank-style
  30px arrow buttons and fit all controls without changing shape bars.
  Existing Draw-bar test now passes, exit0:
  `/tmp/opencode/brush-width-layout-green.log`. Its height assertion remains
  unchanged; failure diagnostics now include child rectangles.
- Final sequential matrix rerun after this CSS correction: **all7 commands exit0**.
  Exact commands/results: `/tmp/opencode/brush-width-checkpoint1-matrix.json`.
  Public core1390tests/1387pass/3explicit skips; configured core1390/1390,
  no failures/skips. Native new width test3 assertion groups; existing Draw-bar,
  Freehand input, Freehand interactions/faults and contextual toolbox checks pass.
  Existing Draw layout remains58/58/90px at1200/800/533 effective-width cases,
  no horizontal overflow; the150% compact-height regression passes unchanged.
- Source/test/config/resource identities:20 SHA-256 entries in
  `/tmp/opencode/brush-width-checkpoint1-input-identities.json`.
  All20 independently rechecked unchanged after the final matrix. Final seven
  log hashes: `/tmp/opencode/brush-width-checkpoint1-log-identities.json`.
- Independent read-only review: `openai/gpt-6.1-sol#medium` found no Critical
  or Important issues; independently reran15/15 geometry/path tests and
  whitespace checks. Its final-matrix condition is now satisfied. The subsequent
  scoped spacing fix has observed RED→GREEN and the full matrix above.
  Nonblocking deferred coverage: combine >128-target Split Big5 drawing with
  exact Undo/Redo and identical-stroke Redo preservation in one native case.
  Current native tests cover these separately (multi-batch ASCII, Big5/Split
  footprints/history, and no-op Redo).

Electron checks run only via the tracked authenticated headless wrapper, pinned
software rendering, never the desktop display. The wrapper supplies
`.local-corpus/moebius-experiment/profile-v1/config.json` as `MOEB5_LOCAL_CONFIG`.
The new process test explicitly opens the tracked
`app/big5/data/default-config.json`; configured existing Freehand checks use the
wrapper profile. Configured/public checks are not interchangeable evidence.
Public-core skips are specifically: configured active-repertoire constraints,
configured shape-repertoire masks/phases, and authentic fixture identity/source
coverage. These are mandatory rather than skipped in the configured run.
Final `git diff --check` passed. All changes remain unstaged/uncommitted;
no desktop acceptance, full-feature completion or broader platform claim.

## Execution rulings and test corrections

- Work in the user-requested checkout rather than creating an unrequested
  worktree. Tradeoff: no branch isolation; preserve unrelated work and leave
  the complete delta unstaged for user review.
- Retain local execution bookkeeping: with commits forbidden, Git history does
  not preserve this task's unstaged implementation/evidence.
- The native keyboard test initially sent only Enter keyDown/up. Inspection
  confirmed correct focused target and unprevented key delivery; supplying
  Enter's native char event exercised normal button activation. No product
  keyboard special case was added.
- The initial no-op test changed blank-cell colours and was not actually a
  no-op. It now repeats identical painted content with a separate undone marker,
  asserting full context plus retained Redo.
- Renderer fault gates stay test-only; executeJavaScript discards noncloneable
  gate return objects. Real renderer results, paths, commands and history remain.

## Checkpoint1 desktop feedback

Launch normally with the existing valid local configuration. In Draw:

1. Check the right-hand arrows/read-only number in both themes. Step1→9→1;
   confirm the limits stop and no number-entry field appears.
2. Choose ASCII and compare size2 and3 clicks: even leans up/left, odd centers.
3. Choose a two-cell Big5 character, enable Split colors and try size3 then9:
   each footprint contains complete, non-overlapping characters.
4. Drag, reverse and retrace; try the canvas corners. Expect clipping without
   wrapping/recentering or incomplete new characters.
5. Undo once restores the entire stroke; Redo restores it exactly.
6. Return through Select/Text or reopen artwork: size remains in this window.
   A new window starts at1. Other four Draw modes have disabled width arrows
   until checkpoint2.

Report whether the footprint feels right before extending the four other modes.
This feedback is early interaction feedback, not final all-mode acceptance.
Windows/macOS, BBS/ANSI compatibility, and public release remain outside scope.

## 2026-11-16 toolbar layout correction

The user reported that character-brush drawing works great, but the original
Draw controls and width selector were too far apart. This correction supersedes
the prior full-width/right-aligned Draw layout: the existing content-sized,
centered, wrapping bar now keeps the selector trailing with an 8px compact gap.
No editing behavior or other tool-family layout changed. This is a layout
correction only; it does not record user acceptance of the corrected layout or
broader feature completion.

- `test/electron/brush-width-process-tests.js`: native bounding-rectangle
  assertions now verify centered wrapped rows and trailing 8px selector spacing.
- `app/css/big5.css`: removed Draw-only stretch/auto-spacer declarations.
- RED: exact headless Electron command exited1 on the old spaced layout at its
  centered-row assertion; `/tmp/opencode/brush-width-center-red.log`.
- GREEN: same command exited0; all three native assertion groups passed across
  both themes,1200/800/533 CSS widths and100/150% zoom;
  `/tmp/opencode/brush-width-center-green.log`.
- Draw-bar regression exact headless Electron command exited0;
  `/tmp/opencode/brush-width-center-draw-bar.log`. Compact-height and shape-bar
  assertions remain unchanged. `git diff --check` is recorded after this note.
- Independent Sol scoped review: approved the two CSS-property removals and
  native row/adjacency assertions. Both suites independently reran exit0:
  `/tmp/opencode/brush-width-center-sol-ui.log` (three assertion groups),
  `/tmp/opencode/brush-width-center-sol-draw-bar.log` (58/58/90px at
  1200/800/533px, centered, no overflow). Whitespace check passed.
- Scope is presentation only; earlier core/drawing evidence is historical,
  not a newly rerun full-core matrix. All existing work remains unstaged.

## 2026-11-16 checkpoint2 — all Draw modes

The user said “great” after the centered-layout correction and explicitly
approved enabling Colorize, Replace, Blink and Half Block width. This completes
checkpoint1's feedback gate; it does not establish checkpoint2 acceptance.

### Implementation

- `app/big5/input.js`: all ordinary Draw families capture `getBrushSize()` at
  press; attribute modes retain physical-cell unit spacing1.
- `app/big5/half-block-path.js`: shared footprint expansion on the half-grid,
  origin-first delivery, separate center/output visitation and128-target batches.
- `app/big5/half-block-input.js`: capture size at press without adding serialized
  command/project fields or changing interruption/safety rules.
- `app/big5/panel.js`: enable shared arrows in all five modes. Separate latest
  control intent from captured brush generation and track width-drain work for
  idle without treating it as a new input route.
- `test/big5/half-block-{path,input}.test.js`: literal sizes2/3/9, clipping,
  overlap, maximum48000-tip bound, press capture/both buttons and interruption.
- `test/electron/brush-width-process-tests.js`, `brush-width-mode-checks.js`,
  `brush-width-safety-checks.js`: all-mode native targeting, literal half-cell
  pixels, Split/channel masks, history, bright/protected pair cases and races.
- `test/electron/brush-width-authentic-workflow-harness.js`: both authentic
  ordinary/split fixtures, five mode edits with literal complete-state
  expectations, true save/Close/reopen and continued drawing, both-phase-start
  static artwork-only PNG, unchanged original hashes/source streams.

No command schemas, planners, pair solvers, sidebar/shape layout, new assets,
project format or persistence policy changed.

### Verification and review

- Focused RED: half-grid size expansion/capture absent (6pass/4fail), and native
  mode width controls disabled as expected.
  `/tmp/opencode/brush-width-c2-core-red.log`, `brush-width-c2-ui-red.log`.
- Focused core GREEN:25/25.
  `/tmp/opencode/brush-width-c2-core-green.log`.
- Four native per-family size/button/ASCII-versus-Big5/history checks passed:
  `/tmp/opencode/brush-width-c2-{colorize,replace,blink,half-block}-green.log`.
- Replace bright/protected helper and multi-batch race checks passed:
  `/tmp/opencode/brush-width-c2-replace-safety.log`.
- Independent `openai/gpt-6.1-sol#medium` review found one Important released
  Half Block defect, also caught in native work: size-arrow receipt invalidated
  ownership before its normal released drain. Trace:
  `beginHalfBlock → interruptHalfBlock` without any extensions/end. RED:
  `/tmp/opencode/brush-width-c2-half-release-red.log`.
- Correction: separate pending width intent/drain from captured brush generation
  and tool-route blocker; defer brush invalidation until released work drains.
  Held-stroke interruption, late tool/document/blur invalidation and existing
  pending-stroke admission guards remain intact. Native GREEN:
  `/tmp/opencode/brush-width-c2-half-release-green.log`. Final matrix adds a
  fresh press attempted during the pending width/released drain.
- Authentic new harness passed both B5-0021/B5-0012 workflows:
  `/tmp/opencode/brush-width-c2-authentic.log`. Original identifiers/hashes stay
  in local logs; no source artwork or font files were copied or changed.
- Final **22-command sequential matrix passes, every exit0**:
  `/tmp/opencode/brush-width-c2-matrix.json` records exact commands, exit codes,
  full-log paths and SHA-256s. Source/test/config/resource identities:
  `/tmp/opencode/brush-width-c2-input-identities.json`.
  Public core1395tests/1392pass/3explicit local-only skips; configured1395/1395,
  no failures/skips. Native all-mode size/history/pixel/safety checks, original
  Draw/Freehand/Colorize/Blink/Replace/Half Block/shape families and toolbox pass;
  both authentic full workflows pass.
- All391 source/test/config/resource identities and22 log hashes independently
  rechecked unchanged after completion. `git diff --check` passes.
- The reviewer found no other blocking issue beyond the released Half Block
  ownership defect. That correction has native RED→GREEN and the complete
  passing matrix; no independent post-fix re-review is claimed.

### Test scheduling and corrections

The expanded native test initially exceeded its115s internal watchdog while
progressing through case13/18. It is now sharded by family and safety stage
using `--mode-family` / `--mode-safety`, preserving every assertion and the
original120s outer/115s internal limits. No timeout was raised.

The first final-matrix attempt passed13 commands, then the existing Draw Blink
harness failed before app startup because its temporary parent
`/tmp/opencode/draw-blink` was absent. The error dialog remained until outer
timeout124. Its failure is retained in
`/tmp/opencode/brush-width-c2-draw-blink-prerequisite-failure.log` and
`/tmp/opencode/brush-width-c2-prerequisite-failure-matrix.json`. Restored only
that agent-owned temporary prerequisite; did not change product code, the
existing harness, assertions, resource policy or deadlines.

The plan's Shape Replace invocation also needed the existing harness's required
`--family line|rectangle|ellipse`; all three are now explicit, expanding20
planned commands to22. After checking the entire captured input identity set and
passed-log hashes, the final run reused the first13 unchanged-state passes and
ran failed Blink plus all remaining commands sequentially. This is
identity-checked reuse, not a claim that those13 commands ran a second time.

Two new test expectations/setup steps were corrected against existing
contracts, not product changes: bright Replace retains the destination's dark
BG counterpart4 in unused targeted BG channels; `place` requires spaces, so
protected ASCII setup clears the previous authored block through normal
selection/clear first.

### Deferred nonblocking test hardening

- Combined >128-target Split Big5 stroke with exact Undo/Redo and no-op Redo
  marker in one native test; properties are covered separately.
- Combined larger Half Block identical-footprint no-op over an unrelated Redo
  marker; current large-footprint history and existing no-op behavior are tested
  separately. Neither item changes approved product semantics.

### Checkpoint2 desktop cases after the matrix passes

1. Set size2/3/9 in one Draw mode and switch through all five: the number stays
   shared and the accepted centered bar remains grouped.
2. Colorize: Split off paints physical cells; Split on applies the two color
   pairs to the whole touched existing character. Unchecked channels stay intact.
3. Replace: sidebar BG is the exact source and FG its replacement; try a wide
   sweep over block and ordinary text artwork, including a bright destination.
4. Blink: left applies and right removes across the same larger footprint.
5. Half Block: left paints FG and right BG; check size2/3/9, a canvas edge,
   protected text and bright-color approximation feedback.
6. Undo/Redo an entire stroke; save/close/reopen, continue editing and export PNG.

The user subsequently accepted checkpoint2 on2026-11-17 (“yep all works”).
This is scoped user-reported Linux acceptance, not Windows/macOS, BBS or release
acceptance. See the [night-pause handoff](2026-11-17-brush-width-accepted-night-handoff.md).
No new resource redistribution approval is inferred; existing fonts/mappings
were used locally and no new assets were copied. Work remains unstaged on
`p5.1.a`; commits and integration remain the user's responsibility. Local
execution bookkeeping is retained because no commits preserve the current delta.
