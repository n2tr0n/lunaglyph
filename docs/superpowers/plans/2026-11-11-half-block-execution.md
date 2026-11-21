# SDD ledger — plan: docs/superpowers/plans/2026-11-11-half-block-implementation.md

## Scoped Linux artist acceptance — 2026-11-11

After the six normal-launch Linux desktop checks below were explained, the user
replied **“all six passed”**. This records user-reported scoped acceptance of
Draw-only Half Block: both-button drawing, previews/bright/gray approximation,
protected artwork/Blink, quick clicks/interruption/history, editable reopen/
clipboard/PNG and the listed existing-tool regressions. It is not screenshots,
named-fixture or per-operation attestation, new automated/native-compositor proof,
Windows/macOS/BBS validation or broader release approval.

This completes Task5b and supersedes earlier pending desktop-acceptance wording.
The two historical Fill fixture failures, historical unreproduced native Right
assertion and other documented limits remain; acceptance does not erase them.
This follow-up changes documentation only; no product tests were rerun or new
automated evidence claimed. Existing source/test/documentation work is preserved.
No staging, commits or publication.

## Authorization and setup

- 2026-11-11: user replied `proceed` to approval of the implementation plan and
  inline Sol implementation with independent resolved Sol/medium review, existing
  checkout. No staging, commits, branches/worktrees or publication authorized.
- Starting branch `p5.1.a`, HEAD `b1dcf4f`; normal checkout, empty index, five
  existing untracked Half Block documents preserved. Existing dependencies reused.
- Required architecture/intake/converter, Half Block spec/progress/probe/historical
  artist notes and Draw/Shape Blink spec/outcomes read in this session.
- Ruling: use this repository ledger and `/tmp/opencode/half-block/` evidence rather
  than commit-based task tooling or scratch cleanup — user selected existing
  checkout and prohibits Git writes — cost if wrong: progress/review must bind
  unstaged file identities instead of task commits; preserve all evidence.
- Automated Electron: isolated authenticated Xvfb via tracked wrapper, focused
  `timeout --kill-after=5s 120s bash scripts/headless-run.sh <runner> <harness>`.
  Node process drivers use Node; direct harnesses use Electron. Original-local
  wrapper config default, shipped override only after wrapper. Aggregate retains
  240s per-stage bounds. No installations, desktop automation or resource changes.

## Pre-flight shared interfaces

| Producer → consumer | Contract checked |
| --- | --- |
| 1 → 2/3/4 | Opaque immutable work; source-pair cumulative intent; both-phase/no-op outcomes; `hy` doubled rows. |
| 2 → 3/4 | Strict local tokens, synchronous admission/revocation, normal release drains versus interruption retains only published prefix. |
| 3 → 2/4 | Captured input owner survives normal drain; modal/departure interrupts matching token, no IPC exposure. |
| 1/2 → 3 | Actual-result hover uses current work without mutation or artwork renderer revision. |
| 1–4 → 5 | Canonical v2/v3/static PNG unchanged; native races, authentic originals and exact identities remain separate evidence. |

No shared-interface conflict found at initial review. Excluded-file dependencies
remain escalation points. Historical Fill failures and original-local B5-0022
mapping exclusion must remain explicit; no all-tests-green claim.

## Tasks

- [x] 1. Pure representation/intent planner and baseline.
- [x] 2. Strict commands and safe-prefix session coordinator.
- [x] 3. Draw controls, half-grid input and actual-result preview.
- [x] 4. Production races, pixels and authentic editable workflow.
- [x] 5a. Independent review, final matrix and documentation.
- [x] 5b. User-reported scoped Linux artist acceptance (checklist below).

## Evidence

Chronological evidence follows; later outcomes supersede explicitly pending states.

- Fresh baseline: public core exit0, 1182 pass / 1 optional skip / 0 fail,
  67.97s. Separate Fill exit1 at `fill-tests.js:26` (FG/BG0 instead of3),
  split exit1 at `split-drawing-tests.js:79` (BG0 instead of4), matching the
  documented historical assertions. Exact argv/exits/durations/log hashes in
  `/tmp/opencode/half-block/baseline-results.json`; source/test/script/config/font
  and read-only original corpus identities in `baseline-identities.json`.
