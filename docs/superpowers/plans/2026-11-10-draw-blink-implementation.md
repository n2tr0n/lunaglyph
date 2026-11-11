# Draw Blink Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans
> for the proposed inline implementation, or superpowers:subagent-driven-development
> if the user selects that method. Execute task-by-task using the checkboxes below.

**Goal:** Import, preserve, display and paint per-physical-cell Blink through Draw,
without adding shape Blink, ANSI export, Half Block or colour Replace.

**Architecture:** Extend canonical document cells with an independent Boolean and
version editable/clipboard transport explicitly. Generate paired artwork phases
per revision and switch them with a view-owned clock. Add a strict Blink stroke
family to the existing queued freehand coordinator; preserve existing tool semantics.

**Tech Stack:** Existing CommonJS JavaScript, Node tests, Electron 28/Canvas and
the tracked Xvfb headless wrapper. No new dependencies or third-party assets.

**Spec:** [Draw-only Blink design](2026-11-10-blink-design.md).

**Status:** **User-approved written plan — 2026-11-10.** After links and a summary
of both narrowed documents, the user replied “approved.” The user subsequently
confirmed inline Sol implementation with independent Sol review in the existing
checkout (`proceed`). Implementation, automated verification and independent
review are recorded; the user confirmed scoped Linux desktop checks passed on
2026-11-10, separately from automated evidence. Follow the
[execution ledger](2026-11-10-draw-blink-execution.md), without repeating written
spec/plan approval. Historical starting context is in the
[fresh-session handoff](2026-11-10-draw-blink-fresh-session-handoff.md).

## Global constraints

- Canonical cell `blink` is a Boolean; FG 0–15 and BG 0–7 remain unchanged.
- Per-half bytes/ownership, exact aliases, source retention and pinned mapping,
  UMing face, palette, 10×20 geometry and software runtime remain unchanged.
- Left Draw drag sets blink; right Draw drag removes it, on physical cells only.
- 500 ms visible, 500 ms hidden; edits do not restart the window's clock.
- No phase tick changes state/history/dirty status or rerasterizes the full grid.
- Preserve accepted shape Split/Right, Draw Colorize, Eyedropper readout/two-half
  sampling/Fill-plus cursor, and nonblinking Fill behavior.
- Emit `.mb5` v2; accept strict v1 with false migration. Emit clipboard v3; continue
  accepting strict dense v1 and shaped v2. Never silently drop recognized metadata.
- Keep existing dimensions, payload caps and verification timeout policy unchanged.
- Written-spec/plan review is complete; confirm execution method/workspace before
  product implementation. No staging, commits, branch/worktree changes or publication
  without the user's specific authorization.
- Sol owns coupled model/storage/history/render/input work and final review. Proposed
  method: implement inline in this session, then independent Sol review. Resolve
  actual model ID/effort before any dispatch; do not delegate these shared boundaries
  to a mechanical implementer. Narrow settled documentation may be batched separately.

## Review focus

1. Legacy project recovery still works when `session.validateResources` currently
   synthesizes a v1 envelope; canonical v2 cells must not be mislabeled as v1.
2. A colour/geometry conversion must not turn an invisible blinking space into
   a visibly blinking helper outside the selected Fill region.
3. Right-button strokes must survive movement with `buttons & 2`, suppress only
   Blink's native context menu, and not alter existing left-only drawing admission.
4. Pending render/close/modal/tool transitions must not publish stale phase images
   or rearm an obsolete stroke after an admission round-trip.
5. Schema equality checks, including `operations.sameCells`, and helper fixtures
   must include blink; omission can silently lose Undo or produce false no-ops.

## File responsibilities

- Existing `app/big5/{model,operations,row-edit,stroke-edit,block-edit}.js`: canonical
  attributes, new/retained cell semantics and complete equality/history inputs.
- Existing `app/big5/{project,project-io,session,block,clipboard-envelope,
  clipboard-codec}.js`: version-aware persistence, transport and recovery.
- Existing `app/big5/{import,fill-edit,fill-conversion,renderer}.js`: SGR, two-phase
  preservation and phase raster output; keep unrelated profile rules intact.