- Task1 RED: seven explicit missing-planner-API assertion failures
  (`task1-red.log`). First focused GREEN: 20/20 planner/geometry/Fill/Blink checks
  (`task1-focused.log`), including all synthetic colour/BG/Blink/subset cases.
  Additional shipped/configured coverage remains pending; task not complete.
- Task2 RED: absent strict capture API and unsupported session commands
  (`task2-red.log`). Focused suite now 180/180 (`task2-focused.log`), including
  delayed first/extension renders, synchronous interruption, no-op Redo, full
  context and released Save ordering. Extra export regression reproduced BG0
  instead of6 (`task2-export-red.log`): lifecycle receipt's busy flag was wrongly
  rechecked as new admission during published-work validation. Guard now separates
  admission from validation; the same focused suite includes the passing fix.
  Broader lifecycle/native verification remains pending.
- Task3 RED: absent path/input APIs (`task3-input-red.log`), absent bounded preview
  (`task3-preview-red.log`), real startup disabled Half Block (`task3-native-red.log`).
  Node path/input/view tests pass (`task3-node.log`). Native controls/both buttons/
  exact history/Eyedropper assertions now reach the mandatory Task4 module load;
  no full native pass is claimed while those modules do not yet exist. Intermediate
  compact-layout failure 264px versus58px reproduced and corrected via the existing
  CSS selector family, not a bar redesign.
- Ruling: pass captured `columns` into the pair-preview constructor and requested
  `color` into `show` — absolute owner indices and HalfOutcome intentionally lack
  enough context to position a pair or explain requested→actual colour — cost if
  wrong: these local view-only adapters need an interface adjustment, not document
  or data-command changes. No rendering-resource or persistent-format changes.
- Current focused evidence (`current-focused-results.json`): five commands exit0.
  Dedicated configured core29/29; local/shipped trusted input/race/pixel checks;
  authentic local2 pass/1 explicit B5-0022 exclusion and shipped3 pass. Includes
  160 captured targets crossing128 batch boundary, eight delayed interruption
  reasons, native held-versus-released Save, literal visible/hidden Blink pixels,
  actual hover/publication equality, confined original reads, shaped clipboard/
  overlapping Move, v2 true Close/reopen, continued drawing and PNG begun in both
  real display phases. These are automation, not Linux artist acceptance.
- Settings interruption genuinely failed the delayed production test: the modal
  guard refused opening while input stayed live. Settings now synchronously retires
  an owned Half Block gesture before opening after safe-prefix completion. Current
  local/shipped race runs include its passing regression. No other drawing family
  changes its settings-entry policy.
- Summary regression RED (`task2-summary-red.log`) caught obsolete approximation
  notices after same-stroke improvement to exact output. Final summaries now project
  the published cumulative work and count final approximated quarters/skips;
  configured focused checks pass. Nothing enters history diagnostics.
- Harness corrections retained: the independent gray three-quarter oracle initially
  expected an impossible bright top-left; lower-block geometry requires both top
  quarters to approximate to0 and retains bottom-left FG8. Shipped B5-0022 setup
  initially tried spaces-only `place` over occupied text (`focused-shipped-half-block-authentic-workflow-harness.log`);
  it now clears a bounded authored strip via existing whole-unit selection APIs.
  This is a fixture correction, not a product fix or relaxed preservation assertion.
  The later original-resource authentic runs pass; no frozen corpus oracle changed.
- Evidence retention limitation: intermediate `task3-native-focused.log` and
  `task4-native-local.log` were reused while diagnosing compact layout/settings/
  the gray test oracle. Their earlier complete files are not retained; the tool
  transcript recorded those failures. The initial feature RED, export/summary RED,
  current successful runs, baseline logs and final matrix have distinct paths.
- Independent read-only review dispatched to explicitly resolved
  `openai/gpt-6.1-sol#medium`, session `ses_e323a3a01ffeAoiVa0TSpMuUKt`.
  No reviewer helpers, Git writes or Electron runs authorized; coordinator owns
  sequential native verification. Review and final matrix outcomes pending.
- Final sequential matrix started via `/tmp/opencode/half-block/run-matrix.py`:
  exact argv/exits/counts/durations/log hashes plus before/after source/test/script/
  config/mapping/font/corpus identities. No timeout/assertion/resource relaxation.

## Independent review and correction pass

- Reviewer independently ran28 pass /1 optional configured-profile skip; no Critical
  finding. One Important controller boundary finding reproduced in production:
  rejected accessor/Proxy commands caused **two** reads before capture
  (`review-boundary-detailed-red.log`). Controller now rejects proxies and inspects
  the own enumerable data-type descriptor before any routing/capture family read.
- Ruling: regrade the unavailable-control explanation from Minor to Important —
  the approved resource gate explicitly requires an explanation, and an artist
  otherwise sees a disabled tool with normal-use instructions — cost if wrong:
  one scoped tooltip regression/correction is more work than deferring polish;
  no resource or tool semantics change. Native RED preserved in
  `review-unavailable-red.log`; disabled Draw control now identifies the missing
  active-profile half/full blocks. Shape pending controls remain unchanged.
- Important verification gap: initial native fixtures did not cover the complete
  approved lifecycle/preview/shaped matrix. Added delayed Undo/SaveAs/PNG/selection/
  canceled close/Open/Revert/released Undo, true colour away/back, maximum80×300
  last-half publication, gated disposal/successful close and exact resource recovery;
  preview resource/source/colour invalidation, idle integration, deterministic Blink
  cadence, odd owners/helper channels, native mousemove fallback and genuine shaped
  clipboard holes/clipping/overlapping Move. Native alias checks enumerate only
  active-profile aliases; unavailable aliases are not invented by profile substitution.
- Added assertions exposed early `ui.idle()` settlement while a real glyph preview
  was held (`review-coverage-red.log`). Controller idle now includes the current
  Half Block view's bounded pending work; the focused correction run passed before
  subsequent native-coverage additions. Final corrected-state checks still pending.
- Initial matrix stopped only through identified agent-owned runner/descendants;
  completed public core1210 pass /2 optional skips /0 fail,82.90s. Interrupted
  aggregate is neither a pass nor a product timeout. Preserve its logs/manifests in
  `/tmp/opencode/half-block/initial-matrix/`; rerun the final matrix on corrected
  source/test identities. No assertion/resource/timeout relaxed.
- No independent correction re-review is claimed; coordinator owns test-first
  corrections and the final matrix, as selected by the execution workflow.
- Final: Ruling: pending final matrix results were not judged by the reviewer —
  require coordinator-owned fresh corrected-state runs and identity reconciliation —
  cost if wrong: review alone cannot establish final integration verification.
- Final: Ruling: desktop artist acceptance, Windows/macOS and BBS were not judged —
  keep all as separate uncompleted gates, request only scoped Linux artist feedback —
  cost if wrong: automated headless results cannot demonstrate those environments.
- Final: Ruling: frozen pixel-baseline approval/redistribution rights were not judged —
  preserve existing resource/original identities and do not bless new B5-0022 pixels
  or publish assets — cost if wrong: this slice supplies no new distribution or
  independent visual-authority evidence.
- Final: Ruling: historical Fill failures were not attributed by the reviewer —
  compare exact fresh baseline/final assertions separately and report both — cost
  if wrong: aggregate success alone could conceal an unrelated outstanding failure.
- Supplemental harness diagnosis: returning an active coordinator snapshot across
  `executeJavaScript` tried to clone native canvases; the assertion now returns a
  Boolean ownership observation. This was a test transport error, not a product
  serialization path. Initial log `review-corrected-shipped-half-block-process-tests.log`.
- Cadence failures were traced to test-only time injection after an existing
  real-time clock had started. Captured focus observations show synthetic blur
  leaves `document.hasFocus()` true, so it did not reset that clock's epoch. The
  fixture now removes the sole authored flag through accepted Draw Blink before
  injection, then starts a real new flagged revision at fake time0. No clock or
  cadence production code changed. Isolated real-raster correction exits0 in
  `review-cadence-isolated-corrected.log`; prior failing/diagnostic logs remain.