- New `app/big5/blink-clock.js`: dependency-injected, view-only phase scheduling.
- New `app/big5/{blink-command,blink-edit}.js`: strict Blink command capture and
  pure physical-cell planner, not colour-channel or legacy BG-bit reuse.
- Existing `app/big5/{freehand-command,session-freehand,tool-state,panel,
  draw-bar-view,input,controller}.js`: stroke routing, Draw controls and lifecycle.
- Existing `app/document/ui/workspace-view.js`: reuse paired canvas containers;
  change only if necessary to publish paired collections without changing geometry.
- Tests listed per task; existing fixture constructors must explicitly supply
  canonical false flags. Keep strict legacy payload fixtures intentionally legacy.
- Documentation at completion: `docs/development/artist-workflow.md`, relevant
  `docs/development/ui-style.md` clauses, this spec/plan and a new execution ledger
  `docs/superpowers/plans/2026-11-10-draw-blink-execution.md`.

## Task 1: Canonical blink and safe project/clipboard migration

**Files:** model, project, project-io, session, operations, row-edit, stroke-edit,
block-edit, block, clipboard-envelope, clipboard-codec and import defaults listed
above; `test/big5/{project,project-io,project-save-failures,clipboard-codec,
clipboard,operations,edit-row}.test.js`, existing `test/big5/helpers.js`, plus
new `test/big5/blink-preservation.test.js`. Update affected canonical fixture
constructors in existing suites, not historical source files/resources.

**Interfaces:** Keep current exported signatures. Canonical cells become
`{owner, bytes, fg, bg, blink}`. `unitAt(...).attrs` includes blink. `decodeProject`
returns migrated canonical state in its existing `{state, blockedReasons}` result.
`copyBlock` operates on canonical cells; legacy migration occurs only after strict
version-specific transport validation. Colour-only brush records remain FG/BG-only.

- [ ] Add failing tests: `blank_cells_require_boolean_blink`,
  `legacy_project_migrates_false_without_dirty_or_source_changes`,
  `v2_project_roundtrip_preserves_each_half`,
  `clipboard_v1_v2_migrate_and_v3_preserves_blink`,
  `recognized_bad_blink_payload_does_not_fall_back_to_text`, and
  `v2_resource_recovery_does_not_construct_v1_with_new_fields`. Assert malformed
  Booleans/missing/extras fail before resource resolution or clipboard fallback;
  moved cells retain flags, new glyphs/cleared spaces default false, same-width
  low-level replace retains flags and Undo restores complete attributes.
- [ ] Run `node --test test/big5/blink-preservation.test.js test/big5/project.test.js
  test/big5/clipboard-codec.test.js`; record missing-field/version/preservation RED,
  not prerequisite failures.
- [ ] Implement exact canonical field validation and initialization/propagation in
  all existing cell constructors. Include blink in equality and removed-unit attrs.
  Add strict v1→canonical project migration and v1/v2→canonical clipboard migration;
  emit project 2 / clipboard 3. Fix session resource validation's synthetic envelope
  to use the canonical project version. Keep existing file I/O atomicity and caps.
- [ ] Update affected tests' canonical false fields and deliberate version assertions;
  retain explicit legacy-schema tests and malformed cases. Run focused tests above
  plus `node --test test/big5/project-io.test.js
  test/big5/project-save-failures.test.js test/big5/clipboard.test.js` and public
  `env -u MOEB5_LOCAL_CONFIG npm run test:big5`. Investigate failures; do not accept
  omitted canonical blink as false merely to keep old fixtures passing.

## Task 2: Blink import and preservation through colour/Fill operations

**Files:** `app/big5/{import,fill-edit,fill-conversion,colorize-edit}.js`; existing
`test/big5/{import,fill-preserve,fill-partial,fill-conversion,session-colorize}.test.js`;
new `test/big5/blink-import.test.js` and preservation tests from Task 1.

**Interfaces:** Keep `importAnsi(input, profile, rendering)` and `planFill(...)`.
Parser state and pending lead snapshot gain blink. Existing Fill diagnostics and
maximum-safe-work semantics remain; conversion candidates carry retained flags.