- Coverage calibration: native tests publish the last half-cell of an80×300 grid
  and drain160 targets over the128 boundary; the pure production path test visits
  all48,000 distinct targets. This is not a measured native full-grid painted
  stroke performance claim. Both active profiles contain zero rectangular aliases;
  native enumeration reports that fact, while authored public-profile alias tests
  exercise exact byte retention. No artificial active-profile substitution.

## Scoped Linux artist checklist — accepted by user report

After final automated verification, use normal `npm start` with existing valid
resources (no diagnostic flag) and report:

1. Quarter/horizontal/vertical/three-quarter drags and both left-FG/right-BG buttons.
2. Actual preview, red skips, amber bright/gray approximations and same-stroke
   improvement from dark approximation to bright output.
3. Text/partner appearance and independent Blink remain intact.
4. Quick clicks/final tips, interrupted safe prefixes and one exact Undo/Redo.
5. Save, true Close/reopen, continued Half Block edits, shaped clipboard/Move and
   artwork-only static PNG.
6. Accepted Draw/Shape Blink, Colorize/Split, Eyedropper and ordinary Fill regressions,
   reported separately from the two documented automated Fill fixture failures.

The user subsequently reported **“all six passed”**, as recorded above. This
checklist does not request Windows/macOS, BBS/ANSI or broader release approval.

## Final matrix outcome and last coverage strengthening

- Corrected-source matrix:27 commands,22 exit0 /2 matching baseline Fill exit1 /
  3 prerequisite-startup exit124. The three old Blink harnesses failed before
  their watchdogs because `/tmp/opencode/draw-blink/` was absent (`mkdtemp` ENOENT),
  not because product work exceeded its timeout. Creating that scratch parent and
  rerunning exactly those commands at120s yields all3 exit0 (3.18s/5.51s/6.12s).
  No source/assertion/timeout change. Exact corrected argv/log hashes:
  `corrected-prerequisite-results.json`; all421 source/test/script/config/mapping/
  font/corpus identities still matched. Effective matrix:25 exit0 /2 known Fill
  exit1, not all-tests-green. Original prerequisite failures remain in the record.
- Public core:1210 pass /2 optional local-config skips /0 failures. Configured
  aggregate:exit0,306.13s with unchanged240s per-stage limits; core1212/1212,
  zero skips/failures. Both integrated corpus checks retain28 exact frozen renders,
  2 exclusions and1 newly supported Blink case without new B5-0022 pixel approval.
  Historical native Right assertion did not occur in this run; cause still unknown.
- All four final Half Block native/process/authentic configurations exit0. Native
  process runs include32 PASS observations per profile. Local authentic:2 pass /
  1 explicit B5-0022 byte58 mapping exclusion; shipped:3 pass. Static PNG, exact
  history/continued editing and authentic original identities retained. All affected
  Draw/shape/Blink/Colorize/Split/Eyedropper/Fill-wrap regressions pass after the
  three scratch-prerequisite corrections above.
- Both separate Fill failure assertion bodies match the fresh baseline exactly:
  `fill-tests.js:26` FG/BG0 instead of3, and `split-drawing-tests.js:79` BG0 instead
  of4. Matching assertion SHA-256 values and effective rows are recorded in
  `pre-strengthening-reconciliation.json`. No unrelated Fill fix is claimed.
- Two superseded startup-error logs acquired only a late Electron SIGTERM suffix
  after their initial hash capture. Removing that exact final line reproduces both
  recorded original hashes; original/final hashes and verified suffixes are retained.
  No passing or known-Fill-failure log changed.
- Last verification-quality strengthening changes only
  `test/big5/half-block-edit.test.js`: its retained-refusal test now first asserts a
  genuinely changed safe prefix, then later accepted intent, then refusal retention
  even though a different first-visit order makes that target representable. Focused
  assertion passes (`refusal-order-strengthening.log`); this is added validation of
  existing behavior, not fabricated product RED. The other420 of421 captured
  identities were checked before rerunning public/core and the whole
  configured aggregate in `final-core-results.json`. No production code changed.
  Final affected-suite results are recorded below; unchanged focused native evidence
  is reused under AGENTS.md's identity-checked evidence policy.

## Final automated closeout — subsequent artist acceptance recorded above

- Final public core: **exit0**,1210 pass /2 labelled optional local-config skips /
  0 failures,77.95s. Final `npm run test:big5-all`: **exit0**,315.15s total with
  unchanged240s per-stage bounds; configured core **1212/1212**, zero skips/failures,
  all runtime/render/UI/editing/selection/Stamp/Freehand/authentic stages pass.
  Both integrated corpus gates still retain28 frozen exact renders /2 exclusions /
  1 newly supported Blink case, without approving new B5-0022 pixels.
- Final logs: `final-public-core.log` SHA-256
  `aa456c694cb2b6b3a4a3767232a57fbc1a5426ffcbc41e272acc294a5ae77f70`;
  `final-configured-all.log` SHA-256
  `2cb43ca8f2e04dbac4fb71ac4acff382aa71ff6259073eaad46fe8cc5ce59f31`.
  Full argv/exits/durations in `final-core-results.json`; all421 captured final
  identities match before/after (`final-core-identity-changes.json` is empty).
- Effective final matrix: **25 exit0 /2 known baseline Fill exit1**, retaining
  the three superseded scratch-prerequisite startup failures and corrected runs.
  The final strengthened pure test and complete public/configured reruns replace
  only the old core/aggregate evidence. All production/native-test/config/resource
  identities are unchanged, so the unaffected focused native evidence remains bound.
  **Not all tests are green:** both separately run Fill assertions still match the
  fresh baseline exactly. No unrelated repair or omission.
- `final-reconciliation.json` binds all27 effective rows, passing/failing log hashes,
  the421 final identities, sole test-only evidence-reuse delta and baseline failure
  signatures. SHA-256:
  `f145b9cab341cbeb0b73d81c2f797c743e4e6b6219808ed9fe4929b0edc2c0f1`.
  Source originals, profile mappings/configurations and font are unchanged.
- Final: fixed controller accessor/Proxy traversal — native zero-read ingress
  regression RED→GREEN (`reads:2` before,0 after), configured suite1212/1212 and
  local/shipped production checks pass.
- Final: fixed unavailable-mode explanation — native missing-repertoire tooltip
  regression RED→GREEN; configured suite1212/1212 and local/shipped checks pass.
- Final: fixed preview idle integration — real delayed-renderGlyph idle regression
  RED→GREEN; full public/configured suites and native delayed source/resource/colour
  checks pass. Required lifecycle/shaped/cadence coverage was added and passes;
  passing existing behavior is not relabelled as product RED. No independent
  correction re-review was performed. No remaining confirmed product defect or new
  deferred Minor from this review is identified; historical Shape Blink loader Minor
  remains outside this slice and is not silently claimed fixed.
- Task1–4 implementation and scoped automated verification complete. Task5 automated
  review/matrix/documentation complete; the user subsequently reported all six
  normal-launch Linux artist checks passed, completing scoped Task5b. Windows/macOS, BBS/
  ANSI, distribution/rights/portability and broader release acceptance remain separate.
- Changed production: new `app/big5/{half-block-edit,half-block-command,
  session-half-block,half-block-path,half-block-input,half-block-view}.js`;
  existing `app/big5/{session,controller,input,panel,tool-state,draw-bar-view,
  preview,notification-catalog}.js` and `app/css/big5.css` integration.
  New tests: six `test/big5/half-block-*.test.js` and five
  `test/electron/half-block-*.js`; updated only the obsolete Draw Half Block-disabled
  expectation in `test/electron/draw-bar-process-tests.js`. Documentation:
  `docs/development/{artist-workflow,ui-style}.md`, this ledger and plan status/
  view-interface correction. Existing design/probe/progress/handoff files preserved.
- No format/resource/dependency/font/geometry change. No staging, commits, branch/
  worktree changes, pushes or publication. Keep the existing checkout and evidence;
  user manages Git through VS Code. Final recorded branch/HEAD: `p5.1.a` /
  `b1dcf4f52a8de85565bf7036b6c7f076d18126a9`, index empty.