- [ ] Add failing literal-byte tests for all five spec section-7 examples, plus
  ASCII, multiple sequential empty/reset/5/25 parameters, bright split FG/BG,
  incomplete pairs/tails and raw source retention. Assert 25 changes only blink.
- [ ] Add `colorize_preserves_blink_from_both_clicked_halves` and
  `fill_blink_helper_cannot_change_unselected_hidden_pixels`: a blinking space
  outside the selected bright Fill region must not become visible foreground when
  used as a full-block helper. Test selected partials, nonblinking regressions,
  preserved flags, safe work continuing and exact Undo.
- [ ] Run `node --test test/big5/blink-import.test.js
  test/big5/blink-preservation.test.js test/big5/fill-preserve.test.js`; record RED.
- [ ] Add 5/25/reset state and keep pending lead snapshots intact. Preserve flags
  on attribute edits and conversion candidates. For each Fill conversion, prove
  outside-selection visible and hidden pixels remain identical using existing
  geometric masks and own backgrounds; exclude unsafe candidates before pair
  selection, never convert then discard a mate or blindly skip every blinking
  document. Retain whole-unit safety and existing skipped-cell accounting.
- [ ] Run new tests plus `node --test test/big5/import.test.js
  test/big5/fill-preserve.test.js test/big5/fill-partial.test.js
  test/big5/fill-conversion.test.js test/big5/session-colorize.test.js`; expect
  zero new failures with unchanged nonblinking outcomes.

## Task 3: Paired artwork rasterization without changing PNG/previews

**Files:** `app/big5/renderer.js`; new `test/electron/blink-renderer-harness.js`,
`test/big5/blink-render-contract.test.js`; existing
`test/big5/renderer-glyph-validation.test.js` and renderer harness regressions.

**Interfaces:** Preserve existing `render(state)` return keys, with `canvases`
always visible-phase. Add `hasBlink: boolean` and `hiddenCanvases: Canvas[] | null`;
null means no marked cells and no second allocation. Both phase arrays belong to
the same revision. `renderGlyph(request)` accepts strictly validated colour-only
preview attrs or canonical FG/BG/blink attrs and always paints visible ink.
`exportPng(state)` remains visible-phase regardless of display state.

- [ ] Add failing tests for whole/left/right blink and mixed bright colours;
  require hidden marked 10×20 cells to equal their exact own BG, unmarked halves
  and nonblinking documents to remain pixel-identical, opaque alpha everywhere.
  Exercise font and geometric glyphs, a chunk boundary and maximum 80×300 grid.
- [ ] Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh
  node_modules/.bin/electron test/electron/blink-renderer-harness.js`; record RED.
- [ ] Generate both phases from a captured state/shared glyph mask in one guarded
  request. Avoid per-cell mask rerasterization; omit hidden allocation when unused.
  Keep PNG/preview paths explicitly visible, existing stale revision checks and
  strict descriptor/attribute checks; no global permissive extra-key acceptance.
- [ ] Rerun the new harness and `node --test
  test/big5/blink-render-contract.test.js test/big5/renderer-glyph-validation.test.js`.
  Run `timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run
  test:big5-render`. Record maximum-grid raster memory/time; do not raise limits.

## Task 4: View-owned blink clock and lifecycle

**Files:** new `app/big5/blink-clock.js`; `app/big5/controller.js`; workspace-view
only if paired publication needs it; new `test/big5/blink-clock.test.js` and
`test/electron/blink-lifecycle-process-tests.js`.

**Interfaces:** Export `createBlinkClock({now, schedule, cancel, onPhase, onError})`
returning `{update({epoch, hasBlink, active}), dispose()}`. `onPhase(visible)` is
view-only. Default scheduling is controller-injected; tests use a deterministic
clock. At most one pending timer, next boundary from monotonic elapsed time;
same-epoch artwork updates never reset an active cadence.

- [ ] Add failing tests for 0/499/500/999/1000 ms phase boundaries, updates during
  continuous drawing, inactive/resume starting visible, no-blink cancellation,
  replacement epoch, dispose/stale callbacks and scheduler/onPhase failure.
  Assert at most one timer, zero state/history calls and safe visible fallback.
- [ ] Run `node --test test/big5/blink-clock.test.js`; record RED.
- [ ] Implement the clock and pair installation in `showArtwork`. Reuse existing
  workspace phase containers without legacy BG-bit interpretation; choose names
  by actual visible/hidden content, not historical on/off labels. Minimap and
  glyph previews remain visible-phase. Suspend on hidden/blur, closed/blocked or
  disposed state; reset on document epoch. Guard callbacks against retired images.
  Current selection/shape candidate artwork may carry both phases, while floating
  glyph/block previews remain static. Preserve viewport, outline and hit testing.
- [ ] Add production lifecycle tests for delayed render versus edit/Undo,
  replacement, canceled/successful close, resource recovery, hidden/blur/resume and
  selection/paste preview cancellation. Verify both paired arrays publish together,
  no tick invokes renderer/session dispatch, and no stale callbacks touch retired
  DOM. Run unit tests and `timeout --kill-after=5s 120s bash
  scripts/headless-run.sh node_modules/.bin/electron
  test/electron/blink-lifecycle-process-tests.js`.

## Task 5: Draw Blink commands, strokes and controls

**Files:** new `app/big5/{blink-command,blink-edit}.js`; existing freehand-command,
session-freehand, session, tool-state, panel, draw-bar-view, input, controller;
new `test/big5/{blink-command,blink-edit,session-blink}.test.js`, new
`test/electron/draw-blink-process-tests.js`; existing Draw/shape bar expectations.

**Interfaces:** `blinkCommands = ['beginBlink','extendBlink','endBlink']`;
`captureBlinkCommand(command)` returns a detached frozen record. Every command
has `{type, strokeId, documentEpoch, profileHash}`; begin adds `{origin, blink}`,
extend adds `{targets}` (1–128 dense in-bounds points), end has no extra keys.
`planBlinkBatch(before, {blink, targets}, profile)` returns the existing
`{snapshot, transaction, diagnostics, skipped}` planner shape. `draw-blink` is a
transient tool value, not a sampled brush attribute. No shape Blink command.

- [ ] Add failing capture/planner/session tests: setters/accessors/proxies/extras,
  sparse/oversized targets, non-Boolean, stale epochs/hashes, caller mutation,
  same-cell no-op retaining Redo, opposite half untouched, one whole-stroke Undo,
  render failure retaining only already published batches under existing stroke
  finish rules, no new history for failed first batch. Token reuse must fail.
- [ ] Run `node --test test/big5/blink-command.test.js
  test/big5/blink-edit.test.js test/big5/session-blink.test.js`; record RED.
- [ ] Implement strict capture and pure flag-only planner. Extend existing stroke
  family routing explicitly (not the current “anything else is Freehand” fallback),
  begin guards, epoch validation and width=1 admission for Blink. Reuse queued
  render-before-publication and stroke finish/context behavior.
- [ ] Add production trusted-input RED for Draw Blink left apply/right remove,
  either physical half, pointermove and held-mousemove paths, matching button masks,
  clipped/outside motion, lost capture, duplicate release and scoped contextmenu
  suppression. Also cover modal/tool admission round-trip with delayed begin/end,
  previous-tool Eyedropper return, saved FG/BG masks and Split/Right values.
- [ ] Enable only Draw's Blink button with `aria-pressed` and descriptive
  left/right-action title. Keep shape Blink, Half Block and Replace disabled.
  Preserve character brush choice, drawMode, accepted bar height/wrapping, cursor
  ownership and previous-tool logic; add no blink options to colour palettes.
- [ ] Run unit tests above and `timeout --kill-after=5s 120s bash
  scripts/headless-run.sh node_modules/.bin/electron
  test/electron/draw-blink-process-tests.js`. Migrate only Draw's pending-Blink
  assertion; shape bar pending assertions remain strict. Run affected existing
  Draw, Colorize, shape Split and Eyedropper regressions in Task 6.

## Task 6: Integrated verification, independent review and artist gate

**Files:** new `test/electron/blink-authentic-workflow-harness.js`; affected existing
fixtures; documentation and execution ledger listed above. No export serializer.

**Interfaces:** Production Open/Draw Blink/edit/history/Save/Close/reopen/PNG flows,
not a parallel test-only app. Exact config/resource identities recorded per run.

- [ ] Add authentic workflow tests: inspect local intake manifest to resolve
  B5-0022 without guessing its filename; leave original bytes unchanged. Under
  pinned shipped/local configurations, validate supported SGR-5 import, change one
  half, Undo/Redo, save v2 to an agent-owned destination, true close/reopen and
  continued editing. Exercise ordinary/split authentic fixtures too. Preserve
  source hashes and compare static PNG against visible artwork. Record exclusions
  honestly; an unavailable resource is not a passing authentic case.
- [ ] Run independent Sol review of the scoped delta against spec and trust
  boundaries, with resolved model/effort and no reviewer helpers. Fix findings
  test-first and rerun affected checks; review is not product-test evidence.
- [ ] Run sequential final matrix, logging exact argv, exit/count, duration,
  source/test/config/font/corpus identities and log hashes under
  `/tmp/opencode/draw-blink/`:
  - `env -u MOEB5_LOCAL_CONFIG npm run test:big5`
  - `npm run test:big5-all` (existing 240s **per-stage** bounds, no smaller outer bound)
  - All four new Electron harnesses above, using the existing 120s focused wrapper;
    repeat Draw Blink and authentic workflow with explicit shipped
    `MOEB5_LOCAL_CONFIG=app/big5/data/default-config.json` **after** the wrapper,
    and wrapper-supplied original local profile separately.
  - Through `timeout --kill-after=5s 120s bash scripts/headless-run.sh
    node_modules/.bin/electron`: existing `test/electron/{draw-bar-process-tests,
    draw-colorize-process-tests,line-bar-process-tests,rectangle-bar-process-tests,
    ellipse-bar-process-tests,shape-split-process-tests,eyedropper-bar-process-tests,
    eyedropper-startup-process-tests,fill-wrap-process-tests}.js`, one at a time.
  - `timeout --kill-after=5s 120s bash scripts/headless-run.sh node
    test/electron/eyedropper-process-tests.js` for original local and explicit shipped
    configurations; existing `fill-process-tests.js` uses Node too.
  - Separately run `fill-process-tests.js` and direct-Electron
    `split-drawing-harness.js`. Compare their two recorded baseline failures with
    current results and untouched HEAD if needed; do not weaken assertions, silently
    fix unrelated Fill behavior or report aggregate-green as all-tests-green.
  - `git diff --check`; verify only authorized files changed and index is untouched.
- [ ] Update artist workflow and UI-status documentation, mark actual implementation
  versus pending user acceptance, and retain separate shape Blink / ANSI export /
  Half Block / Replace follow-ups. Do not change deferred scope into completion.
- [x] Request scoped Linux desktop checks: visibly independent half blinking,
  left/right Draw apply/remove, exact Undo/Redo, reopen and continue editing,
  unchanged accepted tools. Xvfb does not prove native compositor visibility.
  Record user response separately from automation. No Windows/macOS or BBS claim.

## Plan self-review and execution handoff

Coverage: Tasks 1–2 own canonical preservation/import and strict legacy boundaries;
Task 3 owns pixel/PNG behavior; Task 4 owns phase lifecycle; Task 5 owns Draw input;
Task 6 owns authentic regression/review/artist evidence. Review-focus items 1/5
are tested in Task 1, item 2 in Task 2, item 4 in Tasks 4/5, item 3 in Task 5.
Deferred shape Blink and serializer requirements are intentionally not tasks.

For later Half Block planning, retain the
[preserved approach and colour clarification](2026-11-10-half-block-deferred-design-notes.md).
It is deferred design input, not an additional task in this implementation plan.

Both written documents are user-approved; read them before execution without
restarting design or asking for their approval again. Proposed method is **inline Sol
implementation in this session, with independent Sol review**, because these six
tasks share canonical schema, queued lifecycle and renderer interfaces. User may
select subagent-driven execution instead. Workspace isolation choice must be
confirmed under the applicable worktree workflow before product edits; do not
assume permission to move sessions or discard current files. User manages Git.
